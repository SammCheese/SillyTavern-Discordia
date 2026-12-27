import { useEffect } from 'react';

interface SwipeGestureOptions {
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
  threshold?: number;
}

const IGNORED_SWIPE_SELECTOR =
  'input, textarea, select, [contenteditable="true"], #open-page-container, [role="dialog"]';

const shouldIgnoreSwipeOrigin = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(IGNORED_SWIPE_SELECTOR));
};

/**
 * Horizontal touch swipe detection on `document.body`.
 *
 * Listeners are native and passive so the browser never blocks scrolling on
 * them. Swipes starting inside interactive controls, sliders, settings pages,
 * or dialogs are ignored so dragging a slider or scrolling a modal does not
 * slide the sidebar.
 */
export const useSwipeGesture = ({
  onSwipeRight,
  onSwipeLeft,
  threshold = 100,
}: SwipeGestureOptions) => {
  useEffect(() => {
    const body = document.body;
    let activeFamily: 'pointer' | 'touch' | null = null;
    let startX = 0;
    let startY = 0;
    let endX = 0;
    let endY = 0;
    let lastMove = 0;

    const reset = () => {
      activeFamily = null;
      startX = 0;
      startY = 0;
      endX = 0;
      endY = 0;
    };

    const trackMove = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - lastMove < 16) return;
      lastMove = now;
      endX = clientX;
      endY = clientY;
    };

    const onPointerDown = (e: PointerEvent) => {
      // Desktop mouse drags select text; only react to touch/pen swipes.
      if (e.pointerType === 'mouse' || activeFamily === 'touch') return;
      if (shouldIgnoreSwipeOrigin(e.target)) return;
      activeFamily = 'pointer';
      startX = e.clientX ?? 0;
      startY = e.clientY ?? 0;
      endX = 0;
      endY = 0;
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || shouldIgnoreSwipeOrigin(e.target)) return;
      const touch = e.touches[0];
      if (!touch) return;
      activeFamily = 'touch';
      startX = touch.clientX;
      startY = touch.clientY;
      endX = 0;
      endY = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeFamily !== 'pointer') return;
      trackMove(e.clientX ?? 0, e.clientY ?? 0);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (activeFamily !== 'touch') return;
      const touch = e.touches[0];
      if (!touch) return;
      trackMove(touch.clientX, touch.clientY);
    };

    const finishGesture = (family: 'pointer' | 'touch') => {
      if (activeFamily !== family) return;
      if (startX !== 0 && endX !== 0) {
        const dx = endX - startX;
        const dy = endY - startY;

        // Require predominantly horizontal motion so vertical scrolling does not
        // trigger sidebar swipes.
        if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.5) {
          if (dx > 0) onSwipeRight();
          else onSwipeLeft();
        }
      }
      reset();
    };

    const onPointerUp = () => finishGesture('pointer');
    const onTouchEnd = () => finishGesture('touch');
    const onPointerCancel = () => {
      if (activeFamily === 'pointer') reset();
    };
    const onTouchCancel = () => {
      if (activeFamily === 'touch') reset();
    };

    body.addEventListener('pointerdown', onPointerDown, { passive: true });
    body.addEventListener('touchstart', onTouchStart, { passive: true });
    body.addEventListener('pointermove', onPointerMove, { passive: true });
    body.addEventListener('touchmove', onTouchMove, { passive: true });
    body.addEventListener('pointerup', onPointerUp, { passive: true });
    body.addEventListener('touchend', onTouchEnd, { passive: true });
    body.addEventListener('pointercancel', onPointerCancel, { passive: true });
    body.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      body.removeEventListener('pointerdown', onPointerDown);
      body.removeEventListener('touchstart', onTouchStart);
      body.removeEventListener('pointermove', onPointerMove);
      body.removeEventListener('touchmove', onTouchMove);
      body.removeEventListener('pointerup', onPointerUp);
      body.removeEventListener('touchend', onTouchEnd);
      body.removeEventListener('pointercancel', onPointerCancel);
      body.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [onSwipeRight, onSwipeLeft, threshold]);
};

export default useSwipeGesture;
