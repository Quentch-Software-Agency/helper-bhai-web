// Sample data for demo mode. The first three accounts and four tasks match
// the backend's seed.sql; the rest only makes the screens worth looking at.
import { approxPoint } from "./places";
import type { AuditEntry, Bid, ChatMessage, LiveLocation, Row, Category, Conversation, Dispute, Earning, Identity, Message, Notification, PaymentMethod, Policy, PolicyAcceptance, PolicyDocument, Profile, ProfilePrivate, Review, Settings, Task, TaskLocation, Transaction, UserLocation, Withdrawal } from "@/lib/api/types";
import legal from "@/lib/legal.json";
import { defaultPermissions } from "@/lib/permissions";
import { demoCategories } from "./categories";

export type DemoDb = {
  version: 7;
  chats: Row<"task_chats">[];
  chatMessages: ChatMessage[];
  live: LiveLocation[];
  userLocations: UserLocation[];
  taskLocations: TaskLocation[];
  policies: (Policy & { requires_acceptance: boolean; note: string | null; published_by: string | null })[];
  acceptances: PolicyAcceptance[];
  passwords: Record<string, string>;
  profiles: Profile[];
  private: ProfilePrivate[];
  wallets: { user_id: string; balance: number; locked: number }[];
  categories: Category[];
  settings: Settings;
  tasks: Omit<Task, "poster" | "helper" | "distance_km">[];
  bids: Omit<Bid, "helper">[];
  reviews: Omit<Review, "reviewer">[];
  transactions: Transaction[];
  withdrawals: Withdrawal[];
  methods: PaymentMethod[];
  notifications: Notification[];
  disputes: Dispute[];
  identities: Identity[];
  conversations: Conversation[];
  messages: Message[];
  audit: AuditEntry[];
  earnings: Earning[];
  codes: Record<string, string>;
};

export const demoAccounts = [
  { role: "poster", phone: "01700000000", password: "demo1234" },
  { role: "helper", phone: "01800000000", password: "helper1234" },
  { role: "admin", phone: "01900000000", password: "admin1234" },
] as const;
export const demoCode = "123456";

const POSTER = "11111111-1111-1111-1111-111111111111";
const HELPER = "22222222-2222-2222-2222-222222222222";
const ADMIN = "33333333-3333-3333-3333-333333333333";
const STAFF = "44444444-4444-4444-4444-444444444444";

