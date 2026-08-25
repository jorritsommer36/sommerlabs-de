"use client";

/**
 * Schlanke Fensterung für lange Listen (F-05, Budget: 60 fps bei 900
 * Einträgen). Bewusst ohne zusätzliche Bibliothek: alle Zeilen sind gleich
 * hoch, damit reicht ein Offset und ein Ausschnitt.
 */
import { useEffect, useRef, useState, type ReactNode } from "react";

export interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  renderItem: (item: T, index: number) => ReactNode;
  keyOf: (item: T, index: number) => string;
  /** Zusätzliche Zeilen ober- und unterhalb des Sichtbereichs. */
  overscan?: number;
  className?: string;
  /** Ab dieser Länge wird gefenstert; darunter kostet es mehr, als es bringt. */
  threshold?: number;
}

export function VirtualList<T>({
  items,
  itemHeight,
  renderItem,
  keyOf,
  overscan = 6,
  className,
  threshold = 40,
}: VirtualListProps<T>) {
  const [range, setRange] = useState({ start: 0, end: Math.min(items.length, 40) });
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (items.length <= threshold) {
      setRange({ start: 0, end: items.length });
      return;
    }
    const node = ref.current;
    if (!node) return;

    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = node.getBoundingClientRect();
        const viewportTop = Math.max(0, -rect.top);
        const visible = Math.ceil(window.innerHeight / itemHeight);
        const start = Math.max(0, Math.floor(viewportTop / itemHeight) - overscan);
        const end = Math.min(items.length, start + visible + overscan * 2);
        setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items.length, itemHeight, overscan, threshold]);

  const windowed = items.length <= threshold;
  const start = windowed ? 0 : range.start;
  const end = windowed ? items.length : range.end;
  const slice = items.slice(start, end);

  return (
    <div ref={ref} className={className} style={{ position: "relative" }}>
      {!windowed ? <div style={{ height: start * itemHeight }} aria-hidden /> : null}
      {slice.map((item, i) => (
        <div key={keyOf(item, start + i)} style={{ height: itemHeight }}>
          {renderItem(item, start + i)}
        </div>
      ))}
      {!windowed ? <div style={{ height: (items.length - end) * itemHeight }} aria-hidden /> : null}
    </div>
  );
}
