import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from 'react';

interface SliderProps {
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

const Slider = ({ min, max, step, value, onChange }: SliderProps) => {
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

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col items-center gap-1">
        <input
          type="range"
          className="discordia-slider w-full h-2.5 bg-base-discordia-lighter rounded-lg appearance-none cursor-pointer range-thumb:hover:scale-120  transition-all"
          min={min}
          max={max}
          step={step}
          value={localValue}
          onChange={doLocalChange}
          onPointerUp={handleChange}
          onKeyUp={handleRangeKeyUp}
          onBlur={handleChange}
        />

        <div className="w-full text-center">
          <input
            type="number"
            className="w-full bg-base-discordia-lighter text-white text-center rounded-md p-1 border border-gray-600"
            value={localValue}
            step={step}
            max={max}
            min={min}
            onChange={doLocalChange}
            onBlur={handleChange}
          />
        </div>
      </div>
    </div>
  );
};

export default memo(Slider);
