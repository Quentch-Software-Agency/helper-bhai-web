export const errorCodes = [
  "not_signed_in", "not_found", "not_allowed", "already_bid", "insufficient_balance", "out_of_range",
  "contact_info", "cash_disabled", "disputed", "suspended", "withdraw_blocked", "top_up_disabled",
  "has_active_work", "balance_not_empty", "username_taken", "invalid_otp", "duplicate", "too_many_attempts",
  "invalid_credentials", "wrong_password", "phone_taken", "bad_file", "location_required", "category_in_use", "verification_required", "helper_profile_required", "id_back_missing", "policy_required", "chat_closed", "file_too_big", "bad_media", "network", "unknown",
] as const;
export type ErrorCode = (typeof errorCodes)[number];

export class ApiError extends Error {
  constructor(public code: ErrorCode) {
    super(code);
  }
}
export const fail = (code: ErrorCode): never => {
  throw new ApiError(code);
};
export const errorCode = (error: unknown): ErrorCode =>
  error instanceof ApiError ? error.code : "unknown";
