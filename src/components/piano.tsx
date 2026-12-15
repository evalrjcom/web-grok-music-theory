import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

const BLACK = new Set([1, 3, 6, 8, 10]);
const WHITE_W = 42;
const BLACK_W = 26;

function isBlack(midi: number) {
  return BLACK.has(((midi % 12) + 12) % 12);
}

const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];

function pressKey(midi: number, onKey: (midi: number) => void) {
  return (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragged = false;
    const move = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 10) dragged = true;
    };
    const end = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      // preventDefault on pointerdown blocked horizontal scroll, so low notes
      // on a phone could not be reached. A drag is a scroll; a tap is a note.
      // pointercancel means the browser took the gesture — don't also play.
      if (ev.type !== "pointercancel" && !dragged) onKey(midi);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };
}

export function Piano({
  from,
  to,
  onKey,
  active = [],
  wrong,
}: {
  from: number;
  to: number;
  onKey: (midi: number) => void;
  active?: number[];
  wrong?: number | null;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const whites: number[] = [];
  const blacks: { midi: number; index: number }[] = [];
  let whiteCount = 0;
  for (let m = from; m <= to; m++) {
    if (isBlack(m)) blacks.push({ midi: m, index: whiteCount });
    else {
      whites.push(m);
      whiteCount += 1;
    }
  }

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const anchor = Math.round((from + to) / 2);
    const whitesBefore = Array.from({ length: Math.max(0, anchor - from) }, (_, i) => from + i).filter((m) => !isBlack(m)).length;
    el.scrollLeft = Math.max(0, whitesBefore * WHITE_W - el.clientWidth * 0.35);
  }, [from, to]);

  return (
    <div ref={scroller} className="w-full overflow-x-auto rounded-2xl border border-line bg-surface">
      <div className="relative h-44" style={{ width: whiteCount * WHITE_W }}>
        {whites.map((midi, i) => {
          const on = active.includes(midi);
          const bad = wrong === midi;
          const pc = ((midi % 12) + 12) % 12;
          return (
            <button
              key={midi}
              type="button"
              aria-label={NAMES[pc] + Math.floor(midi / 12 - 1)}
              onPointerDown={pressKey(midi, onKey)}
              className={cn(
                "absolute top-0 flex h-44 origin-bottom items-end justify-center border-r border-line pb-2 text-xs text-ink transition-[background-color,transform] duration-100 ease-out",
                on ? "scale-y-[0.96] bg-sage" : bad ? "miss-nudge bg-clay" : "bg-paper",
              )}
              style={{ left: i * WHITE_W, width: WHITE_W }}
            >
              {pc === 0 ? <span className="tabular-nums">{NAMES[pc]}{Math.floor(midi / 12) - 1}</span> : null}
            </button>
          );
        })}
        {blacks.map(({ midi, index }) => {
          const on = active.includes(midi);
          const bad = wrong === midi;
          const pc = ((midi % 12) + 12) % 12;
          return (
            <button
              key={midi}
              type="button"
              aria-label={NAMES[pc] + Math.floor(midi / 12 - 1)}
              onPointerDown={pressKey(midi, onKey)}
              className={cn(
                "absolute top-0 z-10 h-28 origin-top rounded-b-md transition-[background-color,transform] duration-100 ease-out",
                on ? "scale-y-[0.96] bg-sage" : bad ? "miss-nudge bg-clay" : "bg-ink",
              )}
              style={{ left: index * WHITE_W - BLACK_W / 2, width: BLACK_W }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function rangeAround(midis: number[], pad = 3): { from: number; to: number } {
  const lo = midis.length ? Math.min(...midis) - pad : 60;
  const hi = midis.length ? Math.max(...midis) + pad : 72;
  let from = Math.max(48, Math.min(lo, 60));
  let to = Math.min(84, Math.max(hi, from + 12));
  while (isBlack(from) && from > 36) from -= 1;
  while (isBlack(to) && to < 96) to += 1;
  if (to <= from) to = Math.min(96, from + 12);
  while (isBlack(to) && to < 96) to += 1;
  return { from, to };
}
