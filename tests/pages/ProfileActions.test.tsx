import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setupGlobalImports } from '../utils/mockImports';

vi.mock('../../src/st/script', () => ({
  scriptModule: {},
  eventSource: { emit: vi.fn(), on: vi.fn(), removeListener: vi.fn() },
  event_types: { CONNECTION_PROFILE_CREATED: 'CONNECTION_PROFILE_CREATED' },
}));

describe('ProfileActions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupGlobalImports();
  });

  it('disables selection-dependent actions when no profile is selected', async () => {
    const { PopupProvider } = await import('../../src/providers/popupProvider');
    const ProfileActions = (
      await import(
        '../../src/pages/settings/connection/components/ProfileActions'
      )
    ).default;

    render(
      <PopupProvider>
        <ProfileActions
          profiles={[]}
          currentApi="openai"
          onSetProfiles={vi.fn()}
          onSelectProfile={vi.fn()}
          onUpdateProfile={vi.fn()}
          onDeleteProfile={vi.fn()}
          onImportProfiles={vi.fn(() => 0)}
        />
      </PopupProvider>,
    );

    expect(
      (screen.getByText('Save').closest('button') as HTMLButtonElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByText('Delete').closest('button') as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      (screen.getByText('New').closest('button') as HTMLButtonElement).disabled,
    ).toBe(false);
    expect(
      (screen.getByText('Import').closest('button') as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it('imports valid profile JSON files', async () => {
    const { PopupProvider } = await import('../../src/providers/popupProvider');
    const ProfileActions = (
      await import(
        '../../src/pages/settings/connection/components/ProfileActions'
      )
    ).default;

    const onImportProfiles = vi.fn(() => 1);
    const { container } = render(
      <PopupProvider>
        <ProfileActions
          profiles={[]}
          currentApi="openai"
          onSetProfiles={vi.fn()}
          onSelectProfile={vi.fn()}
          onUpdateProfile={vi.fn()}
          onDeleteProfile={vi.fn()}
          onImportProfiles={onImportProfiles}
        />
      </PopupProvider>,
    );

    const fileInput = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const file = new File(
      [JSON.stringify({ id: 'p1', name: 'OpenAI', mode: 'cc' })],
      'profile.json',
      { type: 'application/json' },
    );
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(onImportProfiles).toHaveBeenCalledWith([
        { id: 'p1', name: 'OpenAI', mode: 'cc' },
      ]);
    });
  });
});
