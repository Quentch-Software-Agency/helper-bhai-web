import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { feedPageSize, feedSorts, toStoredPhone } from "@/lib/rules";
import { activityDays, activityTables } from "@/lib/activity";
import { ApiError, errorCodes, fail, type ErrorCode } from "./errors";
import { isChatVideo, toJpeg } from "./images";
import { adminPageSize, type Api, type Bid, type BidLocation, type ChatSummary, type GeoResult, type ListQuery, type Listing, type MyBid, type Task, type TaskDraft, type Topic, type Policy, type PolicyVersion } from "./types";

const TASK = "*, distance_km, poster:profiles!tasks_poster_id_fkey(full_name, verified), helper:profiles!tasks_helper_id_fkey(full_name)" as const;
const BID = "*, helper:profiles!bids_helper_id_fkey(full_name, rating:helper_rating, completed_jobs, verified, photo_path)" as const;
const DEVICES = "hb.devices";

type Failure = { message?: string; code?: string; status?: number };

function toError(error: Failure): ApiError {
  const message = error.message ?? "";
  if ((errorCodes as readonly string[]).includes(message)) return new ApiError(message as ErrorCode);
  if (error.code === "over_request_rate_limit" || error.code === "over_sms_send_rate_limit" || error.status === 429) return new ApiError("too_many_attempts");
  if (error.code === "invalid_credentials") return new ApiError("invalid_credentials");
  if (error.code === "otp_expired") return new ApiError("invalid_otp");
  if (error.code === "23505") return new ApiError("duplicate");
  if (error.code === "42501") return new ApiError("not_allowed");
  if (error.code === "23514") return new ApiError("out_of_range");
  if (/fetch|network/i.test(message)) return new ApiError("network");
  return new ApiError("unknown");
}

