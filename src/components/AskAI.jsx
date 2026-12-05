import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';

const GREETING = {
  role: 'model',
  text: 'Hi, love. Ask me anything — a film for tonight, or whatever is on your mind.',
};

// A small, quiet helper in the corner. The key lives on the server; this only
// ever sends the question and renders the answer.
export default function AskAI() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([GREETING]);
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    const focus = setTimeout(() => inputRef.current?.focus(), 120);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(focus);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, busy, open]);

  async function submit(event) {
    event.preventDefault();
    const text = prompt.trim();
    if (!text || busy) return;

    setError('');
    setPrompt('');
    setBusy(true);
    const history = messages.filter((message) => message !== GREETING).slice(-6);
    setMessages((prev) => [...prev, { role: 'user', text }]);

    try {
      const data = await api.askAI({ prompt: text, history });
      setMessages((prev) => [...prev, { role: 'model', text: data.answer }]);
    } catch (err) {
      setError(err.message || 'It went quiet. Try again in a moment.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed bottom-4 left-4 z-40 flex flex-col items-start gap-3 sm:bottom-6 sm:left-6">
      {open && (
        <section
          aria-label="Ask the little helper"
          className="w-[min(23rem,calc(100vw-2rem))] animate-fade-up overflow-hidden rounded-3xl border border-ink/10 border-t-2 border-t-gold bg-white shadow-soft"
        >
          <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-pine px-4 py-3">
            <div className="min-w-0">
              <p className="text-[8px] uppercase tracking-[0.32em] text-snow/60">
                a little helper
              </p>
              <p className="mt-0.5 font-display text-[17px] leading-tight text-white">
                Ask it anything
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close the helper"
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/20 text-[13px] text-white/75 transition hover:border-gold hover:text-gold"
            >
              ✕
            </button>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            className="max-h-[46vh] space-y-3 overflow-y-auto bg-snow px-4 py-4"
          >
            {messages.map((message, index) => (
              <div
                key={index}
                className={message.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
              >
                <p
                  className={`max-w-[86%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    message.role === 'user'
                      ? 'rounded-br-md bg-berry text-white'
                      : 'rounded-bl-md border border-ink/[0.07] bg-white text-ink/80'
                  }`}
                >
                  {message.text}
                </p>
              </div>
            ))}

            {busy && (
              <p className="animate-soft-pulse text-[10px] uppercase tracking-[0.3em] text-ink/40">
                thinking…
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-berry/25 bg-blush-soft px-3 py-2 text-[12px] leading-relaxed text-berry-deep"
              >
                {error}
              </p>
            )}
          </div>

          <form
            onSubmit={submit}
            className="flex items-center gap-2 border-t border-ink/[0.06] bg-white p-3"
          >
            <input
              ref={inputRef}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="ask it something…"
              aria-label="Your question"
              maxLength={1000}
              className="field py-2.5 text-[13px]"
            />
            <button
              type="submit"
              disabled={busy || !prompt.trim()}
              className="btn-primary shrink-0 px-4 py-2.5 text-[10px] tracking-[0.18em] disabled:opacity-40"
            >
              {busy ? '…' : 'send'}
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-pine/30 bg-pine px-4 py-2.5 text-[9px] uppercase tracking-[0.26em] text-snow shadow-soft transition hover:border-gold hover:bg-pine-deep focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50 focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
      >
        <span aria-hidden="true">✦</span>
        {open ? 'close' : 'ask'}
      </button>
    </div>
  );
}
