import { GoogleGenAI } from "@google/genai";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env.js";
import AgentAction from "../models/AgentAction.js";
import { parse } from "../utils/validate.js";
import { buildSystemPrompt } from "../services/agentPrompt.js";
import { runAgent } from "../services/agentLoop.js";
import { toolsForRole, runTool, executePendingAction } from "../services/agentTools.js";

let client = null;
const getClient = () => {
  if (!env.agent.apiKey) return null;
  client ??= new GoogleGenAI({ apiKey: env.agent.apiKey });
  return client;
};

// Gemini kabhi kabhi markdown (**bold**, * bullets) bhej deta hai; chat mein plain text dikhta hai, isliye saaf karo
const stripMarkdown = (text) =>
  text
    .replace(/\*\*(.+?)\*\*/gs, "$1")
    .replace(/__(.+?)__/gs, "$1")
    .replace(/`+/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[*•]\s+/gm, "- ")
    .trim();

const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(2000) }))
    .min(1)
    .max(40),
  inputMode: z.enum(["text", "voice"]).default("text"),
});

export const chat = async (req, res) => {
  const ai = getClient();
  if (!ai) {
    return res.status(503).json({ success: false, message: "The AI assistant is not set up yet. Please try again later." });
  }

  const data = parse(chatSchema, req.body, res);
  if (!data) return;

  // Sirf aakhri 20 messages; pehla message user ka hona chahiye, aakhri bhi
  let history = data.messages.slice(-20);
  while (history.length && history[0].role !== "user") history.shift();
  if (!history.length || history[history.length - 1].role !== "user") {
    return res.status(400).json({ success: false, message: "The last message must come from the user" });
  }

  const ctx = { user: req.user, pending: [] };
  try {
    const result = await runAgent({
      client: ai,
      model: env.agent.model,
      fallbackModel: env.agent.fallbackModel,
      retryDelayMs: env.agent.retryDelayMs,
      maxTokens: env.agent.maxTokens,
      system: buildSystemPrompt(req.user.role, data.inputMode),
      tools: toolsForRole(req.user.role),
      messages: history,
      thinkingSetting: env.agent.thinking,
      log: env.agent.debug ? (line) => console.log(`[agent] ${line}`) : undefined,
      runTool: (name, input) => runTool(ctx, name, input),
    });

    const reply =
      stripMarkdown(result.reply || "") ||
      (ctx.pending.length
        ? "Please confirm the request below."
        : "Sorry, I couldn't finish that. Could you try asking again in a simpler way?");
    res.json({ success: true, reply, pendingActions: ctx.pending });
  } catch (err) {
    const status = err?.status;
    console.error(`Agent error: ${status || ""} ${err?.message}`);
    // 429 = Gemini ki limit poori (free tier mein jaldi), 500/503/504 = Gemini busy, 404 = model ka naam galat,
    // 400/403 = API key ya region ki dikkat. Asli wajah upar terminal mein dikhti hai.
    const quota = status === 429;
    const overloaded = status === 500 || status === 503 || status === 504;
    const message = quota
      ? "The assistant has reached its usage limit for the moment. Please try again in a minute."
      : overloaded
        ? "The assistant is busy right now. Please try again in a moment."
        : "The assistant is not available right now. Please try again.";
    res.status(quota || overloaded ? 503 : 502).json({
      success: false,
      message,
      code: quota ? "quota" : overloaded ? "overloaded" : "error",
      // Development mein asli wajah chat mein bhi dikhao (production mein kabhi nahi)
      ...(env.isProd ? {} : { detail: String(err?.message ?? "").slice(0, 300) }),
    });
  }
};

/* ---------- Confirm / Cancel (ye model se nahi, seedha user ke tap ya bole hue confirm se aate hain) ---------- */

const validId = (req, res) => {
  if (mongoose.isValidObjectId(req.params.id)) return true;
  res.status(400).json({ success: false, message: "Invalid request id" });
  return false;
};

export const confirmAction = async (req, res) => {
  if (!validId(req, res)) return;

  // Atomic: ek hi baar chalega, double tap par dobara booking nahi banegi
  const action = await AgentAction.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: "pending", expiresAt: { $gt: new Date() } },
    { status: "processing" },
    { new: true }
  );
  if (!action) {
    return res.status(404).json({ success: false, message: "This request has expired or was already handled. Please ask me again." });
  }

  let result;
  try {
    result = await executePendingAction(action, req.user);
  } catch (err) {
    action.status = "failed";
    await action.save().catch(() => {});
    throw err;
  }

  action.status = result.ok ? "done" : "failed";
  await action.save();
  if (!result.ok) return res.status(result.status || 400).json({ success: false, message: result.message });
  res.json({ success: true, message: result.message, data: result.data });
};

export const cancelAction = async (req, res) => {
  if (!validId(req, res)) return;
  await AgentAction.findOneAndUpdate({ _id: req.params.id, user: req.user._id, status: "pending" }, { status: "cancelled" });
  res.json({ success: true, message: "Okay, cancelled." });
};