"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Thin ember lines from the hero side cards to the cards on the artwork. The ends live in
 * different containers and move with the viewport, so the curves are measured from the
 * rendered elements (marked with data-anchor) rather than hard-coded.
 */

type Point = [x: number, y: number];

type Link = {
  from: string;
  to: string;
  /** Start and end as fractions of each element's box. Both ends sit slightly inside the
   *  cards, which paint over the line, so it looks attached to their edges. */
  fromAt: Point;
  toAt: Point;
};

const LINKS: Link[] = [
  // "Upload. Extract. Learn." down to the photo thumbnail on the left of the pile
  { from: "upload", to: "thumb", fromAt: [0.42, 0.9], toAt: [0.1, 0.5] },
  // "Create your own reels." down to the "Examples" card
  { from: "reels", to: "examples", fromAt: [0.42, 0.9], toAt: [0.92, 0.55] },
];

const fmt = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** How long to keep re-measuring after something that can move the cards. */
const SETTLE_MS = 1200;

export function HeroConnectors() {
  const svgRef = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<string[]>([]);

  useEffect(() => {
    const svg = svgRef.current;
    const root = svg?.parentElement;
    if (!svg || !root) return;

    const find = (name: string) => root.querySelector<HTMLElement>(`[data-anchor="${name}"]`);
    let last = "";

    function measure() {
      const origin = svg!.getBoundingClientRect();
      const at = (el: HTMLElement, [fx, fy]: Point): Point => {
        const r = el.getBoundingClientRect();
        return [r.left - origin.left + r.width * fx, r.top - origin.top + r.height * fy];
      };

      const next: string[] = [];
      for (const link of LINKS) {
        const a = find(link.from);
        const b = find(link.to);
        // Hidden below lg (display: none gives an empty box).
        if (!a?.offsetWidth || !b?.offsetWidth) continue;
        const [sx, sy] = at(a, link.fromAt);
        const [ex, ey] = at(b, link.toAt);
        // A quarter-ellipse arc: leaves the card heading down, enters the target sideways.
        const c1: Point = [sx, sy + (ey - sy) * 0.55];
        const c2: Point = [sx + (ex - sx) * 0.45, ey];
        next.push(
          `M${fmt([sx, sy])} C${fmt(c1)}, ${fmt(c2)}, ${fmt([ex, ey])}`
        );
      }
      const key = next.join("|");
      if (key !== last) {
        last = key;
        setPaths(next);
      }
    }

    // Fonts, the artwork and late CSS can move the cards without resizing anything we
    // observe, so after any such event keep measuring each frame until things settle.
    let frame = 0;
    let until = 0;
    function settle() {
      until = performance.now() + SETTLE_MS;
      if (frame) return;
      const tick = () => {
        measure();
        frame = performance.now() < until ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    }

    measure();
    settle();
    const observer = new ResizeObserver(settle);
    observer.observe(root);
    for (const link of LINKS) {
      for (const name of [link.from, link.to]) {
        const el = find(name);
        if (el) observer.observe(el);
      }
    }
    const images = Array.from(root.querySelectorAll("img"));
    images.forEach((img) => img.addEventListener("load", settle));
    document.fonts?.addEventListener("loadingdone", settle);
    window.addEventListener("resize", settle);
    window.addEventListener("load", settle);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      images.forEach((img) => img.removeEventListener("load", settle));
      document.fonts?.removeEventListener("loadingdone", settle);
      window.removeEventListener("resize", settle);
      window.removeEventListener("load", settle);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      aria-hidden
      className="pointer-events-none absolute inset-0 hidden h-full w-full overflow-visible lg:block"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#d4672f" strokeOpacity="0.6" strokeWidth="1.25" />
      ))}
    </svg>
  );
}
