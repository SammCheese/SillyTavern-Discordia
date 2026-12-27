import { memo, useCallback } from 'react';
import type { SamplerConfig } from '../data/samplers';
import Checkbox from '../../../../components/common/Checkbox/Checkbox';
import SamplerSlider from './SamplerSlider';

type SamplerValue = number | boolean | string;

interface SettingsRowProps {
  settings: SamplerConfig[];
  onChange?: (id: string, value: SamplerValue) => void;
  values?: Partial<Record<string, unknown>>;
}

const SettingsRow = ({ settings, values, onChange }: SettingsRowProps) => {
  const onChangeWrapper = useCallback(
    (id: string, value: SamplerValue) => {
      onChange?.(id, value);
    },
    [onChange],
  );

  const boolSettings = settings.filter((s) => s.type === 'boolean');
  const otherSettings = settings.filter((s) => s.type !== 'boolean');

  return (
    <div className="flex flex-col gap-3 w-full">
      {boolSettings.length > 0 && (
        <div className="flex flex-row flex-wrap gap-x-6 gap-y-2 w-full">
          {boolSettings.map((s) => (
            <Checkbox
              key={s.id}
              checked={Boolean(values?.[s.id])}
              label={s.name}
              onChange={(v) => onChangeWrapper(s.id, v)}
            />
          ))}
        </div>
      )}
      {otherSettings.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
          {otherSettings.map((setting) => (
            <SamplerSlider
              key={setting.id}
              label={setting.name}
              value={Number(values?.[setting.id] ?? setting.min ?? 0)}
              min={setting.min}
              max={setting.max}
              step={setting.step}
              onChange={(v) => onChangeWrapper(setting.id, v)}
              tooltip={setting.tooltip}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default memo(SettingsRow);
