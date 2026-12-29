"use client";

import { Lottie } from "lottie-react";
import { useEffect, useState } from "react";

const loaders = {
  nearby: () => import("@/lib/animations/onboard_nearby.json"),
  bids: () => import("@/lib/animations/onboard_bids.json"),
  escrow: () => import("@/lib/animations/onboard_escrow.json"),
  success: () => import("@/lib/animations/success.json"),
  otp: () => import("@/lib/animations/otp.json"),
  face: () => import("@/lib/animations/face_scan.json"),
  confetti: () => import("@/lib/animations/confetti.json"),
};

export function Animation({ name, className = "h-36 w-36", loop = true }: { name: keyof typeof loaders; className?: string; loop?: boolean }) {
  const [data, setData] = useState<object | null>(null);
  useEffect(() => {
    let live = true;
    void loaders[name]().then((m) => live && setData(m.default));
    return () => void (live = false);
  }, [name]);
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // With reduced motion a clip rests three quarters in: some are blank on their first frame.
  const rest = still && data ? Math.round((data as { op: number }).op * 0.75) : null;
  return (
    <div className={`mx-auto ${className}`} aria-hidden="true">
      {data && <Lottie src={data as never} autoplay={!still} loop={loop && !still} segment={rest === null ? undefined : [rest, rest + 1]} />}
    </div>
  );
}