export function seed(): DemoDb {
  const ago = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
  const db: DemoDb = {
    version: 7,
    chats: [],
    chatMessages: [],
    live: [],
    userLocations: [],
    taskLocations: [],
    policies: [{ version: 1, published_at: `${legal.version}T00:00:00+06:00`, documents: structuredClone(legal.documents) as PolicyDocument[], requires_acceptance: true, note: null, published_by: null }],
    acceptances: [],
    passwords: {},
    profiles: [], private: [], wallets: [],
    categories: structuredClone(demoCategories),
    settings: {
      id: true, commission_percent: 10, top_up_min: 10, top_up_max: 5000, withdraw_min: 100,
      allow_dev_top_up: true, cash_enabled: false, show_test_otp: true,
      support_whatsapp: "+8801350556824", enforce_policy_acceptance: false, updated_at: ago(0),
    },
    tasks: [], bids: [], reviews: [], transactions: [], withdrawals: [], methods: [],
    notifications: [], disputes: [], identities: [], conversations: [], messages: [],
    audit: [], earnings: [], codes: {},
  };

  const user = (id: string, phone: string, password: string, full_name: string, username: string, role: Profile["role"], extra: Partial<Profile> = {}, secret: Partial<ProfilePrivate> = {}) => {
    db.acceptances.push({ id: `accept-${id}`, user_id: id, version: 1, accepted_at: ago(1999), language: "bn", user_agent: null, context: "signup" });
    db.profiles.push({ id, full_name, username, role, active_mode: role === "helper" ? "helper" : "seeker", about_me: null, skills: [], work_experience: null, service_categories: [], photo_path: null, rating: null, reviews_count: 0, helper_rating: null, helper_reviews_count: 0, seeker_rating: null, seeker_reviews_count: 0, service_area: null, completed_jobs: 0, verified: true, verified_at: ago(400), deleted: false, created_at: ago(2000), updated_at: ago(2000), ...extra });
    db.private.push({ id, phone: `88${phone}`, email: null, address: "Mirpur 10, Dhaka", service_area: null, is_admin: false, is_staff: false, permissions: [], suspended_at: null, suspended_reason: null, withdraw_blocked: false, deleted_at: null, signed_up_at: ago(2000), updated_at: ago(2000), ...secret });
    db.wallets.push({ user_id: id, balance: 0, locked: 0 });
    db.passwords[id] = password;
  };
  user(POSTER, "01700000000", "demo1234", "Demo User", "demo", "both");
  user(HELPER, "01800000000", "helper1234", "Rahim Uddin", "rahim", "both", { active_mode: "helper", rating: 5, reviews_count: 1, helper_rating: 5, helper_reviews_count: 1, completed_jobs: 1, verified: true, verified_at: ago(400) });
  user(ADMIN, "01900000000", "admin1234", "HelperBhai Admin", "admin", "both", {}, { is_admin: true });
  user(STAFF, "01600000000", "staff1234", "Support Agent", "staff", "both", {}, { is_staff: true, permissions: [...defaultPermissions] });

  const task = (n: number, poster_id: string, title: string, description: string, category_id: string, budget: number, district: string, area: string | null, hours: number, extra: Partial<DemoDb["tasks"][number]> = {}) => {
    const id = `aaaaaaaa-0000-0000-0000-${String(n).padStart(12, "0")}`;
    db.tasks.push({ id, poster_id, title, description, category_id, budget, district, area, ...approxPoint(district, area, true), show_area: true, photos: [], payment_type: "wallet", status: "open", helper_id: null, accepted_bid_id: null, agreed_amount: null, work_done: false, poster_reviewed: false, helper_reviewed: false, disputed: false, bids_count: 0, created_at: ago(hours), updated_at: ago(hours), ...extra });
    return id;
  };
  const fan = task(1, POSTER, "Fix the ceiling fan in the bedroom", "The fan hums but does not spin. Need someone with tools today.", "electrician", 500, "Dhaka", "Mirpur 10", 2);
  task(2, POSTER, "AC servicing before summer", "Split AC, 1.5 ton. Gas check and full cleaning please.", "ac_repair", 1500, "Dhaka", "Dhanmondi", 24);
  task(3, HELPER, "Math tutor for class 8, three days a week", "Looking for a patient tutor for my nephew, evening time.", "tutor", 4000, "Chittagong", null, 3);
  task(4, HELPER, "Deep clean a two-room flat", "Moving out on Friday. Kitchen and bathroom need the most work.", "cleaning", 2500, "Dhaka", "Uttara Sector 7", 0.5);
  task(5, ADMIN, "Move a sofa and fridge to the 4th floor", "No lift in the building. Two people would be best.", "moving_delivery", 1800, "Dhaka", "Mohammadpur", 6);
  task(6, ADMIN, "Kitchen sink is leaking", "Water drips under the sink whenever the tap runs.", "plumbing", 600, "Gazipur", null, 30);
  const done = task(7, POSTER, "Paint one bedroom wall", "About 120 square feet, paint already bought.", "painting", 1200, "Dhaka", "Banani", 300, { status: "completed", helper_id: HELPER, agreed_amount: 1100, work_done: true, helper_reviewed: false, poster_reviewed: true, bids_count: 1 });

  const bid = (n: number, task_id: string, amount: number, hours: number, message: string, status: Bid["status"] = "pending") => {
    const id = `bbbbbbbb-0000-0000-0000-${String(n).padStart(12, "0")}`;
    db.bids.push({ id, task_id, helper_id: HELPER, amount, delivery_hours: hours, message, status, created_at: ago(1), updated_at: ago(1) });
    return id;
  };
  bid(1, fan, 450, 3, "I can come this afternoon with a new capacitor if needed.");
  db.tasks[0].bids_count = 1;
  db.tasks.find((t) => t.id === done)!.accepted_bid_id = bid(2, done, 1100, 24, "I can finish it in one day.", "accepted");
  db.reviews.push({ id: "review-1", task_id: done, reviewer_id: POSTER, reviewee_id: HELPER, reviewee_role: "helper", rating: 5, comment: "Neat work and on time.", created_at: ago(250) });
  db.earnings.push({ id: 1, task_id: done, gross: 1100, commission: 110, created_at: ago(260) });

  const tx = (user_id: string, kind: Transaction["kind"], amount: number, hours: number, extra: Partial<Transaction> = {}) =>
    db.transactions.push({ id: `tx-${db.transactions.length + 1}`, user_id, kind, amount, task_id: null, task_title: null, note: null, created_at: ago(hours), ...extra });
  db.wallets[0].balance = 5000;
  db.wallets[1].balance = 990;
  tx(POSTER, "top_up", 6100, 320, { note: "Demo credit" });
  tx(POSTER, "escrow_hold", 1100, 290, { task_id: done, task_title: "Paint one bedroom wall" });
  tx(POSTER, "escrow_release", 1100, 260, { task_id: done, task_title: "Paint one bedroom wall" });
  tx(HELPER, "earning", 990, 260, { task_id: done, task_title: "Paint one bedroom wall" });

  db.notifications.push({ id: "n-1", user_id: POSTER, kind: "new_bid", data: { title: "Fix the ceiling fan in the bedroom", amount: "450" }, task_id: fan, read: false, push_sent_at: null, created_at: ago(1) });
  db.notifications.push({ id: "n-2", user_id: POSTER, kind: "welcome", data: { name: "Demo User" }, task_id: null, read: true, push_sent_at: null, created_at: ago(2000) });
  db.chats = db.tasks.filter((t) => t.helper_id).map((t) => ({ task_id: t.id, poster_id: t.poster_id, helper_id: t.helper_id!, poster_unread: 0, helper_unread: 0, last_message: null, last_message_at: null, created_at: t.updated_at }));
  return db;
}
