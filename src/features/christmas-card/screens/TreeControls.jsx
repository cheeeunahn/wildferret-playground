import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from '../ChristmasCard.module.css';
import { COPY } from '../copy.js';
import { COLORS, ORNAMENT_TYPES } from '../ornaments.js';
import {
  CloseIcon,
  HelpIcon,
  OrnamentIcon,
  SoundIcon,
  TrashIcon,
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
      <p className={styles.shelfLead}>{lit ? COPY.power.done : COPY.power.hint}</p>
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
    </section>
  );
}

const DRAG_SLOP = 6;
// A finger hides what is under it, so on touch the ornament rides above it.
const TOUCH_LIFT = 44;

// One panel at the foot of the scene: ornaments to drag up onto the tree,
// and under them the colour they come in.
function Tray({
  color,
  hasDecorations,
  onColor,
  onClear,
  onDrop,
  onQuickPlace,
  onHint,
}) {
  const [held, setHeld] = useState(null);
  const gesture = useRef(null);
  const ghost = useRef(null);
  const lastDrop = useRef(0);

  // Moved straight on the element: a state update per pointer move would
  // redraw the whole tray.
  const moveGhost = (element) => {
    const g = gesture.current;
    if (!element || !g) return;
    element.style.transform = `translate(${g.x}px, ${g.y}px) translate(-50%, -50%)`;
  };

  const down = (event, type) => {
    if (event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = {
      type,
      pointer: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      lift: event.pointerType === 'mouse' ? 0 : TOUCH_LIFT,
      dragging: false,
    };
  };

  const move = (event) => {
    const g = gesture.current;
    if (!g || g.pointer !== event.pointerId) return;
    if (!g.dragging) {
      if (Math.hypot(event.clientX - g.startX, event.clientY - g.startY) < DRAG_SLOP) return;
      g.dragging = true;
      setHeld(g.type);
    }
    g.x = event.clientX;
    g.y = event.clientY - g.lift;
    moveGhost(ghost.current);
  };

  const up = (event) => {
    const g = gesture.current;
    if (!g || g.pointer !== event.pointerId) return;
    gesture.current = null;
    if (!g.dragging) return;
    lastDrop.current = performance.now();
    setHeld(null);
    onDrop(g.type, g.x, g.y);
  };

  const cancel = (event) => {
    if (gesture.current?.pointer !== event.pointerId) return;
    gesture.current = null;
    setHeld(null);
  };

  const click = (event, type) => {
    // The click that ends a drag is not a tap.
    if (performance.now() - lastDrop.current < 400) return;
    // A keyboard cannot drag, so Enter hangs the ornament somewhere on the tree.
    if (event.detail === 0) onQuickPlace(type);
    else onHint();
  };

  return (
    <section className={styles.shelf}>
      <div className={styles.picks} role="group" aria-label={COPY.tree.ornaments}>
        {ORNAMENT_TYPES.map((item) => (
          <button
            key={item.id}
            className={styles.cell}
            type="button"
            aria-label={item.label}
            data-held={held === item.id}
            onPointerDown={(event) => down(event, item.id)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={cancel}
            onClick={(event) => click(event, item.id)}
          >
            <OrnamentIcon type={item.id} color={color} />
          </button>
        ))}
      </div>
      {held
        ? // On the body: the shelf's own animation would otherwise pin a
          // fixed element to the shelf instead of the screen.
          createPortal(
            <div
              className={styles.ghost}
              ref={(element) => {
                ghost.current = element;
                moveGhost(element);
              }}
              aria-hidden="true"
            >
              <OrnamentIcon type={held} color={color} />
            </div>,
            document.body,
          )
        : null}
      <div className={styles.shelfFoot}>
        <div className={styles.dots} role="radiogroup" aria-label={COPY.tree.colors}>
          {COLORS.map((item) => (
            <button
              key={item.id}
              className={styles.dot}
              type="button"
              role="radio"
              aria-checked={color === item.hex}
              aria-label={item.label}
              style={{ '--dot': item.hex }}
              onClick={() => onColor(item.hex)}
            />
          ))}
        </div>
        <button
          className={styles.shelfClear}
          type="button"
          disabled={!hasDecorations}
          onClick={onClear}
          aria-label={COPY.tree.clear}
        >
          <TrashIcon />
        </button>
      </div>
    </section>
  );
}

export default function TreeControls({
  name,
  lit,
  muted,
  color,
  hasDecorations,
  powerOpen,
  power,
  nudge,
  onColor,
  onClear,
  onDrop,
  onQuickPlace,
  onHint,
  onOpenPower,
  onClosePower,
  onLightsOff,
  onTap,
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
          {/* The one place for the lights: it opens the hamster's power
              station, or switches them off again. */}
          {powerOpen ? null : (
            <div className={styles.lightsRow}>
              <button
                className={styles.lights}
                type="button"
                data-lit={lit}
                data-nudge={nudge && !lit}
                onClick={lit ? onLightsOff : onOpenPower}
              >
                {lit ? COPY.tree.lightsOff : COPY.tree.lightsOn}
              </button>
              {/* A first-time visitor has not found the button yet. */}
              {nudge && !lit ? (
                <span className={styles.lightsNudge}>{COPY.tree.lightsNudge}</span>
              ) : null}
            </div>
          )}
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
            onClick={onToggleMute}
            aria-label={muted ? COPY.tree.soundOff : COPY.tree.soundOn}
          >
            <SoundIcon muted={muted} />
          </button>
        </div>
      </header>

      <div className={styles.bottom}>
        {powerOpen ? (
          <PowerPanel power={power} lit={lit} onTap={onTap} onClose={onClosePower} />
        ) : (
          <Tray
            color={color}
            hasDecorations={hasDecorations}
            onColor={onColor}
            onClear={onClear}
            onDrop={onDrop}
            onQuickPlace={onQuickPlace}
            onHint={onHint}
          />
        )}
      </div>
    </>
  );
}
