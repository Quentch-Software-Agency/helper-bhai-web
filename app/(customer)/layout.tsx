import type { ReactNode } from "react";
import { ClientOnly } from "@/components/providers";
import { SiteShell } from "@/components/shell/shell";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ClientOnly>
      <SiteShell>{children}</SiteShell>
    </ClientOnly>
  );
}
