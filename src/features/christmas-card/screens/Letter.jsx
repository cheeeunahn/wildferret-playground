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
    <button className={styles.envelope} type="button" onClick={onOpen}>
      <span className={styles.envelopeFlap} aria-hidden="true" />
      <span className={styles.envelopeTo}>{COPY.envelope.to(name)}</span>
      <span className={styles.seal} aria-hidden="true">
        W
      </span>
      <span className={styles.envelopeOpen}>{COPY.envelope.open}</span>
    </button>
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
    <div className={styles.overlay} data-scroll="true">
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
