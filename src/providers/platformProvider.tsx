import {
  createContext,
  useState,
  use,
  type ReactNode,
  useMemo,
  useEffect,
} from 'react';

interface PlatformContextType {
  isMobile: boolean;
  isSmallScreen: boolean;
  screenWidth: number;
  screenHeight: number;
}

export const PlatformContext = createContext<PlatformContextType | undefined>(
  undefined,
);

const createDebouncedResize = (fn: () => void, waitMs: number) => {
  const debounce = SillyTavern?.libs?.lodash?.debounce;
  if (typeof debounce === 'function') {
    return debounce(fn, waitMs);
  }

  let timer: number | null = null;
  const debounced = () => {
    if (timer !== null) clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = null;
      fn();
    }, waitMs);
  };
  debounced.cancel = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
  };
  return debounced;
};

export const PlatformProvider = ({ children }: { children: ReactNode }) => {
  const [platformInfo, setPlatformInfo] = useState<PlatformContextType>({
    isMobile:
      /Mobi|Android/i.test(navigator.userAgent) ||
      navigator.platform.includes('Mobile') ||
      navigator.maxTouchPoints > 1,
    isSmallScreen: window.innerWidth <= 768,
    screenWidth: window.innerWidth,
    screenHeight: window.innerHeight,
  });

  useEffect(() => {
    const handleResize = () => {
      const nextWidth = window.innerWidth;
      const nextHeight = window.innerHeight;
      const nextSmall = nextWidth <= 768;

      setPlatformInfo((prev) => {
        if (
          prev.isSmallScreen === nextSmall &&
          prev.screenWidth === nextWidth &&
          prev.screenHeight === nextHeight
        ) {
          return prev;
        }
        return {
          ...prev,
          isSmallScreen: nextSmall,
          screenWidth: nextWidth,
          screenHeight: nextHeight,
        };
      });
    };

    const debouncedHandleResize = createDebouncedResize(handleResize, 200);

    window.addEventListener('resize', debouncedHandleResize);
    return () => {
      window.removeEventListener('resize', debouncedHandleResize);
      debouncedHandleResize.cancel?.();
    };
  }, []);

  const contextValue = useMemo(() => platformInfo, [platformInfo]);

  return <PlatformContext value={contextValue}>{children}</PlatformContext>;
};

export const usePlatform = () => {
  const context = use(PlatformContext);
  if (!context) {
    throw new Error('usePlatform cannot be used outside of PlatformProvider');
  }
  return context;
};

export const useOptionalPlatform = () => use(PlatformContext);

export default PlatformProvider;
