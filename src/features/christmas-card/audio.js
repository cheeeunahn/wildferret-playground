// Sound for the card, built on Tone.js (MIT). The carol is played on recorded
// piano notes (see sounds/CREDITS.md); the effects are synthesized. The
// library is fetched in the background and the audio context starts on the
// first tap, as browsers require; anything asked for before that is skipped,
// except the carol, which starts as soon as it can.
import A2 from './sounds/piano/A2.mp3?url';
import A3 from './sounds/piano/A3.mp3?url';
import A4 from './sounds/piano/A4.mp3?url';
import C3 from './sounds/piano/C3.mp3?url';
import C4 from './sounds/piano/C4.mp3?url';
import C5 from './sounds/piano/C5.mp3?url';
import Ds3 from './sounds/piano/Ds3.mp3?url';
import Ds4 from './sounds/piano/Ds4.mp3?url';
import Ds5 from './sounds/piano/Ds5.mp3?url';
import Fs2 from './sounds/piano/Fs2.mp3?url';
import Fs3 from './sounds/piano/Fs3.mp3?url';
import Fs4 from './sounds/piano/Fs4.mp3?url';
import Fs5 from './sounds/piano/Fs5.mp3?url';

// One recorded note every minor third; the sampler pitches the ones between.
const PIANO = {
  'F#2': Fs2, A2, C3, 'D#3': Ds3, 'F#3': Fs3, A3,
  C4, 'D#4': Ds4, 'F#4': Fs4, A4, C5, 'D#5': Ds5, 'F#5': Fs5,
};

const EIGHTH = 0.4;

// "Silent Night" (Gruber, 1818; public domain) in 6/8, as [note, eighths].
const MELODY = [
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['B4', 6],
  ['C5', 4], ['C5', 2], ['G4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['A4', 4], ['A4', 2], ['C5', 3], ['B4', 1], ['A4', 2],
  ['G4', 3], ['A4', 1], ['G4', 2], ['E4', 6],
  ['D5', 4], ['D5', 2], ['F5', 3], ['D5', 1], ['B4', 2],
  ['C5', 6], ['E5', 6],
  ['C5', 2], ['G4', 2], ['E4', 2], ['G4', 3], ['F4', 1], ['D4', 2],
  ['C4', 6],
];

const BARS = [
  'C', 'C', 'C', 'C', 'G', 'G', 'C', 'C', 'F', 'F', 'C', 'C',
  'F', 'F', 'C', 'C', 'G', 'G7', 'C', 'C', 'C', 'G', 'C', 'C',
];

// The left hand: a broken chord under each bar.
const ARPEGGIOS = {
  C: ['C3', 'G3', 'E3'],
  G: ['G2', 'D3', 'B2'],
  G7: ['G2', 'F3', 'B2'],
  F: ['F2', 'C3', 'A2'],
};

const CHIMES = ['C6', 'D6', 'E6', 'G6', 'A6', 'C7'];

let Tone = null;
let rig = null;
let muted = false;
let hidden = false;
let wantCarol = false;

const loading = import('tone').then(
  (module) => {
    Tone = module;
  },
  () => {
    // Offline or blocked: the card simply stays silent.
  },
);

export function preload() {
  return loading;
}

function carolEvents() {
  const events = [];
  let at = 0;
  for (const [note, eighths] of MELODY) {
    events.push({ time: at * EIGHTH, note, dur: eighths * EIGHTH + 0.5, vel: 0.75 });
    at += eighths;
  }
  BARS.forEach((chord, bar) => {
    ARPEGGIOS[chord].forEach((note, step) => {
      events.push({
        time: (bar * 6 + step * 2) * EIGHTH,
        note,
        dur: 5 * EIGHTH,
        vel: 0.42,
      });
    });
  });
  return events.sort((a, b) => a.time - b.time);
}

function build() {
  const reverb = new Tone.Reverb({ decay: 2.8, wet: 0.35 }).toDestination();

  // A small bell for the effects: a strong fundamental, a few bright
  // partials, no sustain.
  const box = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'custom', partials: [1, 0.2, 0.05, 0.25, 0, 0.08] },
    envelope: { attack: 0.002, decay: 1.4, sustain: 0, release: 1.4 },
    volume: -12,
  }).connect(reverb);

  const squeak = new Tone.Synth({
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.001, decay: 0.07, sustain: 0, release: 0.04 },
    volume: -20,
  }).toDestination();

  const pop = new Tone.Synth({
    oscillator: { type: 'sine' },
    envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.05 },
    volume: -12,
  }).toDestination();

  const boomFilter = new Tone.Filter(700, 'lowpass').connect(reverb);
  const boom = new Tone.NoiseSynth({
    noise: { type: 'brown' },
    envelope: { attack: 0.002, decay: 0.45, sustain: 0, release: 0.2 },
    volume: -8,
  }).connect(boomFilter);

  const piano = new Tone.Sampler({ urls: PIANO, release: 1.6, volume: -4 }).connect(reverb);

  const carol = new Tone.Part((time, event) => {
    // Until the recordings have arrived there is nothing to play yet.
    if (piano.loaded) piano.triggerAttackRelease(event.note, event.dur, time, event.vel);
  }, carolEvents());
  carol.loop = true;
  // 24 bars of music and two bars of quiet before it comes round again.
  carol.loopEnd = 26 * 6 * EIGHTH;
  carol.start(0);

  return { box, squeak, pop, boom };
}

