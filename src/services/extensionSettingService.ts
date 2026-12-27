import { saveSettingsDebounced } from '../st/script';

export interface DiscordiaBehaviorSettings {
  legacyEditing: boolean;
  closeChatOnHomeButton: boolean;
  favoritesOnTop: boolean;
}

export interface DiscordiaSettings {
  hiddenCharacters: string[];
  sidebar: {
    characterOrders: string[];
    folders: Folder[];
  };
  behavior: DiscordiaBehaviorSettings;
}

export type DiscordiaSettingsPatch = {
  hiddenCharacters?: string[];
  sidebar?: Partial<DiscordiaSettings['sidebar']>;
  behavior?: Partial<DiscordiaBehaviorSettings>;
};

type Folder = {
  name: string;
  characterIds: string[];
};

export const DEFAULT_DISCORDIA_SETTINGS: DiscordiaSettings = {
  hiddenCharacters: [],
  sidebar: {
    characterOrders: [],
    folders: [],
  },
  behavior: {
    legacyEditing: false,
    closeChatOnHomeButton: false,
    favoritesOnTop: true,
  },
};

const mergeDiscordiaSettings = (
  base: Record<string, unknown> | undefined,
  patch?: DiscordiaSettingsPatch,
): DiscordiaSettings => {
  const existing = (base || {}) as Partial<DiscordiaSettings> &
    Record<string, unknown>;

  return {
    ...existing,
    ...DEFAULT_DISCORDIA_SETTINGS,
    ...existing,
    hiddenCharacters:
      patch?.hiddenCharacters ??
      existing.hiddenCharacters ??
      DEFAULT_DISCORDIA_SETTINGS.hiddenCharacters,
    sidebar: {
      ...DEFAULT_DISCORDIA_SETTINGS.sidebar,
      ...existing.sidebar,
      ...patch?.sidebar,
    },
    behavior: {
      ...DEFAULT_DISCORDIA_SETTINGS.behavior,
      ...existing.behavior,
      ...patch?.behavior,
    },
  };
};

export const getDiscordiaSettings = (): DiscordiaSettings => {
  const raw = SillyTavern.getContext().extensionSettings?.discordia as
    Record<string, unknown> | undefined;
  return mergeDiscordiaSettings(raw);
};

export const updateDiscordiaSettings = (
  newSettings: DiscordiaSettingsPatch,
): DiscordiaSettings => {
  const extensionSettings = SillyTavern.getContext().extensionSettings;
  const updatedSettings = mergeDiscordiaSettings(
    extensionSettings?.discordia as Record<string, unknown> | undefined,
    newSettings,
  );

  extensionSettings.discordia = updatedSettings;
  saveSettingsDebounced();
  return updatedSettings;
};
