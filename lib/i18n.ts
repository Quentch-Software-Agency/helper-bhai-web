import type { Locale } from "@/lib/domain";

const messages = {
  en: {
    home: "Home", post: "Post a task", myTasks: "My tasks", wallet: "Wallet", profile: "Profile",
    welcome: "Help made simple.", hello: "Hello", homeHeadline: "What do you need help with today?",
    homeSub: "Find trusted local helpers for everyday tasks.", search: "Search tasks, e.g. AC repair", categories: "Popular categories",
    openTasks: "Open tasks near you", allTasks: "View all", allAreas: "All areas", browse: "Browse tasks",
    signIn: "Sign in", signUp: "Create account", signOut: "Sign out", getStarted: "Get started", guest: "Continue as guest",
    budget: "Budget", bids: "bids", bid: "Place a bid", acceptBid: "Accept bid", delivery: "Delivery time", hours: "hours",
    district: "District", area: "Area", description: "Description", category: "Category", payment: "Payment",
    walletProtected: "Wallet · escrow protected", cash: "Cash on completion", save: "Save changes", cancel: "Cancel",
    taskPosted: "Your task is live", postTask: "Post your task", title: "Task title", titleHint: "What do you need help with?",
    walletBalance: "Available balance", escrow: "Protected in escrow", topUp: "Add money", withdraw: "Withdraw",
    activity: "Recent activity", notifications: "Notifications", markRead: "Mark all as read", noTasks: "No tasks here yet",
    noNotifications: "You’re all caught up", noBids: "No bids yet", signInNeeded: "Sign in to continue",
    details: "Task details", taskStatus: "Task status", assigned: "Helper assigned", inProgress: "Work in progress",
    completed: "Completed", open: "Open for bids", cancelled: "Cancelled", workDone: "Mark work as done",
    release: "Release payment", role: "Account type", seeker: "I need help", helper: "I want to work", both: "Both",
    language: "বাংলা", theme: "Theme", profileSettings: "Profile & settings", admin: "Admin panel", continue: "Continue",
  },
  bn: {
    home: "হোম", post: "কাজ পোস্ট", myTasks: "আমার কাজ", wallet: "ওয়ালেট", profile: "প্রোফাইল",
    welcome: "সহায়তা এখন সহজ।", hello: "হ্যালো", homeHeadline: "আজ কী কাজে সাহায্য দরকার?",
    homeSub: "প্রতিদিনের কাজে বিশ্বস্ত স্থানীয় সহায়ক খুঁজুন।", search: "কাজ খুঁজুন, যেমন এসি মেরামত", categories: "জনপ্রিয় ক্যাটাগরি",
    openTasks: "আপনার কাছের খোলা কাজ", allTasks: "সব দেখুন", allAreas: "সব এলাকা", browse: "কাজ দেখুন",
    signIn: "সাইন ইন", signUp: "অ্যাকাউন্ট খুলুন", signOut: "সাইন আউট", getStarted: "শুরু করুন", guest: "অতিথি হিসেবে চালিয়ে যান",
    budget: "বাজেট", bids: "টি বিড", bid: "বিড করুন", acceptBid: "বিড গ্রহণ", delivery: "সময় লাগবে", hours: "ঘণ্টা",
    district: "জেলা", area: "এলাকা", description: "বিবরণ", category: "ক্যাটাগরি", payment: "পেমেন্ট",
    walletProtected: "ওয়ালেট · এসক্রো সুরক্ষা", cash: "কাজ শেষে নগদ", save: "সংরক্ষণ", cancel: "বাতিল",
    taskPosted: "আপনার কাজ পোস্ট হয়েছে", postTask: "কাজ পোস্ট করুন", title: "কাজের শিরোনাম", titleHint: "কী কাজে সাহায্য দরকার?",
    walletBalance: "ব্যবহারযোগ্য ব্যালেন্স", escrow: "এসক্রোতে সুরক্ষিত", topUp: "টাকা যোগ করুন", withdraw: "উত্তোলন",
    activity: "সাম্প্রতিক লেনদেন", notifications: "নোটিফিকেশন", markRead: "সব পড়া হয়েছে করুন", noTasks: "এখানে এখনো কোনো কাজ নেই",
    noNotifications: "সব আপডেট দেখা হয়েছে", noBids: "এখনো কোনো বিড নেই", signInNeeded: "চালিয়ে যেতে সাইন ইন করুন",
    details: "কাজের বিবরণ", taskStatus: "কাজের অবস্থা", assigned: "সহায়ক নিয়োগ হয়েছে", inProgress: "কাজ চলছে",
    completed: "সম্পন্ন", open: "বিডের জন্য খোলা", cancelled: "বাতিল", workDone: "কাজ শেষ চিহ্নিত করুন",
    release: "পেমেন্ট ছাড় করুন", role: "অ্যাকাউন্টের ধরন", seeker: "আমার সাহায্য দরকার", helper: "আমি কাজ করতে চাই", both: "দুটিই",
    language: "English", theme: "থিম", profileSettings: "প্রোফাইল ও সেটিংস", admin: "অ্যাডমিন প্যানেল", continue: "চালিয়ে যান",
  },
} as const;

export type MessageKey = keyof typeof messages.en;
export function t(locale: Locale, key: MessageKey) {
  return messages[locale][key];
}

