"use client";

import { LoaderCircle, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api-client";

type Message = { role: "user" | "assistant"; content: string };
type ChatResponse = { data: { reply: string } };

export function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const inputId = useId();

  useEffect(() => {
    if (transcriptRef.current) {
      transcriptRef.current.scrollTop = transcriptRef.current.scrollHeight;
    }
  }, [messages, pending, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const send = async (conversation: Message[]) => {
    setPending(true);
    setError(null);
    try {
      const recent = conversation.slice(-8).map((message) => ({
        ...message,
        content: message.content.slice(0, 600),
      }));
      const result = await apiRequest<ChatResponse>("/chat", {
        method: "POST",
        body: JSON.stringify({ messages: recent }),
      });
      const reply: Message = { role: "assistant", content: result.data.reply };
      setMessages((current) => [...current, reply].slice(-30));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The assistant is unavailable.");
    } finally {
      setPending(false);
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || pending) return;
    const message: Message = { role: "user", content: text };
    const next = [...messages, message].slice(-30);
    setMessages(next);
    setInput("");
    void send(next);
  };

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <section
          id={panelId}
          aria-label="Aaryacloud assistant"
          data-whatsapp-assistant-open
          className="flex max-h-[min(34rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 bg-slate-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-lg bg-white/10 text-cyan-200">
                <Sparkles size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold">Aaryacloud assistant</h2>
                <p className="text-xs text-slate-300">Help for clients and talent</p>
              </div>
            </div>
            <button type="button" onClick={close} aria-label="Close assistant" className="rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-cyan-300">
              <X size={19} />
            </button>
          </div>

          <div ref={transcriptRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 text-sm">
            <div className="max-w-[90%] rounded-xl rounded-tl-sm border border-slate-200 bg-white px-3 py-2.5 text-slate-700">
              Hello! I can help you explore the Client Portal and Talent Hub. What would you like to know?
            </div>
            {messages.length === 0 && (
              <div className="flex flex-wrap gap-2">
                {["How do clients get started?", "How can talent join?"].map((question) => (
                  <button
                    key={question}
                    type="button"
                    className="rounded-full border border-blue-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-blue-800 hover:bg-blue-50"
                    onClick={() => {
                      setInput(question);
                      inputRef.current?.focus();
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
            <div aria-live="polite" aria-relevant="additions text" className="space-y-3">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-2.5 ${
                    message.role === "user"
                      ? "ml-auto rounded-tr-sm bg-blue-700 text-white"
                      : "rounded-tl-sm border border-slate-200 bg-white text-slate-700"
                  }`}
                >
                  <span className="sr-only">{message.role === "user" ? "You: " : "Assistant: "}</span>
                  {message.content}
                </div>
              ))}
              {pending && (
                <p role="status" className="flex items-center gap-2 text-xs text-slate-500">
                  <LoaderCircle size={14} className="animate-spin" /> Thinking…
                </p>
              )}
            </div>
            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                <p>{error}</p>
                {messages.at(-1)?.role === "user" && (
                  <button type="button" className="mt-1 font-semibold underline" disabled={pending} onClick={() => void send(messages)}>
                    Try again
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 bg-white p-3">
            <div data-whatsapp-container="assistant" />
            <p className="mb-2 text-[11px] leading-4 text-slate-500">
              AI can make mistakes. Don&apos;t share passwords or confidential information.
            </p>
            <form onSubmit={submit} className="flex gap-2">
              <label htmlFor={inputId} className="sr-only">Your message</label>
              <input
                ref={inputRef}
                id={inputId}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={600}
                placeholder="Ask a question…"
                className="form-input min-w-0 flex-1"
              />
              <button
                type="submit"
                disabled={pending || !input.trim()}
                aria-label="Send message"
                className="grid size-10 shrink-0 place-items-center self-center rounded-lg bg-blue-700 text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        </section>
      )}
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-2 rounded-full bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        <MessageCircle size={19} aria-hidden="true" /> {open ? "Close chat" : "Ask Aaryacloud"}
      </button>
    </div>
  );
}
