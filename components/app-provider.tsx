"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import type { AppNotification, AppStore, Bid, Category, Locale, PaymentMethod, Task, User, WalletTransaction } from "@/lib/domain";
import { createDemoStore, demoAdmin } from "@/lib/mock-data";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

const STORAGE_KEY = "helper-bhai-web-v1";

type ProfileRow = {
  id: string; full_name: string; username: string | null; phone: string | null;
  role: User["role"]; district: string | null; rating: number; jobs_done: number;
  is_suspended: boolean; created_at: string;
};

type RemoteTaskRow = {
  id: string; title: string; title_bn: string; description: string; description_bn: string;
  category_id: string; budget: number; payment_type: Task["paymentType"]; district: string;
  area: string | null; show_area: boolean; status: Task["status"]; poster_id: string;
  poster_name: string; helper_id: string | null; accepted_bid_id: string | null;
  agreed_amount: number | null; bids_count: number; work_done: boolean; is_active: boolean; created_at: string;
};

type AppContextValue = {
  store: AppStore;
  user: User | null;
  isAdmin: boolean;
  backendMode: "demo" | "supabase";
  loading: boolean;
  error: string | null;
  clearError: () => void;
  walletBalance: (userId?: string) => number;
  unreadCount: number;
  signInDemo: (identifier: string, password: string) => boolean;
  signUpDemo: (values: { name: string; phone: string; username: string; role: User["role"] }) => User;
  signInAdminDemo: (email: string, password: string) => boolean;
  setRemoteSession: (authUser: SupabaseUser, profile?: ProfileRow | null, admin?: boolean) => void;
  signOut: () => Promise<void>;
  setLocale: (locale: Locale) => void;
  toggleTheme: () => void;
  switchRole: (role: User["role"]) => Promise<void>;
  updateProfile: (values: Partial<Pick<User, "name" | "phone" | "district">>) => Promise<void>;
  postTask: (draft: Pick<Task, "title" | "titleBn" | "description" | "descriptionBn" | "categoryId" | "budget" | "paymentType" | "district" | "area" | "showArea"> & { photos?: string[] }) => Promise<Task | null>;
  placeBid: (taskId: string, amount: number, deliveryHours: number, message: string) => Promise<boolean>;
  updateBid: (bidId: string, amount: number, deliveryHours: number, message: string) => Promise<boolean>;
  withdrawBid: (bidId: string) => Promise<boolean>;
  startWork: (taskId: string) => Promise<boolean>;
  reviewTask: (taskId: string, rating: number, comment: string) => Promise<boolean>;
  acceptBid: (bidId: string) => Promise<boolean>;
  markWorkDone: (taskId: string) => Promise<boolean>;
  releaseEscrow: (taskId: string) => Promise<boolean>;
  cancelTask: (taskId: string) => Promise<void>;
  walletAction: (type: "top_up" | "withdrawal", amount: number, description: string) => Promise<boolean>;
  addPaymentMethod: (values: Pick<PaymentMethod, "provider" | "accountName" | "maskedAccount">) => Promise<boolean>;
  removePaymentMethod: (id: string) => Promise<void>;
  setDefaultPaymentMethod: (id: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  toggleTaskActive: (id: string) => Promise<void>;
  toggleUserSuspended: (id: string) => Promise<void>;
  saveCategory: (category: Category) => Promise<void>;
  toggleSetting: (key: string) => Promise<void>;
  refreshRemoteData: () => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function mapProfile(row: ProfileRow): User {
  return {
    id: row.id,
    name: row.full_name,
    username: row.username ?? row.phone ?? row.id.slice(0, 8),
    phone: row.phone ?? "",
    role: row.role,
    district: row.district ?? "Dhaka",
    rating: Number(row.rating ?? 5),
    jobsDone: row.jobs_done ?? 0,
    isSuspended: row.is_suspended,
    joinedAt: row.created_at,
  };
}

function mapTask(row: RemoteTaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    titleBn: row.title_bn || row.title,
    description: row.description,
    descriptionBn: row.description_bn || row.description,
    categoryId: row.category_id,
    budget: row.budget,
    paymentType: row.payment_type,
    district: row.district,
    area: row.area ?? "",
    showArea: row.show_area,
    status: row.status,
    posterId: row.poster_id,
    posterName: row.poster_name,
    helperId: row.helper_id ?? undefined,
    acceptedBidId: row.accepted_bid_id ?? undefined,
    agreedAmount: row.agreed_amount ?? undefined,
    bidsCount: row.bids_count ?? 0,
    workDone: row.work_done,
    isActive: row.is_active,
    createdAt: row.created_at,
  };
}

function mapBid(row: {
  id: string; task_id: string; helper_id: string; helper_name: string; amount: number;
  delivery_hours: number; message: string; status: Bid["status"]; helper_rating: number;
  helper_jobs: number; created_at: string;
}): Bid {
  return {
    id: row.id, taskId: row.task_id, helperId: row.helper_id, helperName: row.helper_name,
    amount: row.amount, deliveryHours: row.delivery_hours, message: row.message,
    status: row.status, rating: Number(row.helper_rating), jobsDone: row.helper_jobs, createdAt: row.created_at,
  };
}

function mapCategory(row: {
  id: string; name_en: string; name_bn: string; icon: string; color: string; is_active: boolean;
}): Category {
  return { id: row.id, nameEn: row.name_en, nameBn: row.name_bn, icon: row.icon, color: row.color, active: row.is_active };
}

function mapTransaction(row: {
  id: string; user_id: string; type: WalletTransaction["type"]; amount: number;
  status: WalletTransaction["status"]; description: string; created_at: string;
}): WalletTransaction {
  return { id: row.id, userId: row.user_id, type: row.type, amount: row.amount, status: row.status, description: row.description, createdAt: row.created_at };
}

function mapNotification(row: {
  id: string; user_id: string; title: string; body: string; type: AppNotification["type"];
  is_read: boolean; created_at: string;
}): AppNotification {
  return { id: row.id, userId: row.user_id, title: row.title, body: row.body, type: row.type, read: row.is_read, createdAt: row.created_at };
}

function mapPaymentMethod(row: {
  id: string; user_id: string; provider: PaymentMethod["provider"]; account_name: string;
  masked_account: string; is_default: boolean; is_verified: boolean; created_at: string;
}): PaymentMethod {
  return { id: row.id, userId: row.user_id, provider: row.provider, accountName: row.account_name, maskedAccount: row.masked_account, isDefault: row.is_default, isVerified: row.is_verified, createdAt: row.created_at };
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<AppStore>(() => createDemoStore());
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [error, setError] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        // Restore the external browser snapshot after hydration so SSR output stays deterministic.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (saved) setStore({ ...createDemoStore(), ...JSON.parse(saved) as AppStore });
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
      setLoading(false);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated && !isSupabaseConfigured) localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  }, [hydrated, store]);

  const refreshRemoteData = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    try {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const profileQuery = authUser
        ? supabase.from("profiles").select("*").order("created_at", { ascending: false })
        : Promise.resolve({ data: [] as ProfileRow[], error: null });
      const [profiles, categories, tasks, bids, transactions, notifications, settings, paymentMethods] = await Promise.all([
        profileQuery,
        supabase.from("categories").select("*").order("sort_order"),
        supabase.from("tasks").select("*").order("created_at", { ascending: false }),
        supabase.from("bids").select("*"),
        supabase.from("wallet_transactions").select("*").order("created_at", { ascending: false }),
        supabase.from("notifications").select("*").order("created_at", { ascending: false }),
        supabase.from("app_settings").select("key,value"),
        supabase.from("payment_methods").select("*").order("created_at", { ascending: false }),
      ]);
      const firstError = profiles.error ?? categories.error ?? tasks.error ?? bids.error ?? transactions.error ?? notifications.error ?? settings.error ?? paymentMethods.error;
      if (firstError) throw firstError;
      setStore((current) => ({
        ...current,
        users: (profiles.data ?? []).map(mapProfile),
        categories: (categories.data ?? []).map(mapCategory),
        tasks: (tasks.data ?? []).map(mapTask),
        bids: (bids.data ?? []).map(mapBid),
        transactions: (transactions.data ?? []).map(mapTransaction),
        notifications: (notifications.data ?? []).map(mapNotification),
        paymentMethods: (paymentMethods.data ?? []).map(mapPaymentMethod),
        settings: Object.fromEntries((settings.data ?? []).map((row) => [row.key, row.value as boolean | string])),
      }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not load Supabase data.");
    } finally {
      setLoading(false);
    }
  }, [supabase]);

  const setRemoteSession = useCallback((authUser: SupabaseUser, profile?: ProfileRow | null, admin = false) => {
    const mapped = profile ? mapProfile(profile) : {
      id: authUser.id,
      name: String(authUser.user_metadata?.full_name ?? "HelperBhai user"),
      username: String(authUser.user_metadata?.username ?? authUser.phone ?? authUser.id.slice(0, 8)),
      phone: authUser.phone ?? "",
      role: (authUser.user_metadata?.role as User["role"] | undefined) ?? "seeker",
      district: String(authUser.user_metadata?.district ?? "Dhaka"),
      rating: 5,
      jobsDone: 0,
      joinedAt: authUser.created_at,
    };
    setStore((current) => ({
      ...current,
      users: [...current.users.filter((item) => item.id !== mapped.id), mapped],
      sessionUserId: mapped.id,
      adminAuthenticated: admin,
    }));
  }, []);

  useEffect(() => {
    if (!supabase) {
      return;
    }
    let active = true;
    void (async () => {
      try {
        const { data: { user: authUser } } = await supabase.auth.getUser();
        if (authUser) {
          const { data: profile } = await supabase.from("profiles").select("*").eq("id", authUser.id).maybeSingle();
          if (active) setRemoteSession(authUser, profile, authUser.app_metadata?.role === "admin");
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not restore the Supabase session.");
      }
      if (active) await refreshRemoteData();
    })();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setStore((current) => ({ ...current, sessionUserId: null, adminAuthenticated: false }));
      } else {
        void supabase.from("profiles").select("*").eq("id", session.user.id).maybeSingle().then(({ data }) => {
          setRemoteSession(session.user, data, session.user.app_metadata?.role === "admin");
          void refreshRemoteData();
        });
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshRemoteData, setRemoteSession, supabase]);

  useEffect(() => {
    document.documentElement.dataset.theme = store.theme;
    document.documentElement.lang = store.locale;
  }, [store.locale, store.theme]);

  const user = store.users.find((item) => item.id === store.sessionUserId) ?? null;
  const isAdmin = store.adminAuthenticated;
  const walletBalance = useCallback((userId = user?.id) => {
    if (!userId) return 0;
    return store.transactions.filter((transaction) => transaction.userId === userId && transaction.status !== "pending")
      .reduce((total, transaction) => total + transaction.amount, 0);
  }, [store.transactions, user?.id]);
  const unreadCount = store.notifications.filter((item) => item.userId === user?.id && !item.read).length;

  const signInDemo = useCallback((identifier: string, password: string) => {
    if (isSupabaseConfigured) return false;
    const key = identifier.trim().toLowerCase();
    const found = store.users.find((item) => item.username.toLowerCase() === key || item.phone === key || `+88${item.phone}` === key);
    if (!found || found.isSuspended || (password !== "demo1234" && password !== "helper1234")) return false;
    setStore((current) => ({ ...current, sessionUserId: found.id, adminAuthenticated: false }));
    return true;
  }, [store.users]);

  const signUpDemo = useCallback((values: { name: string; phone: string; username: string; role: User["role"] }) => {
    const created: User = {
      id: `user_${Date.now()}`, name: values.name.trim(), username: values.username.trim().toLowerCase(),
      phone: values.phone.trim(), role: values.role, district: "Dhaka", rating: 5, jobsDone: 0,
      joinedAt: new Date().toISOString(),
    };
    setStore((current) => ({
      ...current,
      users: [...current.users, created],
      sessionUserId: created.id,
      adminAuthenticated: false,
      notifications: [...current.notifications, {
        id: `notice_${Date.now()}`, userId: created.id, title: "Welcome to HelperBhai",
        body: "Your account is ready. Find a task or post one to get started.", type: "system", read: false, createdAt: new Date().toISOString(),
      }],
    }));
    return created;
  }, []);

  const signInAdminDemo = useCallback((email: string, password: string) => {
    const valid = !isSupabaseConfigured && email.trim().toLowerCase() === demoAdmin.email && password === demoAdmin.password;
    if (valid) setStore((current) => ({ ...current, adminAuthenticated: true, sessionUserId: null }));
    return valid;
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setStore((current) => ({ ...current, sessionUserId: null, adminAuthenticated: false }));
  }, [supabase]);

  const setLocale = useCallback((locale: Locale) => setStore((current) => ({ ...current, locale })), []);
  const toggleTheme = useCallback(() => setStore((current) => ({ ...current, theme: current.theme === "light" ? "dark" : "light" })), []);
  const clearError = useCallback(() => setError(null), []);
  const switchRole = useCallback(async (role: User["role"]) => {
    if (!user) return;
    if (supabase) {
      const { error: updateError } = await supabase.from("profiles").update({ role }).eq("id", user.id);
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, users: current.users.map((item) => item.id === user.id ? { ...item, role } : item) }));
  }, [supabase, user]);

  const updateProfile = useCallback(async (values: Partial<Pick<User, "name" | "phone" | "district">>) => {
    if (!user) return;
    if (supabase) {
      const update = { full_name: values.name, phone: values.phone, district: values.district };
      const { error: updateError } = await supabase.from("profiles").update(update).eq("id", user.id);
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, users: current.users.map((item) => item.id === user.id ? { ...item, ...values } : item) }));
  }, [supabase, user]);

  const postTask = useCallback(async (draft: Pick<Task, "title" | "titleBn" | "description" | "descriptionBn" | "categoryId" | "budget" | "paymentType" | "district" | "area" | "showArea"> & { photos?: string[] }) => {
    if (!user || user.isSuspended || Boolean(store.settings.maintenance_mode)) return null;
    const createdAt = new Date().toISOString();
    let task: Task = { ...draft, id: `task_${Date.now()}`, status: "open", posterId: user.id, posterName: user.name, bidsCount: 0, workDone: false, isActive: true, createdAt };
    if (supabase) {
      const { data, error: insertError } = await supabase.from("tasks").insert({
        title: draft.title, title_bn: draft.titleBn, description: draft.description,
        description_bn: draft.descriptionBn, category_id: draft.categoryId, budget: draft.budget,
        payment_type: draft.paymentType, district: draft.district, area: draft.area || null,
        show_area: draft.showArea, poster_id: user.id, poster_name: user.name, photos: draft.photos ?? [],
      }).select("*").single();
      if (insertError || !data) { setError(insertError?.message ?? "Task could not be posted."); return null; }
      task = mapTask(data);
    }
    setStore((current) => ({ ...current, tasks: [task, ...current.tasks] }));
    return task;
  }, [store.settings.maintenance_mode, supabase, user]);

  const placeBid = useCallback(async (taskId: string, amount: number, deliveryHours: number, message: string) => {
    if (!user || user.isSuspended || (user.role !== "helper" && user.role !== "both")) return false;
    const task = store.tasks.find((item) => item.id === taskId);
    if (!task || task.posterId === user.id || task.status !== "open") return false;
    const createdAt = new Date().toISOString();
    let bid: Bid = { id: `bid_${Date.now()}`, taskId, helperId: user.id, helperName: user.name, amount, deliveryHours, message, status: "pending", rating: user.rating, jobsDone: user.jobsDone, createdAt };
    if (supabase) {
      const { data, error: insertError } = await supabase.from("bids").insert({
        task_id: taskId, helper_id: user.id, helper_name: user.name, amount, delivery_hours: deliveryHours,
        message, helper_rating: user.rating, helper_jobs: user.jobsDone,
      }).select("*").single();
      if (insertError || !data) { setError(insertError?.message ?? "Bid could not be sent."); return false; }
      bid = mapBid(data);
    }
    setStore((current) => ({
      ...current,
      bids: [...current.bids, bid],
      tasks: current.tasks.map((item) => item.id === taskId ? { ...item, bidsCount: item.bidsCount + (supabase ? 0 : 1) } : item),
      notifications: supabase ? current.notifications : [...current.notifications, {
        id: `notice_${Date.now()}`, userId: task.posterId, title: "New bid on your task",
        body: `${user.name} sent a ৳${amount.toLocaleString()} offer for ${task.title}.`, type: "bid", read: false, createdAt,
      }],
    }));
    if (supabase) await refreshRemoteData();
    return true;
  }, [refreshRemoteData, store.tasks, supabase, user]);

  const updateBid = useCallback(async (bidId: string, amount: number, deliveryHours: number, message: string) => {
    const bid = store.bids.find((item) => item.id === bidId);
    if (!user || !bid || bid.helperId !== user.id || bid.status !== "pending") return false;
    if (supabase) {
      const { error: updateError } = await supabase.from("bids").update({ amount, delivery_hours: deliveryHours, message }).eq("id", bidId).eq("helper_id", user.id);
      if (updateError) { setError(updateError.message); return false; }
      await refreshRemoteData(); return true;
    }
    setStore((current) => ({ ...current, bids: current.bids.map((item) => item.id === bidId ? { ...item, amount, deliveryHours, message } : item) }));
    return true;
  }, [refreshRemoteData, store.bids, supabase, user]);

  const withdrawBid = useCallback(async (bidId: string) => {
    const bid = store.bids.find((item) => item.id === bidId);
    if (!user || !bid || bid.helperId !== user.id || bid.status !== "pending") return false;
    if (supabase) {
      const { error: updateError } = await supabase.from("bids").update({ status: "withdrawn" }).eq("id", bidId).eq("helper_id", user.id);
      if (updateError) { setError(updateError.message); return false; }
      await refreshRemoteData(); return true;
    }
    setStore((current) => ({
      ...current,
      bids: current.bids.map((item) => item.id === bidId ? { ...item, status: "withdrawn" } : item),
      tasks: current.tasks.map((item) => item.id === bid.taskId ? { ...item, bidsCount: Math.max(0, item.bidsCount - 1) } : item),
    }));
    return true;
  }, [refreshRemoteData, store.bids, supabase, user]);

  const startWork = useCallback(async (taskId: string) => {
    const task = store.tasks.find((item) => item.id === taskId);
    if (!user || !task || task.helperId !== user.id || task.status !== "assigned") return false;
    if (supabase) { const { error: rpcError } = await supabase.rpc("start_task_work", { p_task_id: taskId }); if (rpcError) { setError(rpcError.message); return false; } await refreshRemoteData(); return true; }
    setStore((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === taskId ? { ...item, status: "in_progress" } : item) })); return true;
  }, [refreshRemoteData, store.tasks, supabase, user]);

  const reviewTask = useCallback(async (taskId: string, rating: number, comment: string) => {
    const task = store.tasks.find((item) => item.id === taskId);
    if (!user || !task || task.status !== "completed" || (task.posterId !== user.id && task.helperId !== user.id)) return false;
    const byPoster = task.posterId === user.id;
    if ((byPoster && task.posterReviewed) || (!byPoster && task.helperReviewed)) return false;
    if (supabase) { const { error: rpcError } = await supabase.rpc("review_task", { p_task_id: taskId, p_rating: rating, p_comment: comment }); if (rpcError) { setError(rpcError.message); return false; } await refreshRemoteData(); return true; }
    const review = { id: `review_${Date.now()}`, taskId, reviewerId: user.id, revieweeId: byPoster ? task.helperId! : task.posterId, rating, comment, createdAt: new Date().toISOString() };
    setStore((current) => ({ ...current, reviews: [...(current.reviews ?? []), review], tasks: current.tasks.map((item) => item.id === taskId ? { ...item, [byPoster ? "posterReviewed" : "helperReviewed"]: true } : item) })); return true;
  }, [refreshRemoteData, store.tasks, supabase, user]);

  const acceptBid = useCallback(async (bidId: string) => {
    const bid = store.bids.find((item) => item.id === bidId);
    const task = bid && store.tasks.find((item) => item.id === bid.taskId);
    if (!bid || !task || !user || task.posterId !== user.id || (task.paymentType === "wallet" && walletBalance() < bid.amount)) return false;
    if (supabase) {
      const { error: rpcError } = await supabase.rpc("accept_task_bid", { p_bid_id: bidId });
      if (rpcError) { setError(rpcError.message); return false; }
      await refreshRemoteData();
      return true;
    }
    setStore((current) => ({
      ...current,
      tasks: current.tasks.map((item) => item.id === task.id ? { ...item, status: "assigned", helperId: bid.helperId, acceptedBidId: bid.id, agreedAmount: bid.amount } : item),
      bids: current.bids.map((item) => item.taskId === task.id ? { ...item, status: item.id === bid.id ? "accepted" : "rejected" } : item),
      transactions: task.paymentType === "wallet" ? [...current.transactions, { id: `tx_${Date.now()}`, userId: task.posterId, type: "escrow_hold", amount: -bid.amount, status: "held", description: `Held in escrow · ${task.title}`, createdAt: new Date().toISOString() }] : current.transactions,
    }));
    return true;
  }, [refreshRemoteData, store.bids, store.tasks, supabase, user, walletBalance]);

  const markWorkDone = useCallback(async (taskId: string) => {
    if (!user) return false;
    const task = store.tasks.find((item) => item.id === taskId);
    if (!task || task.helperId !== user.id || task.status !== "assigned") return false;
    if (supabase) {
      const { error: rpcError } = await supabase.rpc("mark_task_work_done", { p_task_id: taskId });
      if (rpcError) { setError(rpcError.message); return false; }
      await refreshRemoteData();
      return true;
    }
    setStore((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === taskId ? { ...item, status: "in_progress", workDone: true } : item) }));
    return true;
  }, [refreshRemoteData, store.tasks, supabase, user]);

  const releaseEscrow = useCallback(async (taskId: string) => {
    if (!user) return false;
    const task = store.tasks.find((item) => item.id === taskId);
    if (!task || task.posterId !== user.id || task.status !== "in_progress" || !task.workDone) return false;
    if (supabase) {
      const { error: rpcError } = await supabase.rpc("release_task_escrow", { p_task_id: taskId });
      if (rpcError) { setError(rpcError.message); return false; }
      await refreshRemoteData();
      return true;
    }
    const amount = task.agreedAmount ?? task.budget;
    setStore((current) => ({
      ...current,
      tasks: current.tasks.map((item) => item.id === taskId ? { ...item, status: "completed" } : item),
      transactions: task.paymentType === "wallet" && task.helperId ? [...current.transactions, { id: `tx_${Date.now()}`, userId: task.helperId, type: "escrow_release", amount, status: "completed", description: `Payout · ${task.title}`, createdAt: new Date().toISOString() }] : current.transactions,
    }));
    return true;
  }, [refreshRemoteData, store.tasks, supabase, user]);

  const cancelTask = useCallback(async (taskId: string) => {
    if (!user) return;
    if (supabase) {
      const { error: updateError } = await supabase.rpc("cancel_task", { p_task_id: taskId });
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === taskId && item.posterId === user.id ? { ...item, status: "cancelled" } : item) }));
  }, [supabase, user]);

  const walletAction = useCallback(async (type: "top_up" | "withdrawal", amount: number, description: string) => {
    if (!user || isSupabaseConfigured || amount <= 0 || (type === "withdrawal" && amount > walletBalance())) return false;
    const transaction: WalletTransaction = { id: `tx_${Date.now()}`, userId: user.id, type, amount: type === "withdrawal" ? -amount : amount, status: type === "withdrawal" ? "pending" : "completed", description, createdAt: new Date().toISOString() };
    setStore((current) => ({ ...current, transactions: [transaction, ...current.transactions] }));
    return true;
  }, [user, walletBalance]);

  const addPaymentMethod = useCallback(async (values: Pick<PaymentMethod, "provider" | "accountName" | "maskedAccount">) => {
    if (!user) return false;
    const createdAt = new Date().toISOString();
    let method: PaymentMethod = { id: `pm_${Date.now()}`, userId: user.id, ...values, isDefault: !store.paymentMethods.some((item) => item.userId === user.id), isVerified: false, createdAt };
    if (supabase) {
      const { data, error: insertError } = await supabase.from("payment_methods").insert({
        user_id: user.id, provider: values.provider, account_name: values.accountName,
        masked_account: values.maskedAccount, is_default: method.isDefault,
      }).select("*").single();
      if (insertError || !data) { setError(insertError?.message ?? "Payment method could not be added."); return false; }
      method = mapPaymentMethod(data);
    }
    setStore((current) => ({ ...current, paymentMethods: [method, ...current.paymentMethods] }));
    return true;
  }, [store.paymentMethods, supabase, user]);

  const removePaymentMethod = useCallback(async (id: string) => {
    if (!user) return;
    if (supabase) {
      const { error: deleteError } = await supabase.from("payment_methods").delete().eq("id", id).eq("user_id", user.id);
      if (deleteError) { setError(deleteError.message); return; }
    }
    setStore((current) => ({ ...current, paymentMethods: current.paymentMethods.filter((item) => item.id !== id) }));
  }, [supabase, user]);

  const setDefaultPaymentMethod = useCallback(async (id: string) => {
    if (!user) return;
    if (supabase) {
      const { error: setErrorResult } = await supabase.rpc("set_default_payment_method", { p_payment_method_id: id });
      if (setErrorResult) { setError(setErrorResult.message); return; }
    }
    setStore((current) => ({ ...current, paymentMethods: current.paymentMethods.map((item) => item.userId === user.id ? { ...item, isDefault: item.id === id } : item) }));
  }, [supabase, user]);

  const markNotificationRead = useCallback(async (id: string) => {
    if (supabase) {
      const { error: updateError } = await supabase.from("notifications").update({ is_read: true }).eq("id", id);
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, notifications: current.notifications.map((item) => item.id === id ? { ...item, read: true } : item) }));
  }, [supabase]);

  const toggleTaskActive = useCallback(async (id: string) => {
    const task = store.tasks.find((item) => item.id === id);
    if (!task) return;
    if (supabase) {
      const { error: updateError } = await supabase.from("tasks").update({ is_active: !task.isActive }).eq("id", id);
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, tasks: current.tasks.map((item) => item.id === id ? { ...item, isActive: !item.isActive } : item) }));
  }, [store.tasks, supabase]);

  const toggleUserSuspended = useCallback(async (id: string) => {
    const target = store.users.find((item) => item.id === id);
    if (!target) return;
    if (supabase) {
      const { error: updateError } = await supabase.from("profiles").update({ is_suspended: !target.isSuspended }).eq("id", id);
      if (updateError) { setError(updateError.message); return; }
    }
    setStore((current) => ({ ...current, users: current.users.map((item) => item.id === id ? { ...item, isSuspended: !item.isSuspended } : item) }));
  }, [store.users, supabase]);

  const saveCategory = useCallback(async (category: Category) => {
    if (supabase) {
      const { error: upsertError } = await supabase.from("categories").upsert({ id: category.id, name_en: category.nameEn, name_bn: category.nameBn, icon: category.icon, color: category.color, is_active: category.active });
      if (upsertError) { setError(upsertError.message); return; }
    }
    setStore((current) => ({ ...current, categories: [...current.categories.filter((item) => item.id !== category.id), category] }));
  }, [supabase]);

  const toggleSetting = useCallback(async (key: string) => {
    const next = !Boolean(store.settings[key]);
    if (supabase) {
      const { error: upsertError } = await supabase.from("app_settings").upsert({ key, value: next });
      if (upsertError) { setError(upsertError.message); return; }
    }
    setStore((current) => ({ ...current, settings: { ...current.settings, [key]: next } }));
  }, [store.settings, supabase]);

  const value = useMemo<AppContextValue>(() => ({
    store, user, isAdmin, backendMode: isSupabaseConfigured ? "supabase" : "demo", loading, error, clearError,
    walletBalance, unreadCount, signInDemo, signUpDemo, signInAdminDemo, setRemoteSession, signOut,
    setLocale, toggleTheme, switchRole, updateProfile, postTask, placeBid, acceptBid, markWorkDone,
    releaseEscrow, cancelTask, walletAction, addPaymentMethod, removePaymentMethod, setDefaultPaymentMethod, markNotificationRead, toggleTaskActive, toggleUserSuspended,
    updateBid, withdrawBid, startWork, reviewTask,
    saveCategory, toggleSetting, refreshRemoteData,
  }), [store, user, isAdmin, loading, error, walletBalance, unreadCount, signInDemo, signUpDemo,
    signInAdminDemo, setRemoteSession, signOut, setLocale, toggleTheme, clearError, switchRole, updateProfile,
    postTask, placeBid, updateBid, withdrawBid, startWork, reviewTask, acceptBid, markWorkDone, releaseEscrow, cancelTask, walletAction,
    addPaymentMethod, removePaymentMethod, setDefaultPaymentMethod, markNotificationRead, toggleTaskActive, toggleUserSuspended, saveCategory, toggleSetting, refreshRemoteData]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside AppProvider");
  return context;
}

