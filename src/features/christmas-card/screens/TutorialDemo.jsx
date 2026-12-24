import styles from './TutorialDemo.module.css';

function Bauble({ x, y }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x="-2" y="-8" width="4" height="4" fill="#deb87c" />
    <circle r="6" fill="#e96357" /><circle cx="-2" cy="-2" r="1.5" fill="#ffcec1" />
  </g>;
}

function Tree({ step }) {
  return <g
    transform={step === 4 ? 'translate(63 0)' : undefined}
    className={step === 1 ? styles.turn : undefined}
  >
    <rect x="102" y="72" width="9" height="19" rx="2" fill="#8e654c" />
    <path d="M107 14 87 42 96 40 77 61 87 59 67 80 Q107 91 147 80 L127 59 137 61 118 40 127 42Z" fill="#367366" />
    <path d="M107 14 103 43 96 40 87 42ZM96 58 89 73 68 80 87 59Z" fill="#509382" />
    <path d="M87 54 Q105 66 125 53 M80 71 Q106 82 133 69" fill="none" stroke="#a2a675" strokeWidth="1.5" />
    {step !== 0 && <g className={step === 2 ? styles.lights : undefined} fill="#ffda84">
      <circle cx="94" cy="57" r="2.6" /><circle cx="119" cy="57" r="2.6" /><circle cx="104" cy="76" r="2.6" />
    </g>}
  </g>;
}

function Postbox() {
  return <g>
    <rect x="66" y="50" width="24" height="39" rx="4" fill="#bc4845" />
    <rect x="63" y="48" width="30" height="7" rx="3" fill="#e16c60" />
    <path d="M70 61h16" stroke="#492d36" strokeWidth="3" />
    <path d="m64 35 8 3q7-12 14-3 4 9-8 12-9 1-14-12" fill="#c58a68" />
    <circle cx="83" cy="35" r="1.2" fill="#273547" /><path d="m87 36 5 2-5 2" fill="#ffc576" />
  </g>;
}

export default function TutorialDemo({ step }) {
  const touches = [[56,82], [96,64], [186,89], [184,32], [79,62]];
  const [x,y] = touches[step];
  return <svg viewBox="0 0 260 106" className={styles.scene} aria-hidden="true">
    <g fill="#d2cdb8">
      <circle cx="35" cy="24" r="1" /><circle cx="148" cy="16" r="1" /><circle cx="221" cy="46" r="1" />
      <path d="M212 15a8 8 0 1 0 8 10q-10 1-8-10" fill="#ffe4ae" />
    </g>
    <path d="M0 93 Q55 83 122 91 T260 86 V106H0Z" fill="#465d71" />
    <Tree step={step} />
    {step === 0 && <>
      <rect x="41" y="70" width="30" height="24" rx="7" fill="#263749" stroke="#8d8a79" />
      <g className={styles.drag}><Bauble x={56} y={82} /></g>
    </>}
    {step === 1 && <g className={styles.remove}><Bauble x={96} y={64} /></g>}
    {step === 2 && <>
      <circle cx="186" cy="56" r="21" fill="none" stroke="#c49775" strokeWidth="3" />
      <g className={styles.wheel} stroke="#9c7c66"><path d="M166 56h40m-20-20v40m-14-34 28 28m0-28-28 28" /></g>
      <ellipse cx="185" cy="64" rx="11" ry="8" fill="#dab18c" /><circle cx="193" cy="59" r="6" fill="#e9c8a6" />
      <circle cx="191" cy="54" r="3" fill="#d49b82" /><circle cx="195" cy="58" r="1" fill="#283344" />
      <rect x="166" y="82" width="40" height="14" rx="7" fill="#cfaa69" /><path d="m187 83-6 7h5l-1 5 7-8h-6Z" fill="#473827" />
    </>}
    {step === 3 && <g transform="translate(184 32)"><g className={styles.burst} strokeLinecap="round">
      {Array.from({length: 12}, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M0-8v-10" stroke={i % 2 ? '#ffcd78' : '#f2939d'} strokeWidth="2.4" />)}
    </g></g>}
    {step === 4 && <><Postbox /><g className={styles.letter}>
      <rect x="104" y="17" width="51" height="52" rx="4" fill="#ffebc8" />
      <path d="M113 32h20m-20 7h32m-32 7h27" stroke="#b69176" strokeWidth="2" />
      <circle cx="144" cy="58" r="4" fill="#ba5551" />
    </g></>}
    <g transform={`translate(${x} ${y})`}><g className={[styles.dragHand, styles.swipe, styles.pump, styles.tap, styles.tap][step]}>
      <path d="M0 0 2 18l4-5 5 8 4-3-5-7 7-1Z" fill="#fff0cf" stroke="#413739" strokeWidth="1.3" strokeLinejoin="round" />
    </g></g>
  </svg>;
}
