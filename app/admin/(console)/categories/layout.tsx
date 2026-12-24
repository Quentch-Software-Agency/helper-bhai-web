import type { ReactNode } from "react";
import { AdminOnly } from "@/components/admin/kit";

export default function Layout({ children }: { children: ReactNode }) {
  return <AdminOnly>{children}</AdminOnly>;
}
