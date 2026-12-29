import { Suspense } from "react";
import { BrowsePage } from "@/components/task/home";

export default function Page() {
  return (
    <Suspense fallback={<div className="shell space-y-4 py-8"><div className="skeleton h-32" /><div className="skeleton h-48" /></div>}>
      <BrowsePage />
    </Suspense>
  );
}
