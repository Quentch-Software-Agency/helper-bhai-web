import type { AppStore, Category, Task, User } from "@/lib/domain";

export const demoAdmin = {
  email: "admin@helperbhai.com",
  password: "admin1234",
};

export const demoUsers: User[] = [
  { id: "demo_user", name: "Farhana Rahman", username: "farhana", phone: "01700000000", role: "both", district: "Dhaka", rating: 4.9, jobsDone: 18, joinedAt: "2025-04-14" },
  { id: "user_sabbir", name: "Sabbir Hossain", username: "sabbir.h", phone: "01711223344", role: "helper", district: "Dhaka", rating: 4.9, jobsDone: 42, joinedAt: "2025-03-02" },
  { id: "user_nusrat", name: "Nusrat Jahan", username: "nusratj", phone: "01822334455", role: "seeker", district: "Dhaka", rating: 4.8, jobsDone: 9, joinedAt: "2025-05-19" },
  { id: "user_rakib", name: "Rakib Ahmed", username: "rakib.fix", phone: "01933445566", role: "helper", district: "Chattogram", rating: 4.7, jobsDone: 31, joinedAt: "2025-01-28" },
  { id: "user_tania", name: "Tania Sultana", username: "tania.s", phone: "01644556677", role: "both", district: "Sylhet", rating: 4.9, jobsDone: 14, joinedAt: "2025-06-01" },
  { id: "user_mahfuz", name: "Mahfuz Karim", username: "mahfuzk", phone: "01355667788", role: "seeker", district: "Dhaka", rating: 4.5, jobsDone: 4, isSuspended: true, joinedAt: "2025-07-10" },
];

export const demoCategories: Category[] = [
  { id: "ac_repair", nameEn: "AC repair", nameBn: "এসি মেরামত", icon: "cat_ac", color: "#F59E0B", active: true },
  { id: "cleaning", nameEn: "Cleaning", nameBn: "পরিষ্কার", icon: "cat_cleaning", color: "#10B981", active: true },
  { id: "plumbing", nameEn: "Plumbing", nameBn: "প্লাম্বিং", icon: "cat_plumbing", color: "#3B82F6", active: true },
  { id: "electrician", nameEn: "Electrical", nameBn: "ইলেকট্রিক", icon: "cat_electrician", color: "#F97316", active: true },
  { id: "moving", nameEn: "Moving", nameBn: "বাসা বদল", icon: "cat_moving", color: "#8B5CF6", active: true },
  { id: "digital", nameEn: "Digital help", nameBn: "ডিজিটাল সহায়তা", icon: "cat_digital", color: "#0EA5E9", active: true },
  { id: "cooking", nameEn: "Cooking", nameBn: "রান্না", icon: "cat_cooking", color: "#EC4899", active: true },
  { id: "painting", nameEn: "Painting", nameBn: "রং করা", icon: "cat_painting", color: "#D946EF", active: true },
  { id: "handyman", nameEn: "Handyman", nameBn: "মিস্ত্রি", icon: "cat_handyman", color: "#B45309", active: true },
  { id: "tutor", nameEn: "Tutoring", nameBn: "পড়ানো", icon: "cat_tutor", color: "#6366F1", active: true },
];

