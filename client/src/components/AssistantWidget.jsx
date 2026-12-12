import { useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { sendAgentMessage, confirmAgentAction, cancelAgentAction } from "../api/agentApi";
import {
  sttSupported,
  ttsSupported,
  createRecognizer,
  speak,
  stopSpeaking,
  cleanForSpeech,
  detectLang,
  matchIntent,
} from "../lib/speech";
import "../style/AssistantWidget.css";

const BRAND = "ORUVYA";

const SUGGESTIONS = {
  customer: ["Lucknow mein wedding photographer dikhao", "Mehndi artist under ₹10,000", "Show my bookings"],
  vendor: ["Show my pending requests", "Mark 25 December as unavailable", "What are my upcoming bookings?"],
};

let counter = 0;
const uid = () => `m${++counter}`;

const errorText = (err) => {
  const data = err?.response?.data;
  const base = data?.message || "I couldn't reach the assistant. Please check your connection and try again.";
  // Sirf development mein: server ne asli wajah bheji ho to dikhao
  return import.meta.env.DEV && data?.detail ? `${base}\n\n[dev] ${data.detail}` : base;
};

// Sabse nayi unresolved confirm request (agar hai)
const findPending = (messages) => {
  for (let i = messages.length - 1; i >= 0; i--) {
    const action = messages[i].pending?.find((a) => a.state === "idle");
    if (action) return { msgId: messages[i].id, action };
  }
  return null;
};

const SparkIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M12 2l1.9 5.6L19.5 9.5l-5.6 1.9L12 17l-1.9-5.6L4.5 9.5l5.6-1.9L12 2zM19 14l.9 2.6 2.6.9-2.6.9L19 21l-.9-2.6-2.6-.9 2.6-.9L19 14z" />
  </svg>
);
const MicIcon = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="9" y="3" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
const SendIcon = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
    <path d="M3 20.5v-6.2l9-2.3-9-2.3V3.5L22 12 3 20.5z" />
  </svg>
);
const SpeakerIcon = ({ off }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 9v6h4l5 4V5L8 9H4z" />
    {off ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" />}
  </svg>
);

export const AssistantWidget = () => {
  const { user } = useAuth();
  const role = user?.role;
  const enabled = role === "customer" || role === "vendor";

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]); // { id, role, text, kind?, pending? }
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [lang, setLang] = useState("hi-IN");
  const [speakReplies, setSpeakReplies] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [error, setError] = useState("");

  const listRef = useRef(null);
  const recRef = useRef(null);
  const silentRounds = useRef(0);
  // Voice ke callbacks (jo baad mein chalte hain) ko hamesha latest state chahiye
  const live = useRef({});
  useEffect(() => {
    live.current = { send, startListening, handsFree, speakReplies };
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, busy, open]);

  // Page se hatne par mic aur awaaz band
  useEffect(
    () => () => {
      const rec = recRef.current;
      if (rec) {
        rec.onend = null;
        rec.abort();
      }
      stopSpeaking();
    },
    []
  );

  /* ---------- Voice ---------- */

  function startListening() {
    if (!sttSupported) {
      setError("Voice input isn't supported in this browser. Please use Chrome or Edge, or type your message.");
      return;
    }
    if (recRef.current) return;
    stopSpeaking();
    setError("");

    const rec = createRecognizer({
      lang,
      onInterim: (text) => setInput(text),
      onEnd: (finalText, errorCode) => {
        recRef.current = null;
        setListening(false);
        setInput("");
        if (finalText) {
          silentRounds.current = 0;
          live.current.send(finalText, "voice");
          return;
        }
        if (errorCode === "not-allowed" || errorCode === "service-not-allowed") {
          setError("Microphone is blocked. Allow microphone access for this site in your browser, then try again.");
          setHandsFree(false);
          return;
        }
        // Hands-free mein kuch na bola to 2 baar aur sunte hain, phir ruk jaate hain
        if (live.current.handsFree && errorCode !== "aborted") {
          if (silentRounds.current < 2) {
            silentRounds.current += 1;
            live.current.startListening();
          } else {
            setHandsFree(false);
          }
        }
      },
    });
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
    }
  }

  const stopListening = () => recRef.current?.stop();

  const toggleMic = () => (listening ? stopListening() : startListening());

  const toggleHandsFree = () => {
    if (handsFree) {
      setHandsFree(false);
      const rec = recRef.current;
      if (rec) {
        rec.onend = null;
        rec.abort();
        recRef.current = null;
        setListening(false);
      }
      stopSpeaking();
      return;
    }
    silentRounds.current = 0;
    setHandsFree(true);
    setSpeakReplies(true);
    startListening();
  };

  const toggleSpeaker = () => {
    if (speakReplies) stopSpeaking();
    setSpeakReplies((v) => !v);
  };

  const closePanel = () => {
    const rec = recRef.current;
    if (rec) {
      rec.onend = null;
      rec.abort();
      recRef.current = null;
    }
    setListening(false);
    setHandsFree(false);
    stopSpeaking();
    setOpen(false);
  };

  // Jawab aane ke baad: zaroorat ho to bolo, phir hands-free mein dobara suno
  const afterReply = (text, mode) => {
    const { handsFree: hf, speakReplies: sr } = live.current;
    if (ttsSupported && (mode === "voice" || sr || hf)) {
      speak(cleanForSpeech(text), detectLang(text), () => {
        if (live.current.handsFree) live.current.startListening();
      });
    } else if (hf) {
      live.current.startListening();
    }
  };

  /* ---------- Messages ---------- */

  const addAssistant = (text, extra, mode) => {
    setMessages((prev) => [...prev, { id: uid(), role: "assistant", text, ...extra }]);
    if (extra?.kind !== "error") afterReply(text, mode);
    else if (live.current.handsFree) live.current.startListening();
  };

  const setActionState = (msgId, actionId, state) =>
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, pending: m.pending.map((a) => (a.id === actionId ? { ...a, state } : a)) } : m
      )
    );

  const resolvePending = async (msgId, actionId, decision, mode = "text") => {
    setActionState(msgId, actionId, "working");
    setBusy(true);
    try {
      const { data } = decision === "confirm" ? await confirmAgentAction(actionId) : await cancelAgentAction(actionId);
      setActionState(msgId, actionId, decision === "confirm" ? "done" : "cancelled");
      addAssistant(data.message, { kind: "result" }, mode);
    } catch (err) {
      setActionState(msgId, actionId, "failed");
      addAssistant(errorText(err), { kind: "error" }, mode);
    } finally {
      setBusy(false);
    }
  };

  async function send(raw, mode = "text") {
    const text = raw.trim();
    if (!text || busy) return;
    setError("");
    setInput("");

    const userMsg = { id: uid(), role: "user", text };
    setMessages((prev) => [...prev, userMsg]);

    // "confirm / haan / cancel" jaise chhote jawab seedha pending card ko resolve karte hain
    // (model se nahi guzarte), taaki booking sirf user ke clear jawab par ho
    const pending = findPending(messages);
    const intent = pending ? matchIntent(text) : null;
    if (pending && intent) {
      await resolvePending(pending.msgId, pending.action.id, intent, mode);
      return;
    }

    const history = [...messages, userMsg]
      .filter((m) => m.kind !== "error")
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.text }));

    setBusy(true);
    try {
      const { data } = await sendAgentMessage(history, mode);
      const pendingActions = (data.pendingActions || []).map((a) => ({ ...a, state: "idle" }));
      setMessages((prev) => [...prev, { id: uid(), role: "assistant", text: data.reply, pending: pendingActions }]);
      afterReply(data.reply, mode);
    } catch (err) {
      addAssistant(errorText(err), { kind: "error" }, mode);
    } finally {
      setBusy(false);
    }
  }

  const onSubmit = (e) => {
    e.preventDefault();
    send(input, "text");
  };

  if (!enabled) return null;

  const welcome =
    role === "vendor"
      ? `Namaste! Main ${BRAND} Assistant hoon. Main aapki booking requests dikha sakta hoon, accept ya decline karwa sakta hoon, aur unavailable dates set kar sakta hoon. Type karein ya mic dabake bolein.`
      : `Namaste! Main ${BRAND} Assistant hoon. Main photographer, makeup aur mehndi artists dhundne, date check karne aur booking request bhejne mein madad karta hoon. Type karein ya mic dabake bolein.`;

  return (
    <>
      {!open && (
        <button type="button" className="ai-fab" onClick={() => setOpen(true)} aria-label={`Open ${BRAND} assistant`}>
          <SparkIcon />
          <span>Ask AI</span>
        </button>
      )}

      {open && (
        <section className="ai-panel" role="dialog" aria-label={`${BRAND} assistant`}>
          <header className="ai-head">
            <div className="ai-title">
              <SparkIcon />
              <div>
                <strong>{BRAND} Assistant</strong>
                <small>{role === "vendor" ? "For vendors" : "Plan your event"}</small>
              </div>
            </div>
            <div className="ai-head-actions">
              <button
                type="button"
                className="ai-chip-btn"
                onClick={() => setLang((l) => (l === "hi-IN" ? "en-IN" : "hi-IN"))}
                title="Voice language"
                aria-label={`Voice language: ${lang === "hi-IN" ? "Hindi" : "English"}. Tap to switch.`}
              >
                {lang === "hi-IN" ? "हिन्दी" : "English"}
              </button>
              {ttsSupported && (
                <button
                  type="button"
                  className={`ai-icon-btn${speakReplies ? " on" : ""}`}
                  onClick={toggleSpeaker}
                  aria-pressed={speakReplies}
                  aria-label="Read replies aloud"
                  title="Read replies aloud"
                >
                  <SpeakerIcon off={!speakReplies} />
                </button>
              )}
              <button type="button" className="ai-icon-btn" onClick={closePanel} aria-label="Close assistant">
                ✕
              </button>
            </div>
          </header>

          <div className="ai-body" ref={listRef} aria-live="polite">
            {messages.length === 0 && (
              <div className="ai-welcome">
                <p>{welcome}</p>
                <div className="ai-suggest">
                  {SUGGESTIONS[role].map((s) => (
                    <button type="button" key={s} onClick={() => send(s, "text")}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m) => (
              <div key={m.id} className={`ai-msg ${m.role}${m.kind ? ` ${m.kind}` : ""}`}>
                <p>{m.text}</p>
                {m.pending?.map((a) => (
                  <div key={a.id} className={`ai-action ${a.state}`}>
                    <span>{a.summary}</span>
                    {a.state === "idle" && (
                      <div className="ai-action-btns">
                        <button type="button" className="yes" onClick={() => resolvePending(m.id, a.id, "confirm")} disabled={busy}>
                          Confirm
                        </button>
                        <button type="button" className="no" onClick={() => resolvePending(m.id, a.id, "cancel")} disabled={busy}>
                          Cancel
                        </button>
                      </div>
                    )}
                    {a.state === "working" && <em>Please wait…</em>}
                    {a.state === "done" && <em>Confirmed</em>}
                    {a.state === "cancelled" && <em>Cancelled</em>}
                    {a.state === "failed" && <em>Could not be completed</em>}
                  </div>
                ))}
              </div>
            ))}

            {busy && (
              <div className="ai-typing" aria-label="Assistant is typing">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>

          {error && (
            <p className="ai-error" role="alert">
              {error}
            </p>
          )}

          {sttSupported && ttsSupported && (
            <label className="ai-handsfree">
              <input type="checkbox" checked={handsFree} onChange={toggleHandsFree} />
              <span>Hands-free voice chat (bolo, sunao, phir bolo)</span>
            </label>
          )}

          <form className="ai-input" onSubmit={onSubmit}>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? "Listening… bolo" : "Type or tap the mic"}
              maxLength={1000}
              aria-label="Message"
              disabled={busy}
            />
            {sttSupported && (
              <button
                type="button"
                className={`ai-mic${listening ? " listening" : ""}`}
                onClick={toggleMic}
                aria-pressed={listening}
                aria-label={listening ? "Stop listening" : "Speak"}
                disabled={busy}
              >
                <MicIcon />
              </button>
            )}
            <button type="submit" className="ai-send" disabled={busy || !input.trim()} aria-label="Send">
              <SendIcon />
            </button>
          </form>
        </section>
      )}
    </>
  );
};