function applyMute() {
  if (Tone && rig) Tone.getDestination().mute = muted || hidden;
}

function applyCarol() {
  if (!rig) return;
  const transport = Tone.getTransport();
  if (wantCarol && transport.state !== 'started') transport.start('+0.8');
  if (!wantCarol && transport.state === 'started') transport.stop();
}

// An iPhone with its ring switch on silent mutes web audio unless the page
// says it is playing media, the way a video site does. The card's own sound
// button is still there to turn it off.
try {
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
} catch {
  // An older browser: nothing to set.
}

// Call from a tap or key press. Safe to call on every one of them.
export function unlock() {
  if (!Tone) return;
  try {
    // Asked again on every tap until it takes: a phone may refuse the first
    // kind of event, and suspends the sound again after a call or a trip to
    // another app.
    if (Tone.getContext().state !== 'running') Tone.start().catch(() => {});
    if (rig) return;
    rig = build();
    applyMute();
    applyCarol();
  } catch {
    rig = null;
  }
}

export function setMuted(value) {
  muted = value;
  applyMute();
}

export function setHidden(value) {
  hidden = value;
  applyMute();
}

export function setCarol(on) {
  wantCarol = on;
  applyCarol();
}

function play(fn) {
  if (!rig || muted || hidden) return;
  try {
    fn(rig, Tone.now());
  } catch {
    // Two sounds asked for the same instant; dropping one is fine.
  }
}

export function chime() {
  play(({ box }, now) => {
    const note = CHIMES[Math.floor(Math.random() * CHIMES.length)];
    box.triggerAttackRelease(note, 0.6, now, 0.7);
  });
}

export function pop() {
  play((r, now) => {
    r.pop.triggerAttackRelease(320, 0.08, now);
    r.pop.frequency.rampTo(130, 0.08, now);
  });
}

// The wheel squeaks higher as the charge builds.
export function squeak(charge) {
  play((r, now) => {
    const from = 900 + charge * 900;
    r.squeak.triggerAttackRelease(from, 0.06, now);
    r.squeak.frequency.rampTo(from * 1.5, 0.06, now);
  });
}

export function fanfare() {
  play(({ box }, now) => {
    ['C6', 'E6', 'G6', 'C7'].forEach((note, i) => {
      box.triggerAttackRelease(note, 0.8, now + i * 0.12, 0.9);
    });
  });
}

export function firework() {
  play(({ boom, box }, now) => {
    boom.triggerAttackRelease(0.4, now);
    box.triggerAttackRelease('E7', 0.3, now + 0.12, 0.25);
    box.triggerAttackRelease('G7', 0.3, now + 0.2, 0.2);
  });
}
