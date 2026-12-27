import { type FC, type ChangeEvent, memo, useCallback } from 'react';

interface SelectOption {
  value: string | number;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value: string | number;
  onChange?: (value: string | number) => void;
  disabled?: boolean;
}

const Select: FC<SelectProps> = ({
  options = [],
  value,
  onChange,
  disabled,
}) => {
  const handleChange = useCallback(
    (e: ChangeEvent<HTMLSelectElement>) => {
      if (onChange) {
        onChange(e.target.value);
      }
    },
    [onChange],
  );

  return (
    <select
      className="w-full rounded border border-white/15 bg-black/30 text-[15px] text-gray-100 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-input-ring disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      value={value}
      onChange={handleChange}
      disabled={disabled}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};

export default memo(Select);
