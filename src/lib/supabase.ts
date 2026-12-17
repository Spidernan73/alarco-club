import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Live mode is on when both variables are set. Without them the app runs as
 * the self-contained demo (mock data in the browser, role switcher).
 */
export const isLive = Boolean(url && key);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (!isLive) throw new Error("Supabase is not configured");
  client ??= createClient(url!, key!, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  return client;
}

/** 69XXXXXXXX -> +3069XXXXXXXX. Leaves numbers that already carry a country code. */
export function toE164(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return digits;
  if (digits.startsWith("00")) return `+${digits.slice(2)}`;
  if (digits.startsWith("30") && digits.length === 12) return `+${digits}`;
  return `+30${digits}`;
}
