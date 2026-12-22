import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import styles from './ChristmasCard.module.css';
import * as audio from './audio.js';
import { COPY } from './copy.js';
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

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ChristmasCard() {
  const [saved] = useState(loadCard);
  const [webgl] = useState(supportsWebGL);
  const [reducedMotion] = useState(prefersReducedMotion);
  const hasSavedName = typeof saved.name === 'string' && saved.name.trim() !== '';

  // Every visit opens on the name screen, like opening the card again. A
  // returning friend finds their name filled in and their tree as they left it.
  const [name, setName] = useState(hasSavedName ? saved.name : '');
  const [stage, setStage] = useState('name');
  const [letterSeen, setLetterSeen] = useState(false);
  const [ornaments, setOrnaments] = useState(() => sanitizeOrnaments(saved.ornaments));
  const [lit, setLit] = useState(Boolean(saved.lit));
  const [muted, setMuted] = useState(Boolean(saved.muted));
  const [selected, setSelected] = useState({ type: 'bauble', color: COLORS[0].hex });
  const [powerOpen, setPowerOpen] = useState(false);
  const [tutorialSeen, setTutorialSeen] = useState(Boolean(saved.tutorialSeen));
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [skyHint, setSkyHint] = useState(true);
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
    if (name) saveCard({ name, ornaments, lit, muted, tutorialSeen });
  }, [name, ornaments, lit, muted, tutorialSeen]);

  // Browsers only allow sound after a tap, so every tap offers to start it.
  useEffect(() => {
    audio.preload();
    const unlock = () => audio.unlock();
    const onVisibility = () => audio.setHidden(document.hidden);
    window.addEventListener('pointerup', unlock);
    window.addEventListener('click', unlock);
    window.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerup', unlock);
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

  const place = useCallback(
    (p) => {
      if (ornaments.length >= MAX_ORNAMENTS) {
        say(COPY.tree.full);
        return;
      }
      setOrnaments((list) => [...list, { id: newId(), ...selected, p }]);
      audio.chime();
    },
    [ornaments.length, say, selected],
  );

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
    setSkyHint(true);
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
    setSkyHint(false);
  }, []);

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
            canDecorate={stage === 'tree' && !powerOpen && !tutorialOpen}
            lifted={stage === 'tree' && powerOpen}
            reducedMotion={reducedMotion}
            apiRef={sceneApi}
            onPlace={place}
            onRemove={remove}
            onHamster={() => !lit && setPowerOpen(true)}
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
          selected={selected}
          hasDecorations={ornaments.length > 0}
          powerOpen={powerOpen}
          power={power}
          skyHint={skyHint}
          onSelect={setSelected}
          onClear={clear}
          onOpenPower={() => setPowerOpen(true)}
          onClosePower={() => setPowerOpen(false)}
          onLightsOff={lightsOff}
          onTap={tap}
          onLetter={() => setStage('letter')}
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
