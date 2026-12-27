import {
  useCallback,
  lazy,
  useState,
  useEffect,
  useRef,
  createContext,
  type ReactNode,
  use,
  useMemo,
} from 'react';
import { createPortal } from 'react-dom';

import { rootContainer } from '../index';
import ErrorBoundary from '../components/common/ErrorBoundary/ErrorBoundary';
import { useBackHandler } from '../hooks/useBackHandler';
import { setDiscordiaPageController } from '../apis/extensionAPI';

const OpenPage = lazy(() => import('../pages/OpenPage'));

export const PageContext = createContext<{
  openPage: (page: ReactNode) => void;
  closePage: (onClose?: () => void) => void;
}>({
  openPage: () => {},
  closePage: () => {},
});

export function PageProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<ReactNode>(null);
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const closeTimerRef = useRef<number | null>(null);

  const openPage = useCallback((page: ReactNode) => {
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsVisible(false);
    setContent(page);
  }, []);

  useEffect(() => {
    if (!content) return;
    let innerFrameId: number | null = null;
    const outerFrameId = requestAnimationFrame(() => {
      innerFrameId = requestAnimationFrame(() => {
        setIsVisible(true);
      });
    });
    return () => {
      cancelAnimationFrame(outerFrameId);
      if (innerFrameId !== null) cancelAnimationFrame(innerFrameId);
    };
  }, [content]);

  const closePage = useCallback((onClose?: () => void) => {
    onClose?.();
    setIsVisible(false);
    if (closeTimerRef.current !== null) {
      clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setContent(null);
    }, 200);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const isTopHandler = useBackHandler(isVisible, closePage);

  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTopHandler()) {
        e.preventDefault();
        closePage();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isTopHandler, closePage]);

  useEffect(() => {
    setDiscordiaPageController({
      open: openPage,
      close: closePage,
    });

    return () => {
      setDiscordiaPageController(null);
    };
  }, [openPage, closePage]);

  const contextValue = useMemo(
    () => ({ openPage, closePage }),
    [openPage, closePage],
  );

  return (
    <ErrorBoundary>
      <PageContext value={contextValue}>
        {content &&
          createPortal(
            <div>
              <OpenPage isVisible={isVisible} onClose={closePage}>
                {content}
              </OpenPage>
            </div>,
            rootContainer,
          )}
        {children}
      </PageContext>
    </ErrorBoundary>
  );
}

export const usePage = () => {
  const context = use(PageContext);
  if (!context) {
    throw new Error('usePage must be used within a PageProvider');
  }
  return context;
};

export default PageProvider;
