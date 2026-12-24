import type { CSSProperties } from "react";

/** A Phosphor icon from public/icons, drawn in the current text colour. */
export function Icon({ name, className = "", label }: { name: string; className?: string; label?: string }) {
  return <span className={`icon ${className}`} style={{ "--icon": `url(/icons/${name}.svg)` } as CSSProperties} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })} />;
}
