// Gemini ke saath tool-use (function calling) loop. DB ya Express se alag hai, isliye akele test ho sakta hai.
// Flow: Gemini jawab deta hai -> agar usme functionCall hai to hum tool chalate hain ->
// functionResponse wapas bhejte hain -> jab tak Gemini text se jawab na de.
import { ToolError } from "./agentTools.js";

// Hamare tool schema standard JSON Schema hain; Gemini ye parametersJsonSchema mein leta hai.
// Jis tool ka koi argument nahi, uska parameters poora hata dete hain (Gemini ko wahi pasand hai).
const toDeclarations = (tools) =>
  tools.map((t) => {
    const schema = t.input_schema || {};
    const decl = { name: t.name, description: t.description };
    if (Object.keys(schema.properties || {}).length) {
      decl.parametersJsonSchema = {
        type: "object",
        properties: schema.properties,
        ...(schema.required?.length ? { required: schema.required } : {}),
      };
    }
    return decl;
  });

// Hamari history {role: user|assistant, content} hai; Gemini ko {role: user|model, parts:[{text}]} chahiye.
// Ek ke baad ek same role ke messages ek mein jod dete hain.
const toContents = (messages) => {
  const contents = [];
  for (const m of messages) {
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts[0].text += `\n${m.content}`;
    else contents.push({ role, parts: [{ text: m.content }] });
  }
  return contents;
};

// Gemini "sochne" (thinking) mein time lagata hai. Chat assistant ke liye kam thinking kaafi hai aur kaafi tez.
// - Gemini 2.5 Flash: thinkingBudget 0 = thinking band
// - Gemini 3.x: thinking poori band nahi hoti, thinkingLevel LOW sabse kam hai
// Galat model ko galat parameter dene par API error deti hai, isliye model ke naam se chunte hain.
// "default" ya pehchana na gaya model: kuch nahi bhejte (Google ka default).
export const thinkingConfigFor = (model, setting = "low") => {
  if (setting === "default") return undefined;
  const m = String(model).toLowerCase();
  if (m.includes("gemini-2.5-flash-lite")) return undefined; // isme thinking pehle se band hoti hai
  if (m.includes("gemini-2.5-pro")) return { thinkingBudget: 128 }; // Pro mein band nahi hoti, 128 minimum hai
  if (m.includes("gemini-2.5-flash")) return { thinkingBudget: 0 };
  if (/gemini-[3-9]/.test(m)) return { thinkingLevel: "LOW" };
  return undefined;
};

// Ye errors aksar kuch second baad theek ho jaate hain (429 = limit, 503 = Gemini busy)
const RETRYABLE = new Set([429, 500, 503, 504]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// "limit: 0" ka matlab is model par is key ka quota hi nahi hai; retry bekaar hai
const isZeroQuota = (err) => /limit:\s*0/i.test(String(err?.message));

const generate = async ({ client, model, contents, config, retries, retryDelayMs, log }) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await client.models.generateContent({ model, contents, config });
    } catch (err) {
      if (!RETRYABLE.has(err?.status) || isZeroQuota(err) || attempt >= retries) throw err;
      const wait = retryDelayMs * 2 ** attempt;
      log(`model error ${err.status}, retrying in ${wait}ms (${attempt + 1}/${retries})`);
      await sleep(wait);
    }
  }
};

export const runAgent = async ({
  client, model, fallbackModel, maxTokens, system, tools, messages, runTool,
  thinkingSetting = "low", maxSteps = 6, retries = 2, retryDelayMs = 1200, log = () => {},
}) => {
  const contents = toContents(messages);
  const configFor = (m) => {
    const thinking = thinkingConfigFor(m, thinkingSetting);
    return {
      systemInstruction: system,
      maxOutputTokens: maxTokens,
      ...(thinking ? { thinkingConfig: thinking } : {}),
      ...(tools.length ? { tools: [{ functionDeclarations: toDeclarations(tools) }] } : {}),
    };
  };
  let activeModel = model;
  const started = Date.now();

  for (let step = 0; step < maxSteps; step++) {
    const t0 = Date.now();
    let response;
    try {
      response = await generate({ client, model: activeModel, contents, config: configFor(activeModel), retries, retryDelayMs, log });
    } catch (err) {
      // Fallback model sirf shuruat mein: beech loop mein model badalne par purane "thought signatures" match nahi karte
      const canFallback =
        step === 0 && fallbackModel && fallbackModel !== activeModel && (RETRYABLE.has(err?.status) || err?.status === 404); // 404 = model available nahi
      if (!canFallback) throw err;
      log(`switching to fallback model ${fallbackModel}`);
      activeModel = fallbackModel;
      response = await generate({ client, model: activeModel, contents, config: configFor(activeModel), retries, retryDelayMs, log });
    }
    const calls = response.functionCalls;
    log(`model call #${step + 1} (${activeModel}): ${Date.now() - t0}ms, tokens in/out/thinking = ${response.usageMetadata?.promptTokenCount ?? "?"}/${response.usageMetadata?.candidatesTokenCount ?? "?"}/${response.usageMetadata?.thoughtsTokenCount ?? 0}, tool calls: ${calls?.length ?? 0}`);

    if (!calls?.length) {
      log(`total: ${Date.now() - started}ms`);
      return {
        reply: (response.text ?? "").trim(),
        finishReason: response.candidates?.[0]?.finishReason,
        blockReason: response.promptFeedback?.blockReason,
      };
    }

    // Model ka poora turn jaisa aaya waisa hi wapas bhejna zaroori hai (Gemini 3 ke "thought signatures" isi mein hote hain)
    contents.push(response.candidates[0].content);

    // Ek turn mein kai calls ho sakti hain; sabke jawab ek hi user content mein, usi order mein
    const parts = [];
    for (const call of calls) {
      const base = { name: call.name, ...(call.id ? { id: call.id } : {}) };
      const tt = Date.now();
      try {
        const out = await runTool(call.name, call.args);
        log(`tool ${call.name}: ${Date.now() - tt}ms`);
        parts.push({ functionResponse: { ...base, response: { output: out } } });
      } catch (err) {
        const safe = err instanceof ToolError ? err.message : "Something went wrong while running this tool.";
        if (!(err instanceof ToolError)) console.error(`Agent tool "${call.name}" failed:`, err);
        parts.push({ functionResponse: { ...base, response: { error: safe } } });
      }
    }
    contents.push({ role: "user", parts });
  }

  return { reply: "", finishReason: "max_steps" };
};