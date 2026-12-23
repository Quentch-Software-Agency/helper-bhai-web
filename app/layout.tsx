import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Hind_Siliguri } from "next/font/google";
import { AppProvider } from "@/components/app-provider";
import "./globals.css";

const bengaliFont = Hind_Siliguri({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["bengali"],
  display: "swap",
  variable: "--font-bengali",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "HelperBhai · Help made simple",
  description: "Find trusted local helpers, post a task, and make everyday work easier with HelperBhai.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="bn" data-theme="light" className={bengaliFont.variable}><body><AppProvider>{children}</AppProvider></body></html>;
}
