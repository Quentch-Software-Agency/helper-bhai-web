"use client";

import { Lottie } from "lottie-react";
import nearby from "@/lib/animations/onboard_nearby.json";
import bids from "@/lib/animations/onboard_bids.json";
import escrow from "@/lib/animations/onboard_escrow.json";
import wallet from "@/lib/animations/wallet.json";
import emptyBox from "@/lib/animations/empty_box.json";

const animations = { nearby, bids, escrow, wallet, emptyBox };

export function LottieIllustration({ name, className = "", loop = true }: { name: keyof typeof animations; className?: string; loop?: boolean }) {
  return <Lottie src={animations[name]} autoplay loop={loop} className={className} aria-hidden="true" />;
}

