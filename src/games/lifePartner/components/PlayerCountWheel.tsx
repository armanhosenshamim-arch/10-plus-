import {
  KeyboardEvent,
  PointerEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

interface PlayerCountWheelProps {
  min?: number;
  max?: number;
  value: number;
  onChange: (nextValue: number) => void;
  onTick?: () => void;
}

const ITEM_HEIGHT = 56;
const VISIBLE_COUNT = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_COUNT; // 280px
const SPACER_HEIGHT = ITEM_HEIGHT * 2; // 112px

export function PlayerCountWheel({
  min = 1,
  max = 10,
  value,
  onChange,
  onTick,
}: PlayerCountWheelProps) {
  const numbers = useMemo(
    () => Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max]
  );

  const clampedValue = Math.max(min, Math.min(max, Math.round(value)));
  const initialIndex = clampedValue - min;

  const scrollerRef = useRef<HTMLDivElement>(null);
  const [scrollOffset, setScrollOffset] = useState<number>(initialIndex);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    startScrollTop: number;
    moved: boolean;
  }>({
    active: false,
    pointerId: null,
    startY: 0,
    startScrollTop: 0,
    moved: false,
  });

  const lastReportedRef = useRef<number>(clampedValue);
  const scrollTimeoutRef = useRef<number | null>(null);
  const isSyncingRef = useRef<boolean>(false);

  // Sync scroll position on mount and when `value` changes externally
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const targetIdx = Math.max(0, Math.min(numbers.length - 1, clampedValue - min));
    const targetTop = targetIdx * ITEM_HEIGHT;
    if (Math.abs(el.scrollTop - targetTop) > 2 && !dragStateRef.current.active) {
      isSyncingRef.current = true;
      el.scrollTop = targetTop;
      setScrollOffset(targetIdx);
      lastReportedRef.current = clampedValue;
      window.setTimeout(() => {
        isSyncingRef.current = false;
      }, 60);
    }
  }, [clampedValue, min, numbers.length]);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current !== null) {
        window.clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  const snapToIndex = useCallback(
    (idx: number, smooth = true) => {
      const el = scrollerRef.current;
      const safeIdx = Math.max(0, Math.min(numbers.length - 1, idx));
      const targetTop = safeIdx * ITEM_HEIGHT;
      const nextVal = min + safeIdx;

      if (el) {
        el.scrollTo({
          top: targetTop,
          behavior: smooth ? 'smooth' : 'auto',
        });
      }
      if (nextVal !== lastReportedRef.current) {
        lastReportedRef.current = nextVal;
        onChange(nextVal);
        onTick?.();
      }
    },
    [min, numbers.length, onChange, onTick]
  );

  const handleScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;

    const rawOffset = el.scrollTop / ITEM_HEIGHT;
    const clampedOffset = Math.max(0, Math.min(numbers.length - 1, rawOffset));
    setScrollOffset(clampedOffset);

    const nearestIdx = Math.round(clampedOffset);
    const nearestVal = min + nearestIdx;

    if (!isSyncingRef.current && nearestVal !== lastReportedRef.current) {
      lastReportedRef.current = nearestVal;
      onChange(nearestVal);
      onTick?.();
    }

    if (scrollTimeoutRef.current !== null) {
      window.clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = window.setTimeout(() => {
      if (!dragStateRef.current.active && scrollerRef.current) {
        const settleIdx = Math.max(
          0,
          Math.min(numbers.length - 1, Math.round(scrollerRef.current.scrollTop / ITEM_HEIGHT))
        );
        const exactTop = settleIdx * ITEM_HEIGHT;
        if (Math.abs(scrollerRef.current.scrollTop - exactTop) > 1) {
          scrollerRef.current.scrollTo({ top: exactTop, behavior: 'smooth' });
        }
      }
    }, 110);
  };

  // Mouse pointer drag support for desktop browsers (touch uses native inertial scrolling cleanly)
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      startScrollTop: el.scrollTop,
      moved: false,
    };
    setIsDragging(true);
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture unsupported environments
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const el = scrollerRef.current;
    if (!el) return;

    const deltaY = e.clientY - drag.startY;
    if (Math.abs(deltaY) > 4) {
      drag.moved = true;
    }
    el.scrollTop = drag.startScrollTop - deltaY;
  };

  const endMouseDrag = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const el = scrollerRef.current;
    drag.active = false;
    drag.pointerId = null;
    setIsDragging(false);

    if (el) {
      try {
        if (el.hasPointerCapture(e.pointerId)) {
          el.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore
      }
      if (drag.moved) {
        const settleIdx = Math.round(el.scrollTop / ITEM_HEIGHT);
        snapToIndex(settleIdx, true);
      }
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      e.preventDefault();
      snapToIndex(Math.max(0, clampedValue - min - 1), true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      e.preventDefault();
      snapToIndex(Math.min(numbers.length - 1, clampedValue - min + 1), true);
    } else if (e.key === 'Home') {
      e.preventDefault();
      snapToIndex(0, true);
    } else if (e.key === 'End') {
      e.preventDefault();
      snapToIndex(numbers.length - 1, true);
    }
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[260px] select-none rounded-3xl bg-gradient-to-b from-slate-100/95 via-white to-slate-100/95 border-2 border-rose-200/80 shadow-[inset_0_10px_24px_rgba(15,23,42,0.08),inset_0_-10px_24px_rgba(15,23,42,0.08),0_18px_36px_-14px_rgba(225,29,72,0.22)] overflow-hidden"
      style={{ height: `${WHEEL_HEIGHT}px` }}
    >
      {/* Center Highlight Scale Band */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-3 z-10 rounded-2xl bg-gradient-to-r from-rose-500/12 via-pink-500/18 to-rose-500/12 border-y-2 border-rose-400/80 shadow-[0_0_24px_rgba(244,63,94,0.18)]"
        style={{
          top: `${SPACER_HEIGHT}px`,
          height: `${ITEM_HEIGHT}px`,
        }}
      >
        <div className="h-full flex items-center justify-between px-3">
          <span className="flex flex-col gap-1 opacity-75">
            <span className="w-2.5 h-0.5 rounded-full bg-rose-500" />
            <span className="w-4 h-0.5 rounded-full bg-rose-600" />
            <span className="w-2.5 h-0.5 rounded-full bg-rose-500" />
          </span>
          <span className="flex flex-col items-end gap-1 opacity-75">
            <span className="w-2.5 h-0.5 rounded-full bg-rose-500" />
            <span className="w-4 h-0.5 rounded-full bg-rose-600" />
            <span className="w-2.5 h-0.5 rounded-full bg-rose-500" />
          </span>
        </div>
      </div>

      {/* Top & Bottom 3D Drum Fade Curtains */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 bg-gradient-to-b from-slate-100 via-slate-100/75 to-transparent"
        style={{ height: `${ITEM_HEIGHT * 1.45}px` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-slate-100 via-slate-100/75 to-transparent"
        style={{ height: `${ITEM_HEIGHT * 1.45}px` }}
      />

      {/* Scrollable Number Cylinder */}
      <div
        ref={scrollerRef}
        role="listbox"
        tabIndex={0}
        aria-label="Number of players (1 to 10)"
        aria-activedescendant={`wheel-player-count-${clampedValue}`}
        onScroll={handleScroll}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endMouseDrag}
        onPointerCancel={endMouseDrag}
        onKeyDown={handleKeyDown}
        className={`relative z-30 h-full overflow-y-auto no-scrollbar focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab snap-y snap-mandatory'
        }`}
        style={{ touchAction: 'pan-y' }}
      >
        <div style={{ height: `${SPACER_HEIGHT}px` }} aria-hidden="true" />

        {numbers.map((num, idx) => {
          const distance = idx - scrollOffset;
          const absDist = Math.abs(distance);
          const isCenter = absDist < 0.45;
          const scale = Math.max(0.68, 1.2 - absDist * 0.22);
          const opacity = Math.max(0.18, 1 - absDist * 0.34);
          const rotateX = Math.max(-52, Math.min(52, distance * 24));

          return (
            <button
              key={num}
              id={`wheel-player-count-${num}`}
              type="button"
              role="option"
              aria-selected={num === clampedValue}
              tabIndex={-1}
              onClick={() => {
                if (!dragStateRef.current.moved) {
                  snapToIndex(idx, true);
                }
              }}
              className="w-full snap-center flex items-center justify-center focus:outline-none"
              style={{ height: `${ITEM_HEIGHT}px` }}
            >
              <span
                className={`tabular-nums inline-block transition-colors duration-100 ${
                  isCenter
                    ? 'text-4xl font-black text-rose-600 drop-shadow-[0_2px_8px_rgba(225,29,72,0.22)]'
                    : 'text-2xl font-bold text-slate-500'
                }`}
                style={{
                  opacity,
                  transform: `perspective(680px) rotateX(${rotateX.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
                }}
              >
                {num}
              </span>
            </button>
          );
        })}

        <div style={{ height: `${SPACER_HEIGHT}px` }} aria-hidden="true" />
      </div>
    </div>
  );
}
