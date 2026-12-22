import { useEffect, useState } from 'react';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';
import { COLORS, ORNAMENT_TYPES } from '../ornaments.js';
import {
  CameraIcon,
  CloseIcon,
  LetterIcon,
  OrnamentIcon,
  SoundIcon,
  TopperIcon,
} from './icons.jsx';

function PowerPanel({ power, lit, onTap, onClose }) {
  const [level, setLevel] = useState(power.current.charge);

  useEffect(() => {
    const timer = setInterval(() => setLevel(power.current.charge), 60);
    return () => clearInterval(timer);
  }, [power]);

  const percent = Math.round((lit ? 1 : level) * 100);

  return (
    <section className={styles.panel} aria-label={COPY.power.title}>
      <div className={styles.panelHead}>
        <h2 className={styles.panelTitle}>{COPY.power.title}</h2>
        <button
          className={styles.iconButton}
          type="button"
          onClick={onClose}
          aria-label={COPY.power.close}
        >
          <CloseIcon />
        </button>
      </div>
      <div
        className={styles.meter}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className={styles.meterFill} style={{ width: `${percent}%` }} />
        <span className={styles.meterLabel}>{percent}%</span>
      </div>
      <p className={styles.hint}>{lit ? COPY.power.done : COPY.power.hint}</p>
      <button
        className={styles.tapButton}
        type="button"
        disabled={lit}
        // pointerdown, not click: a click waits for the finger to lift, which
        // makes fast tapping feel late.
        onPointerDown={(event) => {
          event.preventDefault();
          onTap();
        }}
        onKeyDown={(event) => {
          if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) {
            event.preventDefault();
            onTap();
          }
        }}
      >
        {COPY.power.tap}
      </button>
    </section>
  );
}

function Tray({
  selected,
  topper,
  hasDecorations,
  onSelect,
  onToggleTopper,
  onClear,
}) {
  return (
    <section className={styles.panel}>
      <p className={styles.hint}>{COPY.tree.hint}</p>
      <div className={styles.row} role="radiogroup">
        {ORNAMENT_TYPES.map((type) => (
          <button
            key={type.id}
            className={styles.pick}
            type="button"
            role="radio"
            aria-checked={selected.type === type.id}
            aria-label={type.label}
            onClick={() => onSelect({ ...selected, type: type.id })}
          >
            <OrnamentIcon type={type.id} color={selected.color} />
          </button>
        ))}
        <button
          className={styles.pick}
          type="button"
          aria-pressed={topper}
          aria-label={COPY.tree.topper}
          onClick={onToggleTopper}
        >
          <TopperIcon />
        </button>
      </div>
      <div className={styles.row}>
        <div className={styles.swatches} role="radiogroup">
          {COLORS.map((color) => (
            <button
              key={color.id}
              className={styles.swatch}
              type="button"
              role="radio"
              aria-checked={selected.color === color.hex}
              aria-label={color.label}
              style={{ '--swatch': color.hex }}
              onClick={() => onSelect({ ...selected, color: color.hex })}
            />
          ))}
        </div>
        <button
          className={styles.textButton}
          type="button"
          disabled={!hasDecorations}
          onClick={onClear}
        >
          {COPY.tree.clear}
        </button>
      </div>
    </section>
  );
}

export default function TreeControls({
  name,
  lit,
  muted,
  selected,
  topper,
  hasDecorations,
  powerOpen,
  power,
  skyHint,
  onSelect,
  onToggleTopper,
  onClear,
  onOpenPower,
  onClosePower,
  onTap,
  onShare,
  onLetter,
  onToggleMute,
}) {
  return (
    <>
      <header className={styles.topBar}>
        <div className={styles.titles}>
          <h1 className={styles.treeTitle} data-lit={lit}>
            {lit ? COPY.tree.litTitle(name) : COPY.tree.title(name)}
          </h1>
          {lit && skyHint ? <p className={styles.skyHint}>{COPY.tree.skyHint}</p> : null}
        </div>
        <div className={styles.tools}>
          <button
            className={styles.iconButton}
            type="button"
            onClick={onLetter}
            aria-label={COPY.tree.letter}
          >
            <LetterIcon />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            onClick={onShare}
            aria-label={COPY.tree.share}
          >
            <CameraIcon />
          </button>
          <button
            className={styles.iconButton}
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? COPY.tree.soundOff : COPY.tree.soundOn}
          >
            <SoundIcon muted={muted} />
          </button>
        </div>
      </header>

      <div className={styles.bottom}>
        {!lit && !powerOpen ? (
          <button className={styles.invite} type="button" onClick={onOpenPower}>
            <span aria-hidden="true">🐹</span> {COPY.tree.invite}
          </button>
        ) : null}
        {powerOpen ? (
          <PowerPanel power={power} lit={lit} onTap={onTap} onClose={onClosePower} />
        ) : (
          <Tray
            selected={selected}
            topper={topper}
            hasDecorations={hasDecorations}
            onSelect={onSelect}
            onToggleTopper={onToggleTopper}
            onClear={onClear}
          />
        )}
      </div>
    </>
  );
}
