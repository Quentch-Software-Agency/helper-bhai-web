"use client";

import { Lottie } from "lottie-react";
import { useEffect, useState } from "react";

const loaders = {
  nearby: () => import("@/lib/animations/onboard_nearby.json"),
  bids: () => import("@/lib/animations/onboard_bids.json"),
  escrow: () => import("@/lib/animations/onboard_escrow.json"),
  wallet: () => import("@/lib/animations/wallet.json"),
  empty: () => import("@/lib/animations/empty_box.json"),
  searching: () => import("@/lib/animations/searching.json"),
  success: () => import("@/lib/animations/success.json"),
  offline: () => import("@/lib/animations/no_internet.json"),
  chat: () => import("@/lib/animations/chat.json"),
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
  return (
    <div className={`mx-auto ${className}`} aria-hidden="true">
      {data && <Lottie src={data as never} autoplay={!still} loop={loop && !still} />}
    </div>
  );
}
