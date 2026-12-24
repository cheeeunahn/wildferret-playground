import { useState } from 'react';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';
import TutorialDemo from './TutorialDemo.jsx';

export default function Tutorial({ onClose }) {
  const [step, setStep] = useState(0);
  const { steps } = COPY.tutorial;
  const last = step === steps.length - 1;

  return (
    <div className={styles.tutorialBackdrop}>
      <section
        className={styles.tutorial}
        role="dialog"
        aria-modal="true"
        aria-label={COPY.tutorial.label}
      >
        <button className={styles.tutorialSkip} type="button" onClick={onClose}>
          {COPY.tutorial.skip}
        </button>
        {/* Keyed by step so each one fades in afresh. */}
        <div key={step} className={styles.tutorialStep}>
          <TutorialDemo step={step} />
          <h2 className={styles.tutorialTitle}>{steps[step].title}</h2>
          <p className={styles.tutorialText}>{steps[step].text}</p>
        </div>
        <div className={styles.tutorialDots} aria-hidden="true">
          {steps.map((item, i) => (
            <span key={item.title} data-on={i === step} />
          ))}
        </div>
        <button
          className={styles.primary}
          type="button"
          autoFocus
          onClick={() => (last ? onClose() : setStep(step + 1))}
        >
          {last ? COPY.tutorial.start : COPY.tutorial.next}
        </button>
      </section>
    </div>
  );
}
