import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setupGlobalImports } from '../utils/mockImports';

const loadWorldInfo = vi.fn();
const saveWorldInfo = vi.fn();
const createWorldInfoEntry = vi.fn();

vi.mock('../../src/st/worldInfo', () => ({
  loadWorldInfo,
  saveWorldInfo,
  createWorldInfoEntry,
}));

describe('WIEntryEditPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupGlobalImports();
  });

  it('loads a lorebook, edits an entry, and saves while preserving extra fields', async () => {
    loadWorldInfo.mockResolvedValue({
      entries: {
        '0': {
          uid: 0,
          key: ['tavern'],
          keysecondary: [],
          comment: 'Tavern Lore',
          content: 'Old text',
          constant: false,
          vectorized: false,
          selective: true,
          selectiveLogic: 0,
          order: 100,
          position: 0,
          disable: false,
          probability: 100,
          depth: 4,
          role: 0,
          outletName: '',
          customExtraField: 'preserve-me',
        },
      },
    });
    saveWorldInfo.mockResolvedValue(undefined);

    const { PopupProvider } = await import('../../src/providers/popupProvider');
    const WIEntryEditPage = (
      await import(
        '../../src/pages/settings/worldinfo/Settings/WIEntryEditPage'
      )
    ).default;

    const onSave = vi.fn();
    render(
      <PopupProvider>
        <WIEntryEditPage entry="MyBook" onSave={onSave} onCancel={vi.fn()} />
      </PopupProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('MyBook')).toBeTruthy();
    });

    const contentArea = screen.getByPlaceholderText(
      'Entry text inserted into the prompt',
    ) as HTMLTextAreaElement;
    expect(contentArea.value).toBe('Old text');

    fireEvent.change(contentArea, { target: { value: 'Updated lore text' } });

    fireEvent.click(screen.getByText('Save *'));

    await waitFor(() => {
      expect(saveWorldInfo).toHaveBeenCalledTimes(1);
    });

    const [savedName, savedData, immediate] = saveWorldInfo.mock.calls[0]!;
    expect(savedName).toBe('MyBook');
    expect(immediate).toBe(true);
    expect(savedData.entries['0'].content).toBe('Updated lore text');
    expect(savedData.entries['0'].customExtraField).toBe('preserve-me');
    expect(onSave).toHaveBeenCalledWith('MyBook');
  });
});
