import { apiError } from "@/lib/server/http";

/**
 * Web voucher issuance has been removed. Do not call the legacy Supabase
 * claim_reward RPC from this route; the web account is not linked to the
 * Android verified reward ledger.
 */
export async function POST() {
  return apiError(
    "Website reward redemption is unavailable. Verified rewards are managed by the Android server ledger.",
    410,
  );
}
