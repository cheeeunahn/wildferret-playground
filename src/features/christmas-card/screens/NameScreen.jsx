import { useState } from 'react';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';

const MAX_LENGTH = 20;

export default function NameScreen({ initial = '', onSubmit }) {
  const [value, setValue] = useState(initial);
  const name = value.trim();

  const submit = (event) => {
    event.preventDefault();
    if (name) onSubmit(name);
  };

  return (
    <div className={styles.overlay}>
      <form className={styles.nameForm} onSubmit={submit}>
        <p className={styles.nameMark} aria-hidden="true">
          ✦
        </p>
        <h1 className={styles.nameTitle}>{COPY.name.title}</h1>
        <label className={styles.nameLead} htmlFor="card-name">
          {COPY.name.lead}
        </label>
        <input
          id="card-name"
          className={styles.nameInput}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={COPY.name.placeholder}
          maxLength={MAX_LENGTH}
          autoComplete="nickname"
          enterKeyHint="done"
        />
        <button className={styles.primary} type="submit" disabled={!name}>
          {COPY.name.submit}
        </button>
      </form>
    </div>
  );
}