export const demoTasks: Task[] = [
  { id: "task_1001", title: "AC not cooling in the bedroom", titleBn: "বেডরুমের এসি ঠান্ডা করছে না", description: "Need an experienced technician to inspect and service a 1.5 ton split AC. Please bring basic tools.", descriptionBn: "দেড় টনের স্প্লিট এসি পরীক্ষা ও সার্ভিস করার জন্য অভিজ্ঞ টেকনিশিয়ান দরকার।", categoryId: "ac_repair", budget: 2200, paymentType: "wallet", district: "Dhaka", area: "Dhanmondi", showArea: true, status: "open", posterId: "user_nusrat", posterName: "Nusrat J.", bidsCount: 2, workDone: false, isActive: true, createdAt: "2026-12-22T09:30:00.000Z" },
  { id: "task_1002", title: "Deep clean a 2-bedroom apartment", titleBn: "দুই বেডরুমের বাসা ডিপ ক্লিনিং", description: "A careful deep clean this weekend. Cleaning supplies can be provided.", descriptionBn: "এই সপ্তাহান্তে যত্নসহকারে ডিপ ক্লিনিং দরকার। পরিষ্কারের জিনিস দেওয়া যাবে।", categoryId: "cleaning", budget: 3500, paymentType: "cash", district: "Dhaka", area: "Uttara", showArea: true, status: "open", posterId: "demo_user", posterName: "Farhana R.", bidsCount: 0, workDone: false, isActive: true, createdAt: "2026-12-22T07:10:00.000Z" },
  { id: "task_1003", title: "Fix a leaking kitchen tap", titleBn: "রান্নাঘরের কলের লিক ঠিক করা", description: "The kitchen tap has a slow leak. Looking for a plumber who can visit today.", descriptionBn: "রান্নাঘরের কল থেকে অল্প পানি পড়ছে। আজ আসতে পারবেন এমন প্লাম্বার দরকার।", categoryId: "plumbing", budget: 900, paymentType: "wallet", district: "Dhaka", area: "Mohammadpur", showArea: true, status: "open", posterId: "user_tania", posterName: "Tania S.", bidsCount: 0, workDone: false, isActive: true, createdAt: "2026-12-21T15:20:00.000Z" },
  { id: "task_1004", title: "Install two ceiling fans", titleBn: "দুটি সিলিং ফ্যান লাগানো", description: "Two new fans need installation in a flat. Wiring is already in place.", descriptionBn: "ফ্ল্যাটে দুটি নতুন ফ্যান লাগাতে হবে। ওয়্যারিং করা আছে।", categoryId: "electrician", budget: 1600, paymentType: "wallet", district: "Chattogram", area: "Panchlaish", showArea: true, status: "open", posterId: "user_rakib", posterName: "Rakib A.", bidsCount: 0, workDone: false, isActive: true, createdAt: "2026-12-21T12:05:00.000Z" },
  { id: "task_1005", title: "Move a bookshelf and study table", titleBn: "বুকশেলফ ও পড়ার টেবিল সরানো", description: "Move two pieces of furniture from the 3rd floor to the 5th floor. Lift available.", descriptionBn: "দুটি আসবাবপত্র ৩য় তলা থেকে ৫ম তলায় নিতে হবে। লিফট আছে।", categoryId: "moving", budget: 1200, paymentType: "cash", district: "Dhaka", area: "Mirpur", showArea: true, status: "open", posterId: "user_nusrat", posterName: "Nusrat J.", bidsCount: 0, workDone: false, isActive: true, createdAt: "2026-12-20T17:50:00.000Z" },
  { id: "task_1006", title: "Set up a home Wi-Fi router", titleBn: "বাসার ওয়াই-ফাই রাউটার সেটআপ", description: "Configure a new dual-band router, secure the network, and connect three devices.", descriptionBn: "নতুন ডুয়াল-ব্যান্ড রাউটার সেটআপ, নেটওয়ার্ক সুরক্ষিত ও তিনটি ডিভাইস সংযোগ।", categoryId: "digital", budget: 1000, paymentType: "wallet", district: "Sylhet", area: "Zindabazar", showArea: true, status: "open", posterId: "user_tania", posterName: "Tania S.", bidsCount: 0, workDone: false, isActive: true, createdAt: "2026-12-20T11:20:00.000Z" },
  { id: "task_1007", title: "Paint one bedroom wall", titleBn: "একটি বেডরুমের দেয়াল রং করা", description: "Fresh coat of paint on one feature wall. Paint is ready at home.", descriptionBn: "একটি দেয়ালে নতুন রং করতে হবে। রং বাসায় আছে।", categoryId: "painting", budget: 1800, paymentType: "wallet", district: "Dhaka", area: "Bashundhara", showArea: false, status: "assigned", posterId: "demo_user", posterName: "Farhana R.", helperId: "user_sabbir", bidsCount: 1, workDone: false, isActive: true, createdAt: "2026-12-18T08:00:00.000Z" },
];

