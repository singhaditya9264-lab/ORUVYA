import dotenv from "dotenv";
dotenv.config();

const required = ["MONGO_URI"];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required env vars: ${missing.join(", ")}`);
  process.exit(1);
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  isProd: process.env.NODE_ENV === "production",
  appName: process.env.APP_NAME || "ORUVYA",
  clientOrigins: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  whatsapp: {
    token: process.env.WHATSAPP_TOKEN,
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
    apiVersion: process.env.WHATSAPP_API_VERSION || "v21.0",
    template: process.env.WHATSAPP_TEMPLATE_NAME || "new_booking_request",
    lang: process.env.WHATSAPP_TEMPLATE_LANG || "en",
    countryCode: process.env.DEFAULT_COUNTRY_CODE || "91",
  },
  // AI assistant (Google Gemini API). Key na ho to assistant band rehta hai, baaki app normal chalta hai.
  agent: {
    apiKey: process.env.GEMINI_API_KEY,
    // Model ka naam Google AI Studio mein dekh lo. "model not found" aaye to .env mein AGENT_MODEL badal do.
    model: process.env.AGENT_MODEL || "gemini-3.8-flash",
    // Gemini ke "thinking" tokens bhi isi limit mein ginte hain
    maxTokens: Number(process.env.AGENT_MAX_TOKENS) || 2048,
    // Ek user ek ghante mein kitne messages bhej sakta hai (cost control)
    hourlyLimit: Number(process.env.AGENT_HOURLY_LIMIT) || 40,
  },
};