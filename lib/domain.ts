export type AccountRole = "seeker" | "helper" | "both";
export type TaskStatus = "open" | "assigned" | "in_progress" | "completed" | "cancelled";
export type BidStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type PaymentType = "wallet" | "cash";
export type Locale = "bn" | "en";
export type ThemeMode = "light" | "dark";

export type User = {
  id: string;
  name: string;
  username: string;
  phone: string;
  role: AccountRole;
  district: string;
  email?: string;
  address?: string;
  avatarUrl?: string;
  rating: number;
  jobsDone: number;
  isSuspended?: boolean;
  joinedAt: string;
};

export type Category = {
  id: string;
  nameEn: string;
  nameBn: string;
  icon: string;
  color: string;
  active: boolean;
};

export type Bid = {
  id: string;
  taskId: string;
  helperId: string;
  helperName: string;
  amount: number;
  deliveryHours: number;
  message: string;
  status: BidStatus;
  rating: number;
  jobsDone: number;
  createdAt: string;
};

export type TaskReview = { id: string; taskId: string; reviewerId: string; revieweeId: string; rating: number; comment: string; createdAt: string };

export type Task = {
  id: string;
  title: string;
  titleBn: string;
  description: string;
  descriptionBn: string;
  categoryId: string;
  budget: number;
  paymentType: PaymentType;
  district: string;
  area: string;
  showArea: boolean;
  status: TaskStatus;
  posterId: string;
  posterName: string;
  helperId?: string;
  acceptedBidId?: string;
  agreedAmount?: number;
  bidsCount: number;
  workDone: boolean;
  posterReviewed?: boolean;
  helperReviewed?: boolean;
  photos?: string[];
  isActive: boolean;
  createdAt: string;
};

export type WalletTransaction = {
  id: string;
  userId: string;
  type: "top_up" | "withdrawal" | "escrow_hold" | "escrow_release" | "payment";
  amount: number;
  status: "completed" | "pending" | "held";
  description: string;
  createdAt: string;
};

export type PaymentMethod = {
  id: string;
  userId: string;
  provider: "bkash" | "nagad" | "bank";
  accountName: string;
  maskedAccount: string;
  isDefault: boolean;
  isVerified: boolean;
  createdAt: string;
};

export type AppNotification = {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "bid" | "task" | "payment" | "system";
  read: boolean;
  taskId?: string;
  createdAt: string;
};

export type AppStore = {
  users: User[];
  categories: Category[];
  tasks: Task[];
  bids: Bid[];
  transactions: WalletTransaction[];
  paymentMethods: PaymentMethod[];
  notifications: AppNotification[];
  reviews?: TaskReview[];
  settings: Record<string, boolean | string>;
  sessionUserId: string | null;
  adminAuthenticated: boolean;
  locale: Locale;
  theme: ThemeMode;
};

