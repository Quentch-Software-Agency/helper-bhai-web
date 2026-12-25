const MAX_SVG_LENGTH = 12000;
const PAINT_PROPERTIES = new Set([
  "fill", "stroke", "fill-rule", "clip-rule", "stroke-width", "stroke-linecap", "stroke-linejoin",
  "stroke-miterlimit", "stroke-dasharray", "stroke-dashoffset", "opacity", "fill-opacity", "stroke-opacity",
  "display", "visibility",
]);

export type CategorySvgErrorCode = "type" | "invalid" | "too_large";

export class CategorySvgError extends Error {
  constructor(public readonly code: CategorySvgErrorCode) {
    super(`category_svg_${code}`);
  }
}

/** Reads a selected SVG, removes active/external content, and normalizes it to currentColor. */
export async function readCategorySvg(file: File): Promise<string> {
  if (file.type !== "image/svg+xml" && !file.name.toLowerCase().endsWith(".svg")) {
    throw new CategorySvgError("type");
  }
  return normalizeCategorySvg(await file.text());
}

export function normalizeCategorySvg(source: string): string {
  if (source.length > MAX_SVG_LENGTH) throw new CategorySvgError("too_large");
  if (typeof DOMParser === "undefined" || typeof XMLSerializer === "undefined") throw new CategorySvgError("invalid");

  const document = new DOMParser().parseFromString(source, "image/svg+xml");
  if (document.querySelector("parsererror") || document.documentElement.tagName.toLowerCase() !== "svg") {
    throw new CategorySvgError("invalid");
  }

  const root = document.documentElement;
  applySvgPaintStyles(root);
  for (const style of Array.from(root.querySelectorAll("style"))) style.remove();
  removeFullCanvasBackgrounds(root);
  const nodes = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const node of nodes) {
    const tag = node.tagName.toLowerCase();
    if (["script", "foreignobject", "iframe", "object", "embed", "link"].includes(tag)) {
      throw new CategorySvgError("invalid");
    }
    for (const attribute of Array.from(node.attributes)) {
      const name = attribute.name.toLowerCase();
      if (name.startsWith("on") || name === "href" || name === "xlink:href" || name === "src") {
        throw new CategorySvgError("invalid");
      }
      if (name === "style" || name === "color" || name === "class") {
        node.removeAttribute(attribute.name);
      } else if (name === "fill" || name === "stroke") {
        const value = attribute.value.trim().toLowerCase();
        node.setAttribute(attribute.name, value === "none" || value === "transparent" ? "none" : "currentColor");
      }
    }
  }
  root.setAttribute("fill", "currentColor");

  const svg = new XMLSerializer().serializeToString(root);
  if (svg.length > MAX_SVG_LENGTH) throw new CategorySvgError("too_large");
  return svg;
}

function applySvgPaintStyles(root: Element) {
  const rules: { selector: string; declarations: string }[] = [];
  for (const style of Array.from(root.querySelectorAll("style"))) {
    for (const match of style.textContent?.matchAll(/([^{}]+)\{([^{}]*)\}/g) ?? []) {
      const declarations = match[2].trim();
      if (!declarations || /@import|url\s*\(/i.test(declarations)) continue;
      for (const selector of match[1].split(",").map((part) => part.trim())) {
        if (/^(?:\*|[a-z][\w-]*|[.#][\w-]+|[a-z][\w-]*[.#][\w-]+)$/i.test(selector)) rules.push({ selector, declarations });
      }
    }
  }

  const apply = (node: Element, declarations: string) => {
    for (const declaration of declarations.split(";")) {
      const colon = declaration.indexOf(":");
      if (colon < 1) continue;
      const property = declaration.slice(0, colon).trim().toLowerCase();
      const value = declaration.slice(colon + 1).trim();
      if (PAINT_PROPERTIES.has(property) && value && !/url\s*\(|javascript:/i.test(value)) {
        node.setAttribute(property, value);
      }
    }
  };

  for (const { selector, declarations } of rules) {
    try {
      if (root.matches(selector)) apply(root, declarations);
      for (const node of Array.from(root.querySelectorAll(selector))) apply(node, declarations);
    } catch {
      // Ignore unsupported CSS selectors from the uploaded file.
    }
  }
  for (const node of [root, ...Array.from(root.querySelectorAll("*"))]) {
    const inline = node.getAttribute("style");
    if (inline) apply(node, inline);
  }
}

function removeFullCanvasBackgrounds(root: Element) {
  const viewBox = (root.getAttribute("viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  const [viewX, viewY, viewWidth, viewHeight] = viewBox.length === 4 ? viewBox : [0, 0, Number(root.getAttribute("width")), Number(root.getAttribute("height"))];
  if (![viewX, viewY, viewWidth, viewHeight].every(Number.isFinite) || viewWidth <= 0 || viewHeight <= 0) return;

  const same = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const number = (value: string | null, fallback: number) => value === null ? fallback : Number.parseFloat(value);
  for (const element of Array.from(root.querySelectorAll("rect,path"))) {
    if (hasNoVisibleFill(element, root)) continue;
    if (element.tagName.toLowerCase() === "rect") {
      const x = number(element.getAttribute("x"), 0);
      const y = number(element.getAttribute("y"), 0);
      const width = number(element.getAttribute("width"), 0);
      const height = number(element.getAttribute("height"), 0);
      const fullWidth = element.getAttribute("width")?.trim() === "100%" || same(width, viewWidth);
      const fullHeight = element.getAttribute("height")?.trim() === "100%" || same(height, viewHeight);
      if (same(x, viewX) && same(y, viewY) && fullWidth && fullHeight) element.remove();
      continue;
    }

    // Common exported background paths: M0 0h24v24H0z and M0 0h24v24h-24z.
    const compact = (element.getAttribute("d") ?? "").replace(/[\s,]/g, "").toLowerCase();
    if (same(viewX, 0) && same(viewY, 0)) {
      const width = String(viewWidth);
      const height = String(viewHeight);
      const rectanglePaths = [
        `m00h${width}v${height}h0z`,
        `m00h${width}v${height}h-${width}z`,
        `m00v${height}h${width}v0z`,
        `m00v${height}h${width}v-${height}z`,
        `m00l${width}0l0${height}l-${width}0z`,
      ];
      if (rectanglePaths.includes(compact)) element.remove();
    }
  }
}

function hasNoVisibleFill(element: Element, root: Element) {
  let node: Element | null = element;
  while (node) {
    const fill = node.getAttribute("fill")?.trim().toLowerCase();
    const opacity = Number(node.getAttribute("fill-opacity") ?? "1") * Number(node.getAttribute("opacity") ?? "1");
    if (fill === "none" || fill === "transparent" || opacity === 0) return true;
    if (node === root) break;
    node = node.parentElement;
  }
  return false;
}

/** Revalidates and removes canvas backgrounds from existing stored SVGs at render time. */
export function categorySvgForRender(source: string): string | null {
  try {
    return normalizeCategorySvg(source);
  } catch {
    return null;
  }
}

export function categoryIdFromName(name: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const normalized = name.trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const base = normalized
    .replace(/&/g, " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "category";
  const safeBase = base.length >= 2 ? base : "category";
  let candidate = safeBase;
  let suffix = 2;
  while (used.has(candidate)) {
    const ending = `_${suffix++}`;
    candidate = `${safeBase.slice(0, 40 - ending.length)}${ending}`;
  }
  return candidate;
}
