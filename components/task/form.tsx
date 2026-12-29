"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { TaskPinFields, usePlaces, type TaskPin } from "@/components/location";
import { RequireAuth, Screen } from "@/components/shell/shell";
import { VerifiedOnly } from "@/components/verify/gate";
import { useCategories, useMe, usePhone, useSettings, useShowError, useT, useToast } from "@/components/providers";
import { Button, Empty, Field, Icon, Input, LinkButton, Loaded, Modal, PhotoPicker, Select, Textarea, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import type { Enum, Me, Task, TaskLocation } from "@/lib/api/types";
import { amount } from "@/lib/format";
import { districts, hasContactInfo, task as rules } from "@/lib/rules";
import { breakable, CategoryGlyph, categoryName } from "./shared";

export function PostPage() {
  const { t } = useT();
  return (
    <RequireAuth>
      {(me) => (
        <Screen title={t("postTaskTitle")} subtitle={t("postTaskSubtitle")} className="max-w-3xl">
          <VerifiedOnly me={me}><TaskForm /></VerifiedOnly>
        </Screen>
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
  const spot = useQuery({ queryKey: ["tasks", "location", taskId], queryFn: () => api.taskLocation(taskId) });
  return (
    <Screen title={t("editTask")} back={`/tasks/${taskId}`} wideBack={`/tasks/${taskId}`} className="max-w-3xl">
      <Loaded query={task}>
        {(data) =>
          data && data.poster_id === me.id && data.status === "open" ? (
            <Loaded query={spot}>{(location) => <TaskForm task={data} location={location} />}</Loaded>
          ) : (
            <Empty title={t("editLocked")}>
              <LinkButton href={`/tasks/${taskId}`}>{t("view")}</LinkButton>
            </Empty>
          )
        }
      </Loaded>
    </Screen>
  );
}

function TaskForm({ task, location }: { task?: Task; location?: TaskLocation | null }) {
  const { t, lang } = useT();
  const router = useRouter();
  const toast = useToast();
  const showError = useShowError();
  const categories = useCategories().data ?? [];
  const cash = useSettings().data?.cash_enabled ?? false;
  const places = usePlaces().data ?? [];
  const me = useMe().data;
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
  const [pin, setPin] = useState<TaskPin>(location?.lat != null && location.lng != null ? { lat: location.lat, lng: location.lng } : null);
  const [address, setAddress] = useState(location?.address ?? "");
  // A position belongs to its district: picking another drops it.
  const pickDistrict = (next: string) => {
    if (next === district) return;
    setDistrict(next);
    setArea("");
    setPin(null);
  };
  const [picking, setPicking] = useState(false);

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
        area: area.trim() || null, show_area: showArea, keep, files, location: { lat: pin?.lat ?? null, lng: pin?.lng ?? null, address },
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

  const phone = usePhone();
  const helperMode = me?.profile.role === "helper" || (me?.profile.role === "both" && me.profile.active_mode === "helper");
  const missingProfileAddress = !me?.details.address?.trim();
  if (!task && helperMode) {
    return (
      <Empty
        title={t("postUnavailableTitle")}
        body={t(me?.profile.role === "both" ? "postUnavailableBoth" : "postUnavailableHelper")}
      >
        <LinkButton href={me?.profile.role === "both" ? "/profile" : "/"}>
          <Icon name={me?.profile.role === "both" ? "users" : "search"} />
          {t(me?.profile.role === "both" ? "navProfile" : "browseTasks")}
        </LinkButton>
      </Empty>
    );
  }
  if (!task && me && missingProfileAddress) {
    return (
      <Empty
        title={t("postProfileTitle")}
        body={t("postProfileAddressMissing")}
      >
        <LinkButton href="/profile/edit"><Icon name="edit" />{t("editProfile")}</LinkButton>
      </Empty>
    );
  }
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!Object.values(errors).some(Boolean)) save.mutate();
  };
  const payments = (["wallet", "cash"] as const).filter((p) => p === "wallet" || cash || task?.payment_type === "cash");
  const photos = (
    <PhotoPicker
      files={files}
      onChange={setFiles}
      max={rules.maxPhotos}
      keep={keep.map((p) => api.photoUrl("task-photos", p)!)}
      onRemoveKept={(src) => setKeep(keep.filter((p) => api.photoUrl("task-photos", p) !== src))}
    />
  );
  // GPS can name a district outside the short list.
  const districtChoices = district && !districts.includes(district) ? [...districts, district] : districts;
  const listedAreaChoices = [...new Set(places.filter((place) => place.district === district && place.area).map((place) => place.area!))];
  const areaChoices = task && area && !listedAreaChoices.some((choice) => choice.toLowerCase() === area.toLowerCase())
    ? [...listedAreaChoices, area]
    : listedAreaChoices;
  const pinFields = (
    <TaskPinFields district={district} area={area} pin={pin} address={address} auto={!task} showAddress={false} onPin={setPin} onAddress={setAddress} onPlace={(d, a) => { setDistrict(d); const match = places.find((place) => place.district === d && place.area?.toLowerCase() === a.toLowerCase())?.area ?? ""; setArea(match); }} />
  );
  const problem = (text?: string) => tried && text && <p className="mt-2 text-xs font-semibold text-error">{text}</p>;

  if (phone) {
    const chosen = (on: boolean) => `chip ${on ? "chip-on" : ""}`;
    return (
      <form noValidate className="space-y-4 pt-2" onSubmit={submit}>
        <Card title={t("taskTitleLabel")} index={0}>
          <Input value={title} maxLength={rules.titleMax} onChange={(e) => setTitle(e.target.value)} placeholder={t("taskTitleHint")} aria-label={t("taskTitleLabel")} />
          {show(errors.title, title) && <p className="mt-1 text-xs font-semibold text-error">{show(errors.title, title)}</p>}
          <label className="mt-4 block">
            <span className="mb-2 block text-xs font-semibold">{t("taskDescriptionLabel")}</span>
            <Textarea value={description} maxLength={rules.descriptionMax} onChange={(e) => setDescription(e.target.value)} placeholder={t("taskDescriptionHint")} />
          </label>
          {show(errors.description, description) && <p className="mt-1 text-xs font-semibold text-error">{show(errors.description, description)}</p>}
          <p className="mt-2 flex items-start gap-1 text-xs text-muted"><Icon name="shield_check" className="mt-0.5 text-success" />{t("noContactHint")}</p>
        </Card>
        <Card title={t("categoryLabel")} index={1}>
          <div className="grid grid-cols-2 gap-2">
            {categories.map((c) => (
              <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`${chosen(category === c.id)} h-auto min-h-11 py-2 text-left leading-tight`}>
                <span className="flex shrink-0 text-base"><CategoryGlyph category={c} /></span>
                <span className="min-w-0 break-words">{breakable(categoryName(c, lang))}</span>
              </button>
            ))}
          </div>
          {problem(errors.category)}
        </Card>
        <Card title={t("locationLabel")} index={2}>
          <div className="flex flex-wrap gap-2">
            {districtChoices.map((d) => (
              <button key={d} type="button" aria-pressed={district === d} onClick={() => pickDistrict(d)} className={chosen(district === d)}>
                <Icon name="pin" />{d}
              </button>
            ))}
          </div>
          {problem(errors.district)}
          {areaChoices.length > 0 && (
            <button type="button" onClick={() => setPicking(true)} className="press mt-3 flex w-full items-center gap-3 rounded border border-field p-3 text-left">
              <Icon name="map" className="text-xl" />
              <span className="flex-1"><span className="block text-xs text-muted">{t("areaLabel")}</span><span className="block text-sm font-semibold">{area || t("pickArea")}</span></span>
              <Icon name="chevron_right" className="text-muted" />
            </button>
          )}
          <div className="mt-4">{pinFields}</div>
          <div className="mt-4"><Toggle checked={showArea} onChange={setShowArea} label={t("showAreaLabel")} hint={t("showAreaHint")} /></div>
        </Card>
        <Card title={t("photosLabel")} hint={t("photosHint", { max: rules.maxPhotos })} index={3}>{photos}</Card>
        <Card title={t("budgetLabel")} index={4}>
          <label className="relative block">
            <span className="money pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xl font-bold">৳</span>
            <Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} placeholder="1,000" aria-label={t("budgetLabel")} className="money pl-10 text-xl font-bold" />
          </label>
          {problem(errors.budget)}
        </Card>
        <Card title={t("paymentTypeLabel")} index={5}>
          <div className="space-y-2">
            {payments.map((p) => (
              <button key={p} type="button" disabled={!!task} aria-pressed={payment === p} onClick={() => setPayment(p)} className={`press flex w-full items-center gap-3 rounded border-2 p-3 text-left ${payment === p ? "border-chosen bg-surface-alt" : "border-line"}`}>
                <Icon name={p === "wallet" ? "shield_check" : "cash"} className={`text-xl ${payment === p ? "" : "text-muted"}`} />
                <span className="flex-1"><span className="block text-sm font-semibold">{t(p === "wallet" ? "paymentWallet" : "paymentCash")}</span><span className="block text-xs text-muted">{t(p === "wallet" ? "paymentWalletBody" : "paymentCashBody")}</span></span>
                <Icon name={payment === p ? "check_circle" : "circle"} className={`text-xl ${payment === p ? "" : "text-hint"}`} />
              </button>
            ))}
          </div>
        </Card>
        <Button type="submit" className="w-full" busy={save.isPending}><Icon name={task ? "check" : "send"} />{t(task ? "save" : "postNow")}</Button>
        {picking && <AreaPicker selected={area} options={areaChoices} onPick={(a) => { setArea(a); setPicking(false); }} onClose={() => setPicking(false)} />}
      </form>
    );
  }

  return (
    <form noValidate className="sided" onSubmit={submit}>
      <section className="section space-y-5 pb-6">
        <Field label={t("taskTitleLabel")} error={show(errors.title, title)}>
          <Input value={title} maxLength={rules.titleMax} onChange={(e) => setTitle(e.target.value)} placeholder={t("taskTitleHint")} />
        </Field>
        <Field label={t("taskDescriptionLabel")} hint={t("noContactHint")} error={show(errors.description, description)}>
          <Textarea value={description} maxLength={rules.descriptionMax} onChange={(e) => setDescription(e.target.value)} placeholder={t("taskDescriptionHint")} />
        </Field>
        <div className="sided-row">
          <span className="mb-1.5 block text-xs font-semibold">{t("categoryLabel")}</span>
          <div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {categories.map((c) => (
                <button key={c.id} type="button" aria-pressed={category === c.id} onClick={() => setCategory(c.id)} className={`chip h-auto min-h-10 py-1.5 text-left leading-tight ${category === c.id ? "chip-on" : ""}`}>
                  <span className="flex shrink-0 text-base"><CategoryGlyph category={c} /></span>
                  <span className="min-w-0 break-words">{breakable(categoryName(c, lang))}</span>
                </button>
              ))}
            </div>
            {tried && errors.category && <p className="mt-1 text-xs font-semibold text-error">{errors.category}</p>}
          </div>
        </div>
        <div className="sided-row">
          <span className="mb-1.5 block text-xs font-semibold">{t("photosLabel")} <span className="font-normal text-muted">· {t("photosHint", { max: rules.maxPhotos })}</span></span>
          {photos}
        </div>
      </section>

      <section className="space-y-5 border-t border-line py-6">
        <Field label={t("locationLabel")} error={tried ? errors.district : undefined}>
          <Select value={district} onChange={(e) => pickDistrict(e.target.value)}>
            <option value="" disabled>{t("errorLocationRequired")}</option>
            {districtChoices.map((d) => <option key={d}>{d}</option>)}
          </Select>
        </Field>
        {district && areaChoices.length > 0 && (
          <Field label={t("areaLabel")}>
            <Select value={area} onChange={(e) => setArea(e.target.value)}>
              <option value="">{t("pickArea")}</option>
              {areaChoices.map((a) => <option key={a} value={a}>{a}</option>)}
            </Select>
          </Field>
        )}
        <div className="space-y-4 md:ml-[12.5rem]">
          {pinFields}
          <Toggle checked={showArea} onChange={setShowArea} label={t("showAreaLabel")} hint={t("showAreaHint")} />
        </div>
      </section>

      <section className="space-y-5 border-t border-line py-6">
        <Field label={t("budgetLabel")} error={tried ? errors.budget : undefined}>
          <Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, ""))} placeholder="500" className="money text-xl font-bold" />
        </Field>
        <div className="sided-row">
          <span className="mb-1.5 block text-xs font-semibold">{t("paymentTypeLabel")}</span>
          <div className="space-y-2">
            {payments.map((p) => (
              <button key={p} type="button" disabled={!!task} aria-pressed={payment === p} onClick={() => setPayment(p)} className={`flex w-full items-center gap-3 rounded border-2 p-3 text-left ${payment === p ? "border-chosen bg-surface-alt" : "border-line enabled:hover:border-field"}`}>
                <Icon name={p === "wallet" ? "shield_check" : "cash"} className={`text-xl ${payment === p ? "" : "text-muted"}`} />
                <span className="flex-1"><span className="block font-semibold">{t(p === "wallet" ? "paymentWallet" : "paymentCash")}</span><span className="block text-xs text-muted">{t(p === "wallet" ? "paymentWalletBody" : "paymentCashBody")}</span></span>
                <Icon name={payment === p ? "check_circle" : "circle"} className={`text-xl ${payment === p ? "" : "text-hint"}`} />
              </button>
            ))}
          </div>
        </div>
      </section>

      <Button type="submit" className="w-full md:ml-[12.5rem] md:w-[calc(100%-12.5rem)]" busy={save.isPending}>{t(task ? "save" : "postNow")}</Button>
    </form>
  );
}

