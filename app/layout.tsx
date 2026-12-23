import type { Metadata } from "next";
import type { ReactNode } from "react";
import { AppProvider } from "@/components/app-provider";
import "./globals.css";

export const metadata: Metadata = {
  title: "HelperBhai · Help made simple",
  description: "Find trusted local helpers, post a task, and make everyday work easier with HelperBhai.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="bn" data-theme="light"><body><AppProvider>{children}</AppProvider></body></html>;
}
