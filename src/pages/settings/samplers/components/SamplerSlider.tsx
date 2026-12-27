import { memo } from 'react';
import Slider from '../../../../components/common/Slider/Slider';
import Tooltip from '../../../../components/common/Tooltip/Tooltip';

interface SamplerSliderProps {
  label: string;
  tooltip?: string;
  value: number;
  min?: number;
  max?: number | null;
  step?: number;
  onChange: (value: number) => void;
}

const SamplerSlider = ({
  label,
  tooltip,
  value,
  min,
  max,
  step,
  onChange,
}: SamplerSliderProps) => {
  return (
    <div className="w-full rounded bg-black/15 border border-white/8 px-3 py-2.5">
      <Slider
        label={label}
        labelAddon={
          tooltip ? (
            <Tooltip text={tooltip}>
              <i className="fa-solid fa-circle-question text-xs text-gray-400 hover:text-gray-200 transition-colors" />
            </Tooltip>
          ) : undefined
        }
        value={value}
        min={min}
        max={max ?? undefined}
        step={step}
        onChange={onChange}
      />
    </div>
  );
};

export default memo(SamplerSlider);
