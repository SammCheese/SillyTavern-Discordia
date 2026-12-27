import { memo, useCallback, type ReactNode } from 'react';
import { usePage } from '../../../providers/pageProvider';
import CloseButton from './CloseButton';
import { usePlatform } from '../../../providers/platformProvider';

interface SettingsFrameProps {
  title?: string;
  children: ReactNode;
  header?: ReactNode;
  onClose?: () => void;
  noPadding?: boolean;
}

const SettingsFrame = ({
  title,
  children,
  header,
  onClose,
  noPadding = false,
}: SettingsFrameProps) => {
  const { closePage } = usePage();
  const { isSmallScreen } = usePlatform();

  const handleClose = useCallback(() => {
    closePage(onClose);
  }, [onClose, closePage]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const maxWidth = isSmallScreen ? '100%' : noPadding ? '1100px' : '820px';

  return (
    <div
      onClick={handleClick}
      style={{
        backgroundColor:
          'var(--SmartThemeBlurTintColor, rgba(54, 57, 63, 0.8))',
      }}
      className="w-full h-full px-4 py-5 sm:px-8 sm:py-6 text-white flex flex-col overflow-hidden"
    >
      <div
        className="settings-header w-full flex justify-between items-center pb-4 mb-5 border-b border-white/10 shrink-0"
        style={{
          maxWidth,
          marginInline: 'auto',
        }}
      >
        {title && (
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        )}
        <button type="button" className="group" onClick={handleClose}>
          <CloseButton />
        </button>
      </div>
      {header && (
        <div
          className="w-full mb-4 shrink-0"
          style={{ maxWidth, marginInline: 'auto' }}
        >
          {header}
        </div>
      )}

      <div
        className="settings-content w-full flex-1 overflow-x-hidden overflow-y-auto scrollbar-none min-h-0 pb-6"
        style={{
          maxWidth,
          marginInline: 'auto',
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default memo(SettingsFrame);
