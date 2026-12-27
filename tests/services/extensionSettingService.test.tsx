import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, fireEvent, screen } from '@testing-library/react';
import { setupGlobalImports } from '../utils/mockImports';

const saveSettingsDebounced = vi.fn();

vi.mock('../../src/st/script', () => ({
  saveSettingsDebounced,
}));

describe('Discordia settings store unification', () => {
  beforeEach(() => {
    vi.resetModules();
    saveSettingsDebounced.mockClear();
    setupGlobalImports();
  });

  it('preserves hiddenCharacters and sidebar when saving behavior settings', async () => {
    const {
      getDiscordiaSettings,
      updateDiscordiaSettings,
    } = await import('../../src/services/extensionSettingService');
    const { SettingsProvider, useSettings } = await import(
      '../../src/providers/discordiaSettingsProvider'
    );

    updateDiscordiaSettings({
      hiddenCharacters: ['alice.png'],
      sidebar: { characterOrders: ['bob.png'], folders: [] },
    });

    const ToggleProbe = () => {
      const { saveSettings } = useSettings();
      return (
        <button
          type="button"
          onClick={() => saveSettings({ behavior: { legacyEditing: true } })}
        >
          Toggle
        </button>
      );
    };

    render(
      <SettingsProvider>
        <ToggleProbe />
      </SettingsProvider>,
    );

    fireEvent.click(screen.getByText('Toggle'));

    const stored = getDiscordiaSettings();
    expect(stored.behavior.legacyEditing).toBe(true);
    expect(stored.behavior.favoritesOnTop).toBe(true);
    expect(stored.hiddenCharacters).toEqual(['alice.png']);
    expect(stored.sidebar.characterOrders).toEqual(['bob.png']);
  });
});
