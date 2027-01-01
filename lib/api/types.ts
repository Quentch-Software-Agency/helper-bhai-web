import type { FeedSort } from "@/lib/rules";
import type { Database } from "@/lib/supabase/database.types";

type Tables = Database["public"]["Tables"];
export type Row<T extends keyof Tables> = Tables[T]["Row"];
export type Enum<T extends keyof Database["public"]["Enums"]> = Database["public"]["Enums"][T];

export type Profile = Row<"profiles">;
export type ProfilePrivate = Row<"profile_private">;
export type Category = Row<"categories">;
export type Settings = Row<"app_settings">;
export type Wallet = Pick<Row<"wallets">, "balance" | "locked">;
export type Transaction = Row<"wallet_transactions">;
export type Withdrawal = Row<"withdrawals">;
export type PaymentMethod = Row<"payment_methods">;
export type Notification = Row<"notifications">;
export type Dispute = Row<"disputes">;
export type Identity = Row<"identity_verifications">;
export type Conversation = Row<"support_conversations">;
export type Message = Row<"support_messages">;
export type AuditEntry = Row<"audit_log">;
export type Earning = Row<"platform_earnings">;

export type Name = { full_name: string } | null;
export type Task = Row<"tasks"> & { poster: { full_name: string; verified: boolean } | null; helper: Name };
export type BidHelper = Pick<Profile, "full_name" | "rating" | "completed_jobs" | "verified" | "photo_path"> | null;
export type Bid = Row<"bids"> & { helper: BidHelper };
export type MyBid = Bid & { task: Task };
export type Review = Row<"reviews"> & { reviewer: Name };
export type UserStats = { tasks_done: number; rating: number | null; reviews: number };

export type Me = { id: string; profile: Profile; details: ProfilePrivate };

export type Page<T> = { rows: T[]; next: string | null };
/** `within`: only tasks at most this many km from the viewer's saved position. */
export type FeedQuery = {
  category?: string; district?: string; search?: string; within?: number;
  /** Budget range, both ends included. */
  min?: number; max?: number;
  /** The default is the newest. */
  sort?: FeedSort;
  cursor?: string | null;
};
export type BidLocation = { bid_id: string; district: string | null; area: string | null; distance_km: number | null };
/** `from` and `to` are days (YYYY-MM-DD), both included. */
export type ListQuery = { page?: number; search?: string; status?: string; from?: string; to?: string };
export type Listing<T> = { rows: T[]; total: number };
export const adminPageSize = 20;

export type TaskDraft = {
  title: string; description: string; category_id: string; budget: number;
  district: string; area: string | null; show_area: boolean;
  /** Stored photo paths to keep, followed by new files to upload. */
  keep: string[]; files: File[];
  /** Exact position and private directions; kept from everyone but the hired helper. */
  location: { lat: number | null; lng: number | null; address: string };
};
export type Place = Row<"places">;
export type UserLocation = Row<"user_locations">;
export type TaskLocation = Row<"task_locations">;
export type GeoResult = { lat?: number; lng?: number; area?: string | null; label: string };

export type Person = { full_name: string; photo_path: string | null } | null;
/** The chat between a poster and the helper they hired. */
export type ChatSummary = Row<"task_chats"> & { task: { title: string; status: Enum<"task_status"> }; poster: Person; helper: Person };
export type ChatMessage = Row<"chat_messages">;
export type LiveLocation = Row<"live_locations">;
export const chatLimits = { body: 1000, imageBytes: 25 * 1024 * 1024, videoBytes: 25 * 1024 * 1024, videoTypes: ["video/mp4", "video/webm", "video/quicktime"] };

export type AdminUser = Profile & { details: ProfilePrivate | null };
export type PolicyAcceptance = Row<"policy_acceptances">;
/** `required` is the newest version that asked everyone to accept again. */
export type PolicyState = { latest: number; required: number; accepted: number | null };
export type Localized = { en: string; bn: string };
export type PolicyDocument = { slug: string; kind: "page" | "related"; title: Localized; body: Localized };
export type Policy = { version: number; published_at: string; documents: PolicyDocument[] };
export type PolicyVersion = { version: number; published_at: string; requires_acceptance: boolean; note: string | null; publisher: Name };
export type AdminUserDetail = AdminUser & {
  acceptances: PolicyAcceptance[]; wallet: Wallet | null; tasks: Task[]; identity: Identity | null; transactions: Transaction[];
};
export type DisputeFull = Dispute & { task: Task };
export type IdentityFull = Identity & { user: Pick<Profile, "full_name" | "photo_path" | "username"> | null };
export type ConversationFull = Conversation & { user: Pick<Profile, "full_name" | "photo_path"> | null };
export type WithdrawalFull = Withdrawal & { user: Name };
export type MethodFull = PaymentMethod & { user: Name };
export type TransactionFull = Transaction & { user: Name };
export type EarningFull = Earning & { task: { title: string } | null };
export type AuditFull = AuditEntry;

