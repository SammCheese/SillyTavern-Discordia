import {
  createContext,
  useCallback,
  use,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { type ContextMenuItem } from '../components/common/ContextMenuEntry/ContextMenuEntry';
import ContextMenuList from '../components/common/ContextMenuEntry/ContextMenuEntryList';
import ErrorBoundary from '../components/common/ErrorBoundary/ErrorBoundary';
import BottomSheet from '../components/common/BottomSheet/BottomSheet';
import { useBackHandler } from '../hooks/useBackHandler';
import { useOptionalPlatform } from './platformProvider';

export const ContextMenuContext = createContext<{
  showContextMenu: (e: MouseEvent, items: ContextMenuItem[]) => void;
  closeContextMenu: () => void;
}>({
  showContextMenu: () => {},
  closeContextMenu: () => {},
});

export function ContextMenuProvider({ children }: { children: ReactNode }) {
  const [isRendered, setIsRendered] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const [clickPosition, setClickPosition] = useState<{
    x: number;
    y: number;
  } | null>(null);
  const [menuItems, setMenuItems] = useState<ContextMenuItem[] | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const openedAtRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);

  const platform = useOptionalPlatform();
  const isMobile = platform?.isSmallScreen ?? window.innerWidth <= 768;

  const closeContextMenu = useCallback(() => {
    setIsVisible(false);
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsRendered(false);
    }, 300);
  }, []);

  const handleContextMenu = useCallback(
    (e: MouseEvent, items: ContextMenuItem[]) => {
      e.preventDefault();
      e.stopPropagation();

      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }

      if (window.getSelection) {
        window.getSelection()?.removeAllRanges();
      }

      const clickX = e.clientX;
      const clickY = e.clientY;

      openedAtRef.current = Date.now();
      setClickPosition({ x: clickX, y: clickY });
      setMenuItems(items);
      setIsRendered(true);

      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          setIsVisible(true);
        }),
      );
    },
    [],
  );

  useLayoutEffect(() => {
    if (isRendered && menuRef.current && !isMobile && clickPosition) {
      const el = menuRef.current;
      const { offsetWidth: rootW, offsetHeight: rootH } = el;
      const screenW = window.innerWidth;
      const screenH = window.innerHeight;

      const { x, y } = clickPosition;

      const rightOverflow = x + rootW > screenW;
      const bottomOverflow = y + rootH > screenH;

      const finalX = rightOverflow ? x - rootW : x;
      const finalY = bottomOverflow ? y - rootH : y;

      el.style.left = `${finalX}px`;
      el.style.top = `${finalY}px`;
    }
  }, [isRendered, isMobile, clickPosition, menuItems]);

  const isTopHandler = useBackHandler(isVisible, closeContextMenu);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    // Mobile uses BottomSheet, which owns its backdrop/Escape/drag closing;
    // these window-level listeners would close it while scrolling the sheet.
    if (!isVisible || isMobile) return;

    // A touch long-press releases after the menu opened — the click/scroll
    // that release produces must not instantly dismiss the menu.
    const pastGracePeriod = () => Date.now() - openedAtRef.current > 400;

    const handleClick = () =>
      isVisible && pastGracePeriod() && closeContextMenu();
    const handleResize = () => isVisible && closeContextMenu();
    const handleScroll = () =>
      isVisible && pastGracePeriod() && closeContextMenu();
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isVisible && isTopHandler()) {
        e.preventDefault();
        closeContextMenu();
      }
    };

    window.addEventListener('click', handleClick);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('contextmenu', handleClick);
    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener('click', handleClick);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('contextmenu', handleClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isVisible, isMobile, isTopHandler, closeContextMenu]);

  const desktopContainerClass =
    'fixed z-70 min-w-[180px] max-w-[300px] border border-darker rounded-lg shadow-lg p-1 animate-in fade-in zoom-in-95 duration-100';

  const handleDefaultContextMenu = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
    },
    [],
  );

  const handleClick = useCallback((e: MouseEvent) => {
    e.stopPropagation();
  }, []);

  const contextValue = useMemo(
    () => ({
      showContextMenu: handleContextMenu,
      closeContextMenu,
    }),
    [handleContextMenu, closeContextMenu],
  );

  return (
    <ErrorBoundary>
      <ContextMenuContext value={contextValue}>
        {isRendered && isMobile && (
          <BottomSheet open={isVisible} onClose={closeContextMenu}>
            <div onContextMenu={handleDefaultContextMenu}>
              <ContextMenuList items={menuItems || []} isMobile />
            </div>
          </BottomSheet>
        )}
        {isRendered &&
          !isMobile &&
          createPortal(
            <div
              id="context-menu-backdrop"
              style={{ zIndex: 4800 }}
              className="fixed top-0 left-0 w-dvw h-dvh"
            >
              <div
                ref={menuRef}
                style={{
                  position: 'fixed',
                  zIndex: 4810,
                  opacity: isVisible ? 1 : 0,
                  backgroundColor: 'var(--SmartThemeBlurTintColor, #2a2a2a)',
                }}
                className={`discordia-context-menu ${desktopContainerClass}`}
                onClick={handleClick}
                onContextMenu={handleDefaultContextMenu}
              >
                <ContextMenuList items={menuItems || []} isMobile={isMobile} />
              </div>
            </div>,
            document.body,
          )}
        {children}
      </ContextMenuContext>
    </ErrorBoundary>
  );
}

export const useContextMenu = () => {
  const context = use(ContextMenuContext);
  if (!context) {
    throw new Error('useContextMenu must be used within a ContextMenuProvider');
  }
  return context;
};

export default ContextMenuProvider;
