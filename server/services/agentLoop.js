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

export const runAgent = async ({ client, model, maxTokens, system, tools, messages, runTool, maxSteps = 6 }) => {
  const contents = toContents(messages);
  const config = {
    systemInstruction: system,
    maxOutputTokens: maxTokens,
    ...(tools.length ? { tools: [{ functionDeclarations: toDeclarations(tools) }] } : {}),
  };

  for (let step = 0; step < maxSteps; step++) {
    const response = await client.models.generateContent({ model, contents, config });
    const calls = response.functionCalls;

    if (!calls?.length) {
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
      try {
        const out = await runTool(call.name, call.args);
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