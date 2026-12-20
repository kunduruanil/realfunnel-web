/**
 * Mobile numbers typed in the console, checked the same way as the Admin API (`common/phones.py`):
 * India: +91 and exactly 10 digits starting 6-9 (a bare 10-digit number is read as Indian);
 * other countries: + and 8 to 15 digits (E.164). Spaces, dashes and brackets are ignored.
 */
export const PHONE_HINT =
  "+91 and 10 digits, e.g. +91 98765 12345. Other countries: + and country code.";

/** The number written as `+<digits>`, or null when it is not a valid mobile number. */
export function normalizeMobile(raw: string): string | null {
  let s = raw.replace(/[\s\-().]/g, "");
  if (/^[6-9]\d{9}$/.test(s)) s = "+91" + s;
  if (/^\+91[6-9]\d{9}$/.test(s)) return s;
  if (/^\+(?!91)[1-9]\d{7,14}$/.test(s)) return s;
  return null;
}

/** Why a number is not accepted, or null when it is fine. */
export function mobileError(raw: string): string | null {
  const s = raw.replace(/[\s\-().]/g, "");
  if (normalizeMobile(raw)) return null;
  if (s.startsWith("+91") || /^\d{10,}$/.test(s) || !s.startsWith("+")) {
    const n = s.replace(/^\+91/, "").replace(/\D/g, "").length;
    if (n !== 10)
      return `Indian mobile numbers have 10 digits after +91 (you entered ${n}).`;
    return "Indian mobile numbers start with 6, 7, 8 or 9.";
  }
  return "Enter + and the country code, then the number (8 to 15 digits in all).";
}
