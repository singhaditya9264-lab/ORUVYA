import { env } from "../config/env.js";

// Meta WhatsApp Cloud API expects digits only, with country code, no "+".
export const normalizePhone = (raw = "") => {
  const digits = String(raw).replace(/\D/g, "");
  if (digits.length === 10) return `${env.whatsapp.countryCode}${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `${env.whatsapp.countryCode}${digits.slice(1)}`;
  return digits.length >= 11 ? digits : null;
};

const clean = (v) => String(v ?? "-").replace(/[\n\t]+/g, " ").replace(/ {2,}/g, " ").trim().slice(0, 200) || "-";

/**
 * Sends the approved "new_booking_request" template. Template body (5 variables):
 *   Hello {{1}}, you have a new booking request from {{2}} for {{3}} on {{4}} at {{5}}.
 *   Open VivahSeva to accept or decline.
 * Business-initiated WhatsApp messages MUST use an approved template.
 * Returns { status: "sent" | "failed" | "skipped", error? } and never throws.
 */
export const sendBookingTemplate = async ({ to, vendorName, customerName, service, date, location }) => {
  const { token, phoneNumberId, apiVersion, template, lang } = env.whatsapp;
  const phone = normalizePhone(to);
  const params = [vendorName, customerName, service, date, location].map(clean);

  if (!phone) return { status: "skipped", error: "Vendor has no valid WhatsApp number" };

  if (!token || !phoneNumberId) {
    console.log(`[whatsapp:dev] would send "${template}" to ${phone}:`, params);
    return { status: "skipped", error: "WhatsApp is not configured" };
  }

  try {
    const res = await fetch(`https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to: phone,
        type: "template",
        template: {
          name: template,
          language: { code: lang },
          components: [{ type: "body", parameters: params.map((text) => ({ type: "text", text })) }],
        },
      }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = body?.error?.message || `HTTP ${res.status}`;
      console.error("[whatsapp] send failed:", error);
      return { status: "failed", error };
    }
    return { status: "sent" };
  } catch (err) {
    console.error("[whatsapp] send error:", err.message);
    return { status: "failed", error: err.message };
  }
};
