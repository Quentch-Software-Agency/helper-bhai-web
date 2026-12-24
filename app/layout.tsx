import type { Metadata, Viewport } from "next";
import { Hind_Siliguri, Inter } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { Providers, Splash } from "@/components/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], display: "swap", variable: "--font-inter" });
const bengali = Hind_Siliguri({ weight: ["400", "500", "600", "700"], subsets: ["bengali"], display: "swap", variable: "--font-bengali", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "HelperBhai · Help made simple",
  description: "Find trusted local helpers, post a task, and make everyday work easier with HelperBhai.",
};
export const viewport: Viewport = { themeColor: "#101d32", viewportFit: "cover" };

// Applies the saved language and theme before the first paint.
const prefs = `try{var d=document.documentElement,l=localStorage.getItem("hb.lang"),t=localStorage.getItem("hb.theme");if(l==="en"||l==="bn")d.lang=l;d.dataset.theme=t||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="bn" data-theme="light" className={`${inter.variable} ${bengali.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prefs }} />
      </head>
      <body>
        <Suspense fallback={<Splash />}>
          <Providers>{children}</Providers>
        </Suspense>
      </body>
    </html>
  );
}
