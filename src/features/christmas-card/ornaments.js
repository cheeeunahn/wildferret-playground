export const ORNAMENT_TYPES = [
  { id: 'bauble', label: '방울' },
  { id: 'cane', label: '지팡이 사탕' },
  { id: 'gingerbread', label: '진저브레드' },
  { id: 'bell', label: '종' },
  { id: 'bow', label: '리본' },
  { id: 'star', label: '별' },
];

export const COLORS = [
  { id: 'red', label: '빨강', hex: '#d8413a' },
  { id: 'gold', label: '금색', hex: '#e8b84a' },
  { id: 'white', label: '흰색', hex: '#f3efe6' },
  { id: 'blue', label: '파랑', hex: '#4f8fe0' },
  { id: 'pink', label: '분홍', hex: '#f08fb5' },
];

export const MAX_ORNAMENTS = 60;

const TYPE_IDS = new Set(ORNAMENT_TYPES.map((type) => type.id));
const COLOR_HEXES = new Set(COLORS.map((color) => color.hex));

// What comes back from storage is whatever an older build or a curious friend
// left there, so only well-formed ornaments are kept.
export function sanitizeOrnaments(list) {
  if (!Array.isArray(list)) return [];
  return list
    .filter(
      (o) =>
        o &&
        TYPE_IDS.has(o.type) &&
        COLOR_HEXES.has(o.color) &&
        Array.isArray(o.p) &&
        o.p.length === 3 &&
        o.p.every((n) => Number.isFinite(n)),
    )
    .slice(0, MAX_ORNAMENTS)
    .map((o, index) => ({
      id: typeof o.id === 'string' ? o.id : `saved-${index}`,
      type: o.type,
      color: o.color,
      p: o.p,
    }));
}
