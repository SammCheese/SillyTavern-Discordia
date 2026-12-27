import { useCallback } from 'react';
import { useSettings } from '../../../../../providers/discordiaSettingsProvider';
import { SECTION_CARD_CLASS } from '../shared/shared';
import type { SettingsContentRenderer } from '../shared/types';
import Checkbox from '../../../../../components/common/Checkbox/Checkbox';

const DiscordiaSettingsContent: SettingsContentRenderer = ({ item }) => {
  const { settings, saveSettings } = useSettings();

  const handleToggle = useCallback(
    (key: keyof typeof settings.behavior) => {
      const newValue = !settings.behavior[key];
      saveSettings({
        behavior: {
          ...settings.behavior,
          [key]: newValue,
        },
      });
    },
    [settings, saveSettings],
  );

  return (
    <div className={SECTION_CARD_CLASS}>
      <div className="mb-4">
        <div className="text-xl font-gg-sans-bold">{item.label}</div>
        {item.description && (
          <p className="text-sm text-gray-400 mt-0.5">{item.description}</p>
        )}
      </div>

      <div className="rounded bg-black/20 border border-white/10 p-4 flex flex-col gap-3">
        <div className="text-sm font-semibold uppercase tracking-wider text-gray-400">
          Behavior
        </div>
        <div className="flex flex-col gap-2.5">
          <Checkbox
            label="Legacy Message Editing"
            checked={settings.behavior.legacyEditing}
            onChange={() => handleToggle('legacyEditing')}
          />

          <Checkbox
            label="Place Favorites on Top of the List"
            checked={settings.behavior.favoritesOnTop}
            onChange={() => handleToggle('favoritesOnTop')}
          />
        </div>
      </div>
    </div>
  );
};

export default DiscordiaSettingsContent;
