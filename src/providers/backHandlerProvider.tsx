import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from 'react';

type BackCallback = () => void;

type BackHandlerEntry = {
  id: string;
  callback: BackCallback;
  timeout: number;
};

interface BackHandlerProviderType {
  register: (id: string, callback: BackCallback, timeout?: number) => void;
  unregister: (id: string) => void;
  isTop: (id: string) => boolean;
  bypassAndReload: () => void;
}

export const BackHandlerContext = createContext<BackHandlerProviderType>({
  register: () => {},
  unregister: () => {},
  isTop: () => true,
  bypassAndReload: () => {},
});

export const BackHandlerProvider = ({ children }: { children: ReactNode }) => {
  const stackRef = useRef<BackHandlerEntry[]>([]);
  const beforeUnloadAttachedRef = useRef(false);
  const resetTimerRef = useRef<number | null>(null);
  const ignorePopCountRef = useRef(0);
  const ignoreUnloadRef = useRef(false);

  const beforeUnloadHandler = useCallback((e: BeforeUnloadEvent) => {
    if (ignoreUnloadRef.current) {
      ignoreUnloadRef.current = false;
      return;
    }

    if (stackRef.current.length === 0) return;

    e.preventDefault();
  }, []);

  const bypassAndReload = useCallback(() => {
    ignoreUnloadRef.current = true;
    window.location.reload();
  }, []);

  const detachBeforeUnload = useCallback(() => {
    if (stackRef.current.length === 0 && beforeUnloadAttachedRef.current) {
      window.removeEventListener('beforeunload', beforeUnloadHandler);
      beforeUnloadAttachedRef.current = false;
    }
  }, [beforeUnloadHandler]);

  const register = useCallback(
    (id: string, callback: BackCallback, timeout: number = 80) => {
      if (stackRef.current.some((entry) => entry.id === id)) return;

      stackRef.current.push({ id, callback, timeout });
      window.history.pushState({ handlerId: id }, '', '');

      if (!beforeUnloadAttachedRef.current) {
        window.addEventListener('beforeunload', beforeUnloadHandler);
        beforeUnloadAttachedRef.current = true;
      }
    },
    [beforeUnloadHandler],
  );

  const unregister = useCallback(
    (id: string) => {
      const index = stackRef.current.findIndex((entry) => entry.id === id);
      if (index === -1) return;

      stackRef.current.splice(index, 1);
      detachBeforeUnload();

      // Rewind the synthetic history entry when closed via UI rather than Back,
      // so orphaned pushState entries don't accumulate.
      const state = window.history.state as { handlerId?: string } | null;
      if (state?.handlerId === id) {
        ignorePopCountRef.current += 1;
        window.history.back();
      }
    },
    [detachBeforeUnload],
  );

  const isTop = useCallback((id: string) => {
    const stack = stackRef.current;
    if (stack.length === 0) return true;
    return stack[stack.length - 1]?.id === id;
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      if (ignorePopCountRef.current > 0) {
        ignorePopCountRef.current -= 1;
        return;
      }

      if (stackRef.current.length === 0) return;

      // Remove the top entry immediately so rapid back presses walk the stack correctly.
      const entry = stackRef.current.pop();
      detachBeforeUnload();

      if (!entry) return;

      entry.callback();

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }

      resetTimerRef.current = window.setTimeout(() => {
        resetTimerRef.current = null;
      }, entry.timeout ?? 80);
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('beforeunload', beforeUnloadHandler);
      beforeUnloadAttachedRef.current = false;

      if (resetTimerRef.current) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, [beforeUnloadHandler, detachBeforeUnload]);

  const contextValue = useMemo(
    () => ({ register, unregister, isTop, bypassAndReload }),
    [register, unregister, isTop, bypassAndReload],
  );

  return (
    <BackHandlerContext value={contextValue}>{children}</BackHandlerContext>
  );
};

export default BackHandlerProvider;
