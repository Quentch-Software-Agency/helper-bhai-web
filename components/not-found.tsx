"use client";

import { ClientOnly, useT } from "@/components/providers";
import { SiteShell } from "@/components/shell/shell";
import { Empty, LinkButton } from "@/components/ui";

function Message() {
  const { t } = useT();
  return (
    <div className="shell max-w-md py-16">
      <Empty animation="searching" title={t("notFoundTitle")} body={t("notFoundBody")}>
        <LinkButton href="/">{t("goHome")}</LinkButton>
      </Empty>
    </div>
  );
}
export const NotFound = () => (
  <ClientOnly>
    <SiteShell>
      <Message />
    </SiteShell>
  </ClientOnly>
);
