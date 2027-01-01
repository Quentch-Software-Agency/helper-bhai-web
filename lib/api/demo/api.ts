// Demo mode: the backend's rules (SQL functions and row level security) over
// sample rows kept in this browser. Keep in step with helper-bhai-backend.
import { activityDays, activityTables } from "@/lib/activity";
import { distanceKm, nearestPlace } from "@/lib/location";
import { allPermissions, defaultPermissions, hasPermission, type Permission } from "@/lib/permissions";
import { approxPoint, demoPlaces } from "./places";
import { searchTasks } from "@/lib/search";
import { commissionOn, feedPageSize, feedSorts, hasContactInfo, task as rules, toStoredPhone } from "@/lib/rules";
import { fail } from "@/lib/api/errors";
import { isChatVideo, toJpeg } from "@/lib/api/images";
import { adminPageSize, type Api, type AuditEntry, type Bid, type Enum, type ListQuery, type Listing, type Me, type Notification, type PolicyDocument, type SignUp, type Task, type TaskDraft, type Topic } from "@/lib/api/types";
import { demoCode, seed, type DemoDb } from "./seed";

const DB_KEY = "hb.demo.db";
const SESSION_KEY = "hb.demo.session";

export function demoApi(): Api {
  const listeners = new Set<(topic: Topic) => void>();
  let db: DemoDb | null = null;
  const load = (): DemoDb => {
    if (db) return db;
    try {
      const saved = JSON.parse(localStorage.getItem(DB_KEY) ?? "null") as DemoDb | null;
      db = saved?.version === 7 ? saved : seed();
    } catch {
      db = seed();
    }
    return db;
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => {
      if (e.key !== DB_KEY) return;
      db = null;
      listeners.forEach((l) => l("other"));
    });
  }

  const now = () => new Date().toISOString();
  const id = () => crypto.randomUUID();

  /** Runs one change as a transaction: nothing is kept if it throws. */
  const latestPolicy = (d: DemoDb) => d.policies.reduce((a, b) => (b.version > a.version ? b : a));
  const requiredPolicy = (d: DemoDb) => Math.max(...d.policies.filter((v) => v.requires_acceptance).map((v) => v.version));
  function requirePolicy(uid: string) {
    const d = load();
    if (d.settings.enforce_policy_acceptance && !d.acceptances.some((a) => a.user_id === uid && a.version >= requiredPolicy(d))) fail("policy_required");
  }
  function saveSpot(d: DemoDb, taskId: string, { lat, lng, address }: TaskDraft["location"]) {
    d.taskLocations = d.taskLocations.filter((l) => l.task_id !== taskId);
    if (lat != null || address.trim()) d.taskLocations.push({ task_id: taskId, lat, lng, address: address.trim() || null, updated_at: now() });
  }
  function tx<T>(change: (db: DemoDb) => T): T {
    const before = JSON.stringify(load());
    try {
      const result = change(load());
      // As the database does: a shared position ends with the task.
      db!.live = db!.live.filter((l) => db!.tasks.some((t) => t.id === l.task_id && (t.status === "assigned" || t.status === "in_progress")));
      try {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
      } catch {
        fail("bad_file"); // browser storage is full
      }
      listeners.forEach((l) => l("other"));
      return result;
    } catch (error) {
      db = JSON.parse(before) as DemoDb;
      throw error;
    }
  }
  const read = <T,>(get: (db: DemoDb) => T): T => structuredClone(get(load()));

  const sessionId = () => localStorage.getItem(SESSION_KEY);
  const secretOf = (userId: string) => load().private.find((p) => p.id === userId) ?? fail("not_found");
  const profileOf = (userId: string) => load().profiles.find((p) => p.id === userId) ?? fail("not_found");
  const walletOf = (userId: string) => load().wallets.find((w) => w.user_id === userId) ?? fail("not_found");
  const signedIn = () => {
    const uid = sessionId();
    if (!uid || !load().private.some((p) => p.id === uid && !p.deleted_at)) fail("not_signed_in");
    return uid!;
  };
  /** The backend's _me(): signed in and not suspended. */
  const actor = () => {
    const uid = signedIn();
    if (secretOf(uid).suspended_at) fail("suspended");
    return uid;
  };
  const isStaff = () => {
    const p = secretOf(signedIn());
    return p.is_admin || p.is_staff;
  };
  const requireStaff = () => (isStaff() ? signedIn() : fail("not_allowed"));
  const can = (permission: Permission) => !!sessionId() && hasPermission(load().private.find((p) => p.id === sessionId()), permission);
  /** The backend's _require(). */
  const need = (permission: Permission) => {
    const uid = actor();
    return can(permission) ? uid : fail("not_allowed");
  };
  /** Only admins act on themselves or on other staff. */
  const notStaffTarget = (userId: string) => {
    const target = secretOf(userId);
    if (!secretOf(signedIn()).is_admin && (target.is_admin || target.is_staff)) fail("not_allowed");
  };
  const notMine = (...parties: (string | null)[]) => {
    if (!secretOf(signedIn()).is_admin && parties.includes(signedIn())) fail("not_allowed");
  };
  const requireAdmin = () => {
    const uid = actor();
    return secretOf(uid).is_admin ? uid : fail("not_allowed");
  };

  const taskOf = (taskId: string) => load().tasks.find((t) => t.id === taskId) ?? fail("not_found");
  const name = (userId: string | null) => {
    const p = load().profiles.find((x) => x.id === userId);
    return p ? { full_name: p.full_name } : null;
  };
  const poster = (userId: string) => {
    const p = load().profiles.find((x) => x.id === userId);
    return p ? { full_name: p.full_name, verified: p.verified } : null;
  };
  const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => Math.round(distanceKm(a, b) * 10) / 10;
  // As the database does: from the viewer's saved position to the approximate point.
  const distanceTo = (t: DemoDb["tasks"][number]) => {
    const me = load().userLocations.find((l) => l.user_id === sessionId());
    return me?.lat != null && t.approx_lat != null ? km({ lat: me.lat, lng: me.lng! }, { lat: t.approx_lat, lng: t.approx_lng! }) : null;
  };
  const withNames = (t: DemoDb["tasks"][number]): Task => ({ ...t, distance_km: distanceTo(t), poster: poster(t.poster_id), helper: name(t.helper_id) });
  const withHelper = (b: DemoDb["bids"][number]): Bid => {
    const p = profileOf(b.helper_id);
    return { ...b, helper: { full_name: p.full_name, rating: p.helper_rating, completed_jobs: p.completed_jobs, verified: p.verified, photo_path: p.photo_path } };
  };
  const newest = <T extends { created_at: string }>(rows: T[]) => [...rows].sort((a, b) => b.created_at.localeCompare(a.created_at));

  const notify = (user_id: string, kind: Enum<"notification_kind">, data: Notification["data"], task_id: string | null = null) =>
    load().notifications.push({ id: id(), user_id, kind, data, task_id, read: false, push_sent_at: null, created_at: now() });
  const record = (user_id: string, kind: Enum<"transaction_kind">, amount: number, t?: { id: string; title: string }, note: string | null = null) =>
    load().transactions.push({ id: id(), user_id, kind, amount, task_id: t?.id ?? null, task_title: t?.title ?? null, note, created_at: now() });
  // As the database's audit triggers: who, what, and readable names.
  const audit = (action: string, target: string, details: Record<string, unknown> = {}, subjectName?: string) => {
    const d = load();
    const [table, key] = target.split(":");
    const full = (userId: string | null) => d.profiles.find((p) => p.id === userId)?.full_name ?? null;
    let subject: string | null = null;
    let label: string | null = null;
    if (table === "profiles" || table === "profile_private") subject = key;
    else if (table === "withdrawals") {
      const w = d.withdrawals.find((x) => x.id === key)!;
      [subject, label] = [w.user_id, String(w.amount)];
    } else if (table === "payment_methods") {
      const m = d.methods.find((x) => x.id === key)!;
      [subject, label] = [m.user_id, m.kind];
    } else if (table === "identity_verifications") subject = d.identities.find((x) => x.id === key)!.user_id;
    else if (table === "tasks" || table === "disputes") {
      const task = taskOf(table === "tasks" ? key : d.disputes.find((x) => x.id === key)!.task_id);
      [subject, label] = [task.poster_id, task.title];
    } else if (table === "categories") label = d.categories.find((c) => c.id === key)?.name_en ?? (details.name_en as string | undefined) ?? key;
    else if (table === "policy_versions") label = key;
    d.audit.push({ id: d.audit.length + 1, actor_id: sessionId(), actor_name: full(sessionId()), action, target, details: details as AuditEntry["details"], subject_id: subject, subject_name: subjectName ?? full(subject), label, created_at: now() });
  };
  /** The changed columns, as the audit trigger stores them. */
  const changes = (before: object, after: object) =>
    Object.fromEntries(
      Object.entries(after)
        .filter(([k, v]) => !["updated_at", "phone", "email", "address"].includes(k) && JSON.stringify(v) !== JSON.stringify((before as Record<string, unknown>)[k]))
        .map(([k, v]) => [k, { from: (before as Record<string, unknown>)[k] ?? null, to: v }]),
    );
  /** Applies a change to a row and logs what differed. */
  const change = <T extends object>(table: string, key: string, row: T, next: Partial<T>) => {
    const before = { ...row };
    Object.assign(row, next);
    const diff = changes(before, row);
    if (Object.keys(diff).length) audit(`update ${table}`, `${table}:${key}`, diff);
  };
  const countBids = (taskId: string) => {
    taskOf(taskId).bids_count = load().bids.filter((b) => b.task_id === taskId && b.status !== "withdrawn").length;
  };

  function refundEscrow(t: DemoDb["tasks"][number], note: string | null = null) {
    if (t.payment_type !== "wallet" || !t.agreed_amount) return;
    const w = walletOf(t.poster_id);
    w.locked -= t.agreed_amount;
    w.balance += t.agreed_amount;
    record(t.poster_id, "refund", t.agreed_amount, t, note);
  }
  function payHelper(t: DemoDb["tasks"][number], note: string | null = null) {
    t.status = "completed";
    t.updated_at = now();
    profileOf(t.helper_id!).completed_jobs += 1;
    if (t.payment_type !== "wallet") return 0;
    const amount = t.agreed_amount!;
    const commission = commissionOn(amount, load().settings.commission_percent);
    const pay = amount - commission;
    walletOf(t.poster_id).locked -= amount;
    record(t.poster_id, "escrow_release", amount, t, note);
    if (pay > 0) {
      walletOf(t.helper_id!).balance += pay;
      record(t.helper_id!, "earning", pay, t, note);
    }
    load().earnings.push({ id: load().earnings.length + 1, task_id: t.id, gross: amount, commission, created_at: now() });
    return pay;
  }
  const closeBids = (taskId: string) =>
    load().bids.forEach((b) => {
      if (b.task_id === taskId && (b.status === "pending" || b.status === "accepted")) b.status = "rejected";
    });
  const frozen = (t: DemoDb["tasks"][number]) => t.disputed && fail("disputed");

  const dataUrl = async (file: File, max = 900) => {
    const blob = await toJpeg(file, max);
    return new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  };
  const userByPhone = (phone: string) => load().private.find((p) => p.phone === toStoredPhone(phone) && !p.deleted_at);
  const userByName = (username: string) => load().profiles.find((p) => p.username?.toLowerCase() === username.toLowerCase());

  function checkTask(draft: TaskDraft) {
    const title = draft.title.trim();
    const description = draft.description.trim();
    if (hasContactInfo(title) || hasContactInfo(description)) fail("contact_info");
    if (title.length < rules.titleMin || title.length > rules.titleMax) fail("out_of_range");
    if (description.length < rules.descriptionMin || description.length > rules.descriptionMax) fail("out_of_range");
    if (draft.budget < rules.budgetMin || draft.budget > rules.budgetMax) fail("out_of_range");
    if (draft.keep.length + draft.files.length > rules.maxPhotos) fail("out_of_range");
  }
  function checkBid(amount: number, hours: number, message: string) {
    if (hasContactInfo(message)) fail("contact_info");
    if (amount < rules.budgetMin || amount > rules.budgetMax || hours < rules.minDeliveryHours || hours > rules.maxDeliveryHours || message.length > rules.bidMessageMax) fail("out_of_range");
  }

  function deleteUser(userId: string) {
    const d = load();
    const secret = secretOf(userId);
    if (secret.deleted_at) fail("not_found");
    const w = walletOf(userId);
    const mine = d.tasks.filter((t) => t.poster_id === userId || t.helper_id === userId);
    if (
      w.locked > 0 ||
      mine.some((t) => t.status === "assigned" || t.status === "in_progress") ||
      d.withdrawals.some((x) => x.user_id === userId && (x.status === "pending" || x.status === "approved")) ||
      d.disputes.some((x) => x.status === "open" && mine.some((t) => t.id === x.task_id))
    ) fail("has_active_work");
    if (w.balance > 0) fail("balance_not_empty");
    d.bids.forEach((b) => {
      if (b.helper_id === userId && b.status === "pending") {
        b.status = "withdrawn";
        countBids(b.task_id);
      }
    });
    mine.filter((t) => t.poster_id === userId && t.status === "open").forEach((t) => {
      closeBids(t.id);
      t.status = "cancelled";
    });
    Object.assign(profileOf(userId), { full_name: "Deleted user", username: null, photo_path: null, deleted: true, about_me: null, skills: [], work_experience: null, service_categories: [], service_area: null });
    d.acceptances.filter((a) => a.user_id === userId).forEach((a) => (a.user_agent = null));
    Object.assign(secret, { phone: null, email: null, address: null, service_area: null, deleted_at: now(), is_admin: false, is_staff: false });
    d.methods = d.methods.filter((m) => m.user_id !== userId);
    d.notifications = d.notifications.filter((n) => n.user_id !== userId);
    d.userLocations = d.userLocations.filter((l) => l.user_id !== userId);
    d.live = d.live.filter((l) => l.user_id !== userId);
    d.taskLocations = d.taskLocations.filter((l) => !d.tasks.some((t) => t.id === l.task_id && t.poster_id === userId));
    d.identities.filter((v) => v.user_id === userId).forEach((v) => Object.assign(v, { selfie_path: "", id_front_path: "", id_back_path: null }));
    delete d.passwords[userId];
  }

  function paged<T>(rows: T[], q: ListQuery): Listing<T> {
    const from = ((q.page ?? 1) - 1) * adminPageSize;
    return { rows: structuredClone(rows.slice(from, from + adminPageSize)), total: rows.length };
  }
  const matches = (q: ListQuery, ...values: (string | null | undefined)[]) =>
    !q.search?.trim() || values.some((v) => v?.toLowerCase().includes(q.search!.trim().toLowerCase()));

  const chatOf = (taskId: string, userId: string) => load().chats.find((c) => c.task_id === taskId && (c.poster_id === userId || c.helper_id === userId));
  const person = (userId: string) => {
    const p = profileOf(userId);
    return { full_name: p.full_name, photo_path: p.photo_path };
  };
  const conversationOf = (userId: string) => load().conversations.find((c) => c.user_id === userId);
  function addMessage(conversationId: string, from_staff: boolean, raw: string) {
    const body = raw.trim();
    if (!body || body.length > 2000) fail("out_of_range");
    const c = load().conversations.find((x) => x.id === conversationId) ?? fail("not_found");
    load().messages.push({ id: load().messages.length + 1, conversation_id: c.id, sender_id: sessionId(), from_staff, body, created_at: now() });
    Object.assign(c, { status: "open", last_message: body.slice(0, 200), last_message_at: now() });
    return c;
  }

  return {
    demo: true,
    subscribe(changed) {
      listeners.add(changed);
      return () => void listeners.delete(changed);
    },
    photoUrl: (_bucket, path) => path || null,
    privateUrl: async (_bucket, path) => path || null,

    async me(): Promise<Me | null> {
      const uid = sessionId();
      const details = load().private.find((p) => p.id === uid && !p.deleted_at);
      return uid && details ? structuredClone({ id: uid, profile: profileOf(uid), details }) : null;
    },
    async signIn(identifier, password) {
      const value = identifier.trim();
      const uid = /^01\d{9}$/.test(value) ? userByPhone(value)?.id : userByName(value)?.id;
      if (!uid || load().passwords[uid] !== password) fail("invalid_credentials");
      localStorage.setItem(SESSION_KEY, uid!);
      return {};
    },
    async verifyDevice(_phone, code) {
      if (code !== demoCode) fail("invalid_otp");
    },
    async startSignUp({ phone, username }: SignUp) {
      if (userByPhone(phone)) fail("phone_taken");
      if (username && userByName(username)) fail("username_taken");
    },
    async finishSignUp({ name: fullName, phone, password, username, role }, code) {
      if (code !== demoCode) fail("invalid_otp");
      tx((d) => {
        if (userByPhone(phone)) fail("phone_taken");
        if (username && userByName(username)) fail("username_taken");
        const uid = id();
        d.profiles.push({ id: uid, full_name: fullName.trim(), username: username || null, role, active_mode: role === "helper" ? "helper" : "seeker", about_me: null, skills: [], work_experience: null, service_categories: [], photo_path: null, rating: null, reviews_count: 0, helper_rating: null, helper_reviews_count: 0, seeker_rating: null, seeker_reviews_count: 0, service_area: null, completed_jobs: 0, verified: false, verified_at: null, deleted: false, created_at: now(), updated_at: now() });
        d.private.push({ id: uid, phone: toStoredPhone(phone), email: null, address: null, service_area: null, is_admin: false, is_staff: false, permissions: [], suspended_at: null, suspended_reason: null, withdraw_blocked: false, deleted_at: null, signed_up_at: now(), updated_at: now() });
        d.wallets.push({ user_id: uid, balance: 0, locked: 0 });
        d.passwords[uid] = password;
        notify(uid, "welcome", { name: fullName.trim() });
        localStorage.setItem(SESSION_KEY, uid);
      });
    },
    async startReset() {},
    async finishReset(phone, code, password) {
      if (code !== demoCode) fail("invalid_otp");
      tx((d) => {
        const user = userByPhone(phone) ?? fail("invalid_otp");
        d.passwords[user.id] = password;
      });
    },
    testCode: async () => demoCode,
    async resendCode() {},
    async signOut() {
      localStorage.removeItem(SESSION_KEY);
    },
    async changePassword(current, next) {
      tx((d) => {
        const uid = signedIn();
        if (d.passwords[uid] !== current) fail("wrong_password");
        d.passwords[uid] = next;
      });
    },
    async startPhoneChange(password, phone) {
      const uid = signedIn();
      if (load().passwords[uid] !== password) fail("wrong_password");
      if (userByPhone(phone)) fail("phone_taken");
      return false;
    },
    async finishPhoneChange(phone, code) {
      if (code !== demoCode) fail("invalid_otp");
      tx(() => void (secretOf(signedIn()).phone = toStoredPhone(phone)));
    },
    async updateProfile({ full_name, role, email, address, service_area, about_me, skills, work_experience, service_categories, photo }) {
      const photo_path = photo ? await dataUrl(photo, 320) : undefined;
      tx((d) => {
        const uid = signedIn();
        if (service_categories?.some((c) => !d.categories.some((x) => x.id === c))) fail("out_of_range");
        if (service_area !== undefined) profileOf(uid).service_area = service_area;
        Object.assign(profileOf(uid), { ...(full_name !== undefined && { full_name }), ...(role && { role }), ...(about_me !== undefined && { about_me }), ...(skills && { skills }), ...(work_experience !== undefined && { work_experience }), ...(service_categories && { service_categories }), ...(photo_path && { photo_path }) });
        Object.assign(secretOf(uid), { ...(email !== undefined && { email }), ...(address !== undefined && { address }), ...(service_area !== undefined && { service_area }) });
      });
    },
    async setActiveMode(mode) {
      tx(() => {
        const uid = signedIn();
        const profile = profileOf(uid);
        if (profile.role !== "both" && profile.role !== mode) fail("not_allowed");
        profile.active_mode = mode;
      });
    },
    async deleteAccount() {
      tx(() => deleteUser(actor()));
      localStorage.removeItem(SESSION_KEY);
    },

    settings: async () => read((d) => d.settings),
    categories: async () => read((d) => d.categories.filter((c) => c.active).sort((a, b) => a.sort_order - b.sort_order)),
    profile: async (userId) => read((d) => d.profiles.find((p) => p.id === userId) ?? null),
    async stats(userId) {
      const p = load().profiles.find((x) => x.id === userId);
      return {
        tasks_done: load().tasks.filter((t) => t.status === "completed" && (t.poster_id === userId || t.helper_id === userId)).length,
        rating: p?.rating ?? null,
        reviews: p?.reviews_count ?? 0,
      };
    },
    reviews: async (userId) => read((d) => newest(d.reviews.filter((r) => r.reviewee_id === userId)).map((r) => ({ ...r, reviewer: name(r.reviewer_id) }))),

    async bidLocations(taskId) {
      const t = taskOf(taskId);
      if (t.poster_id !== signedIn()) fail("not_allowed");
      return load().bids.filter((b) => b.task_id === taskId && (b.status === "pending" || b.status === "accepted")).flatMap((b) => {
        const l = load().userLocations.find((x) => x.user_id === b.helper_id);
        if (!l?.sharing || l.lat == null) return [];
        const at = { lat: Math.round(l.lat * 100) / 100, lng: Math.round(l.lng! * 100) / 100 };
        const near = nearestPlace(demoPlaces, at)?.place;
        return [{ bid_id: b.id, district: near?.district ?? null, area: near?.area ?? null, distance_km: t.approx_lat == null ? null : km(at, { lat: t.approx_lat, lng: t.approx_lng! }) }];
      });
    },
    async openTasks({ category, district, search, within, min, max, sort, cursor }) {
      const uid = sessionId();
      const profile = uid ? profileOf(uid) : null;
      const seekerMode = profile && (profile.role === "seeker" || (profile.role === "both" && profile.active_mode === "seeker"));
      const scope = load().tasks.filter((t) => (seekerMode ? t.poster_id === uid : t.status === "open" && t.poster_id !== uid));
      const found = search ? searchTasks(search, scope, load().categories) : scope;
      const all = newest(found.filter((t) =>
        (!category || t.category_id === category) &&
        (!district || t.district === district) &&
        (!within || (distanceTo(t) ?? Infinity) <= within) &&
        (!min || t.budget >= min) &&
        (!max || t.budget <= max)));
      // Stable, so ties stay newest first.
      const [column, ascending] = feedSorts[sort ?? "newest"];
      all.sort((a, b) => (ascending ? 1 : -1) * (column === "created_at" ? a.created_at.localeCompare(b.created_at) : a[column] - b[column]));
      const start = Number(cursor ?? 0);
      const rows = all.slice(start, start + feedPageSize).map(withNames);
      return { rows: structuredClone(rows), next: start + feedPageSize < all.length ? String(start + feedPageSize) : null };
    },
    async task(taskId) {
      const t = load().tasks.find((x) => x.id === taskId);
      if (!t) return null;
      const uid = sessionId();
      const visible = t.status === "open" || (uid && (t.poster_id === uid || t.helper_id === uid || can("view_tasks") || load().bids.some((b) => b.task_id === t.id && b.helper_id === uid)));
      return visible ? structuredClone(withNames(t)) : null;
    },
    async bids(taskId) {
      const uid = sessionId();
      if (!uid) return [];
      const all = taskOf(taskId).poster_id === uid || can("view_tasks");
      return structuredClone(load().bids.filter((b) => b.task_id === taskId && b.status !== "withdrawn" && (all || b.helper_id === uid)).sort((a, b) => a.amount - b.amount).map(withHelper));
    },
    postedBy: async (userId) => read((d) => newest(d.tasks.filter((t) => t.poster_id === userId)).map(withNames)),
    assignedTo: async (userId) => read((d) => newest(d.tasks.filter((t) => t.helper_id === userId)).map(withNames)),
    bidsBy: async (userId) => read((d) => newest(d.bids.filter((b) => b.helper_id === userId && b.status !== "withdrawn")).map((b) => ({ ...withHelper(b), task: withNames(taskOf(b.task_id)) }))),

    places: async () => structuredClone(demoPlaces),
    myLocation: async () => read((d) => d.userLocations.find((l) => l.user_id === signedIn()) ?? null),
    async saveLocation({ lat, lng, accuracy }, resume) {
      tx((d) => {
        const me = actor();
        const l = d.userLocations.find((x) => x.user_id === me);
        if (!l) d.userLocations.push({ user_id: me, lat, lng, accuracy, sharing: true, paused: false, updated_at: now() });
        else if (resume || !l.paused) Object.assign(l, { lat, lng, accuracy, sharing: l.sharing || l.paused, paused: false, updated_at: now() });
      });
    },
    async setLocationSharing(on) {
      tx((d) => {
        const l = d.userLocations.find((x) => x.user_id === actor());
        if (l) l.sharing = on;
      });
    },
    async clearLocation() {
      tx((d) => {
        const me = actor();
        d.userLocations = d.userLocations.filter((x) => x.user_id !== me);
        d.userLocations.push({ user_id: me, lat: null, lng: null, accuracy: null, sharing: false, paused: true, updated_at: now() });
      });
    },
    taskLocation: async (taskId) => read((d) => {
      const uid = signedIn();
      const t = taskOf(taskId);
      const allowed = t.poster_id === uid || can("view_tasks") || (t.helper_id === uid && t.status !== "open" && t.status !== "cancelled");
      return (allowed && d.taskLocations.find((l) => l.task_id === taskId)) || null;
    }),
    async geocode(query) {
      // Demo mode has no lookup service: it answers from the built-in places.
      if ("q" in query) {
        const [area] = query.q.toLowerCase().split(",");
        const found = demoPlaces.find((p) => (p.area ?? p.district).toLowerCase() === area.trim()) ?? demoPlaces.find((p) => !p.area && query.q.toLowerCase().includes(p.district.toLowerCase()));
        return found ? { lat: found.lat, lng: found.lng, label: found.area ?? found.district } : null;
      }
      const near = nearestPlace(demoPlaces, query);
      return near ? { area: near.place.area, label: near.place.area ?? near.place.district } : null;
    },
    async createTask(draft) {
      const added = await Promise.all(draft.files.map((f) => dataUrl(f)));
      return tx((d) => {
        const uid = actor();
        if (profileOf(uid).role === "helper") fail("not_allowed");
        if (!secretOf(uid).address?.trim()) fail("location_required");
        requirePolicy(uid);
        checkTask(draft);
        const { keep, files, location, ...row } = draft;
        const taskId = id();
        saveSpot(d, taskId, location);
        d.tasks.push({ ...row, ...approxPoint(row.district, row.area, row.show_area, location), title: row.title.trim(), description: row.description.trim(), id: taskId, poster_id: uid, payment_type: "wallet", photos: [...keep, ...added.slice(0, files.length)], status: "open", helper_id: null, accepted_bid_id: null, agreed_amount: null, work_done: false, poster_reviewed: false, helper_reviewed: false, disputed: false, bids_count: 0, created_at: now(), updated_at: now() });
        return taskId;
      });
    },
    async updateTask(taskId, draft) {
      const added = await Promise.all(draft.files.map((f) => dataUrl(f)));
      tx((d) => {
        const t = taskOf(taskId);
        if (t.poster_id !== actor() || t.status !== "open") fail("not_allowed");
        checkTask(draft);
        const before = JSON.stringify([t.title, t.description, t.category_id, t.budget, t.district, t.area, t.photos]);
        const { keep, files, location, ...row } = draft;
        saveSpot(d, taskId, location);
        Object.assign(t, row, approxPoint(row.district, row.area, row.show_area, location), { title: row.title.trim(), description: row.description.trim(), photos: [...keep, ...added.slice(0, files.length)], updated_at: now() });
        if (before !== JSON.stringify([t.title, t.description, t.category_id, t.budget, t.district, t.area, t.photos])) {
          load().bids.forEach((b) => {
            if (b.task_id === t.id && b.status === "pending") notify(b.helper_id, "task_updated", { title: t.title }, t.id);
          });
        }
      });
    },
    async placeBid(taskId, amount, hours, message) {
      tx((d) => {
        const me = actor();
        if (profileOf(me).role === "seeker") fail("not_allowed");
        requirePolicy(me);
        if (!secretOf(me).address?.trim()) fail("location_required");
        const t = taskOf(taskId);
        if (t.status !== "open" || t.poster_id === me) fail("not_allowed");
        checkBid(amount, hours, message);
        const old = d.bids.find((b) => b.task_id === taskId && b.helper_id === me);
        if (old && old.status !== "withdrawn") fail("already_bid");
        const values = { amount, delivery_hours: hours, message: message.trim(), status: "pending" as const, created_at: now(), updated_at: now() };
        if (old) Object.assign(old, values);
        else d.bids.push({ id: id(), task_id: taskId, helper_id: me, ...values });
        countBids(taskId);
        notify(t.poster_id, "new_bid", { title: t.title, amount: String(amount) }, t.id);
      });
    },
    async updateBid(bidId, amount, hours, message) {
      tx((d) => {
        const me = actor();
        const b = d.bids.find((x) => x.id === bidId && x.helper_id === me) ?? fail("not_found");
        if (b.status !== "pending" || taskOf(b.task_id).status !== "open") fail("not_allowed");
        checkBid(amount, hours, message);
        Object.assign(b, { amount, delivery_hours: hours, message: message.trim(), updated_at: now() });
      });
    },
    async withdrawBid(bidId) {
      tx((d) => {
        const me = actor();
        const b = d.bids.find((x) => x.id === bidId && x.helper_id === me) ?? fail("not_found");
        if (b.status !== "pending") fail("not_allowed");
        b.status = "withdrawn";
        countBids(b.task_id);
      });
    },
    async acceptBid(bidId) {
      tx((d) => {
        const me = actor();
        const b = d.bids.find((x) => x.id === bidId) ?? fail("not_found");
        const t = taskOf(b.task_id);
        if (t.poster_id !== me) fail("not_found");
        if (t.status !== "open" || b.status !== "pending") fail("not_allowed");
        if (t.payment_type === "wallet") {
          const w = walletOf(me);
          if (w.balance < b.amount) fail("insufficient_balance");
          w.balance -= b.amount;
          w.locked += b.amount;
          record(me, "escrow_hold", b.amount, t);
        }
        d.bids.forEach((x) => {
          if (x.task_id === t.id && x.status === "pending") x.status = x.id === b.id ? "accepted" : "rejected";
        });
        Object.assign(t, { status: "assigned", helper_id: b.helper_id, accepted_bid_id: b.id, agreed_amount: b.amount, updated_at: now() });
        d.chats.push({ task_id: t.id, poster_id: t.poster_id, helper_id: b.helper_id, poster_unread: 0, helper_unread: 0, last_message: null, last_message_at: null, created_at: now() });
        notify(b.helper_id, "bid_accepted", { title: t.title, amount: String(b.amount) }, t.id);
      });
    },
    async startWork(taskId) {
      tx(() => {
        const me = actor();
        const t = taskOf(taskId);
        if (t.helper_id !== me) fail("not_found");
        if (t.status !== "assigned") fail("not_allowed");
        frozen(t);
        t.status = "in_progress";
      });
    },
    async markDone(taskId) {
      tx(() => {
        const me = actor();
        const t = taskOf(taskId);
        if (t.helper_id !== me) fail("not_found");
        if (t.status !== "in_progress") fail("not_allowed");
        frozen(t);
        t.work_done = true;
        notify(t.poster_id, "work_done", { title: t.title }, t.id);
      });
    },
    async releasePayment(taskId) {
      tx(() => {
        const me = actor();
        const t = taskOf(taskId);
        if (t.poster_id !== me) fail("not_found");
        if (t.status !== "in_progress" || !t.work_done) fail("not_allowed");
        frozen(t);
        const pay = payHelper(t);
        if (t.payment_type === "wallet") notify(t.helper_id!, "payment_released", { title: t.title, amount: String(pay) }, t.id);
      });
    },
    async cancelTask(taskId) {
      tx(() => {
        const me = actor();
        const t = taskOf(taskId);
        if (t.poster_id !== me) fail("not_found");
        if (t.status !== "open" && t.status !== "assigned") fail("not_allowed");
        frozen(t);
        if (t.status === "assigned") refundEscrow(t);
        closeBids(t.id);
        t.status = "cancelled";
      });
    },
    async review(taskId, rating, comment) {
      tx((d) => {
        const me = actor();
        const t = taskOf(taskId);
        if (!t.helper_id || (me !== t.poster_id && me !== t.helper_id)) fail("not_found");
        const byPoster = me === t.poster_id;
        if (t.status !== "completed" || (byPoster ? t.poster_reviewed : t.helper_reviewed)) fail("not_allowed");
        if (rating < 1 || rating > 5) fail("out_of_range");
        const other = byPoster ? t.helper_id! : t.poster_id;
        d.reviews.push({ id: id(), task_id: t.id, reviewer_id: me, reviewee_id: other, reviewee_role: byPoster ? "helper" : "seeker", rating, comment: comment.trim(), created_at: now() });
        notify(other, "new_review", { title: t.title, name: profileOf(me).full_name, rating: String(rating) }, t.id);
        const theirs = d.reviews.filter((r) => r.reviewee_id === other);
        Object.assign(profileOf(other), { rating: Math.round((theirs.reduce((s, r) => s + r.rating, 0) / theirs.length) * 10) / 10, reviews_count: theirs.length });
        const side = byPoster ? "helper" : "seeker";
        const same = theirs.filter((r) => r.reviewee_role === side);
        const average = Math.round((same.reduce((s, r) => s + r.rating, 0) / same.length) * 10) / 10;
        Object.assign(profileOf(other), { [`${side}_rating`]: average, [`${side}_reviews_count`]: same.length });
        if (byPoster) t.poster_reviewed = true;
        else t.helper_reviewed = true;
      });
    },
    async dispute(taskId) {
      const uid = signedIn();
      const t = taskOf(taskId);
      if (uid !== t.poster_id && uid !== t.helper_id && !can("view_disputes")) return null;
      return read((d) => newest(d.disputes.filter((x) => x.task_id === taskId))[0] ?? null);
    },
    async openDispute(taskId, reason, files) {
      const evidence = await Promise.all(files.map((f) => dataUrl(f)));
      tx((d) => {
        const me = actor();
        const t = taskOf(taskId);
        if (!t.helper_id || (me !== t.poster_id && me !== t.helper_id)) fail("not_found");
        if ((t.status !== "assigned" && t.status !== "in_progress") || t.disputed) fail("not_allowed");
        if (reason.trim().length < 10 || reason.trim().length > 1000 || evidence.length > 5) fail("out_of_range");
        d.disputes.push({ id: id(), task_id: t.id, opened_by: me, reason: reason.trim(), evidence, response: null, response_evidence: [], status: "open", admin_note: null, resolved_by: null, resolved_at: null, created_at: now() });
        t.disputed = true;
        notify(me === t.poster_id ? t.helper_id! : t.poster_id, "dispute_opened", { title: t.title }, t.id);
      });
    },
    async respondDispute(disputeId, response, files) {
      const evidence = await Promise.all(files.map((f) => dataUrl(f)));
      tx((d) => {
        const me = actor();
        const x = d.disputes.find((v) => v.id === disputeId) ?? fail("not_found");
        const t = taskOf(x.task_id);
        if (me !== t.poster_id && me !== t.helper_id) fail("not_found");
        if (me === x.opened_by || x.status !== "open" || x.response !== null) fail("not_allowed");
        if (!response.trim() || response.trim().length > 1000 || evidence.length > 5) fail("out_of_range");
        x.response = response.trim();
        x.response_evidence = evidence;
      });
    },

    wallet: async () => read(() => walletOf(signedIn())),
    transactions: async () => read((d) => newest(d.transactions.filter((t) => t.user_id === signedIn()))),
    withdrawals: async () => read((d) => newest(d.withdrawals.filter((t) => t.user_id === signedIn()))),
    async topUp(amount) {
      tx((d) => {
        const me = actor();
        const s = d.settings;
        if (!s.allow_dev_top_up) fail("top_up_disabled");
        if (!(amount >= s.top_up_min && amount <= s.top_up_max)) fail("out_of_range");
        walletOf(me).balance += amount;
        record(me, "top_up", amount, undefined, "shurjoPay");
        notify(me, "top_up", { amount: String(amount) });
      });
    },
    async withdraw(amount, method, account) {
      tx((d) => {
        const me = actor();
        if (!(amount >= d.settings.withdraw_min)) fail("out_of_range");
        const value = account.trim();
        if (value.length < 4 || value.length > 40) fail("out_of_range");
        const w = walletOf(me);
        if (w.balance < amount) fail("insufficient_balance");
        if (secretOf(me).withdraw_blocked) fail("withdraw_blocked");
        w.balance -= amount;
        d.withdrawals.push({ id: id(), user_id: me, amount, method, account: value, status: "pending", admin_note: null, reviewed_by: null, reviewed_at: null, created_at: now() });
        record(me, "withdrawal", amount, undefined, `${method[0].toUpperCase()}${method.slice(1)} ••${value.slice(-4)}`);
      });
    },
    paymentMethods: async () => read((d) => newest(d.methods.filter((m) => m.user_id === signedIn())).sort((a, b) => Number(b.is_default) - Number(a.is_default))),
    async requestWalletCode(kind, phone) {
      tx((d) => {
        const me = actor();
        if (!/^01[3-9]\d{8}$/.test(phone)) fail("out_of_range");
        if (d.methods.some((m) => m.user_id === me && m.kind === kind && m.account === phone)) fail("duplicate");
        d.codes[`${me}:${kind}:${phone}`] = demoCode;
      });
    },
    async addWallet(kind, phone, code) {
      tx((d) => {
        const me = actor();
        if (d.codes[`${me}:${kind}:${phone}`] !== code) fail("invalid_otp");
        delete d.codes[`${me}:${kind}:${phone}`];
        d.methods.push({ id: id(), user_id: me, kind, account: phone, holder_name: null, bank_name: null, branch: null, verified: true, is_default: !d.methods.some((m) => m.user_id === me), created_at: now() });
      });
    },
    async addCard({ brand, last4, holderName, bankName }) {
      tx((d) => {
        const me = actor();
        const holder = holderName.trim();
        const bank = bankName.trim();
        if (!/^\d{4}$/.test(last4) || holder.length < 2 || bank.length < 2) fail("out_of_range");
        const account = `${brand} •••• ${last4}`;
        if (d.methods.some((m) => m.user_id === me && m.kind === "card" && m.account === account)) fail("duplicate");
        d.methods.push({ id: id(), user_id: me, kind: "card", account, holder_name: holder, bank_name: bank, branch: null, verified: false, is_default: !d.methods.some((m) => m.user_id === me), created_at: now() });
      });
    },
    async addBank({ bankName, holderName, account, branch }) {
      tx((d) => {
        const me = actor();
        const value = account.trim();
        if (value.length < 4 || value.length > 40) fail("out_of_range");
        if (d.methods.some((m) => m.user_id === me && m.kind === "bank" && m.account === value)) fail("duplicate");
        d.methods.push({ id: id(), user_id: me, kind: "bank", account: value, holder_name: holderName.trim() || null, bank_name: bankName.trim() || null, branch: branch.trim() || null, verified: false, is_default: !d.methods.some((m) => m.user_id === me), created_at: now() });
      });
    },
    async setDefaultMethod(methodId) {
      tx((d) => {
        const me = actor();
        if (!d.methods.some((m) => m.id === methodId && m.user_id === me)) fail("not_found");
        d.methods.forEach((m) => {
          if (m.user_id === me) m.is_default = m.id === methodId;
        });
      });
    },
    async removeMethod(methodId) {
      tx((d) => {
        const me = actor();
        const gone = d.methods.find((m) => m.id === methodId && m.user_id === me) ?? fail("not_found");
        d.methods = d.methods.filter((m) => m !== gone);
        const next = newest(d.methods.filter((m) => m.user_id === me))[0];
        if (gone.is_default && next) next.is_default = true;
      });
    },

    notifications: async () => read((d) => newest(d.notifications.filter((n) => n.user_id === signedIn()))),
    async markRead(notificationId) {
      tx((d) => d.notifications.forEach((n) => {
        if (n.user_id === signedIn() && (!notificationId || n.id === notificationId)) n.read = true;
      }));
    },
    conversation: async () => read(() => conversationOf(signedIn()) ?? null),
    async messages(conversationId) {
      const uid = signedIn();
      const staff = can("support_chat");
      return read((d) => d.conversations.some((c) => c.id === conversationId && (staff || c.user_id === uid)) ? d.messages.filter((m) => m.conversation_id === conversationId) : []);
    },
    async sendSupport(body) {
      tx((d) => {
        const me = actor();
        if (!conversationOf(me)) d.conversations.push({ id: id(), user_id: me, status: "open", assigned_to: null, last_message: null, last_message_at: now(), user_unread: 0, staff_unread: 0, created_at: now() });
        addMessage(conversationOf(me)!.id, false, body).staff_unread += 1;
      });
    },
    async markSupportRead(conversationId) {
      const uid = actor();
      const c = conversationId ? load().conversations.find((x) => x.id === conversationId) : conversationOf(uid);
      if (!c) return;
      const field = conversationId && can("support_chat") ? "staff_unread" : "user_unread";
      // Only write when something changes, so open chats do not loop.
      if (c[field] && (field === "staff_unread" || c.user_id === uid)) tx(() => void (conversationOf(c.user_id)![field] = 0));
    },
    policy: async () => read((d) => {
      const { version, published_at, documents } = latestPolicy(d);
      return { version, published_at, documents };
    }),
    policyState: async () => read((d) => ({
      latest: latestPolicy(d).version,
      required: requiredPolicy(d),
      accepted: d.acceptances.filter((a) => a.user_id === signedIn()).reduce<number | null>((max, a) => Math.max(max ?? 0, a.version), null),
    })),
    async acceptPolicies(version, language, context) {
      tx((d) => {
        const me = signedIn();
        if (!d.policies.some((v) => v.version === version) || version < requiredPolicy(d)) fail("out_of_range");
        if (d.acceptances.some((a) => a.user_id === me && a.version === version)) return;
        d.acceptances.push({ id: id(), user_id: me, version, accepted_at: now(), language, user_agent: navigator.userAgent.slice(0, 300), context });
      });
    },
    identity: async () => read((d) => newest(d.identities.filter((v) => v.user_id === signedIn()))[0] ?? null),
    async submitIdentity(selfie, front, back) {
      const [selfie_path, id_front_path, id_back_path] = await Promise.all([dataUrl(selfie, 600), dataUrl(front, 700), dataUrl(back, 700)]);
      tx((d) => {
        const me = actor();
        if (profileOf(me).verified || d.identities.some((v) => v.user_id === me && v.status === "pending")) fail("not_allowed");
        d.identities.push({ id: id(), user_id: me, selfie_path: selfie_path!, id_front_path: id_front_path!, id_back_path, status: "pending", reject_reason: null, reviewed_by: null, reviewed_at: null, created_at: now() });
      });
    },

    chats: async () => read((d) => {
      const me = signedIn();
      return d.chats
        .filter((c) => c.poster_id === me || c.helper_id === me)
        .sort((a, b) => (b.last_message_at ?? b.created_at).localeCompare(a.last_message_at ?? a.created_at))
        .map((c) => ({ ...c, task: { title: taskOf(c.task_id).title, status: taskOf(c.task_id).status }, poster: person(c.poster_id), helper: person(c.helper_id) }));
    }),
    chatMessages: async (taskId) => read((d) => (chatOf(taskId, signedIn()) ? d.chatMessages.filter((m) => m.task_id === taskId) : [])),
    async sendChat(taskId, raw, file) {
      // A video only lasts until the page is reloaded: browser storage is too small for one.
      const media_type = file ? (isChatVideo(file) ? "video" : "image") : null;
      const media_path = file ? (media_type === "video" ? URL.createObjectURL(file) : await dataUrl(file, 800)) : null;
      tx((d) => {
        const me = actor();
        const c = chatOf(taskId, me) ?? fail("not_found");
        const t = taskOf(taskId);
        if (t.status === "cancelled") fail("chat_closed");
        const body = raw.trim();
        if (body.length > 1000 || (!body && !media_path)) fail("out_of_range");
        d.chatMessages.push({ id: id(), task_id: taskId, sender_id: me, body, media_path, media_type, created_at: now() });
        const toPoster = me === c.helper_id;
        const unread = toPoster ? c.poster_unread : c.helper_unread;
        Object.assign(c, { last_message: body.slice(0, 120) || null, last_message_at: now(), ...(toPoster ? { poster_unread: unread + 1 } : { helper_unread: unread + 1 }) });
        if (!unread) notify(toPoster ? c.poster_id : c.helper_id, "chat_message", { title: t.title, name: profileOf(me).full_name }, taskId);
      });
    },
    async markChatRead(taskId) {
      const me = actor();
      const c = chatOf(taskId, me);
      // Only write when something changes, so an open chat does not loop.
      if (!c || !(c.poster_id === me ? c.poster_unread : c.helper_unread)) return;
      tx(() => {
        const chat = chatOf(taskId, me)!;
        if (chat.poster_id === me) chat.poster_unread = 0;
        else chat.helper_unread = 0;
      });
    },
    liveLocations: async (taskId) => read((d) => {
      const me = signedIn();
      const party = !!chatOf(taskId, me);
      const fresh = Date.now() - 15 * 60_000;
      return d.live.filter((l) => l.task_id === taskId && (l.user_id === me || (party && Date.parse(l.updated_at) > fresh)));
    }),
    async shareLive(taskId, { lat, lng, accuracy }) {
      tx((d) => {
        const me = actor();
        const t = taskOf(taskId);
        if ((t.poster_id !== me && t.helper_id !== me) || (t.status !== "assigned" && t.status !== "in_progress")) fail("not_allowed");
        d.live = [...d.live.filter((l) => l.task_id !== taskId || l.user_id !== me), { task_id: taskId, user_id: me, lat, lng, accuracy, updated_at: now() }];
      });
    },
    async stopLive(taskId) {
      tx((d) => {
        const me = signedIn();
        d.live = d.live.filter((l) => l.task_id !== taskId || l.user_id !== me);
      });
    },

    admin: {
      async stats() {
        requireStaff();
        const d = load();
        const since = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
        const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
        const counts: Record<string, number> = {};
        d.tasks.forEach((t) => (counts[t.status] = (counts[t.status] ?? 0) + 1));
        const perDay: Record<string, number> = {};
        d.tasks.filter((t) => t.created_at > since(30)).forEach((t) => (perDay[t.created_at.slice(0, 10)] = (perDay[t.created_at.slice(0, 10)] ?? 0) + 1));
        const pending = d.withdrawals.filter((w) => w.status === "pending" || w.status === "approved");
        return {
          users: { total: d.profiles.length, new_7d: d.profiles.filter((p) => p.created_at > since(7)).length, suspended: d.private.filter((p) => p.suspended_at).length },
          tasks: counts,
          tasks_new_7d: d.tasks.filter((t) => t.created_at > since(7)).length,
          disputes_open: d.disputes.filter((x) => x.status === "open").length,
          withdrawals_pending: { count: pending.length, amount: sum(pending.map((w) => w.amount)) },
          money: {
            wallet_balances: sum(d.wallets.map((w) => w.balance)),
            in_escrow: sum(d.wallets.map((w) => w.locked)),
            commission_total: sum(d.earnings.map((e) => e.commission)),
            commission_30d: sum(d.earnings.filter((e) => e.created_at > since(30)).map((e) => e.commission)),
            top_ups_30d: sum(d.transactions.filter((t) => t.kind === "top_up" && t.created_at > since(30)).map((t) => t.amount)),
          },
          tasks_per_day: Object.entries(perDay).sort().map(([day, count]) => ({ day, count })),
        };
      },
      async users(q) {
        need("view_users");
        const rows = newest(load().profiles)
          .map((p) => ({ ...p, details: load().private.find((x) => x.id === p.id) ?? null }))
          .filter((u) => matches(q, u.full_name, u.username, u.details?.phone))
          .filter((u) => !q.status || (q.status === "staff" ? u.details?.is_staff : q.status === "admin" ? u.details?.is_admin : u.role === q.status));
        return paged(rows, q);
      },
      async user(userId) {
        need("view_users");
        const d = load();
        const p = d.profiles.find((x) => x.id === userId);
        if (!p) return null;
        return structuredClone({
          ...p,
          details: secretOf(userId),
          wallet: can("money") ? walletOf(userId) : null,
          tasks: can("view_tasks") ? newest(d.tasks.filter((t) => t.poster_id === userId || t.helper_id === userId)).slice(0, 20).map(withNames) : [],
          identity: can("review_identity") ? (newest(d.identities.filter((v) => v.user_id === userId))[0] ?? null) : null,
          acceptances: d.acceptances.filter((a) => a.user_id === userId).sort((a, b) => b.version - a.version),
          transactions: can("money") ? newest(d.transactions.filter((t) => t.user_id === userId)).slice(0, 20) : [],
        });
      },
      async staff() {
        need("support_chat");
        return load().private.filter((p) => p.is_admin || (p.is_staff && p.permissions.includes("support_chat"))).map((p) => ({ id: p.id, full_name: profileOf(p.id).full_name }));
      },
      async setRoles(userId, isAdmin, isStaffRole, permissions = defaultPermissions) {
        tx(() => {
          if (userId === requireAdmin() && !isAdmin) fail("not_allowed");
          if (!permissions.every((p) => (allPermissions as readonly string[]).includes(p))) fail("out_of_range");
          change("profile_private", userId, secretOf(userId), { is_admin: isAdmin, is_staff: isStaffRole, permissions: isStaffRole ? permissions : [] });
        });
      },
      async suspend(userId, suspend, reason) {
        tx(() => {
          if (userId === need("manage_users")) fail("not_allowed");
          notStaffTarget(userId);
          change("profile_private", userId, secretOf(userId), { suspended_at: suspend ? now() : null, suspended_reason: suspend ? reason || null : null });
        });
      },
      async blockWithdrawals(userId, blocked) {
        tx(() => {
          need("manage_users");
          notStaffTarget(userId);
          change("profile_private", userId, secretOf(userId), { withdraw_blocked: blocked });
        });
      },
      async deleteUser(userId) {
        tx(() => {
          if (userId === requireAdmin()) fail("not_allowed");
          const gone = profileOf(userId).full_name;
          deleteUser(userId);
          audit("delete account", `profiles:${userId}`, {}, gone);
        });
      },
      async tasks(q) {
        need("view_tasks");
        return paged(newest(load().tasks.filter((t) => (!q.status || t.status === q.status) && matches(q, t.title))).map(withNames), q);
      },
      async cancelTask(taskId, reason) {
        tx(() => {
          need("cancel_tasks");
          const t = taskOf(taskId);
          notMine(t.poster_id, t.helper_id);
          if (t.status === "completed" || t.status === "cancelled" || t.disputed) fail("not_allowed");
          if (t.status !== "open") refundEscrow(t, reason.trim() ? `Cancelled by HelperBhai: ${reason.trim()}` : "Cancelled by HelperBhai");
          closeBids(t.id);
          change("tasks", t.id, t, { status: "cancelled" });
        });
      },
      async disputes(q) {
        need("view_disputes");
        const rows = newest(load().disputes.filter((x) => !q.status || (q.status === "open") === (x.status === "open")));
        return paged(rows.map((x) => ({ ...x, task: withNames(taskOf(x.task_id)) })), q);
      },
      async resolveDispute(disputeId, decision, note) {
        tx((d) => {
          const me = need("decide_disputes");
          if (decision === "open") fail("out_of_range");
          const x = d.disputes.find((v) => v.id === disputeId) ?? fail("not_found");
          if (x.status !== "open") fail("not_allowed");
          const t = taskOf(x.task_id);
          notMine(t.poster_id, t.helper_id);
          if (decision === "refund_poster") {
            refundEscrow(t, "Dispute refund");
            d.bids.forEach((b) => {
              if (b.task_id === t.id && b.status === "accepted") b.status = "rejected";
            });
            t.status = "cancelled";
          } else if (decision === "pay_helper") {
            t.work_done = true;
            payHelper(t, "Dispute decision");
          }
          t.disputed = false;
          change("disputes", x.id, x, { status: decision, admin_note: note || null, resolved_by: me, resolved_at: now() });
          notify(t.poster_id, "dispute_resolved", { title: t.title, decision }, t.id);
          notify(t.helper_id!, "dispute_resolved", { title: t.title, decision }, t.id);
        });
      },
      async identities(q) {
        need("review_identity");
        const rows = newest(load().identities.filter((v) => !q.status || v.status === q.status));
        return paged(rows.map((v) => {
          const p = profileOf(v.user_id);
          return { ...v, user: { full_name: p.full_name, photo_path: p.photo_path, username: p.username } };
        }), q);
      },
      async reviewIdentity(verificationId, approve, reason) {
        tx((d) => {
          need("review_identity");
          const me = actor();
          const v = d.identities.find((x) => x.id === verificationId) ?? fail("not_found");
          if (v.status !== "pending" || v.user_id === me) fail("not_allowed");
          if (approve && !v.id_back_path) fail("id_back_missing");
          change("identity_verifications", v.id, v, { status: approve ? "approved" : "rejected", reject_reason: approve ? null : reason || null, reviewed_by: me, reviewed_at: now() });
          if (approve) Object.assign(profileOf(v.user_id), { verified: true, verified_at: now() });
          notify(v.user_id, "identity_reviewed", { decision: v.status, reason });
        });
      },
      async conversations(q) {
        need("support_chat");
        const rows = [...load().conversations].filter((c) => !q.status || c.status === q.status).sort((a, b) => b.last_message_at.localeCompare(a.last_message_at));
        return paged(rows.map((c) => {
          const p = profileOf(c.user_id);
          return { ...c, user: { full_name: p.full_name, photo_path: p.photo_path } };
        }), q);
      },
      async reply(conversationId, body) {
        tx(() => {
          const me = actor();
          need("support_chat");
          const firstUnread = load().conversations.find((c) => c.id === conversationId)?.user_unread === 0;
          const c = addMessage(conversationId, true, body);
          c.user_unread += 1;
          c.staff_unread = 0;
          c.assigned_to ??= me;
          if (firstUnread) notify(c.user_id, "support_reply", { preview: body.trim().slice(0, 80) });
        });
      },
      async updateConversation(conversationId, status, assignedTo) {
        tx((d) => {
          actor();
          need("support_chat");
          if (assignedTo && !d.private.some((p) => p.id === assignedTo && (p.is_admin || (p.is_staff && p.permissions.includes("support_chat"))))) fail("not_allowed");
          const c = d.conversations.find((x) => x.id === conversationId) ?? fail("not_found");
          c.status = status;
          c.assigned_to = assignedTo ?? c.assigned_to;
        });
      },
      async withdrawals(q) {
        need("withdrawals");
        return paged(newest(load().withdrawals.filter((w) => !q.status || w.status === q.status)).map((w) => ({ ...w, user: name(w.user_id) })), q);
      },
      async decideWithdrawal(withdrawalId, approve, note) {
        tx((d) => {
          const me = need("withdrawals");
          const w = d.withdrawals.find((x) => x.id === withdrawalId) ?? fail("not_found");
          notMine(w.user_id);
          if (w.status !== "pending") fail("not_allowed");
          if (!approve) {
            walletOf(w.user_id).balance += w.amount;
            record(w.user_id, "refund", w.amount, undefined, "Withdrawal rejected");
          }
          change("withdrawals", w.id, w, { status: approve ? "approved" : "rejected", admin_note: note || null, reviewed_by: me, reviewed_at: now() });
        });
      },
      async completeWithdrawal(withdrawalId, reference) {
        tx((d) => {
          const me = need("withdrawals");
          const w = d.withdrawals.find((x) => x.id === withdrawalId) ?? fail("not_found");
          notMine(w.user_id);
          if (w.status !== "approved") fail("not_allowed");
          change("withdrawals", w.id, w, { status: "completed", admin_note: [w.admin_note, reference.trim()].filter(Boolean).join(" · ") || null, reviewed_by: me, reviewed_at: now() });
        });
      },
      async paymentMethods(q) {
        need("payout_methods");
        const rows = newest(load().methods.filter((m) => !q.status || m.verified === (q.status === "verified")));
        return paged(rows.map((m) => ({ ...m, user: name(m.user_id) })), q);
      },
      async verifyMethod(methodId, verified) {
        tx((d) => {
          need("payout_methods");
          const m = d.methods.find((x) => x.id === methodId) ?? fail("not_found");
          notMine(m.user_id);
          change("payment_methods", m.id, m, { verified });
        });
      },
      async transactions(q) {
        need("money");
        return paged(newest(load().transactions.filter((t) => !q.status || t.kind === q.status)).map((t) => ({ ...t, user: name(t.user_id) })), q);
      },
      async earnings(q) {
        need("money");
        return paged(newest(load().earnings).map((e) => ({ ...e, task: { title: taskOf(e.task_id).title } })), q);
      },
      async categories() {
        need("categories");
        return read((d) => [...d.categories].sort((a, b) => a.sort_order - b.sort_order));
      },
      async saveCategory(category, fresh) {
        tx((d) => {
          need("categories");
          if (!/^[a-z0-9_]{2,40}$/.test(category.id) || !/^#[0-9A-Fa-f]{6}$/.test(category.color)) fail("out_of_range");
          const old = d.categories.find((c) => c.id === category.id);
          if (fresh) {
            if (old) fail("duplicate");
            d.categories.push(category);
            audit("insert categories", `categories:${category.id}`, category);
          } else {
            change("categories", category.id, old ?? fail("not_found"), category);
          }
        });
      },
      async uploadCategoryIcon(_categoryId, file) {
        return await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("bad_file"));
          reader.onerror = () => reject(new Error("bad_file"));
          reader.readAsDataURL(file);
        });
      },
      policyVersions: async () => {
        need("settings");
        return read((d) => d.policies
          .map(({ version, published_at, requires_acceptance, note, published_by }) => ({ version, published_at, requires_acceptance, note, publisher: name(published_by) }))
          .sort((a, b) => b.version - a.version));
      },
      policyVersion: async (version) => {
        need("settings");
        return read((d) => d.policies.find((v) => v.version === version)?.documents ?? fail("not_found"));
      },
      async publishPolicy(base, pages, requiresAcceptance, note) {
        tx((d) => {
          need("settings");
          const from = latestPolicy(d);
          if (base !== from.version) fail("policy_changed");
          const valid = (p: PolicyDocument) => from.documents.some((x) => x.slug === p.slug)
            && [p.title.en, p.title.bn].every((v) => v.trim() && v.trim().length <= 120)
            && [p.body.en, p.body.bn].every((v) => v.trim() && v.trim().length <= 40000);
          if (!pages.length || new Set(pages.map((p) => p.slug)).size !== pages.length || !pages.every(valid) || note.trim().length > 300) fail("out_of_range");
          const version = from.version + 1;
          const documents = from.documents.map((old) => {
            const p = pages.find((x) => x.slug === old.slug);
            return p ? { ...old, title: { en: p.title.en.trim(), bn: p.title.bn.trim() }, body: { en: p.body.en.trim(), bn: p.body.bn.trim() } } : old;
          });
          d.policies.push({ version, published_at: now(), documents, requires_acceptance: requiresAcceptance, note: note.trim() || null, published_by: sessionId() });
          audit("insert policy_versions", `policy_versions:${version}`, { version, requires_acceptance: requiresAcceptance, note: note.trim() || null, pages: pages.map((p) => p.slug) });
        });
      },
      async categoryTaskCount(categoryId) {
        need("categories");
        return load().tasks.filter((t) => t.category_id === categoryId).length;
      },
      async deleteCategory(categoryId, moveTo) {
        tx((d) => {
          need("categories");
          if (categoryId === "other" || categoryId === moveTo) fail("not_allowed");
          if (!d.categories.some((c) => c.id === categoryId)) fail("not_found");
          const tasks = d.tasks.filter((t) => t.category_id === categoryId);
          if (tasks.length && !d.categories.some((c) => c.id === moveTo)) fail("category_in_use");
          tasks.forEach((t) => (t.category_id = moveTo!));
          const gone = d.categories.find((c) => c.id === categoryId)!;
          d.categories = d.categories.filter((c) => c.id !== categoryId);
          audit("delete categories", `categories:${categoryId}`, gone);
        });
      },
      async saveSettings(settings) {
        tx((d) => {
          need("settings");
          const next = { ...d.settings, ...settings, updated_at: now() };
          if (next.commission_percent < 0 || next.commission_percent > 50) fail("out_of_range");
          if (next.support_whatsapp && !/^\+?[0-9]{8,15}$/.test(next.support_whatsapp)) fail("out_of_range");
          const risky = next.show_test_otp !== d.settings.show_test_otp || next.allow_dev_top_up !== d.settings.allow_dev_top_up;
          if (risky && !secretOf(signedIn()).is_admin) fail("not_allowed");
          const diff = changes(d.settings, next);
          d.settings = next;
          if (Object.keys(diff).length) audit("update app_settings", "app_settings:true", diff);
        });
      },
      async audit(q) {
        need("activity_log");
        const tables = q.status ? activityTables(q.status) : null;
        const { since, before } = activityDays(q);
        const rows = load().audit.filter(
          (a) => matches(q, a.actor_name, a.subject_name, a.label) && (!tables || tables.includes(a.target.split(":")[0])) && (!since || a.created_at >= since) && (!before || a.created_at < before),
        );
        return paged(newest(rows), q);
      },
    },
  };
}

