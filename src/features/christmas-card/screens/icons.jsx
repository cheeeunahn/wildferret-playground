// Small flat drawings for the ornament tray, tinted with the chosen colour.
const GOLD = '#d9b25a';
const DOUGH = '#b06a34';

function Frame({ children }) {
  return (
    <svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true">
      {children}
    </svg>
  );
}

const ICONS = {
  bauble: (color) => (
    <Frame>
      <rect x="13" y="4" width="6" height="5" rx="1.5" fill={GOLD} />
      <circle cx="16" cy="19" r="10" fill={color} />
      <circle cx="12.5" cy="15.5" r="2.6" fill="#ffffff" opacity="0.45" />
    </Frame>
  ),
  cane: (color) => (
    <Frame>
      <path
        d="M12 28V11a5.5 5.5 0 0 1 11 0v2"
        fill="none"
        stroke="#fbf7ef"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M12 28V11a5.5 5.5 0 0 1 11 0v2"
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeDasharray="3.5 4.5"
      />
    </Frame>
  ),
  gingerbread: (color) => (
    <Frame>
      <g stroke={DOUGH} strokeWidth="5.5" strokeLinecap="round">
        <path d="M8 15h16M16 14v7M16 21l-4.5 6M16 21l4.5 6" />
      </g>
      <circle cx="16" cy="8" r="5" fill={DOUGH} />
      <circle cx="14.3" cy="7.5" r="0.9" fill="#fffaf0" />
      <circle cx="17.7" cy="7.5" r="0.9" fill="#fffaf0" />
      <circle cx="16" cy="16" r="1.3" fill={color} />
      <circle cx="16" cy="20" r="1.3" fill={color} />
    </Frame>
  ),
  bell: (color) => (
    <Frame>
      <circle cx="16" cy="5.5" r="2.2" fill={GOLD} />
      <path d="M16 6c5 0 7 4 7 9 0 4 1.5 6 3.5 8h-21C7.5 21 9 19 9 15c0-5 2-9 7-9z" fill={color} />
      <circle cx="16" cy="26" r="2.6" fill={GOLD} />
    </Frame>
  ),
  bow: (color) => (
    <Frame>
      <path d="M16 14 5 8v12zM16 14l11-6v12z" fill={color} />
      <path d="M15 15l-4 12 5-3zM17 15l4 12-5-3z" fill={color} opacity="0.85" />
      <circle cx="16" cy="14" r="3.4" fill={color} stroke="#00000022" />
    </Frame>
  ),
  star: (color) => (
    <Frame>
      <path
        d="M16 3l3.7 8 8.8 1-6.5 6 1.8 8.7L16 22.3 8.2 26.7 10 18l-6.5-6 8.8-1z"
        fill={color}
      />
    </Frame>
  ),
};

export function OrnamentIcon({ type, color }) {
  return ICONS[type](color);
}

export function TopperIcon() {
  return (
    <Frame>
      <path d="M16 20 6 30h20z" fill="#2c7a4d" />
      <path
        d="M16 2l3 6.4 7 .9-5.1 4.8 1.4 6.9L16 17.6 9.7 21l1.4-6.9L6 9.3l7-.9z"
        fill="#f2c14e"
      />
    </Frame>
  );
}

function Line({ children }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function LetterIcon() {
  return (
    <Line>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="M3.5 7.5 12 13l8.5-5.5" />
    </Line>
  );
}

export function CameraIcon() {
  return (
    <Line>
      <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13.5" r="3.4" />
    </Line>
  );
}

export function SoundIcon({ muted }) {
  return (
    <Line>
      <path d="M4 10v4h3.5L12 18V6L7.5 10z" />
      {muted ? <path d="m16 9.5 5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
    </Line>
  );
}

export function CloseIcon() {
  return (
    <Line>
      <path d="M6 6l12 12M18 6 6 18" />
    </Line>
  );
}
