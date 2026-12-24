import { useState } from 'react';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';

function Holly() {
  return (
    <svg className={styles.holly} viewBox="0 0 120 48" aria-hidden="true">
      <path
        d="M58 30C44 34 30 30 22 20c4 0 6-3 6-6 4 3 8 3 10 0 2 4 6 6 10 4 0 5 4 9 10 12z"
        fill="#3f7a4c"
      />
      <path
        d="M62 30c14 4 28 0 36-10-4 0-6-3-6-6-4 3-8 3-10 0-2 4-6 6-10 4 0 5-4 9-10 12z"
        fill="#356b43"
      />
      <circle cx="54" cy="33" r="5.5" fill="#b5332d" />
      <circle cx="65" cy="34" r="5.5" fill="#c53c34" />
      <circle cx="60" cy="25" r="5.5" fill="#a92c27" />
    </svg>
  );
}

function Envelope({ name, onOpen }) {
  return (
    // A tap anywhere in the scene opens the letter. The envelope is the real
    // button, for a keyboard and a screen reader; its click arrives here too.
    <div className={styles.envelopeScene} onClick={onOpen}>
      <p className={styles.envelopeEyebrow}>A LITTLE CHRISTMAS LETTER</p>
      <button
        className={styles.envelope}
        type="button"
        aria-label={`${COPY.envelope.to(name)} ${COPY.envelope.open}`}
      >
        <svg className={styles.envelopeArt} viewBox="0 0 400 264" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="envelope-paper" x2="0.35" y2="1">
              <stop stopColor="#faf4e8" />
              <stop offset="1" stopColor="#e9dcc5" />
            </linearGradient>
            <linearGradient id="envelope-fold" x2="0" y2="1">
              <stop stopColor="#fdf8ee" />
              <stop offset="1" stopColor="#ecdfc8" />
            </linearGradient>
            <pattern id="envelope-fibres" width="6" height="6" patternUnits="userSpaceOnUse">
              <path d="M1 1h1M4 4h.5" stroke="#8a7353" strokeOpacity=".1" strokeWidth=".6" />
            </pattern>
          </defs>
          <rect width="400" height="264" rx="5" fill="url(#envelope-paper)" />
          <path d="M0 6 200 149 400 6V259H0Z" fill="#e4d5bc" />
          <path d="m0 8 166 124L0 259Zm400 0L234 132l166 127Z" fill="#f3ead9" />
          <path d="M1 263 169 130q31-22 62 0l168 133" fill="url(#envelope-paper)" stroke="#c8b696" strokeOpacity=".45" />
          <path d="M0 5 185 151q15 12 30 0L400 5" stroke="#ac9471" strokeOpacity=".15" strokeWidth="6" />
          <path d="M0 0h400L215 145q-15 12-30 0Z" fill="url(#envelope-fold)" />
          <path d="m10 5 179 133q11 9 22 0L390 5" stroke="#fffdf6" strokeOpacity=".85" />
          <rect width="400" height="264" rx="5" fill="url(#envelope-fibres)" />
          <g stroke="#60745b" strokeWidth="1.25" strokeLinecap="round" opacity=".7">
            <path d="M29 238q16-14 24-41m-12 25-12-6m17-3-10-8m14-1-7-9m-5 30 14-1m-9-10 14-4m-10-5 11-5" />
            <path d="M371 238q-16-14-24-41m12 25 12-6m-17-3 10-8m-14-1 7-9m5 30-14-1m9-10-14-4m10-5-11-5" />
          </g>
          <g fill="#a65a4e"><circle cx="31" cy="211" r="2.4" /><circle cx="54" cy="218" r="2" /><circle cx="368" cy="212" r="2.2" /></g>
        </svg>
        <span className={styles.envelopeTo}>{COPY.envelope.to(name)}</span>
        <span className={styles.seal} aria-hidden="true">
          <svg viewBox="0 0 40 40" fill="none">
            <path d="m20 8-7 9h4l-8 10h9v5h4v-5h9l-8-10h4Z" stroke="currentColor" strokeWidth="1.1" strokeLinejoin="round" />
            <path d="m10 11 2 1m17 17 2 1M29 9l-1 2M9 30l2-1" stroke="currentColor" strokeWidth=".8" />
          </svg>
        </span>
        <span className={styles.envelopePostmark} aria-hidden="true">DECEMBER · 2026</span>
      </button>
      <p className={styles.envelopeOpen}>{COPY.envelope.open}<span aria-hidden="true"> ↗</span></p>
    </div>
  );
}

// First visit: a sealed envelope, then the letter. Coming back from the tree,
// the letter is already open.
export default function Letter({ name, sealed, returning, onDone }) {
  const [open, setOpen] = useState(!sealed);
  const { letter } = COPY;
  // Each line waits for the one before it, like reading down the page.
  const delay = (step) => ({ animationDelay: `${0.5 + step * 0.55}s` });
  const lines = letter.body.length;

  return (
    <div className={styles.overlay} data-scroll="true" data-letter="true">
      <div className={styles.letterBackdrop} aria-hidden="true" />
      {open ? (
        <article className={styles.paper} data-still={returning}>
          <div className={styles.paperInner}>
            <Holly />
            <p className={styles.letterDate} style={delay(0)}>
              {letter.date}
            </p>
            <h1 className={styles.letterGreeting} style={delay(1)}>
              {letter.greeting(name)}
            </h1>
            {letter.body.map((paragraph, i) => (
              <p key={paragraph} className={styles.letterLine} style={delay(2 + i)}>
                {paragraph}
              </p>
            ))}
            <p className={styles.letterClosing} style={delay(2 + lines)}>
              {letter.closing}
            </p>
            <p className={styles.letterSign} style={delay(3 + lines)}>
              {letter.sign}
            </p>
            <button
              className={styles.letterNext}
              style={delay(4 + lines)}
              type="button"
              onClick={onDone}
            >
              {returning ? letter.back : letter.next}
            </button>
            <p className={styles.letterCredit} style={delay(4 + lines)}>
              <a
                href="https://creativecommons.org/licenses/by/3.0/"
                target="_blank"
                rel="noreferrer"
              >
                {letter.credit}
              </a>
            </p>
          </div>
        </article>
      ) : (
        <Envelope name={name} onOpen={() => setOpen(true)} />
      )}
    </div>
  );
}
