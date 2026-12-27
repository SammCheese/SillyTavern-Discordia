import { memo, useCallback } from 'react';

interface ChannelHeaderEntryProps {
  icon: Icon;
  onClick?: (icon: Icon) => void;
}

const ChannelHeaderEntry = ({ icon, onClick }: ChannelHeaderEntryProps) => {
  const handleClick = useCallback(() => {
    onClick?.(icon);
  }, [onClick, icon]);

  return (
    <button
      type="button"
      className="min-h-11 py-2.5 px-3 select-none cursor-pointer font-gg-sans-bold rounded-md w-full flex items-center gap-3 group hover:bg-lighter active:bg-lighter/80 transition-colors bg-transparent border-none text-left touch-manipulation"
      title={icon.title}
      onClick={handleClick}
    >
      <div
        style={{ fontSize: '21px' }}
        className={`${icon.className} w-6 shrink-0 text-center opacity-80! group-hover:opacity-100! transition-opacity`}
      />
      <div className="text-base text-gray-200 group-hover:text-white truncate transition-colors">
        {icon.title}
      </div>
    </button>
  );
};

export default memo(ChannelHeaderEntry);
