import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import styles from './ChristmasCard.module.css';
import * as audio from './audio.js';
import { COPY, MAX_NAME_LENGTH } from './copy.js';
import { COLORS, MAX_ORNAMENTS, sanitizeOrnaments } from './ornaments.js';
import { loadCard, saveCard } from './storage.js';
import Letter from './screens/Letter.jsx';
import NameScreen from './screens/NameScreen.jsx';
import TreeControls from './screens/TreeControls.jsx';
import Tutorial from './screens/Tutorial.jsx';

// three.js is most of the page's weight, so it loads while the name is typed.
const Scene = lazy(() => import('./scene/Scene.jsx'));

const TAP_CHARGE = 0.035; // about 29 taps to light the tree
const DRAIN_PER_SECOND = 0.03;

function supportsWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

// The card is sent as a link that already says who it is for:
// /christmas-card/?name=실비아
function nameFromLink() {
  try {
    const value = new URLSearchParams(window.location.search).get('name') ?? '';
    // Counted in whole characters, so an emoji is never cut in half.
    return Array.from(value.trim()).slice(0, MAX_NAME_LENGTH).join('').trim();
  } catch {
    return '';
  }
}

// What this browser kept from an earlier visit. A link for somebody else
// starts from a bare tree: only the sound setting carries over.
function loadFor(linkName) {
  const data = loadCard();
  if (linkName && data.name !== linkName) return { muted: data.muted };
  return data;
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ChristmasCard() {
  const [linkName] = useState(nameFromLink);
  const [saved] = useState(() => loadFor(linkName));
  const [webgl] = useState(supportsWebGL);
  const [reducedMotion] = useState(prefersReducedMotion);
  const hasSavedName = typeof saved.name === 'string' && saved.name.trim() !== '';

  // A link with a name opens straight on the envelope. Without one the card
  // asks, and a returning friend finds their name filled in. Either way the
  // tree is as they left it.
  const [name, setName] = useState(linkName || (hasSavedName ? saved.name : ''));
  const [stage, setStage] = useState(linkName ? 'letter' : 'name');
  const [letterSeen, setLetterSeen] = useState(false);
  const [ornaments, setOrnaments] = useState(() => sanitizeOrnaments(saved.ornaments));
  const [lit, setLit] = useState(Boolean(saved.lit));
  const [muted, setMuted] = useState(Boolean(saved.muted));
  const [color, setColor] = useState(COLORS[0].hex);
  const [powerOpen, setPowerOpen] = useState(false);
  // Someone who has never been to the power station gets pointed to it.
  const [powerSeen, setPowerSeen] = useState(Boolean(saved.powerSeen || saved.lit));
  const [tutorialSeen, setTutorialSeen] = useState(Boolean(saved.tutorialSeen));
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [toast, setToast] = useState('');

  // The charge changes on every tap and every frame, so it lives outside React
  // state: the scene and the meter each read it when they draw.
  const power = useRef({ charge: saved.lit ? 1 : 0, speed: 0, lastTap: 0 });
  const sceneApi = useRef(null);
  const toastTimer = useRef(0);

  const say = useCallback((message) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 2200);
  }, []);

  useEffect(() => {
    if (name) saveCard({ name, ornaments, lit, muted, tutorialSeen, powerSeen });
  }, [name, ornaments, lit, muted, tutorialSeen, powerSeen]);

  // Browsers only allow sound after a tap, so every tap offers to start it.
  useEffect(() => {
    audio.preload();
    const unlock = () => audio.unlock();
    const onVisibility = () => audio.setHidden(document.hidden);
    window.addEventListener('pointerup', unlock);
    window.addEventListener('touchend', unlock);
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerup', unlock);
      window.removeEventListener('touchend', unlock);
      window.removeEventListener('click', unlock);
      window.removeEventListener('keydown', unlock);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    audio.setMuted(muted);
  }, [muted]);

  // Once the tree is lit the carol keeps playing, also while the letter is
  // open again.
  useEffect(() => {
    audio.setCarol(lit);
  }, [lit]);

  // Stop pedalling and the charge leaks away.
  useEffect(() => {
    if (lit || stage !== 'tree') return undefined;
    const timer = setInterval(() => {
      const p = power.current;
      if (p.charge > 0 && performance.now() - p.lastTap > 500) {
        p.charge = Math.max(0, p.charge - DRAIN_PER_SECOND / 10);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [lit, stage]);

  const openPower = () => {
    setPowerOpen(true);
    setPowerSeen(true);
  };

  const submitName = (value) => {
    setName(value);
    setStage('letter');
  };

  const openTree = () => {
    setLetterSeen(true);
    setStage('tree');
    // The first time at the tree, show how it works.
    if (!tutorialSeen) setTutorialOpen(true);
  };

  const hang = (type, p) => {
    setOrnaments((list) => [...list, { id: newId(), type, color, p }]);
    audio.chime();
  };

  // An ornament let go at a point on the screen hangs where that point meets
  // the tree.
  const drop = (type, x, y) => {
    if (ornaments.length >= MAX_ORNAMENTS) {
      say(COPY.tree.full);
      return;
    }
    const p = sceneApi.current?.dropAt(x, y);
    if (p) hang(type, p);
    else say(COPY.tree.dropMiss);
  };

  // Without a pointer there is nowhere to let go, so a spot is picked on the
  // side of the tree that faces the viewer.
  const quickPlace = (type) => {
    if (ornaments.length >= MAX_ORNAMENTS) {
      say(COPY.tree.full);
      return;
    }
    for (let i = 0; i < 24; i += 1) {
      const p = sceneApi.current?.dropAt(
        window.innerWidth * (0.5 + (Math.random() - 0.5) * 0.3),
        window.innerHeight * (0.25 + Math.random() * 0.4),
      );
      if (p) {
        hang(type, p);
        return;
      }
    }
    say(COPY.tree.dropMiss);
  };

  const remove = useCallback((id) => {
    setOrnaments((list) => list.filter((o) => o.id !== id));
    audio.pop();
  }, []);

  const clear = () => {
    setOrnaments([]);
    audio.pop();
  };

  const finish = () => {
    setLit(true);
    audio.fanfare();
    setTimeout(() => setPowerOpen(false), 1100);
    // Three bursts to mark the moment; after that the sky is theirs to tap.
    [
      [-1.6, 5.2, 500],
      [1.5, 5.8, 900],
      [0.1, 6.4, 1300],
    ].forEach(([x, y, delay]) => {
      setTimeout(() => {
        sceneApi.current?.firework(x, y);
        audio.firework();
      }, delay);
    });
  };

  // Switching the lights off empties the charge, so the hamster can earn
  // them back.
  const lightsOff = () => {
    power.current.charge = 0;
    power.current.speed = 0;
    setLit(false);
    audio.pop();
  };

  const tap = () => {
    const p = power.current;
    if (lit || p.charge >= 1) return;
    p.charge = Math.min(1, p.charge + TAP_CHARGE);
    p.speed = Math.min(p.speed + 3.5, 18);
    p.lastTap = performance.now();
    audio.squeak(p.charge);
    if (p.charge >= 1) finish();
  };

  const skyTap = useCallback(() => {
    audio.firework();
  }, []);

  const canDecorate = stage === 'tree' && !powerOpen && !tutorialOpen;

  return (
    <div className={styles.app}>
      <div className={styles.sky} />

      {webgl ? (
        <Suspense fallback={null}>
          <Scene
            stage={stage}
            ornaments={ornaments}
            lit={lit}
            power={power}
            canDecorate={canDecorate}
            lifted={stage === 'tree' && powerOpen}
            reducedMotion={reducedMotion}
            apiRef={sceneApi}
            onRemove={remove}
            onHamster={() => !lit && openPower()}
            onPostbox={() => canDecorate && setStage('letter')}
            onSkyTap={skyTap}
          />
        </Suspense>
      ) : null}

      {stage === 'name' ? <NameScreen initial={name} onSubmit={submitName} /> : null}

      {stage === 'letter' ? (
        <Letter name={name} sealed={!letterSeen} returning={letterSeen} onDone={openTree} />
      ) : null}

      {stage === 'tree' && webgl ? (
        <TreeControls
          name={name}
          lit={lit}
          muted={muted}
          color={color}
          hasDecorations={ornaments.length > 0}
          powerOpen={powerOpen}
          power={power}
          onColor={setColor}
          onClear={clear}
          onDrop={drop}
          onQuickPlace={quickPlace}
          onHint={() => say(COPY.tree.dragHint)}
          nudge={!powerSeen && !tutorialOpen}
          onOpenPower={openPower}
          onClosePower={() => setPowerOpen(false)}
          onLightsOff={lightsOff}
          onTap={tap}
          onHelp={() => setTutorialOpen(true)}
          onToggleMute={() => setMuted((value) => !value)}
        />
      ) : null}

      {stage === 'tree' && webgl && tutorialOpen ? (
        <Tutorial
          onClose={() => {
            setTutorialOpen(false);
            setTutorialSeen(true);
          }}
        />
      ) : null}

      {stage === 'tree' && !webgl ? (
        <div className={styles.overlay}>
          <p className={styles.fallback}>{COPY.fallback}</p>
        </div>
      ) : null}

      <div className={styles.toast} data-shown={toast !== ''} role="status">
        {toast}
      </div>
    </div>
  );
}