export type AdminStats = {
  users: { total: number; new_7d: number; suspended: number };
  tasks: Partial<Record<Enum<"task_status">, number>>;
  tasks_new_7d: number;
  disputes_open: number;
  withdrawals_pending: { count: number; amount: number };
  money: { wallet_balances: number; in_escrow: number; commission_total: number; commission_30d: number; top_ups_30d: number };
  tasks_per_day: { day: string; count: number }[];
};

export type PrivateBucket = "dispute-evidence" | "identity" | "chat-media";
export type Topic = "tasks" | "wallet" | "notifications" | "support" | "chat" | "live" | "other";

export type WalletKind = "bkash" | "nagad" | "rocket";
export type CardDraft = { brand: string; last4: string; holderName: string; bankName: string };
export type SignUp = { name: string; phone: string; password: string; username: string; role: Enum<"user_role"> };

export interface Api {
  readonly demo: boolean;
  /** Calls `changed` when data may be stale. Returns an unsubscribe. */
  subscribe(changed: (topic: Topic) => void): () => void;
  /** Public address of an avatar or task photo. */
  photoUrl(bucket: "avatars" | "task-photos" | "category-icons", path: string | null | undefined): string | null;
  /** Short-lived address of a private image. */
  privateUrl(bucket: PrivateBucket, path: string): Promise<string | null>;

  // session
  me(): Promise<Me | null>;
  /** `device` means an SMS code was sent and verifyDevice must follow. */
  signIn(identifier: string, password: string): Promise<{ device?: { phone: string } }>;
  verifyDevice(phone: string, code: string): Promise<void>;
  startSignUp(data: SignUp): Promise<void>;
  finishSignUp(data: SignUp, code: string): Promise<void>;
  startReset(phone: string): Promise<void>;
  finishReset(phone: string, code: string, password: string): Promise<void>;
  testCode(phone: string): Promise<string | null>;
  resendCode(phone: string): Promise<void>;
  signOut(everywhere?: boolean): Promise<void>;
  changePassword(current: string, next: string): Promise<void>;
  /** Returns false when a code was sent to the new number. */
  startPhoneChange(password: string, phone: string): Promise<boolean>;
  finishPhoneChange(phone: string, code: string): Promise<void>;
  updateProfile(data: {
    full_name?: string; role?: Enum<"user_role">; email?: string | null; address?: string | null;
    service_area?: string | null; about_me?: string | null; skills?: string[];
    work_experience?: string | null; service_categories?: string[]; photo?: File;
  }): Promise<void>;
  setActiveMode(mode: "seeker" | "helper"): Promise<void>;
  deleteAccount(): Promise<void>;

  // public
  settings(): Promise<Settings>;
  categories(): Promise<Category[]>;
  profile(id: string): Promise<Profile | null>;
  stats(id: string): Promise<UserStats>;
  reviews(userId: string): Promise<Review[]>;

  // tasks
  openTasks(q: FeedQuery): Promise<Page<Task>>;
  task(id: string): Promise<Task | null>;
  bids(taskId: string): Promise<Bid[]>;
  /** For the poster: where bidders are, roughly. Those not sharing are left out. */
  bidLocations(taskId: string): Promise<BidLocation[]>;
  postedBy(userId: string): Promise<Task[]>;
  assignedTo(userId: string): Promise<Task[]>;
  bidsBy(userId: string): Promise<MyBid[]>;
  places(): Promise<Place[]>;
  myLocation(): Promise<UserLocation | null>;
  /** `resume`: the person asked for it, which also undoes "delete my location". */
  saveLocation(position: { lat: number; lng: number; accuracy: number }, resume: boolean): Promise<void>;
  setLocationSharing(on: boolean): Promise<void>;
  clearLocation(): Promise<void>;
  taskLocation(taskId: string): Promise<TaskLocation | null>;
  /** Looks a place name up, or names a position. */
  geocode(query: { q: string } | { lat: number; lng: number }): Promise<GeoResult | null>;
  createTask(draft: TaskDraft): Promise<string>;
  updateTask(id: string, draft: TaskDraft): Promise<void>;
  placeBid(taskId: string, amount: number, hours: number, message: string): Promise<void>;
  updateBid(bidId: string, amount: number, hours: number, message: string): Promise<void>;
  withdrawBid(bidId: string): Promise<void>;
  acceptBid(bidId: string): Promise<void>;
  startWork(taskId: string): Promise<void>;
  markDone(taskId: string): Promise<void>;
  releasePayment(taskId: string): Promise<void>;
  cancelTask(taskId: string): Promise<void>;
  review(taskId: string, rating: number, comment: string): Promise<void>;
  dispute(taskId: string): Promise<Dispute | null>;
  openDispute(taskId: string, reason: string, files: File[]): Promise<void>;
  respondDispute(disputeId: string, response: string, files: File[]): Promise<void>;

