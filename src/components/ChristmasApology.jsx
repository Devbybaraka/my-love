import { useEffect, useState } from 'react';

// Shown once per browser, on the letter, right after the door opens.
// He went quiet when she needed an answer, and this is the sorry.
const SEEN_KEY = 'mc-christmas-apology';

export default function ChristmasApology() {
  const [open, setOpen] = useState(false);
  const [response, setResponse] = useState(null);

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
    setResponse('forgiven');
  }

  function hurt() {
    remember();
    setResponse('hurt');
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

        {response === 'forgiven' ? (
          <>
            <p className="mt-2 text-[9px] uppercase tracking-[0.34em] text-gold-deep">
              merry christmas
            </p>
            <h2 className="mt-3 font-display text-[30px] leading-tight text-ink">
              Thank you, <span className="text-gold-deep">my love</span>. ♥
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/60">
              Thank you for forgiving me. It means more than I can say. I
              promise to do better &mdash; I&rsquo;ll keep showing you, every
              day. I love you, baby.
            </p>
          </>
        ) : response === 'hurt' ? (
          <>
            <p className="mt-2 text-[9px] uppercase tracking-[0.34em] text-gold-deep">
              merry christmas
            </p>
            <h2 className="mt-3 font-display text-[30px] leading-tight text-ink">
              I&rsquo;m here, <span className="text-gold-deep">my love</span>. ♥
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ink/60">
              I know I can&rsquo;t undo it with one night&rsquo;s work. Take all
              the time you need &mdash; I&rsquo;m not going anywhere, and I&rsquo;ll
              keep showing up until the hurt softens. I&rsquo;m sorry, baby.
            </p>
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
              My love, I&rsquo;m so sorry for making you feel like I assumed
              you. I never did &mdash; and I never would. I&rsquo;m sorry, my
              love.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-ink/65">
              I spent the whole night making this for you, to show you how sorry
              I am. You mean everything to me. Please, my love&hellip; I&rsquo;m
              sorry.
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
              onClick={hurt}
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
