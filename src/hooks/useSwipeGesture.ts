import { useEffect } from 'react';

interface SwipeGestureOptions {
  onSwipeRight: () => void;
  onSwipeLeft: () => void;
  threshold?: number;
}

/**
 * Horizontal swipe detection on `document.body`.
 *
 * Listeners are native and passive so the browser never blocks scrolling on
 * them. A pointercancel/touchcancel (browser claiming the gesture for
 * scrolling) only cancels its own event family — touch events keep flowing
 * after a pointercancel, and dropping them would lose the swipe.
 */
export const useSwipeGesture = ({
  onSwipeRight,
  onSwipeLeft,
  threshold = 100,
}: SwipeGestureOptions) => {
  useEffect(() => {
    const body = document.body;
    let pointerActive = false;
    let touchActive = false;
    let startX = 0;
    let startY = 0;
    let endX = 0;
    let endY = 0;
    let lastMove = 0;

    const trackMove = (clientX: number, clientY: number) => {
      const now = performance.now();
      if (now - lastMove < 16) return;
      lastMove = now;
      endX = clientX;
      endY = clientY;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerActive = true;
      startX = e.clientX ?? 0;
      startY = e.clientY ?? 0;
      endX = 0;
      endY = 0;
    };

    const onTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (!touch) return;
      touchActive = true;
      startX = touch.clientX;
      startY = touch.clientY;
      endX = 0;
      endY = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive) return;
      trackMove(e.clientX ?? 0, e.clientY ?? 0);
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!touchActive) return;
      const touch = e.touches[0];
      if (!touch) return;
      trackMove(touch.clientX, touch.clientY);
    };

    const onGestureEnd = () => {
      pointerActive = false;
      touchActive = false;
      if (startX === 0 || endX === 0) return;

      const dx = endX - startX;
      const dy = endY - startY;

      // Require predominantly horizontal motion so vertical scrolling does not
      // trigger sidebar swipes.
      if (Math.abs(dx) > threshold && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx > 0) onSwipeRight();
        else onSwipeLeft();
      }

      startX = 0;
      startY = 0;
      endX = 0;
      endY = 0;
    };

    const onPointerCancel = () => {
      pointerActive = false;
    };

    const onTouchCancel = () => {
      touchActive = false;
    };

    body.addEventListener('pointerdown', onPointerDown, { passive: true });
    body.addEventListener('touchstart', onTouchStart, { passive: true });
    body.addEventListener('pointermove', onPointerMove, { passive: true });
    body.addEventListener('touchmove', onTouchMove, { passive: true });
    body.addEventListener('pointerup', onGestureEnd, { passive: true });
    body.addEventListener('touchend', onGestureEnd, { passive: true });
    body.addEventListener('pointercancel', onPointerCancel, { passive: true });
    body.addEventListener('touchcancel', onTouchCancel, { passive: true });

    return () => {
      body.removeEventListener('pointerdown', onPointerDown);
      body.removeEventListener('touchstart', onTouchStart);
      body.removeEventListener('pointermove', onPointerMove);
      body.removeEventListener('touchmove', onTouchMove);
      body.removeEventListener('pointerup', onGestureEnd);
      body.removeEventListener('touchend', onGestureEnd);
      body.removeEventListener('pointercancel', onPointerCancel);
      body.removeEventListener('touchcancel', onTouchCancel);
    };
  }, [onSwipeRight, onSwipeLeft, threshold]);
};

export default useSwipeGesture;