  // money
  wallet(): Promise<Wallet>;
  transactions(): Promise<Transaction[]>;
  withdrawals(): Promise<Withdrawal[]>;
  topUp(amount: number): Promise<void>;
  withdraw(amount: number, method: Enum<"payout_method">, account: string): Promise<void>;
  paymentMethods(): Promise<PaymentMethod[]>;
  requestWalletCode(kind: WalletKind, phone: string): Promise<void>;
  addWallet(kind: WalletKind, phone: string, code: string): Promise<void>;
  addCard(card: CardDraft): Promise<void>;
  addBank(bank: { bankName: string; holderName: string; account: string; branch: string }): Promise<void>;
  setDefaultMethod(id: string): Promise<void>;
  removeMethod(id: string): Promise<void>;

  // inbox, support, identity
  notifications(): Promise<Notification[]>;
  markRead(id?: string): Promise<void>;
  conversation(): Promise<Conversation | null>;
  messages(conversationId: string): Promise<Message[]>;
  sendSupport(body: string): Promise<void>;
  markSupportRead(conversationId?: string): Promise<void>;
  identity(): Promise<Identity | null>;
  /** The policy pages as last published. */
  policy(): Promise<Policy>;
  /** The published policy versions, and the latest one this person accepted. */
  policyState(): Promise<PolicyState>;
  acceptPolicies(version: number, language: "bn" | "en", context: "signup" | "update"): Promise<void>;
  submitIdentity(selfie: File, front: File, back: File): Promise<void>;

  // chat and live location, between the poster and the hired helper
  chats(): Promise<ChatSummary[]>;
  chatMessages(taskId: string): Promise<ChatMessage[]>;
  sendChat(taskId: string, body: string, file: File | null): Promise<void>;
  markChatRead(taskId: string): Promise<void>;
  /** My own position, and the other person's while it is fresh. */
  liveLocations(taskId: string): Promise<LiveLocation[]>;
  shareLive(taskId: string, position: { lat: number; lng: number; accuracy: number }): Promise<void>;
  stopLive(taskId: string): Promise<void>;

  // admin
  admin: {
    stats(): Promise<AdminStats>;
    users(q: ListQuery): Promise<Listing<AdminUser>>;
    user(id: string): Promise<AdminUserDetail | null>;
    staff(): Promise<{ id: string; full_name: string }[]>;
    setRoles(id: string, isAdmin: boolean, isStaff: boolean, permissions: string[]): Promise<void>;
    suspend(id: string, suspend: boolean, reason: string): Promise<void>;
    blockWithdrawals(id: string, blocked: boolean): Promise<void>;
    deleteUser(id: string): Promise<void>;
    tasks(q: ListQuery): Promise<Listing<Task>>;
    cancelTask(id: string, reason: string): Promise<void>;
    disputes(q: ListQuery): Promise<Listing<DisputeFull>>;
    resolveDispute(id: string, decision: Enum<"dispute_status">, note: string): Promise<void>;
    identities(q: ListQuery): Promise<Listing<IdentityFull>>;
    reviewIdentity(id: string, approve: boolean, reason: string): Promise<void>;
    conversations(q: ListQuery): Promise<Listing<ConversationFull>>;
    reply(conversationId: string, body: string): Promise<void>;
    updateConversation(id: string, status: Enum<"support_status">, assignedTo?: string): Promise<void>;
    withdrawals(q: ListQuery): Promise<Listing<WithdrawalFull>>;
    decideWithdrawal(id: string, approve: boolean, note: string): Promise<void>;
    completeWithdrawal(id: string, reference: string): Promise<void>;
    paymentMethods(q: ListQuery): Promise<Listing<MethodFull>>;
    verifyMethod(id: string, verified: boolean): Promise<void>;
    policyVersions(): Promise<PolicyVersion[]>;
    policyVersion(version: number): Promise<PolicyDocument[]>;
    /** `pages` are the edited ones; `base` is the version they were edited from. */
    publishPolicy(base: number, pages: PolicyDocument[], requiresAcceptance: boolean, note: string): Promise<void>;
    transactions(q: ListQuery): Promise<Listing<TransactionFull>>;
    earnings(q: ListQuery): Promise<Listing<EarningFull>>;
    categories(): Promise<Category[]>;
    saveCategory(category: Category, fresh: boolean): Promise<void>;
    uploadCategoryIcon(categoryId: string, file: File): Promise<string>;
    categoryTaskCount(id: string): Promise<number>;
    /** `moveTo` takes the category's tasks; needed when it has any. */
    deleteCategory(id: string, moveTo: string | null): Promise<void>;
    saveSettings(settings: Partial<Settings>): Promise<void>;
    audit(q: ListQuery): Promise<Listing<AuditFull>>;
  };
}
