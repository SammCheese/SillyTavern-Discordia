import { useState, useCallback, type ChangeEvent, memo } from 'react';

interface CheckboxProps {
  label: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
}

const Checkbox = ({ label, checked = false, onChange }: CheckboxProps) => {
  const [checkedState, setCheckedState] = useState(checked);
  const [prevCheckedProp, setPrevCheckedProp] = useState(checked);

  if (checked !== prevCheckedProp) {
    setPrevCheckedProp(checked);
    setCheckedState(checked);
  }

  const toggleCheckbox = useCallback(
    (e: ChangeEvent<HTMLInputElement>) => {
      e.stopPropagation();
      const newCheckedState = !checkedState;
      setCheckedState(newCheckedState);
      if (onChange) {
        onChange(newCheckedState);
      }
    },
    [checkedState, onChange],
  );

  return (
    <div className="flex items-center py-0.5">
      <label className="group inline-flex items-center cursor-pointer relative select-none">
        <input
          type="checkbox"
          className="peer appearance-none opacity-0 w-5 h-5 left-0 m-0 p-0 top-0"
          style={{
            height: '20px',
            width: '20px',
            position: 'absolute',
          }}
          checked={checkedState}
          onChange={toggleCheckbox}
        />
        <div
          className={`w-5 h-5 shrink-0 rounded flex items-center justify-center cursor-pointer border-2 transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-input-ring ${
            checkedState
              ? 'border-transparent bg-blurple'
              : 'border-white/30 bg-black/20 group-hover:border-white/60'
          }`}
        >
          <svg
            aria-hidden="true"
            role="img"
            xmlns="http://www.w3.org/2000/svg"
            width="14"
            height="14"
            fill="none"
            viewBox="0 0 24 24"
          >
            <path
              fill={checkedState ? 'white' : 'transparent'}
              fillRule="evenodd"
              d="M19.06 6.94a1.5 1.5 0 0 1 0 2.12l-8 8a1.5 1.5 0 0 1-2.12 0l-4-4a1.5 1.5 0 0 1 2.12-2.12L10 13.88l6.94-6.94a1.5 1.5 0 0 1 2.12 0Z"
              clipRule="evenodd"
            ></path>
          </svg>
        </div>
        <span className="ml-2.5 text-[15px] text-gray-200 group-hover:text-white transition-colors">
          {label}
        </span>
      </label>
    </div>
  );
};

export default memo(Checkbox);
