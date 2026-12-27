import type { Place } from "@/lib/api/types";

export type Point = { lat: number; lng: number };
export type Position = Point & { accuracy: number };

/** Straight-line distance in kilometres. */
export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The closest listed district centre or area, to name a position. */
export function nearestPlace(places: Place[], point: Point) {
  return places.reduce<{ place: Place; km: number } | null>((best, place) => {
    const km = distanceKm(point, place);
    return best && best.km <= km ? best : { place, km };
  }, null);
}

/** "granted", "denied" or "prompt"; "prompt" where the browser cannot say. */
export async function locationPermission(): Promise<PermissionState> {
  try {
    return (await navigator.permissions.query({ name: "geolocation" })).state;
  } catch {
    return "prompt";
  }
}

/** Asks the browser for the position; this may show its permission prompt. */
export const currentPosition = () =>
  new Promise<Position>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("unavailable"));
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      reject,
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  });
