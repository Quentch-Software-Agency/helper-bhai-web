// Limits copied from the app (task_rules.dart, wallet_models.dart, validators.dart).
// The database enforces them again.
export const task = {
  titleMin: 5, titleMax: 100, descriptionMin: 10, descriptionMax: 1000,
  budgetMin: 50, budgetMax: 1_000_000, maxPhotos: 5, bidMessageMax: 300,
  minDeliveryHours: 1, maxDeliveryHours: 8760,
};
export const deliveryPresets = [6, 24, 72, 168];
export const topUpPresets = [100, 500, 1000, 2000];
export const payoutMethods = ["bkash", "nagad", "rocket", "card", "bank"] as const;
export const payoutLabel = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", card: "Card", bank: "Bank" } as const;
export const passwordMin = 8;
export const otpLength = 6;
export const otpResendSeconds = 30;
export const feedPageSize = 9;
/** The browse page's orders: the column, and whether it ascends. */
export const feedSorts = {
  newest: ["created_at", false], oldest: ["created_at", true],
  budget: ["budget", false], budget_low: ["budget", true],
  fewest_bids: ["bids_count", true], most_bids: ["bids_count", false],
} as const;
export type FeedSort = keyof typeof feedSorts;

export const districts = ["Dhaka", "Narayanganj", "Gazipur", "Chittagong", "Cox's Bazar", "Sylhet", "Rajshahi", "Khulna", "Barishal", "Rangpur", "Mymensingh"];
export const dhakaAreas = ["Mirpur 1", "Mirpur 2", "Mirpur 10", "Mirpur 11", "Mirpur 12", "Mirpur 13", "Pallabi", "Rupnagar", "Kafrul", "Gulshan 1", "Gulshan 2", "Banani", "Baridhara", "Uttara Sector 1", "Uttara Sector 3", "Uttara Sector 4", "Uttara Sector 6", "Uttara Sector 7", "Uttara Sector 10", "Uttara Sector 11", "Dhanmondi", "Mohammadpur", "Lalmatia", "Shyamoli", "Adabor", "Rayer Bazar", "Mohakhali", "Tejgaon", "Farmgate", "Karwan Bazar", "Bashundhara R/A", "Aftabnagar", "Badda", "Rampura", "Khilgaon", "Malibagh", "Mouchak", "Hatirjheel", "Eskaton", "Segunbagicha", "Motijheel", "Paltan", "Dilkusha", "Purana Paltan", "Wari", "Nawabpur", "Chawkbazar", "Lalbagh", "Hazaribagh", "Kamrangirchar", "Jatrabari", "Demra", "Shantiganj", "Shewrapara", "Kazipara", "Pirerbagh", "Savar", "Ashulia", "Keraniganj", "Tongi"];

const phonePattern = /^01[3-9]\d{8}$/;
export const isValidPhone = (v: string) => phonePattern.test(v.trim());
export const isValidEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.trim());
export const isValidUsername = (v: string) => /^[A-Za-z0-9_.]{3,30}$/.test(v);
/** 01XXXXXXXXX -> 8801XXXXXXXXX, the form stored by the backend. */
export const toStoredPhone = (v: string) => `88${v.trim()}`;
export const toLocalPhone = (v: string | null | undefined) => (v ?? "").replace(/^\+?88/, "");
export const hasContactInfo = (text: string) =>
  /(\+?\d[\s-]?){7,}/.test(text) || /[\p{L}\p{N}._+-]+@[\p{L}\p{N}-]+\.[\p{L}\p{N}.]+/u.test(text);
export const commissionOn = (amount: number, percent: number) => Math.round((amount * percent) / 100);
