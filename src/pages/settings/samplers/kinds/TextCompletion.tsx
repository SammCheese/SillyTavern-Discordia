import { memo, useCallback, useMemo, useState } from 'react';
import { textgen_settings_schema } from '../data/samplers';
import SettingsRow from '../components/SettingsRow';
import Select from '../../../../components/common/Select/Select';

import { scriptModule } from '../../../../st/script';
import {
  textgenerationwebui_preset_names,
  textgenerationwebui_presets,
} from '../../../../st/textGenSettings';

const SCRIPT_SETTING_IDS = [
  'max_context',
  'amount_gen',
  'max_context_unlocked',
] as const;

const TextCompletionSamplerSettings = () => {
  const [settings, setSettings] = useState<Record<string, unknown>>(() => {
    const context = SillyTavern.getContext();
    return {
      ...context.textCompletionSettings,
      amount_gen: scriptModule.amount_gen,
      max_context: scriptModule.max_context,
      max_context_unlocked: context.powerUserSettings.max_context_unlocked,
    };
  });
  const [presets] = useState(
    (textgenerationwebui_preset_names ?? []).map((name) => ({
      value: name,
      label: name,
    })),
  );
  const [preset, setPreset] = useState<string>(
    () => SillyTavern.getContext().textCompletionSettings.preset || '',
  );

  const onChange = useCallback(
    (id: string, value: number | boolean | string) => {
      const context = SillyTavern.getContext();
      setSettings((previousSettings) => ({ ...previousSettings, [id]: value }));

      if (
        SCRIPT_SETTING_IDS.includes(id as (typeof SCRIPT_SETTING_IDS)[number])
      ) {
        if (id === 'max_context_unlocked') {
          $('#max_context_unlocked')
            .prop('checked', value as boolean)
            .trigger('change');
        } else {
          $(`#${id}`).val(Number(value)).trigger('input');
        }
        context.saveSettingsDebounced();
        return;
      }

      if (Object.keys(context.textCompletionSettings).includes(id)) {
        context.textCompletionSettings[id] = value;
        context.saveSettingsDebounced();
      }
    },
    [],
  );

  const sectionCardClass =
    'rounded-md border border-white/10 bg-white/[0.03] p-4 flex flex-col gap-3';

  const renderedSettings = useMemo(() => {
    const unlocked = Boolean(settings.max_context_unlocked);
    return Object.entries(textgen_settings_schema(unlocked).TextGenWebUI).map(
      ([key]) => (
        <div key={key} className={sectionCardClass}>
          <h3 className="text-base font-semibold">{key}</h3>
          <SettingsRow
            key={key}
            settings={textgen_settings_schema(unlocked).TextGenWebUI[key]!}
            values={settings}
            onChange={onChange}
          />
        </div>
      ),
    );
  }, [onChange, settings]);

  const handlePresetChange = useCallback((value: string | number) => {
    const context = SillyTavern.getContext();
    const selected =
      textgenerationwebui_presets[
        textgenerationwebui_preset_names.indexOf(value as string)
      ];
    if (!selected) return;

    context.textCompletionSettings.preset = selected.name;

    for (const name of Object.keys(selected) as (keyof typeof selected)[]) {
      const value = selected[name];
      if (value === undefined) continue;
      context.textCompletionSettings[name] = value;
    }

    setPreset(selected.name);
    context.textCompletionSettings.preset = selected.name;
    const nativePresetSelect = $('#settings_preset_textgenerationwebui');
    if (nativePresetSelect.length) {
      nativePresetSelect.val(selected.name).trigger('change');
    }
    context.saveSettingsDebounced();

    setSettings((prev) => ({
      ...prev,
      ...selected,
      amount_gen: scriptModule.amount_gen,
      max_context: scriptModule.max_context,
    }));
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className={sectionCardClass}>
        <h3 className="text-base font-semibold">Preset</h3>
        <Select
          options={presets}
          onChange={handlePresetChange}
          value={preset}
        />
      </div>

      <div className={sectionCardClass}>
        <h3 className="text-base font-semibold">Generation</h3>
        <SettingsRow
          settings={
            textgen_settings_schema(Boolean(settings.max_context_unlocked))
              .Common.Generation
          }
          values={settings}
          onChange={onChange}
        />
      </div>

      {renderedSettings}
    </div>
  );
};

export default memo(TextCompletionSamplerSettings);
