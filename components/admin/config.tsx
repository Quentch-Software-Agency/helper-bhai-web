"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useSettings, useShowError, useT, useToast } from "@/components/providers";
import { CategoryIcon, categoryName } from "@/components/task/shared";
import { Badge, Button, Confirm, Field, Input, Loaded, Modal, PageHeader, Select, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { policyVersion } from "@/lib/policy";
import { categoryIdFromName, CategorySvgError, readCategorySvg } from "@/lib/category-icons";
import type { Category, Settings } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { AdminAction, useIsAdmin } from "./kit";

export function Categories() {
  const { t } = useT();
  const query = useQuery({ queryKey: ["admin", "categories"], queryFn: () => api.admin.categories() });
  const [editing, setEditing] = useState<{ category: Category; fresh: boolean } | null>(null);
  const add = () => setEditing({ fresh: true, category: { id: "", name_en: "", name_bn: "", icon: "cat_other", icon_svg: null, color: "#F36B16", sort_order: 50, active: true } });
  return (
    <>
      <PageHeader title={t("navCategories")}><Button small onClick={add}>{t("addCategory")}</Button></PageHeader>
      <Loaded query={query}>
        {(rows) => (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {rows.map((c) => (
              <li key={c.id}>
                <button type="button" className="card flex w-full items-center gap-3 p-4 text-left hover:border-brand/40" onClick={() => setEditing({ fresh: false, category: c })}>
                  <CategoryIcon category={c} />
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{c.name_en}</span><span className="block text-muted">{c.name_bn}</span></span>
                  <Badge tone={c.active ? "success" : "neutral"}>{t(c.active ? "badgeActive" : "badgeHidden")}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
      {editing && <CategoryForm {...editing} all={query.data ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}

function CategoryForm({ category, fresh, all, onClose }: { category: Category; fresh: boolean; all: Category[]; onClose: () => void }) {
  const taken = all.map((c) => c.id);
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const queryClient = useQueryClient();
  const [c, setC] = useState(category);
  const [svgError, setSvgError] = useState<string>();
  const valid = c.name_en.trim() && c.name_bn.trim() && /^#[0-9A-Fa-f]{6}$/.test(c.color) && (!fresh || Boolean(c.icon_svg)) && !svgError;
  const save = useMutation({
    mutationFn: () => api.admin.saveCategory(fresh ? { ...c, id: categoryIdFromName(c.name_en, taken) } : c, fresh),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "categories"] }),
        queryClient.invalidateQueries({ queryKey: ["public", "categories"] }),
      ]);
      toast(t("saved"));
      onClose();
    },
    onError: showError,
  });
  const chooseSvg = async (file: File | undefined) => {
    if (!file) return;
    try {
      const icon_svg = await readCategorySvg(file);
      setC((current) => ({ ...current, icon_svg }));
      setSvgError(undefined);
    } catch (error) {
      const code = error instanceof CategorySvgError ? error.code : "invalid";
      setSvgError(t(code === "type" ? "categorySvgType" : code === "too_large" ? "categorySvgTooLarge" : "categorySvgInvalid"));
    }
  };
  return (
    <Modal open onClose={onClose} title={fresh ? t("addCategory") : c.name_en}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) save.mutate(); }}>
        <div className="flex justify-center"><CategoryIcon category={c} className="h-16 w-16 text-3xl" /></div>
        <Field label={t("categoryNameEn")}><Input value={c.name_en} onChange={(e) => setC({ ...c, name_en: e.target.value })} /></Field>
        <Field label={t("categoryNameBn")}><Input value={c.name_bn} onChange={(e) => setC({ ...c, name_bn: e.target.value })} /></Field>
        <Field label={t("categorySvg")} hint={t("categorySvgHint")} error={svgError || (fresh && !c.icon_svg ? t("categorySvgRequired") : undefined)}>
          <Input type="file" accept=".svg,image/svg+xml" onChange={(e) => void chooseSvg(e.target.files?.[0])} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("categoryColor")}><Input type="color" value={c.color} onChange={(e) => setC({ ...c, color: e.target.value })} /></Field>
          <Field label={t("categorySort")}><Input type="number" value={c.sort_order} onChange={(e) => setC({ ...c, sort_order: Number(e.target.value) })} /></Field>
        </div>
        <Toggle checked={c.active} onChange={(active) => setC({ ...c, active })} label={t("badgeActive")} />
        <Button type="submit" className="w-full" busy={save.isPending} disabled={!valid}>{t("save")}</Button>
        {!fresh && category.id !== "other" && <DeleteCategory category={category} others={all.filter((c) => c.id !== category.id)} onDone={onClose} />}
      </form>
    </Modal>
  );
}

