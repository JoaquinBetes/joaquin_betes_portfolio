/**
 * Drag-to-dismiss for a <dialog> presented as a bottom sheet on phones.
 *
 * The sheet follows the finger 1:1 once the drag crosses a small slop (the slop itself is
 * not added, so nothing jumps), resists upward drags with a rubber band, and on release
 * projects the flick's momentum to decide between settling back and dismissing. Every
 * settle is a CSS transition that starts from the on-screen value, and a new grab freezes
 * the sheet where it is, so it can be caught mid-flight in either direction.
 */
export interface SheetDragOptions {
  /** The element that moves (the dialog). */
  sheet: HTMLElement;
  /** Where the drag starts: the sheet's header. Controls inside it keep their clicks. */
  handle: HTMLElement;
  /** Whether the sheet presentation is active (checked at each grab). */
  enabled: () => boolean;
  /** Called as the sheet leaves; `ms` is how long its slide out takes. */
  onDismiss: (ms: number) => void;
}

const SLOP = 6;
/** Apple's scroll deceleration: how far a released flick would carry on its own. */
const DECELERATION = 0.998;
/** Initial slope of the settle curve below, used to hand the release velocity to the transition. */
const EASE = 'cubic-bezier(0.32, 0.72, 0, 1)';
const EASE_SLOPE = 0.72 / 0.32;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const rubberband = (over: number, dim: number, c = 0.55) => (over * dim * c) / (dim + c * Math.abs(over));

export function attachSheetDrag(opts: SheetDragOptions): () => void {
  const { sheet, handle } = opts;
  let pointerId: number | null = null;
  let dragging = false;
  let originY = 0;
  let base = 0;
  let offset = 0;
  let settleToken = 0;
  let samples: { t: number; y: number }[] = [];

  const onScreenOffset = (): number => {
    const t = getComputedStyle(sheet).transform;
    return t && t !== 'none' ? new DOMMatrixReadOnly(t).m42 : 0;
  };
  const place = (y: number): void => {
    offset = y;
    sheet.style.transform = `translate3d(0, ${y}px, 0)`;
  };
  const startTracking = (y: number, id: number): void => {
    dragging = true;
    originY = y;
    // Capture keeps the drag alive when the finger leaves the bar; a pointer that has already
    // gone (or a synthetic one) cannot be captured, and the drag still works without it
    try {
      handle.setPointerCapture(id);
    } catch {
      /* not capturable */
    }
    sheet.classList.add('is-dragging');
  };

  const down = (e: PointerEvent): void => {
    if (!opts.enabled() || e.button !== 0 || pointerId !== null) return;
    if ((e.target as Element).closest('button, a, input, textarea, select')) return;
    pointerId = e.pointerId;
    dragging = false;
    samples = [{ t: e.timeStamp, y: e.clientY }];
    // Catch a settle in flight: freeze the sheet where it is on screen and carry on from there
    settleToken++;
    const live = onScreenOffset();
    // An entrance still running would override the inline transform: hand its frame over
    for (const a of sheet.getAnimations()) a.cancel();
    sheet.style.transition = 'none';
    base = live;
    if (live !== 0) {
      place(live);
      startTracking(e.clientY, e.pointerId);
    } else {
      originY = e.clientY;
    }
  };

  const move = (e: PointerEvent): void => {
    if (e.pointerId !== pointerId) return;
    if (!dragging) {
      if (Math.abs(e.clientY - originY) < SLOP) return;
      startTracking(e.clientY, e.pointerId);
    }
    samples.push({ t: e.timeStamp, y: e.clientY });
    if (samples.length > 8) samples.shift();
    const raw = base + (e.clientY - originY);
    // Upward, the sheet is already as tall as it gets: it gives a little, then holds
    place(raw >= 0 ? raw : -rubberband(-raw, sheet.offsetHeight * 0.15));
  };

  const settle = (target: number, ms: number, done: () => void): void => {
    const token = ++settleToken;
    sheet.style.transition = `transform ${Math.round(ms)}ms ${EASE}`;
    place(target);
    const finish = () => {
      sheet.removeEventListener('transitionend', onEnd);
      clearTimeout(fallback);
      if (token === settleToken) done();
    };
    const onEnd = (ev: TransitionEvent) => {
      if (ev.target === sheet && ev.propertyName === 'transform') finish();
    };
    const fallback = setTimeout(finish, ms + 80);
    sheet.addEventListener('transitionend', onEnd);
  };

  const up = (e: PointerEvent): void => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    sheet.classList.remove('is-dragging');
    if (!dragging) {
      sheet.style.transition = '';
      return;
    }
    dragging = false;
    const recent = samples.filter((s) => e.timeStamp - s.t <= 100);
    const first = recent[0] ?? samples[0];
    const last = samples[samples.length - 1];
    const velocity = e.type === 'pointercancel' ? 0 : (last.y - first.y) / Math.max(1, last.t - first.t); // px/ms
    const height = sheet.offsetHeight;
    // Snap to whichever rest point is nearer where the flick would come to rest
    const projected = offset + (velocity * DECELERATION) / (1 - DECELERATION);

    if (projected > height / 2) {
      const distance = height + 8 - offset;
      const ms = clamp((EASE_SLOPE * distance) / Math.max(velocity, 0.5), 180, 420);
      opts.onDismiss(ms);
      settle(height + 8, ms, () => undefined);
    } else {
      const ms = velocity < 0 ? clamp((EASE_SLOPE * Math.abs(offset)) / -velocity, 200, 420) : 380;
      settle(0, ms, () => {
        sheet.style.transition = '';
        sheet.style.transform = '';
      });
    }
  };

  handle.addEventListener('pointerdown', down);
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', up);
  handle.addEventListener('pointercancel', up);
  return () => {
    handle.removeEventListener('pointerdown', down);
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', up);
    handle.removeEventListener('pointercancel', up);
  };
}

/** Clears what a drag left on the sheet, so the next presentation starts from its own keyframes. */
export function resetSheet(sheet: HTMLElement): void {
  sheet.style.transition = '';
  sheet.style.transform = '';
  sheet.classList.remove('is-dragging');
}