/** Unwraps a Supabase response, turning its error into an ApiError. */
function ok<T>(response: { data: T; error: Failure | null }): NonNullable<T> {
  if (response.error) throw toError(response.error);
  return response.data as NonNullable<T>;
}
function check(response: { error: Failure | null }) {
  if (response.error) throw toError(response.error);
}
function listing<T>(response: { data: unknown; count: number | null; error: Failure | null }): Listing<T> {
  check(response);
  return { rows: (response.data ?? []) as T[], total: response.count ?? 0 };
}
const range = (q: ListQuery) => {
  const from = ((q.page ?? 1) - 1) * adminPageSize;
  return [from, from + adminPageSize - 1] as const;
};
// Quoted in PostgREST filters, so strip the characters that would end the quote.
const clean = (s: string | undefined) => s?.replace(/["\\]/g, "").trim() ?? "";

export function supabaseApi(db: SupabaseClient<Database>): Api {
  const uid = async () => (await db.auth.getSession()).data.session?.user.id ?? fail("not_signed_in");
  const trusted = (): string[] => JSON.parse(localStorage.getItem(DEVICES) ?? "[]");
  const trust = (id: string) => localStorage.setItem(DEVICES, JSON.stringify([...new Set([...trusted(), id])]));
  const sendCode = async (phone: string, create: boolean, data?: object) =>
    check(await db.auth.signInWithOtp({ phone: toStoredPhone(phone), options: { shouldCreateUser: create, data } }));
  const verify = async (phone: string, code: string) =>
    check(await db.auth.verifyOtp({ phone: toStoredPhone(phone), token: code, type: "sms" }));

  async function upload(bucket: string, name: string, file: File) {
    const path = `${await uid()}/${name}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}.jpg`;
    check(await db.storage.from(bucket).upload(path, await toJpeg(file), { contentType: "image/jpeg" }));
    return path;
  }
  const uploadAll = (bucket: string, name: string, files: File[]) => Promise.all(files.map((f) => upload(bucket, name, f)));

  async function setTaskLocation(taskId: string, { location }: TaskDraft) {
    check(await db.rpc("set_task_location", {
      p_task_id: taskId, p_lat: location.lat ?? undefined, p_lng: location.lng ?? undefined, p_address: location.address.trim() || undefined,
    }));
  }

  async function removeOwnFiles(bucket: "avatars" | "task-photos" | "identity", userId: string) {
    const storage = db.storage.from(bucket);
    const listed = await storage.list(userId, { limit: 1000 });
    if (listed.error) throw toError(listed.error);
    const paths = (listed.data ?? [])
      .filter((file) => file.id)
      .map((file) => `${userId}/${file.name}`);
    if (paths.length) check(await storage.remove(paths));
  }

  async function taskRow(draft: TaskDraft) {
    const { title, description, category_id, budget, district, area, show_area, keep, files } = draft;
    // The position is saved on its own (setTaskLocation).
    return { category_id, budget, district, area, show_area, title: title.trim(), description: description.trim(), photos: [...keep, ...(await uploadAll("task-photos", "task", files))] };
  }

  return {
    demo: false,

    subscribe(changed) {
      const tables: Record<string, Topic> = {
        tasks: "tasks", bids: "tasks", wallets: "wallet", notifications: "notifications",
        support_conversations: "support", support_messages: "support",
        task_chats: "chat", chat_messages: "chat", live_locations: "live",
      };
      const channel = db.channel("web-changes");
      for (const [table, topic] of Object.entries(tables)) {
        channel.on("postgres_changes", { event: "*", schema: "public", table }, () => changed(topic));
      }
      channel.subscribe();
      return () => void db.removeChannel(channel);
    },

    photoUrl: (bucket, path) => (!path ? null : path.startsWith("http") ? path : db.storage.from(bucket).getPublicUrl(path).data.publicUrl),
    privateUrl: async (bucket, path) => (path ? ((await db.storage.from(bucket).createSignedUrl(path, 600)).data?.signedUrl ?? null) : null),

    async me() {
      const id = (await db.auth.getSession()).data.session?.user.id;
      if (!id) return null;
      const [profile, details] = await Promise.all([
        db.from("profiles").select().eq("id", id).maybeSingle(),
        db.from("profile_private").select().eq("id", id).maybeSingle(),
      ]);
      check(profile);
      check(details);
      // A half-finished sign up has no signed_up_at; treat it as signed out.
      if (!profile.data || !details.data || details.data.deleted_at || !details.data.signed_up_at) return null;
      return { id, profile: profile.data, details: details.data };
    },

    async signIn(identifier, password) {
      const value = identifier.trim();
      if (/^01\d{9}$/.test(value)) {
        check(await db.auth.signInWithPassword({ phone: toStoredPhone(value), password }));
      } else {
        const { data, error } = await db.functions.invoke<{ refresh_token?: string }>("sign-in-username", { body: { username: value, password } });
        const status = (error as { context?: Response } | null)?.context?.status;
        if (status === 429) fail("too_many_attempts");
        if (error || !data?.refresh_token) fail(error && !status ? "network" : "invalid_credentials");
        check(await db.auth.refreshSession({ refresh_token: data!.refresh_token! }));
      }
      const user = (await db.auth.getUser()).data.user ?? fail("unknown");
      if (trusted().includes(user.id)) return {};
      // Unknown device: confirm by SMS before keeping the session.
      const phone = `0${(user.phone ?? "").replace(/^\+?880/, "")}`;
      check(await db.auth.signOut({ scope: "local" }));
      await sendCode(phone, false);
      return { device: { phone } };
    },

    async verifyDevice(phone, code) {
      await verify(phone, code);
      trust(await uid());
    },

    async startSignUp({ phone, username }) {
      const taken = ok(await db.rpc("check_sign_up", { p_phone: toStoredPhone(phone), p_username: username })) as { phone_taken: boolean; username_taken: boolean };
      if (taken.phone_taken) fail("phone_taken");
      if (taken.username_taken) fail("username_taken");
      await sendCode(phone, true, { pending_sign_up: true });
    },

    async finishSignUp({ name, phone, password, username, role }, code) {
      // The code is spent once verified, so a retry only repeats the later steps.
      const current = (await db.auth.getSession()).data.session?.user.phone;
      if (current !== toStoredPhone(phone)) await verify(phone, code);
      const updated = await db.auth.updateUser({ password });
      if (updated.error && updated.error.code !== "same_password") throw toError(updated.error);
      check(await db.rpc("complete_sign_up", { p_full_name: name, p_role: role, p_username: username || undefined }));
      trust(await uid());
    },

    async startReset(phone) {
      try {
        await sendCode(phone, false);
      } catch (error) {
        // Do not reveal whether the number has an account.
        if ((error as ApiError).code === "too_many_attempts" || (error as ApiError).code === "network") throw error;
      }
    },

    async finishReset(phone, code, password) {
      await verify(phone, code);
      check(await db.auth.updateUser({ password }));
      trust(await uid());
      check(await db.auth.signOut());
    },

    async testCode(phone) {
      const { data } = await db.rpc("test_otp", { p_phone: toStoredPhone(phone) });
      return data || null;
    },
    resendCode: (phone) => sendCode(phone, false),

    async signOut(everywhere) {
      if (everywhere) localStorage.removeItem(DEVICES);
      check(await db.auth.signOut({ scope: everywhere ? "global" : "local" }));
    },

    async changePassword(current, next) {
      const phone = (await db.auth.getUser()).data.user?.phone ?? fail("not_signed_in");
      if ((await db.auth.signInWithPassword({ phone, password: current })).error) fail("wrong_password");
      check(await db.auth.updateUser({ password: next }));
    },

    async startPhoneChange(password, phone) {
      const current = (await db.auth.getUser()).data.user?.phone ?? fail("not_signed_in");
      if ((await db.auth.signInWithPassword({ phone: current, password })).error) fail("wrong_password");
      const taken = ok(await db.rpc("check_sign_up", { p_phone: toStoredPhone(phone) })) as { phone_taken: boolean };
      if (taken.phone_taken) fail("phone_taken");
      const { data, error } = await db.auth.updateUser({ phone: toStoredPhone(phone) });
      if (error) throw toError(error);
      // With phone confirmations off the number changes at once.
      return data.user?.phone === toStoredPhone(phone);
    },

    async finishPhoneChange(phone, code) {
      check(await db.auth.verifyOtp({ phone: toStoredPhone(phone), token: code, type: "phone_change" }));
    },

    async updateProfile({ full_name, role, email, address, service_area, about_me, skills, work_experience, service_categories, photo }) {
      const id = await uid();
      const profile = { full_name, role, about_me, skills, work_experience, service_categories, photo_path: photo ? await upload("avatars", "avatar", photo) : undefined };
      if (Object.values(profile).some((v) => v !== undefined)) check(await db.from("profiles").update(profile).eq("id", id));
      if (email !== undefined || address !== undefined || service_area !== undefined) check(await db.from("profile_private").update({ email, address, service_area }).eq("id", id));
    },
    async setActiveMode(mode) {
      check(await db.rpc("set_active_mode", { p_mode: mode }));
    },

    async deleteAccount() {
      const id = await uid();
      for (const bucket of ["avatars", "task-photos", "identity"] as const) {
        await removeOwnFiles(bucket, id);
      }
      check(await db.rpc("delete_my_account"));
      await db.auth.signOut({ scope: "local" });
    },

    settings: async () => ok(await db.from("app_settings").select().single()),
    categories: async () => ok(await db.from("categories").select().eq("active", true).order("sort_order")),
    profile: async (id) => (await db.from("profiles").select().eq("id", id).maybeSingle()).data,
    async stats(id) {
      const rows = ok(await db.rpc("user_stats", { p_user_id: id }));
      return rows[0] ?? { tasks_done: 0, rating: null, reviews: 0 };
    },
    reviews: async (userId) =>
      ok(await db.from("reviews").select("*, reviewer:profiles!reviews_reviewer_id_fkey(full_name)").eq("reviewee_id", userId).order("created_at", { ascending: false }).limit(50)),

    bidLocations: async (taskId) => ok(await db.rpc("bid_locations", { p_task_id: taskId })) as BidLocation[],
    async openTasks({ category, district, search, within, min, max, sort, cursor }) {
      const current = await this.me();
      const seeker = current?.profile.role === "seeker" || (current?.profile.role === "both" && current.profile.active_mode === "seeker");
      // The database does the matching; filters, order and paging apply to its rows.
      const words = search?.trim();
      let query = words
        ? db.rpc("search_tasks", { p_query: words, p_mine: seeker }).select(TASK)
        : db.from("tasks").select(TASK);
      if (current && seeker) {
        query = query.eq("poster_id", current.id);
      } else {
        query = query.eq("status", "open");
        if (current) query = query.neq("poster_id", current.id);
      }
      if (category) query = query.eq("category_id", category);
      if (district) query = query.eq("district", district);
      if (within) query = query.lte("distance_km", within);
      if (min) query = query.gte("budget", min);
      if (max) query = query.lte("budget", max);
      // The cursor is the last row's value in this column, then its id.
      const [column, ascending] = feedSorts[sort ?? "newest"];
      const after = ascending ? "gt" : "lt";
      if (cursor) {
        const [value, id] = cursor.split("|");
        query = query.or(`${column}.${after}."${value}",and(${column}.eq."${value}",id.${after}.${id})`);
      }
      const rows = ok(await query.order(column, { ascending }).order("id", { ascending }).limit(feedPageSize)) as Task[];
      const last = rows.at(-1);
      return { rows, next: rows.length < feedPageSize || !last ? null : `${last[column]}|${last.id}` };
    },
    task: async (id) => {
      const response = await db.from("tasks").select(TASK).eq("id", id).maybeSingle();
      if (response.error && response.error.code !== "22P02") throw toError(response.error);
      return response.data as Task | null;
    },
    bids: async (taskId) => ok(await db.from("bids").select(BID).eq("task_id", taskId).neq("status", "withdrawn").order("amount")) as Bid[],
    postedBy: async (id) => ok(await db.from("tasks").select(TASK).eq("poster_id", id).order("created_at", { ascending: false })) as Task[],
    assignedTo: async (id) => ok(await db.from("tasks").select(TASK).eq("helper_id", id).order("created_at", { ascending: false })) as Task[],
    async bidsBy(id) {
      const rows = ok(await db.from("bids").select(`${BID}, task:tasks!bids_task_id_fkey(${TASK})`).eq("helper_id", id).neq("status", "withdrawn").order("created_at", { ascending: false }));
      return (rows as unknown as MyBid[]).filter((r) => r.task);
    },

    places: async () => ok(await db.from("places").select().order("id")),
    async myLocation() {
      const response = await db.from("user_locations").select().eq("user_id", await uid()).maybeSingle();
      check(response);
      return response.data;
    },
    saveLocation: async ({ lat, lng, accuracy }, resume) =>
      check(await db.rpc("save_my_location", { p_lat: lat, p_lng: lng, p_accuracy: accuracy, p_resume: resume })),
    setLocationSharing: async (on) => check(await db.rpc("set_location_sharing", { p_on: on })),
    clearLocation: async () => check(await db.rpc("delete_my_location")),
    async taskLocation(taskId) {
      const response = await db.from("task_locations").select().eq("task_id", taskId).maybeSingle();
      check(response);
      return response.data;
    },
    async geocode(query) {
      const { data, error } = await db.functions.invoke<{ result: GeoResult | null }>("geocode", { body: query });
      if (error) fail((error as { context?: Response }).context?.status === 429 ? "too_many_attempts" : "network");
      return data?.result ?? null;
    },
    async createTask(draft) {
      const poster_id = await uid();
      const row = ok(await db.from("tasks").insert({ poster_id, payment_type: "wallet", ...(await taskRow(draft)) }).select("id").single());
      // The task is posted either way; without this it shows at its area's centre.
      if (draft.location.lat != null || draft.location.address.trim()) await setTaskLocation(row.id, draft).catch(() => {});
      return row.id;
    },
    async updateTask(id, draft) {
      const rows = ok(await db.from("tasks").update(await taskRow(draft)).eq("id", id).select("id"));
      if (!rows.length) fail("not_allowed");
      await setTaskLocation(id, draft);
    },
    placeBid: async (taskId, amount, hours, message) =>
      check(await db.rpc("place_bid", { p_task_id: taskId, p_amount: amount, p_delivery_hours: hours, p_message: message.trim() })),
    updateBid: async (bidId, amount, hours, message) =>
      check(await db.rpc("update_bid", { p_bid_id: bidId, p_amount: amount, p_delivery_hours: hours, p_message: message.trim() })),
    withdrawBid: async (id) => check(await db.rpc("withdraw_bid", { p_bid_id: id })),
    acceptBid: async (id) => check(await db.rpc("accept_bid", { p_bid_id: id })),
    startWork: async (id) => check(await db.rpc("start_work", { p_task_id: id })),
    markDone: async (id) => check(await db.rpc("mark_done", { p_task_id: id })),
    releasePayment: async (id) => check(await db.rpc("release_payment", { p_task_id: id })),
    cancelTask: async (id) => check(await db.rpc("cancel_task", { p_task_id: id })),
    review: async (id, rating, comment) => check(await db.rpc("submit_review", { p_task_id: id, p_rating: rating, p_comment: comment.trim() })),
    async dispute(taskId) {
      const response = await db.from("disputes").select().eq("task_id", taskId).order("created_at", { ascending: false }).limit(1);
      return ok(response)[0] ?? null;
    },
    async openDispute(taskId, reason, files) {
      const paths = await uploadAll("dispute-evidence", "evidence", files);
      check(await db.rpc("open_dispute", { p_task_id: taskId, p_reason: reason.trim(), p_evidence: paths }));
    },
    async respondDispute(disputeId, response, files) {
      const paths = await uploadAll("dispute-evidence", "evidence", files);
      check(await db.rpc("respond_dispute", { p_dispute_id: disputeId, p_response: response.trim(), p_evidence: paths }));
    },

    async wallet() {
      const response = await db.from("wallets").select("balance, locked").eq("user_id", await uid()).maybeSingle();
      check(response);
      return response.data ?? { balance: 0, locked: 0 };
    },
    transactions: async () => ok(await db.from("wallet_transactions").select().eq("user_id", await uid()).order("created_at", { ascending: false }).limit(200)),
    withdrawals: async () => ok(await db.from("withdrawals").select().eq("user_id", await uid()).order("created_at", { ascending: false })),
    topUp: async (amount) => check(await db.rpc("dev_top_up", { p_amount: amount })),
    withdraw: async (amount, method, account) => check(await db.rpc("request_withdrawal", { p_amount: amount, p_method: method, p_account: account.trim() })),
    paymentMethods: async () =>
      ok(await db.from("payment_methods").select().eq("user_id", await uid()).order("is_default", { ascending: false }).order("created_at", { ascending: false })),
    requestWalletCode: async (kind, phone) => check(await db.rpc("request_wallet_code", { p_kind: kind, p_phone: phone })),
    async addWallet(kind, phone, code) {
      // A wrong code comes back empty (the server keeps count of tries).
      const row = ok(await db.rpc("add_wallet", { p_kind: kind, p_phone: phone, p_code: code })) as unknown as { id: string | null } | null;
      if (!row?.id) fail("invalid_otp");
    },
    addCard: async ({ brand, last4, holderName, bankName }) =>
      check(await db.rpc("add_card", { p_brand: brand, p_last4: last4, p_holder_name: holderName, p_bank_name: bankName })),
    addBank: async ({ bankName, holderName, account, branch }) =>
      check(await db.rpc("add_payment_method", { p_kind: "bank", p_account: account, p_holder_name: holderName, p_bank_name: bankName, p_branch: branch || undefined })),
    setDefaultMethod: async (id) => check(await db.rpc("set_default_payment_method", { p_method_id: id })),
    removeMethod: async (id) => check(await db.rpc("remove_payment_method", { p_method_id: id })),

    notifications: async () => ok(await db.from("notifications").select().eq("user_id", await uid()).order("created_at", { ascending: false }).limit(100)),
    async markRead(id) {
      if (id) check(await db.from("notifications").update({ read: true }).eq("id", id));
      else check(await db.rpc("mark_all_notifications_read"));
    },
    async conversation() {
      const response = await db.from("support_conversations").select().eq("user_id", await uid()).maybeSingle();
      check(response);
      return response.data;
    },
    messages: async (id) => ok(await db.from("support_messages").select().eq("conversation_id", id).order("id")),
    sendSupport: async (body) => check(await db.rpc("send_support_message", { p_body: body })),
    markSupportRead: async (id) => check(await db.rpc("mark_support_read", { p_conversation_id: id })),
    async policy() {
      const response = await db.from("policy_versions").select("version, published_at, documents").order("version", { ascending: false }).limit(1).single();
      return ok(response) as unknown as Policy;
    },
    async policyState() {
      const [latest, required, mine] = await Promise.all([
        db.from("policy_versions").select("version").order("version", { ascending: false }).limit(1),
        db.from("policy_versions").select("version").eq("requires_acceptance", true).order("version", { ascending: false }).limit(1),
        db.from("policy_acceptances").select("version").eq("user_id", await uid()).order("version", { ascending: false }).limit(1),
      ]);
      const top = (response: typeof latest) => (ok(response) as { version: number }[])[0]?.version;
      return { latest: top(latest) ?? 0, required: top(required) ?? 0, accepted: top(mine) ?? null };
    },
    acceptPolicies: async (version, language, context) =>
      check(await db.rpc("accept_policies", { p_version: version, p_language: language, p_context: context })),
    async identity() {
      const response = await db.from("identity_verifications").select().eq("user_id", await uid()).order("created_at", { ascending: false }).limit(1);
      return ok(response)[0] ?? null;
    },
    async submitIdentity(selfie, front, back) {
      const [s, f, b] = await Promise.all([
        upload("identity", "selfie", selfie),
        upload("identity", "front", front),
        upload("identity", "back", back),
      ]);
      check(await db.rpc("submit_identity_verification", { p_selfie_path: s, p_id_front_path: f, p_id_back_path: b }));
    },

    async chats() {
      const rows = ok(await db.from("task_chats")
        .select("*, task:tasks!task_chats_task_id_fkey(title, status), poster:profiles!task_chats_poster_id_fkey(full_name, photo_path), helper:profiles!task_chats_helper_id_fkey(full_name, photo_path)")
        .order("last_message_at", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }));
      return rows as unknown as ChatSummary[];
    },
    // The newest 200, oldest first.
    chatMessages: async (taskId) => ok(await db.from("chat_messages").select().eq("task_id", taskId).order("created_at", { ascending: false }).limit(200)).reverse(),
    async sendChat(taskId, body, file) {
      let path: string | undefined;
      let type: "image" | "video" | undefined;
      if (file) {
        type = isChatVideo(file) ? "video" : "image";
        const blob = type === "video" ? file : await toJpeg(file);
        const extension = type === "image" ? "jpg" : file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
        path = `${taskId}/${await uid()}/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${extension}`;
        check(await db.storage.from("chat-media").upload(path, blob, { contentType: type === "image" ? "image/jpeg" : file.type }));
      }
      check(await db.rpc("send_chat_message", { p_task_id: taskId, p_body: body.trim(), p_media_path: path, p_media_type: type }));
    },
    markChatRead: async (taskId) => check(await db.rpc("mark_chat_read", { p_task_id: taskId })),
    liveLocations: async (taskId) => ok(await db.from("live_locations").select().eq("task_id", taskId)),
    shareLive: async (taskId, { lat, lng, accuracy }) =>
      check(await db.rpc("share_live_location", { p_task_id: taskId, p_lat: lat, p_lng: lng, p_accuracy: accuracy })),
    stopLive: async (taskId) => check(await db.rpc("stop_live_location", { p_task_id: taskId })),

    admin: {
      stats: async () => ok(await db.rpc("admin_stats")) as never,
      async users(q) {
        const words = clean(q.search);
        const digits = /^\+?\d+$/.test(words) ? words.replace(/^\+?(88)?/, "") : "";
        // Phone search starts from the private table, name search from profiles.
        let query = db.from("profiles").select(digits || q.status === "staff" || q.status === "admin" ? "*, details:profile_private!inner(*)" : "*, details:profile_private(*)", { count: "exact" });
        if (q.status === "staff") query = query.eq("details.is_staff", true);
        else if (q.status === "admin") query = query.eq("details.is_admin", true);
        else if (q.status) query = query.eq("role", q.status as "both");
        if (digits) query = query.like("details.phone", `%${digits}%`);
        else if (words) query = query.or(`full_name.ilike."*${words}*",username.ilike."*${words}*"`);
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      async user(id) {
        const [profile, wallet, tasks, identity, transactions, acceptances] = await Promise.all([
          db.from("profiles").select("*, details:profile_private(*)").eq("id", id).maybeSingle(),
          db.from("wallets").select("balance, locked").eq("user_id", id).maybeSingle(),
          db.from("tasks").select(TASK).or(`poster_id.eq.${id},helper_id.eq.${id}`).order("created_at", { ascending: false }).limit(20),
          db.from("identity_verifications").select().eq("user_id", id).order("created_at", { ascending: false }).limit(1),
          db.from("wallet_transactions").select().eq("user_id", id).order("created_at", { ascending: false }).limit(20),
          db.from("policy_acceptances").select().eq("user_id", id).order("version", { ascending: false }),
        ]);
        check(profile);
        if (!profile.data) return null;
        return { ...(profile.data as never as object), wallet: wallet.data, tasks: ok(tasks) as Task[], identity: identity.data?.[0] ?? null, transactions: transactions.data ?? [], acceptances: acceptances.data ?? [] } as never;
      },
      staff: async () => ok(await db.rpc("support_staff")),
      setRoles: async (id, isAdmin, isStaff, permissions) =>
        check(await db.rpc("admin_set_roles", { p_user_id: id, p_is_admin: isAdmin, p_is_staff: isStaff, p_permissions: permissions })),
      suspend: async (id, suspend, reason) => check(await db.rpc("admin_suspend_user", { p_user_id: id, p_suspend: suspend, p_reason: reason || undefined })),
      blockWithdrawals: async (id, blocked) => check(await db.rpc("admin_block_withdrawals", { p_user_id: id, p_blocked: blocked })),
      deleteUser: async (id) => check(await db.rpc("admin_delete_user", { p_user_id: id })),
      async tasks(q) {
        let query = db.from("tasks").select(TASK, { count: "exact" });
        if (q.status) query = query.eq("status", q.status as Task["status"]);
        const words = clean(q.search);
        if (words) query = query.ilike("title", `%${words}%`);
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      cancelTask: async (id, reason) => check(await db.rpc("admin_cancel_task", { p_task_id: id, p_reason: reason || undefined })),
      async disputes(q) {
        let query = db.from("disputes").select(`*, task:tasks!disputes_task_id_fkey(${TASK})`, { count: "exact" });
        if (q.status === "open") query = query.eq("status", "open");
        if (q.status === "resolved") query = query.neq("status", "open");
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      resolveDispute: async (id, decision, note) => check(await db.rpc("resolve_dispute", { p_dispute_id: id, p_decision: decision, p_note: note || undefined })),
      async identities(q) {
        let query = db.from("identity_verifications").select("*, user:profiles!identity_verifications_user_id_fkey(full_name, photo_path, username)", { count: "exact" });
        if (q.status) query = query.eq("status", q.status as "pending");
        return listing(await query.order("created_at", { ascending: q.status === "pending" }).range(...range(q)));
      },
      reviewIdentity: async (id, approve, reason) => check(await db.rpc("review_identity_verification", { p_id: id, p_approve: approve, p_reason: reason || undefined })),
      async conversations(q) {
        let query = db.from("support_conversations").select("*, user:profiles!support_conversations_user_id_fkey(full_name, photo_path)", { count: "exact" });
        if (q.status) query = query.eq("status", q.status as "open");
        return listing(await query.order("last_message_at", { ascending: false }).range(...range(q)));
      },
      reply: async (id, body) => check(await db.rpc("reply_support", { p_conversation_id: id, p_body: body })),
      updateConversation: async (id, status, assignedTo) =>
        check(await db.rpc("update_support_conversation", { p_conversation_id: id, p_status: status, p_assigned_to: assignedTo })),
      async withdrawals(q) {
        let query = db.from("withdrawals").select("*, user:profiles!withdrawals_user_id_fkey(full_name)", { count: "exact" });
        if (q.status) query = query.eq("status", q.status as "pending");
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      decideWithdrawal: async (id, approve, note) => check(await db.rpc("admin_decide_withdrawal", { p_id: id, p_approve: approve, p_note: note || undefined })),
      completeWithdrawal: async (id, reference) => check(await db.rpc("admin_complete_withdrawal", { p_id: id, p_reference: reference || undefined })),
      async paymentMethods(q) {
        let query = db.from("payment_methods").select("*, user:profiles!payment_methods_user_id_fkey(full_name)", { count: "exact" });
        if (q.status) query = query.eq("verified", q.status === "verified");
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      verifyMethod: async (id, verified) => check(await db.rpc("admin_verify_payment_method", { p_id: id, p_verified: verified })),
      async transactions(q) {
        let query = db.from("wallet_transactions").select("*, user:profiles!wallet_transactions_user_id_fkey(full_name)", { count: "exact" });
        if (q.status) query = query.eq("kind", q.status as "top_up");
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
      earnings: async (q) =>
        listing(await db.from("platform_earnings").select("*, task:tasks!platform_earnings_task_id_fkey(title)", { count: "exact" }).order("created_at", { ascending: false }).range(...range(q))),
      categories: async () => ok(await db.from("categories").select().order("sort_order")),
      async saveCategory(category, fresh) {
        if (fresh) {
          check(await db.from("categories").insert(category));
          return;
        }
        const rows = ok(await db.from("categories").update(category).eq("id", category.id).select("id"));
        if (!rows.length) fail("not_found");
      },
      async uploadCategoryIcon(categoryId, file) {
        const path = `${categoryId}.png`;
        check(await db.storage.from("category-icons").upload(path, file, { contentType: "image/png", upsert: true }));
        return path;
      },
      policyVersions: async () => ok(await db.from("policy_versions").select("version, published_at, requires_acceptance, note, publisher:profiles!policy_versions_published_by_fkey(full_name)").order("version", { ascending: false })) as PolicyVersion[],
      policyVersion: async (version) => (ok(await db.from("policy_versions").select("documents").eq("version", version).single()) as unknown as Policy).documents,
      publishPolicy: async (base, pages, requiresAcceptance, note) =>
        check(await db.rpc("publish_policy", { p_base_version: base, p_changes: pages, p_requires_acceptance: requiresAcceptance, p_note: note || undefined })),
      categoryTaskCount: async (id) => ok(await db.rpc("category_task_count", { p_id: id })),
      deleteCategory: async (id, moveTo) => check(await db.rpc("admin_delete_category", { p_id: id, p_move_to: moveTo ?? undefined })),
      async saveSettings(settings) {
        const rows = ok(await db.from("app_settings").update(settings).eq("id", true).select("id"));
        if (!rows.length) fail("not_allowed");
      },
      async audit(q) {
        let query = db.from("audit_log").select("*", { count: "exact" });
        const words = clean(q.search);
        if (words) query = query.or(`actor_name.ilike."*${words}*",subject_name.ilike."*${words}*",label.ilike."*${words}*"`);
        if (q.status) query = query.or(activityTables(q.status).map((table) => `target.like."${table}:*"`).join(","));
        const { since, before } = activityDays(q);
        if (since) query = query.gte("created_at", since);
        if (before) query = query.lt("created_at", before);
        return listing(await query.order("created_at", { ascending: false }).range(...range(q)));
      },
    },
  };
}
