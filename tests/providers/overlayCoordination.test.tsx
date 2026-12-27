import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { setupGlobalImports } from '../utils/mockImports';

describe('Overlay Escape coordination', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
    setupGlobalImports();

    document.body.innerHTML = '<div id="discordia-root"></div>';
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('closes only the topmost modal on Escape when opened above a page', async () => {
    vi.doMock('../../src/index', () => ({
      rootContainer: document.getElementById('discordia-root'),
    }));
    vi.doMock('../../src/pages/OpenPage', () => ({
      default: ({ children }: { children: React.ReactNode }) => (
        <div data-testid="open-page">{children}</div>
      ),
    }));

    const { BackHandlerProvider } = await import(
      '../../src/providers/backHandlerProvider'
    );
    const { PageProvider, usePage } = await import(
      '../../src/providers/pageProvider'
    );
    const { ModalProvider, useModal } = await import(
      '../../src/providers/modalProvider'
    );

    const Controls = () => {
      const { openPage } = usePage();
      const { openModal } = useModal();
      return (
        <>
          <button
            type="button"
            onClick={() => openPage(<div>Settings Page Body</div>)}
          >
            Open Page
          </button>
          <button
            type="button"
            onClick={() => openModal(<div>Top Modal Body</div>)}
          >
            Open Modal
          </button>
        </>
      );
    };

    render(
      <StrictMode>
        <BackHandlerProvider>
          <PageProvider>
            <ModalProvider>
              <Controls />
            </ModalProvider>
          </PageProvider>
        </BackHandlerProvider>
      </StrictMode>,
    );

    fireEvent.click(screen.getByText('Open Page'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByText('Settings Page Body')).toBeTruthy();

    fireEvent.click(screen.getByText('Open Modal'));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(50);
    });
    expect(screen.getByText('Top Modal Body')).toBeTruthy();

    // First Escape closes only the modal, leaving the underlying page open.
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });

    expect(screen.queryByText('Top Modal Body')).toBeNull();
    expect(screen.getByText('Settings Page Body')).toBeTruthy();

    // Second Escape now closes the page.
    fireEvent.keyDown(document, { key: 'Escape' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });

    expect(screen.queryByText('Settings Page Body')).toBeNull();
  });
});
