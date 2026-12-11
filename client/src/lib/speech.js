// Browser ki built-in voice: SpeechRecognition (bolna -> text) aur speechSynthesis (text -> awaaz).
// Free hai, par Chrome / Edge / Safari mein best chalta hai. Firefox mein mic (STT) nahi hota.

const SR = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : undefined;

export const sttSupported = Boolean(SR);
export const ttsSupported = typeof window !== "undefined" && "speechSynthesis" in window;

/* ---------- Mic ---------- */

// onInterim(text): bolte waqt live text. onEnd(finalText, errorCode): ruk jaane par.
export const createRecognizer = ({ lang, onInterim, onEnd }) => {
  const rec = new SR();
  rec.lang = lang;
  rec.interimResults = true;
  rec.continuous = false;
  rec.maxAlternatives = 1;

  let finalText = "";
  let errorCode = "";

  rec.onresult = (event) => {
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result.isFinal) finalText += result[0].transcript;
      else interim += result[0].transcript;
    }
    if (interim) onInterim?.(`${finalText}${interim}`.trim());
  };
  rec.onerror = (event) => {
    errorCode = event.error || "error";
  };
  rec.onend = () => onEnd?.(finalText.trim(), errorCode);
  return rec;
};

/* ---------- Awaaz ---------- */

export const detectLang = (text) => (/[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN");

// Markdown, emoji, links hatao aur ₹ ko bolne layak banao
export const cleanForSpeech = (text) =>
  text
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[*_`#>~]/g, "")
    .replace(/\p{Extended_Pictographic}/gu, "")
    .replace(/₹\s?([\d,]+)/g, "$1 rupees")
    .replace(/\s+/g, " ")
    .trim();

const pickVoice = (lang) => {
  const voices = window.speechSynthesis.getVoices();
  const base = lang.split("-")[0];
  return voices.find((v) => v.lang === lang) || voices.find((v) => v.lang.startsWith(base)) || null;
};

// Lamba text ek saath bolne par Chrome beech mein ruk jata hai, isliye chhote tukde
const chunk = (text, max = 180) => {
  const sentences = text.match(/[^.!?।\n]+[.!?।]?/g) || [text];
  const parts = [];
  let current = "";
  for (const s of sentences.map((x) => x.trim()).filter(Boolean)) {
    if (current && current.length + s.length + 1 > max) {
      parts.push(current);
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current) parts.push(current);
  return parts;
};

export const stopSpeaking = () => {
  if (ttsSupported) window.speechSynthesis.cancel();
};

export const speak = (text, lang, onDone) => {
  if (!ttsSupported || !text) {
    onDone?.();
    return;
  }
  window.speechSynthesis.cancel();
  const parts = chunk(text);
  let i = 0;

  const next = () => {
    if (i >= parts.length) {
      onDone?.();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(parts[i++]);
    utterance.lang = lang;
    const voice = pickVoice(lang);
    if (voice) utterance.voice = voice;
    utterance.onend = next;
    utterance.onerror = (e) => {
      // Humne khud cancel kiya to chup raho; asli error par aage badho
      if (e.error === "interrupted" || e.error === "canceled") return;
      onDone?.();
    };
    window.speechSynthesis.speak(utterance);
  };
  next();
};

/* ---------- "haan / confirm" jaise chhote jawab ---------- */

// Sirf poore, chhote jawab match hote hain, taaki "haan, par kal ke liye" jaisa vaakya galti se confirm na ho
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[.,!?।'"]/g, "")
    .replace(/\s+/g, " ")
    .trim();

const CONFIRM = new Set([
  "yes", "yes confirm", "confirm", "confirmed", "yes please", "yes book it", "book it", "confirm it",
  "haan", "han", "haa", "haan confirm", "haan kar do", "kar do", "confirm kar do", "book kar do", "haan book kar do",
  "हां", "हाँ", "हां कर दो", "हाँ कर दो", "कर दो", "कन्फर्म", "कन्फर्म कर दो", "हां कन्फर्म", "बुक कर दो",
]);
const CANCEL = new Set([
  "no", "cancel", "no cancel", "dont", "stop", "nahi", "nahin", "nahi karna", "mat karo", "cancel kar do",
  "नहीं", "नही", "कैंसल", "कैंसल कर दो", "मत करो", "रहने दो", "रद्द करो",
]);

export const matchIntent = (text) => {
  const t = normalize(text);
  if (CONFIRM.has(t)) return "confirm";
  if (CANCEL.has(t)) return "cancel";
  return null;
};