export function createDemoStore(): AppStore {
  return {
    users: demoUsers,
    categories: demoCategories,
    tasks: demoTasks,
    bids: [
      { id: "bid_1", taskId: "task_1001", helperId: "user_sabbir", helperName: "Sabbir Hossain", amount: 1900, deliveryHours: 4, message: "I can inspect and service the AC this afternoon.", status: "pending", rating: 4.9, jobsDone: 42, createdAt: "2026-12-22T10:00:00.000Z" },
      { id: "bid_2", taskId: "task_1001", helperId: "user_rakib", helperName: "Rakib Ahmed", amount: 2100, deliveryHours: 6, message: "Experienced with split AC servicing.", status: "pending", rating: 4.7, jobsDone: 31, createdAt: "2026-12-22T10:40:00.000Z" },
      { id: "bid_3", taskId: "task_1007", helperId: "user_sabbir", helperName: "Sabbir Hossain", amount: 1650, deliveryHours: 8, message: "Paint work is part of my regular work.", status: "accepted", rating: 4.9, jobsDone: 42, createdAt: "2026-12-18T08:25:00.000Z" },
    ],
    transactions: [
      { id: "tx_1", userId: "demo_user", type: "top_up", amount: 5000, status: "completed", description: "Wallet top-up · bKash", createdAt: "2026-12-18T08:00:00.000Z" },
      { id: "tx_2", userId: "demo_user", type: "escrow_hold", amount: -1650, status: "held", description: "Held for · Paint one bedroom wall", createdAt: "2026-12-18T08:30:00.000Z" },
      { id: "tx_3", userId: "demo_user", type: "escrow_release", amount: 2400, status: "completed", description: "Task payment · Router setup", createdAt: "2026-12-16T12:10:00.000Z" },
      { id: "tx_4", userId: "user_sabbir", type: "escrow_release", amount: 2400, status: "completed", description: "Payout · Router setup", createdAt: "2026-12-16T12:10:00.000Z" },
      { id: "tx_5", userId: "user_nusrat", type: "top_up", amount: 3000, status: "completed", description: "Wallet top-up · Nagad", createdAt: "2026-12-15T09:00:00.000Z" },
    ],
    paymentMethods: [
      { id: "pm_1", userId: "demo_user", provider: "bkash", accountName: "Farhana Rahman", maskedAccount: "•••• 0198", isDefault: true, isVerified: true, createdAt: "2026-12-18T08:00:00.000Z" },
      { id: "pm_2", userId: "demo_user", provider: "bank", accountName: "Farhana Rahman", maskedAccount: "•••• 4572", isDefault: false, isVerified: true, createdAt: "2026-12-19T08:00:00.000Z" },
    ],
    notifications: [
      { id: "notice_1", userId: "demo_user", title: "New bid on your task", body: "Sabbir sent a ৳1,900 offer for AC not cooling in the bedroom.", type: "bid", read: false, createdAt: "2026-12-22T10:00:00.000Z" },
      { id: "notice_2", userId: "demo_user", title: "Your wallet is ready", body: "Your ৳5,000 wallet top-up was successful.", type: "payment", read: true, createdAt: "2026-12-18T08:00:00.000Z" },
      { id: "notice_3", userId: "demo_user", title: "Work is underway", body: "Sabbir has started painting your bedroom wall.", type: "task", read: false, createdAt: "2026-12-19T08:45:00.000Z" },
    ],
    settings: { cash_payments_enabled: true, maintenance_mode: false, new_user_signup: true },
    sessionUserId: null,
    adminAuthenticated: false,
    locale: "bn",
    theme: "light",
  };
}

export function displayTaskTitle(task: Task, locale: "bn" | "en") {
  return locale === "bn" ? task.titleBn : task.title;
}

