import type { ReactNode } from "react";
import { ClientOnly } from "@/components/providers";
import { Header } from "@/components/shell/shell";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ClientOnly>
      <Header />
      {children}
    </ClientOnly>
  );
}
