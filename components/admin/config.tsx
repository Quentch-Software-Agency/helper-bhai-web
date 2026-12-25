"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { useSettings, useShowError, useT, useToast } from "@/components/providers";
import { CategoryIcon } from "@/components/task/shared";
import { Badge, Button, Field, Input, Loaded, Modal, PageHeader, Select, Textarea, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Category, Settings } from "@/lib/api/types";
import type { Key } from "@/lib/i18n";
import { AdminAction } from "./kit";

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
      {editing && <CategoryForm {...editing} taken={query.data?.map((c) => c.id) ?? []} onClose={() => setEditing(null)} />}
    </>
  );
}

const icons = ["ac", "beautician", "bua", "car_wash", "cctv", "cleaning", "cooking", "digital", "electrician", "groceries", "handyman", "ips", "laundry", "moving", "other", "painting", "plumbing", "rent_car", "tutor"].map((i) => `cat_${i}`);

function CategoryForm({ category, fresh, taken, onClose }: { category: Category; fresh: boolean; taken: string[]; onClose: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const showError = useShowError();
  const [c, setC] = useState(category);
  const idOk = /^[a-z0-9_]{2,40}$/.test(c.id) && !(fresh && taken.includes(c.id));
  const valid = idOk && c.name_en.trim() && c.name_bn.trim() && /^#[0-9A-Fa-f]{6}$/.test(c.color);
  const save = useMutation({
    mutationFn: () => api.admin.saveCategory(c),
    onSuccess: () => {
      toast(t("saved"));
      onClose();
    },
    onError: showError,
  });
  return (
    <Modal open onClose={onClose} title={fresh ? t("addCategory") : c.name_en}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); if (valid) save.mutate(); }}>
        <div className="flex justify-center"><CategoryIcon category={c} className="h-16 w-16 text-3xl" /></div>
        <Field label={t("categoryId")}><Input value={c.id} disabled={!fresh} onChange={(e) => setC({ ...c, id: e.target.value })} /></Field>
        <Field label={t("categoryNameEn")}><Input value={c.name_en} onChange={(e) => setC({ ...c, name_en: e.target.value })} /></Field>
        <Field label={t("categoryNameBn")}><Input value={c.name_bn} onChange={(e) => setC({ ...c, name_bn: e.target.value })} /></Field>
        <Field label="Server SVG icon" hint="Optional. The backend validates this SVG before saving."><Textarea rows={4} value={c.icon_svg ?? ""} onChange={(e) => setC({ ...c, icon_svg: e.target.value || null })} /></Field>
        <div className="grid grid-cols-3 gap-3">
          <Field label={t("categoryIcon")}><Select value={c.icon} onChange={(e) => setC({ ...c, icon: e.target.value })}>{icons.map((i) => <option key={i} value={i}>{i.slice(4)}</option>)}</Select></Field>
          <Field label={t("categoryColor")}><Input type="color" value={c.color} onChange={(e) => setC({ ...c, color: e.target.value })} /></Field>
          <Field label={t("categorySort")}><Input type="number" value={c.sort_order} onChange={(e) => setC({ ...c, sort_order: Number(e.target.value) })} /></Field>
        </div>
        <Toggle checked={c.active} onChange={(active) => setC({ ...c, active })} label={t("badgeActive")} />
        <Button type="submit" className="w-full" busy={save.isPending} disabled={!valid}>{t("save")}</Button>
      </form>
    </Modal>
  );
}

export function SettingsPage() {
  const { t } = useT();
  const settings = useSettings();
  return (
    <>
      <PageHeader title={t("navSettings")} />
      <Loaded query={settings}>{(data) => <SettingsForm key={data.updated_at} initial={data} />}</Loaded>
    </>
  );
}

function SettingsForm({ initial }: { initial: Settings }) {
  const { t } = useT();
  const [s, setS] = useState(initial);
  const numbers: [keyof Settings, Key][] = [["commission_percent", "settingCommission"], ["top_up_min", "settingTopUpMin"], ["top_up_max", "settingTopUpMax"], ["withdraw_min", "settingWithdrawMin"]];
  const valid = s.commission_percent >= 0 && s.commission_percent <= 50 && s.top_up_min > 0 && s.top_up_max >= s.top_up_min && s.withdraw_min >= 100 && (!s.support_whatsapp || /^\+?\d{8,15}$/.test(s.support_whatsapp));
  const switches: [keyof Settings, Key, Key?][] = [["cash_enabled", "settingCash"], ["allow_dev_top_up", "settingDevTopUp", "settingDevTopUpWarn"], ["show_test_otp", "settingTestOtp", "settingTestOtpWarn"]];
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
          <Toggle checked={s[key] as boolean} onChange={(v) => setS({ ...s, [key]: v })} label={t(label)} />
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
