import { useEffect, useState } from 'react';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';
import { COLORS, ORNAMENT_TYPES } from '../ornaments.js';
import {
  CloseIcon,
  HelpIcon,
  LetterIcon,
  OrnamentIcon,
  SoundIcon,
} from './icons.jsx';

const LAMPS = 12;

// The hamster's power station. The charge shows as a string of lamps that come on one by one.
function PowerPanel({ power, lit, onTap, onClose }) {
  const [level, setLevel] = useState(power.current.charge);

  useEffect(() => {
    const timer = setInterval(() => setLevel(power.current.charge), 60);
    return () => clearInterval(timer);
  }, [power]);

  const charge = lit ? 1 : level;
  const percent = Math.round(charge * 100);
  const on = Math.floor(charge * LAMPS + 0.001);

  return (
    <section className={styles.shelf} aria-label={COPY.power.title}>
      <div className={styles.shelfHead}>
        <h2 className={styles.shelfTitle}>{COPY.power.title}</h2>
        <button
          className={styles.shelfClose}
          type="button"
          onClick={onClose}
          aria-label={COPY.power.close}
        >
          <CloseIcon />
        </button>
      </div>
      <div
        className={styles.gauge}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className={styles.lamps} aria-hidden="true">
          {Array.from({ length: LAMPS }, (_, i) => (
            <span key={i} data-on={i < on} />
          ))}
        </div>
        <span className={styles.gaugeNumber}>
          {percent}
          <small>%</small>
        </span>
      </div>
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
      <p className={styles.shelfNote}>{lit ? COPY.power.done : COPY.power.hint}</p>
    </section>
  );
}

// No panel: the ornaments lie straight on the snow at the foot of the scene,
// and the one in hand is held up.
function Tray({
  selected,
  hasDecorations,
  onSelect,
  onClear,
}) {
  return (
    <section className={styles.shelf}>
      <div className={styles.picks} role="radiogroup" aria-label={COPY.tree.ornaments}>
        {ORNAMENT_TYPES.map((item) => (
          <button
            key={item.id}
            className={styles.cell}
            type="button"
            role="radio"
            aria-checked={selected.type === item.id}
            aria-label={item.label}
            onClick={() => onSelect({ ...selected, type: item.id })}
          >
            <OrnamentIcon type={item.id} color={selected.color} />
          </button>
        ))}
      </div>
      <div className={styles.shelfFoot}>
        <div className={styles.dots} role="radiogroup" aria-label={COPY.tree.colors}>
          {COLORS.map((item) => (
            <button
              key={item.id}
              className={styles.dot}
              type="button"
              role="radio"
              aria-checked={selected.color === item.hex}
              aria-label={item.label}
              style={{ '--dot': item.hex }}
              onClick={() => onSelect({ ...selected, color: item.hex })}
            />
          ))}
        </div>
        <button
          className={styles.shelfClear}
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
  hasDecorations,
  powerOpen,
  power,
  skyHint,
  onSelect,
  onClear,
  onOpenPower,
  onClosePower,
  onLightsOff,
  onTap,
  onLetter,
  onHelp,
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
            onClick={onHelp}
            aria-label={COPY.tree.help}
          >
            <HelpIcon />
          </button>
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
            {COPY.tree.invite}
          </button>
        ) : null}
        {lit && !powerOpen ? (
          <button className={styles.invite} type="button" onClick={onLightsOff}>
            {COPY.tree.lightsOff}
          </button>
        ) : null}
        {powerOpen ? (
          <PowerPanel power={power} lit={lit} onTap={onTap} onClose={onClosePower} />
        ) : (
          <Tray
            selected={selected}
            hasDecorations={hasDecorations}
            onSelect={onSelect}
            onClear={onClear}
          />
        )}
      </div>
    </>
  );
}
