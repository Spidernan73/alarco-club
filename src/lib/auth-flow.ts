// One-time-code sign in for live mode. The member picks SMS or email.
import type { ApplicationInput } from "./live";
import { supabase, toE164 } from "./supabase";

export type Channel = "sms" | "email";

const OTP_KEY = "alarco-otp";
const APPLICATION_KEY = "alarco-pending-application";

export async function sendOtp(channel: Channel, value: string): Promise<string | null> {
  const target = channel === "sms" ? toE164(value) : value.trim().toLowerCase();
  const { error } =
    channel === "sms"
      ? await supabase().auth.signInWithOtp({ phone: target })
      : await supabase().auth.signInWithOtp({
          email: target,
          options: { emailRedirectTo: `${window.location.origin}/account` },
        });
  if (error) return error.message;
  window.sessionStorage.setItem(OTP_KEY, JSON.stringify({ channel, target }));
  return null;
}

export async function verifyOtp(code: string): Promise<string | null> {
  const raw = window.sessionStorage.getItem(OTP_KEY);
  if (!raw) return "expired";
  const { channel, target } = JSON.parse(raw) as { channel: Channel; target: string };
  const { error } =
    channel === "sms"
      ? await supabase().auth.verifyOtp({ phone: target, token: code, type: "sms" })
      : await supabase().auth.verifyOtp({ email: target, token: code, type: "email" });
  if (error) return error.message;
  window.sessionStorage.removeItem(OTP_KEY);
  return null;
}

/** An application filled in before signing in waits here until the code is verified. */
export function stashApplication(input: ApplicationInput) {
  window.sessionStorage.setItem(APPLICATION_KEY, JSON.stringify(input));
}

export function takeStashedApplication(): ApplicationInput | null {
  const raw = window.sessionStorage.getItem(APPLICATION_KEY);
  if (!raw) return null;
  window.sessionStorage.removeItem(APPLICATION_KEY);
  try {
    return JSON.parse(raw) as ApplicationInput;
  } catch {
    return null;
  }
}
