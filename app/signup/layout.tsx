import type { ReactNode } from "react";
import { ClientOnly } from "@/components/providers";

export default function Layout({ children }: { children: ReactNode }) {
  return <ClientOnly>{children}</ClientOnly>;
}
