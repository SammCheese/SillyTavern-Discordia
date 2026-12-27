import { type ReactNode, useCallback, useState, memo } from 'react';

interface AccordionProps {
  title: string | ReactNode;
  isOpen?: boolean;
  onToggle?: () => void;
  children: ReactNode;
  destroyOnClose?: boolean;
}

export const Accordion = ({
  title,
  isOpen = false,
  onToggle,
  children,
  destroyOnClose = false,
}: AccordionProps) => {
  const [open, setOpen] = useState(isOpen);
  const [prevIsOpenProp, setPrevIsOpenProp] = useState(isOpen);

  if (isOpen !== prevIsOpenProp) {
    setPrevIsOpenProp(isOpen);
    setOpen(isOpen);
  }

  const handleToggle = useCallback(() => {
    setOpen((prev) => !prev);
    onToggle?.();
  }, [onToggle]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleToggle();
      }
    },
    [handleToggle],
  );

  return (
    <div className="accordion rounded-md mb-4 border border-white/10 bg-white/[0.03] overflow-hidden">
      <div
        role="button"
        tabIndex={0}
        aria-expanded={open}
        className="accordion-header cursor-pointer w-full min-h-12 flex justify-between items-center px-4 py-3.5 bg-white/[0.03] hover:bg-white/[0.06] transition-colors duration-150 touch-manipulation"
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
      >
        <span className="text-lg font-semibold w-full truncate text-start">
          {title}
        </span>
        <span
          className={`ml-2 text-xs text-gray-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        >
          <div className="fa fa-chevron-down" />
        </span>
      </div>

      <div
        className={`accordion-content transition-all duration-200 ${
          open ? 'block p-4 border-t border-white/10' : 'hidden'
        }`}
      >
        {(open || !destroyOnClose) && children}
      </div>
    </div>
  );
};

export default memo(Accordion);
