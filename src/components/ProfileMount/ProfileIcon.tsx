import { memo, useCallback, useMemo } from 'react';

interface ProfileIconProps {
  icon: Icon;
  onClick: (icon: Icon) => void;
  apiConnected?: boolean;
  enabled?: boolean;
}

const ProfileIcon = ({
  icon,
  onClick,
  apiConnected = false,
  enabled = true,
}: ProfileIconProps) => {
  // connection thing is a special cookie
  const isPlugIcon = useMemo(
    () => icon.className.includes('fa-plug'),
    [icon.className],
  );
  const connectedClasses = useMemo(
    () =>
      apiConnected
        ? icon.className
            .replace('redOverlayGlow', '')
            .replace('fa-plug-circle-exclamation', 'fa-plug')
        : `${icon.className}`,
    [apiConnected, icon.className],
  );

  const overrides = useMemo(
    () => [
      {
        id: '#user-settings-button',
        className: 'drawer-icon fa-solid fa-gear fa interactable closedIcon',
      },
    ],
    [],
  );

  const overriddenClassName = useMemo(() => {
    const override = overrides.find((o) => o.id === icon.id);
    return override ? override.className : icon.className;
  }, [icon.className, icon.id, overrides]);

  const handleClick = useCallback(() => {
    if (onClick && enabled) {
      onClick(icon);
    }
  }, [onClick, enabled, icon]);

  const iconClasses = isPlugIcon ? connectedClasses : overriddenClassName;

  return (
    <button
      type="button"
      className="relative w-10 h-10 sm:w-9 sm:h-9 rounded-md flex items-center justify-center hover:bg-lighter text-gray-300 hover:text-white transition-colors cursor-pointer bg-transparent border-none p-0 touch-manipulation"
      title={icon.title}
      aria-label={icon.title}
      onClick={handleClick}
    >
      <div
        style={{ fontSize: '18px' }}
        className={`${iconClasses} opacity-85! hover:opacity-100! pointer-events-none`}
      />
      {isPlugIcon && (
        <span
          aria-hidden="true"
          className={`absolute bottom-1.5 right-1.5 w-2 h-2 rounded-full ring-2 ring-[#1e1f22] ${
            apiConnected ? 'bg-emerald-400' : 'bg-rose-500'
          }`}
        />
      )}
    </button>
  );
};

export default memo(ProfileIcon);
