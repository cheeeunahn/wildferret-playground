import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import styles from './ChristmasCard.module.css';
import * as audio from './audio.js';
import { COPY, SENDER } from './copy.js';
import { COLORS, MAX_ORNAMENTS, sanitizeOrnaments } from './ornaments.js';
import { loadCard, saveCard } from './storage.js';
import Letter from './screens/Letter.jsx';
import NameScreen from './screens/NameScreen.jsx';
import TreeControls from './screens/TreeControls.jsx';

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

function download(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// The picture is a still of the scene with a caption drawn over it.
function composePicture(source, name) {
  const canvas = document.createElement('canvas');
  canvas.width = source.width;
  canvas.height = source.height;
  const { width, height } = canvas;
  const g = canvas.getContext('2d');
  g.drawImage(source, 0, 0);

  const unit = width / 20;
  g.textAlign = 'center';
  g.fillStyle = '#f7e7c4';
  g.shadowColor = 'rgba(5,10,30,0.8)';
  g.shadowBlur = unit * 0.4;
  g.font = `700 ${unit * 1.5}px "Gowun Batang", serif`;
  g.fillText('Merry Christmas', width / 2, unit * 2.6);
  g.font = `400 ${unit * 0.85}px "Gowun Batang", serif`;
  g.fillText(COPY.tree.title(name), width / 2, unit * 4);
  g.textAlign = 'right';
  g.font = `400 ${unit * 0.7}px "Gowun Batang", serif`;
  g.fillStyle = 'rgba(247,231,196,0.85)';
  g.fillText(`from ${SENDER}`, width - unit, height - unit);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function ChristmasCard() {
  const [saved] = useState(loadCard);
  const [webgl] = useState(supportsWebGL);
  const [reducedMotion] = useState(prefersReducedMotion);
  const hasSavedName = typeof saved.name === 'string' && saved.name.trim() !== '';

  const [name, setName] = useState(hasSavedName ? saved.name : '');
  const [stage, setStage] = useState(hasSavedName ? 'tree' : 'name');
  const [letterSeen, setLetterSeen] = useState(hasSavedName);
  const [ornaments, setOrnaments] = useState(() => sanitizeOrnaments(saved.ornaments));
  const [topper, setTopper] = useState(Boolean(saved.topper));
  const [lit, setLit] = useState(Boolean(saved.lit));
  const [muted, setMuted] = useState(Boolean(saved.muted));
  const [selected, setSelected] = useState({ type: 'bauble', color: COLORS[0].hex });
  const [powerOpen, setPowerOpen] = useState(false);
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
    if (name) saveCard({ name, ornaments, topper, lit, muted });
  }, [name, ornaments, topper, lit, muted]);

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

  useEffect(() => {
    audio.setCarol(lit && stage === 'tree');
  }, [lit, stage]);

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

  const toggleTopper = () => {
    setTopper((on) => !on);
    if (topper) audio.pop();
    else audio.chime();
  };

  const clear = () => {
    setOrnaments([]);
    setTopper(false);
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

  const tap = () => {
    const p = power.current;
    if (lit || p.charge >= 1) return;
    p.charge = Math.min(1, p.charge + TAP_CHARGE);
    p.speed = Math.min(p.speed + 3.5, 18);
    p.lastTap = performance.now();
    audio.squeak(p.charge);
    if (p.charge >= 1) finish();
  };

  const sharePicture = async () => {
    const source = sceneApi.current?.snapshot();
    if (!source) return;
    try {
      const blob = await composePicture(source, name);
      if (!blob) throw new Error('empty picture');
      const file = new File([blob], 'christmas-tree.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title: COPY.tree.shareTitle(name) });
          return;
        } catch (error) {
          if (error.name === 'AbortError') return;
        }
      }
      download(blob, file.name);
      say(COPY.tree.saved);
    } catch {
      say(COPY.tree.shareFailed);
    }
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
            topper={topper}
            lit={lit}
            power={power}
            canDecorate={stage === 'tree' && !powerOpen}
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

      {stage === 'name' ? <NameScreen onSubmit={submitName} /> : null}

      {stage === 'letter' ? (
        <Letter name={name} sealed={!letterSeen} returning={letterSeen} onDone={openTree} />
      ) : null}

      {stage === 'tree' && webgl ? (
        <TreeControls
          name={name}
          lit={lit}
          muted={muted}
          selected={selected}
          topper={topper}
          hasDecorations={ornaments.length > 0 || topper}
          powerOpen={powerOpen}
          power={power}
          skyHint={skyHint}
          onSelect={setSelected}
          onToggleTopper={toggleTopper}
          onClear={clear}
          onOpenPower={() => setPowerOpen(true)}
          onClosePower={() => setPowerOpen(false)}
          onTap={tap}
          onShare={sharePicture}
          onLetter={() => setStage('letter')}
          onToggleMute={() => setMuted((value) => !value)}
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
