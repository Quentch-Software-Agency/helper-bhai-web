"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { RequireAuth } from "@/components/shell/shell";
import { useCategories, useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Button, Empty, Field, Icon, Input, LinkButton, Loaded, PageHeader, PhotoPicker, Select, Textarea, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, Task } from "@/lib/api/types";
import { amount } from "@/lib/format";
import { dhakaAreas, districts, hasContactInfo, task as rules } from "@/lib/rules";
import { categoryName } from "./shared";

export function PostPage() {
  const { t } = useT();
  return (
    <RequireAuth>
      {() => (
        <div className="shell max-w-3xl py-8">
          <PageHeader title={t("postTaskTitle")} subtitle={t("postTaskSubtitle")} />
          <TaskForm />
        </div>
      )}
    </RequireAuth>
  );
}

export function EditTaskPage() {
  return <RequireAuth>{(me) => <Editor me={me} />}</RequireAuth>;
}
function Editor({ me }: { me: Me }) {
  const { taskId } = useParams<{ taskId: string }>();
  const { t } = useT();
  const task = useQuery({ queryKey: ["tasks", "one", taskId, me.id], queryFn: () => api.task(taskId) });
  return (
    <div className="shell max-w-3xl py-8">
      <PageHeader title={t("editTask")} back={`/tasks/${taskId}`} />
      <Loaded query={task}>
        {(data) =>
          data && data.poster_id === me.id && data.status === "open" && data.bids_count === 0 ? (
            <TaskForm task={data} />
          ) : (
            <Empty title={t("editLocked")}>
              <LinkButton href={`/tasks/${taskId}`}>{t("view")}</LinkButton>
            </Empty>
          )
        }
      </Loaded>
    </div>
  );
}

function TaskForm({ task }: { task?: Task }) {
  const { t, lang } = useT();
  const router = useRouter();
  const toast = useToast();
  const showError = useShowError();
  const categories = useCategories().data ?? [];
  const cash = useSettings().data?.cash_enabled ?? false;
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [category, setCategory] = useState(task?.category_id ?? "");
  const [budget, setBudget] = useState(task ? String(task.budget) : "");
  const [district, setDistrict] = useState(task?.district ?? "");
  const [area, setArea] = useState(task?.area ?? "");
  const [showArea, setShowArea] = useState(task?.show_area ?? true);
  const [payment, setPayment] = useState<Enum<"payment_type">>(task?.payment_type ?? "wallet");
  const [keep, setKeep] = useState<string[]>(task?.photos ?? []);
  const [files, setFiles] = useState<File[]>([]);
  const [tried, setTried] = useState(false);

  const text = (value: string, min: number, max: number) =>
    hasContactInfo(value) ? t("errorContactInfo") : value.trim().length < min || value.trim().length > max ? t("errorTitleLength", { min, max }) : undefined;
  const errors = {
    title: text(title, rules.titleMin, rules.titleMax),
    description: text(description, rules.descriptionMin, rules.descriptionMax),
    category: category ? undefined : t("errorCategoryRequired"),
    budget: Number(budget) >= rules.budgetMin && Number(budget) <= rules.budgetMax ? undefined : t("errorBudgetRange", { min: rules.budgetMin, max: amount(rules.budgetMax) }),
    district: district ? undefined : t("errorLocationRequired"),
  };
  const show = (error: string | undefined, value: string) => (tried || (value && hasContactInfo(value)) ? error : undefined);

  const save = useMutation({
    mutationFn: async () => {
      const draft = {
        title, description, category_id: category, budget: Number(budget), payment_type: payment, district,
        area: district === "Dhaka" && area ? area : null, show_area: showArea, keep, files,
      };
      if (!task) return api.createTask(draft);
      await api.updateTask(task.id, draft);
      return task.id;
    },
    onSuccess: (id) => {
      toast(t(task ? "taskUpdated" : "taskPosted"));
      router.push(`/tasks/${id}`);
    },
    onError: showError,
  });

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!Object.values(errors).some(Boolean)) save.mutate();
      }}
    >
      <section className="card space-y-4 p-5 sm:p-6">
        <Field label={t("taskTitleLabel")} error={show(errors.title, title)}>
          <Input value={title} maxLength={rules.titleMax} onChange={(e) => setTitle(e.target.value)} placeholder={t("taskTitleHint")} />
        </Field>
        <Field label={t("taskDescriptionLabel")} hint={t("noContactHint")} error={show(errors.description, description)}>
          <Textarea value={description} maxLength={rules.descriptionMax} onChange={(e) => setDescription(e.target.value)} placeholder={t("taskDescriptionHint")} />
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("categoryLabel")}</span>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`chip ${category === c.id ? "chip-on" : ""}`}>
                <Icon name={c.icon} />{categoryName(c, lang)}
              </button>
            ))}
          </div>
          {tried && errors.category && <p className="mt-1 text-[12.5px] font-medium text-error">{errors.category}</p>}
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("photosLabel")} <span className="font-normal text-muted">· {t("photosHint", { max: rules.maxPhotos })}</span></span>
          <PhotoPicker
            files={files}
            onChange={setFiles}
            max={rules.maxPhotos}
            keep={keep.map((p) => api.photoUrl("task-photos", p)!)}
            onRemoveKept={(src) => setKeep(keep.filter((p) => api.photoUrl("task-photos", p) !== src))}
          />
        </div>
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("locationLabel")} error={tried ? errors.district : undefined}>
            <Select value={district} onChange={(e) => setDistrict(e.target.value)}>
              <option value="" disabled>{t("errorLocationRequired")}</option>
              {districts.map((d) => <option key={d}>{d}</option>)}
            </Select>
          </Field>
          {district === "Dhaka" && (
            <Field label={t("areaLabel")}>
              <Input list="areas" value={area} maxLength={80} onChange={(e) => setArea(e.target.value)} placeholder={t("searchArea")} />
              <datalist id="areas">{dhakaAreas.map((a) => <option key={a} value={a} />)}</datalist>
            </Field>
          )}
        </div>
        <Toggle checked={showArea} onChange={setShowArea} label={t("showAreaLabel")} hint={t("showAreaHint")} />
      </section>

      <section className="card space-y-4 p-5 sm:p-6">
        <Field label={t("budgetLabel")} error={tried ? errors.budget : undefined}>
          <Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} placeholder="500" />
        </Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-semibold">{t("paymentTypeLabel")}</span>
          <div className="grid gap-3 sm:grid-cols-2">
            {(["wallet", "cash"] as const).filter((p) => p === "wallet" || cash || task?.payment_type === "cash").map((p) => (
              <button key={p} type="button" disabled={!!task} aria-pressed={payment === p} onClick={() => setPayment(p)} className={`rounded-xl border p-4 text-left ${payment === p ? "border-brand bg-brand-soft" : "border-line"}`}>
                <span className="flex items-center gap-2 font-semibold"><Icon name={p === "wallet" ? "shield_check" : "cash"} />{t(p === "wallet" ? "paymentWallet" : "paymentCash")}</span>
                <span className="mt-1 block text-[12.5px] text-muted">{t(p === "wallet" ? "paymentWalletBody" : "paymentCashBody")}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <Button type="submit" className="w-full" busy={save.isPending}>{t(task ? "save" : "postNow")}</Button>
    </form>
  );
}
