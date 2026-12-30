"use client";

import { useLayoutEffect, useRef, ViewTransition, type ComponentProps, type CSSProperties, type ReactNode } from "react";

/**
 * Fades its content up once, when it is scrolled into view. The flag lives on
 * the element, not in a keyframe: Next keeps visited pages alive, and an
 * animation would play again on every Back. `index` staggers neighbours.
 */
export function Reveal({ as = "div", index = 0, style, ...props }: ComponentProps<"div"> & { as?: "div" | "li" | "section"; index?: number }) {
  const Tag = as as "div"; // the three share these props
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const element = ref.current!;
    if (element.dataset.reveal === "in") return;
    element.dataset.reveal = "wait";
    const observer = new IntersectionObserver(([entry]) => {
      // Already above the screen counts as seen (a restored scroll position).
      if (!entry.isIntersecting && entry.boundingClientRect.top > 0) return;
      element.dataset.reveal = "in";
      observer.disconnect();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <Tag ref={ref} style={{ ...style, "--i": index } as CSSProperties} {...props} />;
}

/**
 * A highlight behind the child marked `data-active="true"`, gliding when that
 * changes. Put it first in a `relative` box whose other children are `relative`.
 */
export function SlidingPill({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const pill = ref.current!;
    const box = pill.parentElement!;
    let frame = 0;
    const place = () => {
      const on = box.querySelector<HTMLElement>(':scope > [data-active="true"]');
      if (!on?.offsetWidth) {
        pill.style.opacity = "0";
        delete pill.dataset.ready;
        return;
      }
      Object.assign(pill.style, { opacity: "1", width: `${on.offsetWidth}px`, height: `${on.offsetHeight}px`, translate: `${on.offsetLeft}px ${on.offsetTop}px` });
      frame = requestAnimationFrame(() => (pill.dataset.ready = ""));
    };
    place();
    // Sizes change with the font, the language and the screen.
    const observer = new ResizeObserver(place);
    for (const element of [box, ...box.children]) if (element !== pill) observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  });
  return <span ref={ref} aria-hidden="true" className={`pill ${className}`} />;
}

/** Crossfades one page into the next. Other updates (filters, data) do not animate. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition default="none" enter="page" exit="page">
      {children}
    </ViewTransition>
  );
}
