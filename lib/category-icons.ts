const MAX_PNG_SIZE = 262_144;
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

export type CategoryPngErrorCode = "type" | "invalid" | "too_large";

export class CategoryPngError extends Error {
  constructor(public readonly code: CategoryPngErrorCode) {
    super(`category_png_${code}`);
  }
}

/** Accepts a small PNG and checks its file signature before storage upload. */
export async function validateCategoryPng(file: File): Promise<void> {
  if ((file.type !== "image/png" && file.type !== "") || !file.name.toLowerCase().endsWith(".png")) {
    throw new CategoryPngError("type");
  }
  if (file.size > MAX_PNG_SIZE) throw new CategoryPngError("too_large");
  const signature = new Uint8Array(await file.slice(0, PNG_SIGNATURE.length).arrayBuffer());
  if (signature.length !== PNG_SIGNATURE.length || PNG_SIGNATURE.some((byte, index) => byte !== signature[index])) {
    throw new CategoryPngError("invalid");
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