function DeleteCategory({ category, others, onDone }: { category: Category; others: Category[]; onDone: () => void }) {
  const { t, lang } = useT();
  const toast = useToast();
  const showError = useShowError();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [moveTo, setMoveTo] = useState("");
  const count = useQuery({ queryKey: ["admin", "category-tasks", category.id], queryFn: () => api.admin.categoryTaskCount(category.id), enabled: open }).data;
  const remove = useMutation({
    mutationFn: () => api.admin.deleteCategory(category.id, count ? moveTo : null),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["public", "categories"] });
      toast(t("categoryDeleted"));
      onDone();
    },
    onError: showError,
  });
  return (
    <>
      <Button variant="danger" className="w-full" onClick={() => setOpen(true)}>{t("deleteCategory")}</Button>
      <Confirm open={open} onClose={() => setOpen(false)} title={`${t("deleteCategory")} · ${categoryName(category, lang)}`} body={count ? t("categoryMoveBody", { count }) : t("confirmAction")} danger busy={remove.isPending} disabled={count === undefined || (count > 0 && !moveTo)} onConfirm={() => remove.mutate()}>
        {!!count && (
          <Field label={t("categoryMoveTo")}>
            <Select value={moveTo} onChange={(e) => setMoveTo(e.target.value)}>
              <option value="" disabled>—</option>
              {others.map((c) => <option key={c.id} value={c.id}>{categoryName(c, lang)}</option>)}
            </Select>
          </Field>
        )}
      </Confirm>
    </>
  );
}

/** Asks everyone to accept the policy text this site shows, once it is new. */
function Policies() {
  const { t } = useT();
  const latest = useQuery({ queryKey: ["other", "policy", "latest"], queryFn: () => api.policyState() }).data?.latest;
  if (latest === undefined) return null;
  return (
    <div className="card mt-5 max-w-2xl space-y-3 p-5 sm:p-6">
      <h2 className="font-semibold">{t("policiesTitle")}</h2>
      <p className="text-muted">{t("policyVersions", { published: latest, shown: policyVersion })}</p>
      {policyVersion > latest ? (
        <AdminAction label={t("policyPublish", { version: policyVersion })} body={t("policyPublishBody")} variant="primary" small={false} run={() => api.admin.publishPolicy(policyVersion)} />
      ) : (
        <p className="text-[13px] text-muted">{t("policyUpToDate")}</p>
      )}
    </div>
  );
}

export function SettingsPage() {
  const { t } = useT();
  const settings = useSettings();
  return (
    <>
      <PageHeader title={t("navSettings")} />
      <Loaded query={settings}>{(data) => <SettingsForm key={data.updated_at} initial={data} />}</Loaded>
      <Policies />
    </>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { t } = useT();
  const [s, setS] = useState(initial);
  const admin = useIsAdmin();
  const numbers: [keyof Settings, Key][] = [["commission_percent", "settingCommission"], ["top_up_min", "settingTopUpMin"], ["top_up_max", "settingTopUpMax"], ["withdraw_min", "settingWithdrawMin"]];
  const valid = s.commission_percent >= 0 && s.commission_percent <= 50 && s.top_up_min > 0 && s.top_up_max >= s.top_up_min && s.withdraw_min >= 100 && (!s.support_whatsapp || /^\+?\d{8,15}$/.test(s.support_whatsapp));
  const switches: [keyof Settings, Key, Key?][] = [["cash_enabled", "settingCash"], ["allow_dev_top_up", "settingDevTopUp", "settingDevTopUpWarn"], ["show_test_otp", "settingTestOtp", "settingTestOtpWarn"], ["enforce_policy_acceptance", "settingEnforcePolicy", "settingEnforcePolicyWarn"]];
  const warning = (text: ReactNode) => <p className="mt-2 rounded-xl bg-error/10 p-3 text-[13px] text-error">{text}</p>;
  return (
    <div className="card max-w-2xl space-y-5 p-5 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {numbers.map(([key, label]) => (
          <Field key={key} label={t(label)}><Input type="number" value={s[key] as number} onChange={(e) => setS({ ...s, [key]: Number(e.target.value) })} /></Field>
        ))}
        <Field label={t("settingWhatsapp")}><Input inputMode="tel" value={s.support_whatsapp ?? ""} onChange={(e) => setS({ ...s, support_whatsapp: e.target.value.trim() || null })} /></Field>
      </div>
      {switches.map(([key, label, warn]) => (
        <div key={key} className="border-t border-line pt-4">
          <Toggle checked={s[key] as boolean} onChange={(v) => setS({ ...s, [key]: v })} label={t(label)} disabled={!admin && (key === "allow_dev_top_up" || key === "show_test_otp")} />
          {warn && s[key] && warning(t(warn))}
        </div>
      ))}
      {valid ? (
        <AdminAction
          label={t("save")}
          variant="primary"
          small={false}
          run={() => {
            const changes: Partial<Settings> = { ...s };
            delete changes.id;
            delete changes.updated_at;
            return api.admin.saveSettings(changes);
          }}
        />
      ) : (
        warning(t("err_out_of_range"))
      )}
    </div>
  );
}
