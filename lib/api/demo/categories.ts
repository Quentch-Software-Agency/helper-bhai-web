// Copied from the backend's category migration.
import type { Category } from "@/lib/api/types";

const rows: [string, string, string, string, string, number][] = [
  ["electrician", "Electrician", "ইলেক্ট্রিশিয়ান", "cat_electrician", "#F59E0B", 1],
  ["ac_repair", "AC Repair/Installation", "এসি মেরামত/স্থাপন", "cat_ac", "#3B82F6", 2],
  ["cleaning", "Cleaning", "পরিষ্কার", "cat_cleaning", "#10B981", 3],
  ["cooking", "Cooking", "রান্না", "cat_cooking", "#EF4444", 4],
  ["beautician", "Beautician", "বিউটিশিয়ান", "cat_beautician", "#EC4899", 5],
  ["tutor", "Tutor", "টিউটর", "cat_tutor", "#8B5CF6", 6],
  ["cctv", "CCTV Installation", "সিসিটিভি স্থাপন", "cat_cctv", "#6366F1", 7],
  ["car_wash", "Car Wash", "গাড়ি ধোয়া", "cat_car_wash", "#06B6D4", 8],
  ["rent_car", "Rent A Car", "গাড়ি ভাড়া", "cat_rent_car", "#F97316", 9],
  ["moving_delivery", "Moving & Delivery", "মুভিং ও ডেলিভারি", "cat_moving", "#F43F5E", 10],
  ["bua_service", "Bua Service", "বুয়া সেবা", "cat_bua", "#84CC16", 11],
  ["ips_generator", "IPS/Generator Service", "আইপিএস/জেনারেটর", "cat_ips", "#EAB308", 12],
  ["groceries", "Buy Groceries", "বাজার করা", "cat_groceries", "#22C55E", 13],
  ["digital_tech", "Digital & Tech Services", "ডিজিটাল ও টেক সেবা", "cat_digital", "#0EA5E9", 14],
  ["plumbing", "Plumbing", "প্লাম্বিং", "cat_plumbing", "#2563EB", 15],
  ["painting", "Painting", "রং করা", "cat_painting", "#D946EF", 16],
  ["laundry", "Laundry", "কাপড় ধোয়া", "cat_laundry", "#7C3AED", 17],
  ["handyman", "Handyman", "হ্যান্ডিম্যান", "cat_handyman", "#B45309", 18],
  ["other", "Other", "অন্যান্য", "cat_other", "#6B7280", 99],
];

export const demoCategories: Category[] = rows.map(([id, name_en, name_bn, icon, color, sort_order]) => ({
  id, name_en, name_bn, icon, icon_png: `${id.replaceAll("_", "-")}.png`, color, sort_order, active: true,
}));
