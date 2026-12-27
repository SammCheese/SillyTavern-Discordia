import { createContext, use, useCallback, useMemo, useState } from 'react';
import {
  getDiscordiaSettings,
  updateDiscordiaSettings,
  type DiscordiaSettings,
  type DiscordiaSettingsPatch,
} from '../services/extensionSettingService';

const SettingsContext = createContext<SettingsContextType | null>(null);

interface SettingsProviderProps {
  children: React.ReactNode;
}

interface SettingsContextType {
  saveSettings: (settings: DiscordiaSettingsPatch) => void;
  getSettings: () => DiscordiaSettings;
  settings: DiscordiaSettings;
}

export const SettingsProvider = ({ children }: SettingsProviderProps) => {
  const [discordiaSettings, setDiscordiaSettings] = useState<DiscordiaSettings>(
    () => getDiscordiaSettings(),
  );

  const saveSettings = useCallback((settings: DiscordiaSettingsPatch) => {
    const newSettings = updateDiscordiaSettings(settings);
    setDiscordiaSettings(newSettings);
  }, []);

  const getSettings = useCallback(() => {
    return discordiaSettings;
  }, [discordiaSettings]);

  const contextValue = useMemo(() => {
    return {
      settings: discordiaSettings,
      saveSettings,
      getSettings,
    };
  }, [discordiaSettings, saveSettings, getSettings]);

  return <SettingsContext value={contextValue}>{children}</SettingsContext>;
};

export const useSettings = () => {
  const context = use(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
