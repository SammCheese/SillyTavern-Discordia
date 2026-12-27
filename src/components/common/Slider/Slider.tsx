import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

interface SliderProps {
  label?: string;
  labelAddon?: ReactNode;
  min?: number | undefined;
  max?: number | undefined;
  step?: number | undefined;
  value?: number | undefined;
  onChange?: (value: number) => void;
}

type DebouncedFn<T extends (...args: never[]) => void> = T & {
  cancel?: () => void;
  flush?: () => void;
};

const createDebounced = <T extends (...args: never[]) => void>(
  fn: T,
  waitMs: number,
): DebouncedFn<T> => {
  const debounce =
    SillyTavern?.libs?.lodash?.debounce ?? window._?.debounce ?? null;
  if (typeof debounce === 'function') {
    return debounce(fn, waitMs) as DebouncedFn<T>;
  }

  let timer: number | null = null;
  let lastArgs: Parameters<T> | null = null;

  const debounced = ((...args: Parameters<T>) => {
    lastArgs = args;
    if (timer !== null) clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      const pending = lastArgs;
      lastArgs = null;
      if (pending) fn(...pending);
    }, waitMs);
  }) as DebouncedFn<T>;

  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    lastArgs = null;
  };

  debounced.flush = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
      const pending = lastArgs;
      lastArgs = null;
      if (pending) fn(...pending);
    }
  };

  return debounced;
};

const COMMIT_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

const Slider = ({
  label,
  labelAddon,
  min,
  max,
  step,
  value,
  onChange,
}: SliderProps) => {
  const propValueStr = String(value ?? 0);
  const [prevPropValue, setPrevPropValue] = useState<string>(propValueStr);
  const [localValue, setLocalValue] = useState<string>(propValueStr);

  // Sync when the external controlled value changes (e.g. preset/profile switch).
  if (prevPropValue !== propValueStr) {
    setPrevPropValue(propValueStr);
    setLocalValue(propValueStr);
  }

  const debouncedOnChange = useMemo(
    () =>
      createDebounced((nextValue: number) => {
        onChange?.(nextValue);
      }, 250),
    [onChange],
  );

  useEffect(() => {
    return () => {
      debouncedOnChange.flush?.();
    };
  }, [debouncedOnChange]);

  const doLocalChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    if (isNaN(Number(e.target.value))) return;
    setLocalValue(e.target.value);
  }, []);

  const commitValue = useCallback(
    (rawValue: string) => {
      if (rawValue === '' || isNaN(Number(rawValue))) return;
      let newValue: number = Number(rawValue);

      if (min !== undefined && newValue < min) newValue = min;
      if (max !== undefined && newValue > max) newValue = max;

      setLocalValue(String(newValue));
      debouncedOnChange(newValue);
    },
    [debouncedOnChange, max, min],
  );

  const handleChange = useCallback(() => {
    commitValue(localValue);
  }, [commitValue, localValue]);

  const handleRangeKeyUp = useCallback(
    (e: KeyboardEvent<HTMLInputElement>) => {
      if (COMMIT_KEYS.has(e.key)) {
        commitValue(e.currentTarget.value);
      }
    },
    [commitValue],
  );

  const numberInput = (
    <input
      type="number"
      className="w-24 shrink-0 bg-black/30 text-gray-100 text-right text-[15px] font-medium rounded px-2.5 py-1 border border-white/15 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-input-ring transition-colors"
      value={localValue}
      step={step}
      max={max}
      min={min}
      onChange={doLocalChange}
      onBlur={handleChange}
    />
  );

  const rangeInput = (
    <input
      type="range"
      className="discordia-slider w-full rounded-full appearance-none cursor-pointer transition-all"
      min={min}
      max={max}
      step={step}
      value={localValue}
      onChange={doLocalChange}
      onPointerUp={handleChange}
      onKeyUp={handleRangeKeyUp}
      onBlur={handleChange}
    />
  );

  if (label) {
    return (
      <div className="flex flex-col gap-2 w-full">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <label className="text-[15px] font-medium text-gray-200 truncate">
              {label}
            </label>
            {labelAddon}
          </div>
          {numberInput}
        </div>
        {rangeInput}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 w-full">
      <div className="flex-1 min-w-0 flex items-center">{rangeInput}</div>
      {numberInput}
    </div>
  );
};

export default memo(Slider);
