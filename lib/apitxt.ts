/**
 * ApiTxt OTP service (GET https://apitxt.com/api/sendOTP).
 *
 * Env:
 *   APITXT_AUTH_KEY     required, your ApiTxt auth key
 *   APITXT_TEMPLATE_ID  optional, SMS template ID from the ApiTxt dashboard
 *
 * The caller generates the OTP; this module only delivers it.
 */

const BASE_URL = "https://apitxt.com/api/sendOTP";

export type OtpChannel = "sms" | "whatsapp" | "voice";

/**
 * Normalizes an Indian mobile number to the 10-digit national form.
 * Accepts "9876543210", "09876543210", "919876543210", "+91 98765-43210".
 * Returns null if the number is not a valid Indian mobile.
 */
export function normalizeIndianPhone(phone: string): string | null {
  let digits = phone.replace(/[\s-]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = digits.slice(1);
  if (digits.startsWith("91") && digits.length === 12) digits = digits.slice(2);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export async function sendOtpViaSms(
  mobile: string,
  otp: string,
  channel: OtpChannel = "sms"
): Promise<{ requestId: string | null }> {
  const authkey = process.env.APITXT_AUTH_KEY;
  if (!authkey) {
    throw new Error("APITXT_AUTH_KEY is not set.");
  }

  const national = normalizeIndianPhone(mobile);
  if (!national) {
    throw new Error("Invalid Indian mobile number.");
  }

  const params = new URLSearchParams({
    authkey,
    mobile: `91${national}`,
    otp,
    channel,
  });

  const templateId = process.env.APITXT_TEMPLATE_ID;
  if (templateId && channel === "sms") {
    params.set("template_id", templateId);
  }

  const response = await fetch(`${BASE_URL}?${params.toString()}`, {
    method: "GET",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`ApiTxt HTTP ${response.status}: ${await response.text()}`);
  }

  const data = (await response.json()) as {
    status?: string;
    message?: string;
    data?: { request_id?: string };
  };

  if (data.status !== "success") {
    throw new Error(`ApiTxt error: ${data.message ?? JSON.stringify(data)}`);
  }

  return { requestId: data.data?.request_id ?? null };
}
