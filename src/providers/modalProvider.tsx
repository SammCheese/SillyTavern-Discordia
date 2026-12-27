import {
  useCallback,
  createContext,
  useState,
  useRef,
  Suspense,
  useEffect,
  type ReactNode,
  use,
  useMemo,
} from 'react';
import { createPortal } from 'react-dom';
import ErrorBoundary from '../components/common/ErrorBoundary/ErrorBoundary';
import { useBackHandler } from '../hooks/useBackHandler';
import { setDiscordiaModalController } from '../apis/extensionAPI';

export const ModalContext = createContext<{
  openModal: (modal: ReactNode) => number;
  closeModal: (id?: number) => void;
  closeAll: () => void;
}>({
  openModal: () => 0,
  closeModal: () => {},
  closeAll: () => {},
});

interface ModalShellProps {
  children: ReactNode;
  isVisible: boolean;
  isTop: boolean;
  zIndex: number;
  modalId: number;
  onClose: (id?: number) => void;
}

const ModalShell = ({
  children,
  isVisible,
  isTop,
  zIndex,
  modalId,
  onClose,
}: ModalShellProps) => {
  const handleBack = useCallback(() => {
    onClose(modalId);
  }, [onClose, modalId]);

  const isTopHandler = useBackHandler(isVisible, handleBack, 200);

  useEffect(() => {
    if (!isVisible || !isTop) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTopHandler()) {
        e.preventDefault();
        onClose(modalId);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, isTop, isTopHandler, onClose, modalId]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (isTop && e.target === e.currentTarget) {
        onClose(modalId);
      }
    },
    [isTop, onClose, modalId],
  );

  return (
    <div
      onClick={handleClick}
      className={`
        fixed w-dvw h-dvh inset-0 z-60 flex items-center justify-center p-4
        bg-black/60 backdrop-blur-[2px]
        transition-opacity duration-200 ease-out
        ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}
      `}
      style={{ zIndex }}
    >
      <div
        className={` w-full max-w-lg h-full max-h-[85vh] relative
          transition-[transform,opacity] duration-200 ease-out transform
          ${
            isVisible
              ? 'scale-100 translate-y-0 opacity-100'
              : 'scale-95 translate-y-4 opacity-0'
          }
        `}
      >
        {children}
      </div>
    </div>
  );
};

export function ModalProvider({ children }: { children: ReactNode }) {
  const [stack, setStack] = useState<Array<{ id: number; node: ReactNode }>>(
    [],
  );
  const [visibleMap, setVisibleMap] = useState<Record<number, boolean>>({});
  const stackRef = useRef<Array<{ id: number; node: ReactNode }>>([]);
  const idRef = useRef(0);
  const timersRef = useRef<Set<number>>(new Set());

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const timerId = window.setTimeout(() => {
      timersRef.current.delete(timerId);
      fn();
    }, ms);
    timersRef.current.add(timerId);
    return timerId;
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const openModal = useCallback(
    (modal: ReactNode) => {
      const id = ++idRef.current;
      const prevTopId = stackRef.current[stackRef.current.length - 1]?.id;

      const nextStack = [...stackRef.current, { id, node: modal }];
      stackRef.current = nextStack;
      setStack(nextStack);

      if (prevTopId) {
        setVisibleMap((v) => ({ ...v, [prevTopId]: false }));
      }

      scheduleTimer(() => {
        setVisibleMap((v) => ({ ...v, [id]: true }));
      }, 10);
      return id;
    },
    [scheduleTimer],
  );

  const closeModal = useCallback(
    (id?: number) => {
      const current = stackRef.current;
      const targetId = id ?? current[current.length - 1]?.id;
      if (!targetId) return;

      setVisibleMap((v) => ({ ...v, [targetId]: false }));

      scheduleTimer(() => {
        const nextStack = stackRef.current.filter((m) => m.id !== targetId);
        const newTopId = nextStack[nextStack.length - 1]?.id;
        stackRef.current = nextStack;
        setStack(nextStack);

        setVisibleMap((v) => {
          const copy = { ...v };
          delete copy[targetId];
          if (newTopId) {
            copy[newTopId] = true;
          }
          return copy;
        });
      }, 200);
    },
    [scheduleTimer],
  );

  const closeAll = useCallback(() => {
    setVisibleMap({});
    scheduleTimer(() => {
      stackRef.current = [];
      setStack([]);
    }, 200);
  }, [scheduleTimer]);

  useEffect(() => {
    setDiscordiaModalController({
      open: openModal,
      close: closeModal,
      closeAll,
    });

    return () => {
      setDiscordiaModalController(null);
    };
  }, [openModal, closeModal, closeAll]);

  const container = document.getElementById('discordia-root') || document.body;

  const handleClose = useCallback(
    (id?: number) => {
      closeModal(id);
    },
    [closeModal],
  );

  const contextValue = useMemo(
    () => ({ openModal, closeModal, closeAll }),
    [openModal, closeModal, closeAll],
  );

  return (
    <ErrorBoundary>
      <ModalContext value={contextValue}>
        {stack.length > 0 &&
          createPortal(
            stack.map(({ id, node }, idx) => (
              <ModalShell
                modalId={id}
                key={id}
                isVisible={!!visibleMap[id]}
                isTop={idx === stack.length - 1}
                zIndex={4600 + idx}
                onClose={handleClose}
              >
                <Suspense
                  fallback={<div className="p-4 text-center">Loading...</div>}
                >
                  {node}
                </Suspense>
              </ModalShell>
            )),
            container,
          )}
        {children}
      </ModalContext>
    </ErrorBoundary>
  );
}

export const useModal = () => {
  const context = use(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
};

export default ModalProvider;
