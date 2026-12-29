import type { Metadata, Viewport } from "next";
import { Anek_Bangla, Hind_Siliguri } from "next/font/google";
import { Suspense, type ReactNode } from "react";
import { Providers, Splash } from "@/components/providers";
import "./globals.css";

// Anek for headings, amounts and buttons; Hind Siliguri for text. Both cover
// Bangla and Latin, so ৳ matches its digits. Anek's width axis is left out: it
// nearly triples the Bangla file. Body Bangla loads when a page first needs it.
const head = Anek_Bangla({ subsets: ["bengali", "latin"], display: "swap", variable: "--font-anek" });
const body = Hind_Siliguri({ weight: ["400", "600"], subsets: ["latin"], display: "swap", variable: "--font-body", adjustFontFallback: false });

export const metadata: Metadata = {
  title: "HelperBhai · Help made simple",
  description: "Find trusted local helpers, post a task, and make everyday work easier with HelperBhai.",
};
export const viewport: Viewport = { themeColor: "#101d32", viewportFit: "cover" };

// Applies the saved language and theme before the first paint.
const prefs = `try{var d=document.documentElement,l=localStorage.getItem("hb.lang"),t=localStorage.getItem("hb.theme");if(l==="en"||l==="bn")d.lang=l;if(t==="light"||t==="dark")d.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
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