/** One part of the phone form. */
function Card({ title, hint, index, children }: { title: string; hint?: string; index: number; children: React.ReactNode }) {
  return (
    <section className="rise section pb-2" style={{ "--i": index } as React.CSSProperties}>
      <h2 className="mb-3 flex items-baseline gap-2 text-base font-bold">
        {title}
        {hint && <span className="font-sans text-xs font-normal text-muted">{hint}</span>}
      </h2>
      {children}
    </section>
  );
}

function AreaPicker({ selected, options, onPick, onClose }: { selected: string; options: string[]; onPick: (area: string) => void; onClose: () => void }) {
  const { t } = useT();
  const [query, setQuery] = useState("");
  const typed = query.trim();
  const areas = options.filter((a) => a.toLowerCase().includes(typed.toLowerCase()));
  return (
    <Modal open onClose={onClose} title={t("pickArea")}>
      <label className="relative mb-2 block">
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <Input autoFocus value={query} maxLength={80} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchArea")} aria-label={t("searchArea")} className="!pl-11" />
      </label>
      <ul className="h-[50dvh] overflow-y-auto">
        {areas.map((a) => (
          <li key={a}>
            <button type="button" onClick={() => onPick(a)} className="flex h-12 w-full items-center justify-between text-left">
              {a}
              {a === selected && <Icon name="check" className="text-brand-ink" />}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
