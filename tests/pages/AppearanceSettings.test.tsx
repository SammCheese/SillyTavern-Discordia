import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { setupGlobalImports } from '../utils/mockImports';

const emit = vi.fn();
const saveSettingsDebounced = vi.fn();
const backgroundSettings = {
  name: '',
  url: '',
  fitting: 'classic',
};

vi.mock('../../src/st/script', () => ({
  scriptModule: {},
  eventSource: { emit, on: vi.fn(), removeListener: vi.fn() },
  event_types: { BACKGROUND_CHANGED: 'BACKGROUND_CHANGED' },
  getRequestHeaders: () => ({}),
  getThumbnailUrl: (_type: string, file: string) =>
    `/thumbnail?type=bg&file=${encodeURIComponent(file)}`,
  saveSettingsDebounced,
}));

vi.mock('../../src/st/backgrounds', () => ({
  backgroundsModule: {
    background_settings: backgroundSettings,
  },
  getBackgrounds: vi.fn(),
}));

vi.mock('../../src/pages/settings/base/Base', () => ({
  default: ({
    title,
    children,
  }: {
    title?: string;
    children: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {children}
    </div>
  ),
}));

describe('AppearanceSettings (Backgrounds)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupGlobalImports();
    backgroundSettings.name = '';
    backgroundSettings.url = '';
    backgroundSettings.fitting = 'classic';
    document.body.innerHTML = '<div id="bg1"></div>';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          images: [{ filename: 'tavern night.jpg', isAnimated: false }],
        }),
      }),
    );
  });

  it('loads backgrounds, selects a tile, and clears locked backgrounds', async () => {
    const { PopupProvider } = await import('../../src/providers/popupProvider');
    const AppearanceSettings = (
      await import('../../src/pages/settings/appearance/AppearanceSettings')
    ).default;

    const saveMetadata = vi.fn();
    const chatMetadata: Record<string, unknown> = {
      custom_background: 'url("backgrounds/locked.png")',
    };
    const origGetContext = SillyTavern.getContext;
    SillyTavern.getContext = () => ({
      ...origGetContext(),
      chatMetadata,
      saveMetadata,
    });

    render(
      <PopupProvider>
        <AppearanceSettings />
      </PopupProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('tavern night')).toBeTruthy();
    });

    fireEvent.click(screen.getByText('tavern night'));

    const bgEl = document.getElementById('bg1')!;
    expect(bgEl.style.backgroundImage).toContain('tavern%20night.jpg');
    expect(backgroundSettings.name).toBe('tavern night.jpg');
    expect(emit).toHaveBeenCalledWith(
      'BACKGROUND_CHANGED',
      'url("backgrounds/tavern%20night.jpg")',
    );
    expect(saveSettingsDebounced).toHaveBeenCalled();

    fireEvent.click(screen.getByText('Clear'));

    expect(bgEl.style.backgroundImage).toBe('none');
    expect(chatMetadata.custom_background).toBeUndefined();
    expect(saveMetadata).toHaveBeenCalled();
  });
});
