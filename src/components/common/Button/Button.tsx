import { useCallback, memo, type ReactNode, useMemo } from 'react';

export enum ButtonLook {
  DANGER = 'danger',
  PRIMARY = 'primary',
  SECONDARY = 'secondary',
  TRANSPARENT = 'transparent',
  SUCCESS = 'success',
  LINK = 'link',
}
interface ButtonProps {
  label?: string;
  onClick?: () => void;
  disabled?: boolean;
  children?: ReactNode;
  look?: ButtonLook;
}

const Button = ({
  label,
  onClick,
  children,
  disabled = false,
  look = ButtonLook.PRIMARY,
}: ButtonProps) => {
  const handleClick = useCallback(() => {
    if (!disabled && onClick) {
      onClick();
    }
  }, [disabled, onClick]);

  const getButtonClass = useCallback(() => {
    switch (look) {
      case ButtonLook.DANGER:
        return 'bg-red-600/85 hover:bg-red-600 border-red-500/40 text-white';
      case ButtonLook.SECONDARY:
        return 'bg-white/10 hover:bg-white/15 border-white/10 text-gray-100';
      case ButtonLook.PRIMARY:
        return 'hover:bg-blurple-lighter bg-blurple border-blurple text-white';
      case ButtonLook.TRANSPARENT:
        return 'bg-transparent hover:bg-white/10 border-white/25 hover:border-white/40 text-gray-100';
      case ButtonLook.SUCCESS:
        return 'bg-emerald-600/90 hover:bg-emerald-600 border-emerald-500/40 text-white';
      case ButtonLook.LINK:
        return 'bg-transparent hover:underline text-blue-400 border-transparent';
      default:
        return 'hover:bg-blurple-lighter bg-blurple border-blurple text-white';
    }
  }, [look]);

  const buttonClass = useMemo(() => getButtonClass(), [getButtonClass]);

  const stateClass = useMemo(() => {
    return disabled ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer';
  }, [disabled]);

  return (
    <button
      type="button"
      className={`px-3.5 py-2 text-[15px] font-semibold border rounded ${buttonClass} ${stateClass} transition-colors duration-150 ease-in-out active:scale-[0.98]`}
      onClick={handleClick}
      disabled={disabled}
    >
      {label || children}
    </button>
  );
};

export default memo(Button);
