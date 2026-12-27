import type { Place } from "@/lib/api/types";
import places from "./places.json";

export const demoPlaces: Place[] = (places as [string, string | null, number, number][]).map(([district, area, lat, lng], i) => ({ id: i + 1, district, area, lat, lng }));

/** The point everyone sees, as the database computes it: about 1 km, or 5 km for a hidden area. */
export function approxPoint(district: string, area: string | null, showArea: boolean, exact?: { lat: number | null; lng: number | null }) {
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
  const at = exact?.lat != null && exact.lng != null ? { lat: exact.lat, lng: exact.lng }
    : (showArea && area && demoPlaces.find((p) => same(p.district, district) && p.area && same(p.area, area))) ||
      demoPlaces.find((p) => same(p.district, district) && !p.area);
  const step = showArea ? 0.01 : 0.05;
  const snap = (v: number) => Math.round(Math.round(v / step) * step * 100) / 100;
  return { approx_lat: at ? snap(at.lat) : null, approx_lng: at ? snap(at.lng!) : null };
}
