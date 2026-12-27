import type { ReactNode } from "react";
import { Gate } from "@/components/admin/gate";

export default function Layout({ children }: { children: ReactNode }) {
  return <Gate need="review_identity">{children}</Gate>;
}
