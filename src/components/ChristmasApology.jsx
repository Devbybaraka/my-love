import { useEffect, useState } from 'react';

// Shown once per browser, on the letter, right after the door opens.
// He went quiet when she needed an answer, and this is the sorry.
const SEEN_KEY = 'mc-christmas-apology';

export default function ChristmasApology() {
  const [open, setOpen] = useState(false);
  const [forgiven, setForgiven] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem(SEEN_KEY)) return undefined;
    } catch {
      // Private mode: still show it, just can't remember it.
    }
    const timer = setTimeout(() => setOpen(true), 1400);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function remember() {
    try {
      localStorage.setItem(SEEN_KEY, 'seen');
    } catch {
      // ignore
    }
  }

  function close() {
    remember();
    setOpen(false);
  }

  function forgive() {
    remember();
    setForgiven(true);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center px-4 pb-6 pt-10 sm:items-center sm:pb-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="apology-heading"
    >
      <button
        type="button"
        onClick={close}
        aria-label="close"
        className="absolute inset-0 cursor-default bg-ink/25 backdrop-blur-[2px]"
      />

      <div className="relative max-h-[calc(100dvh-3rem)] w-full max-w-md animate-fade-up overflow-y-auto rounded-[26px] border border-gold/30 bg-white p-6 text-center shadow-soft sm:p-8">
        {/* a garland of pine, berry and gold across the top */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-pine via-gold to-berry"
        />
        <p
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-3 text-[11px] text-gold/50"
        >
          ❄
        </p>
        <p
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-3 text-[11px] text-gold/50"
        >
          ❄
        </p>

        {forgiven ? (
          <>
            <p className="mt-2 text-[9px] uppercase tracking-[0.34em] text-gold-deep">
              merry christmas
            </p>
            <h2 className="mt-3 font-display text-[30px] leading-tight text-ink">
              Thank you, <span className="text-gold-deep">baby</span>. ♥
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/60">
              I&rsquo;ll do better than the silence. I promise. Now come here and
              let me hold you for a while.
            </p>
            <button type="button" onClick={close} className="btn-primary mt-6 w-full">
              come sit with me
            </button>
          </>
        ) : (
          <>
            <p className="mt-2 text-[9px] uppercase tracking-[0.34em] text-gold-deep">
              before anything else
            </p>
            <h2
              id="apology-heading"
              className="mt-3 font-display text-[30px] leading-tight text-ink sm:text-4xl"
            >
              I&rsquo;m sorry, <span className="text-gold-deep">my love</span>.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/65">
              I saw your message and I left it sitting there. I didn&rsquo;t mean
              to. Not a single minute of it was me not caring — I got in my own
              head, and you were left waiting. That&rsquo;s on me.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              You didn&rsquo;t deserve the silence. I&rsquo;m asking you to
              forgive me — not because it&rsquo;s Christmas, because it&rsquo;s
              you.
            </p>

            <button
              type="button"
              onClick={forgive}
              className="btn-primary mt-6 w-full"
            >
              I forgive you ♥
            </button>
            <button
              type="button"
              onClick={close}
              className="btn-ghost mt-2.5 w-full"
            >
              I&rsquo;m still a little hurt
            </button>

            <p className="mt-5 font-hand text-[19px] text-pine">
              Merry Christmas, Shaniz ✦
            </p>
          </>
        )}
      </div>
    </div>
  );
}
