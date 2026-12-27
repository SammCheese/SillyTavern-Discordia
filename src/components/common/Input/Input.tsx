import {
  type CSSProperties,
  useCallback,
  type ChangeEvent,
  memo,
  useEffect,
  useRef,
} from 'react';

interface InputProps {
  placeholder?: string;
  label?: string;
  defaultValue?: string | number | undefined;
  value?: string | number | undefined;
  onChange: (value: string) => void;
  type?: string;
  style?: CSSProperties;
  disabled?: boolean;
  id?: string;
  growHeight?: boolean;
  maxHeight?: number;
  initialHeight?: number;
}

const Input = ({
  placeholder = '',
  defaultValue = '',
  value,
  label = '',
  onChange,
  style,
  disabled = false,
  id = '',
  type = 'text',
  growHeight = false,
  maxHeight = 160,
  initialHeight,
}: InputProps) => {
  const content = value ?? defaultValue ?? '';
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(e.target.value);
    },
    [onChange],
  );

  useEffect(() => {
    if (growHeight && textAreaRef.current) {
      textAreaRef.current.style.height = 'auto';
      textAreaRef.current.style.height = `${Math.min(Math.max(textAreaRef.current.scrollHeight, initialHeight ?? 48), maxHeight)}px`;
    }
  }, [content, growHeight, maxHeight, initialHeight]);

  return (
    <div className={`flex flex-col w-full gap-1.5`} style={style}>
      {label && (
        <label className="text-[15px] font-medium text-gray-300" htmlFor={id}>
          {label}
        </label>
      )}
      {growHeight ? (
        <textarea
          ref={textAreaRef}
          id={id}
          disabled={disabled}
          style={
            growHeight
              ? {
                  maxHeight: `${maxHeight}px`,
                  overflowY: 'auto',
                }
              : undefined
          }
          className="input-field grow w-full px-3 py-2 text-[15px] text-gray-100 bg-black/25 rounded border border-white/15 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-input-ring resize-none text-wrap wrap-break-word transition-colors"
          placeholder={placeholder}
          value={content}
          onChange={handleInputChange}
          rows={1}
        />
      ) : (
        <input
          id={id}
          disabled={disabled}
          className="input-field w-full px-3 py-2 text-[15px] text-gray-100 bg-black/25 rounded border border-white/15 hover:border-white/25 focus:outline-none focus:ring-2 focus:ring-input-ring transition-colors"
          placeholder={placeholder}
          type={type}
          value={content}
          onChange={handleInputChange}
        />
      )}
    </div>
  );
};

export default memo(Input);
