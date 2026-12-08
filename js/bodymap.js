// 2D muscle map (front + back) — SVG string, no WebGL. Primary = solid red, secondary = soft red.
// Muscle keys match MUSCLES in js/three/rig.js.

const SIL = '#262b35', BASE = '#3a4150', PRI = '#ff4d3a', SEC = '#ff9a7a';

// silhouette for a figure centred at cx (viewBox height 200)
const sil = (cx) => `
  <circle cx="${cx}" cy="14" r="9.5"/>
  <rect x="${cx - 4}" y="22" width="8" height="8" rx="2"/>
  <path d="M${cx - 19} 31 Q${cx} 26 ${cx + 19} 31 L${cx + 20} 46 Q${cx + 17} 70 ${cx + 15} 92 L${cx + 17} 104 L${cx - 17} 104 L${cx - 15} 92 Q${cx - 17} 70 ${cx - 20} 46 Z"/>
  <path d="M${cx - 19} 33 Q${cx - 30} 36 ${cx - 30} 48 L${cx - 31} 70 L${cx - 30} 96 L${cx - 24} 96 L${cx - 23} 70 L${cx - 21} 52 Z"/>
  <path d="M${cx + 19} 33 Q${cx + 30} 36 ${cx + 30} 48 L${cx + 31} 70 L${cx + 30} 96 L${cx + 24} 96 L${cx + 23} 70 L${cx + 21} 52 Z"/>
  <path d="M${cx - 17} 100 L${cx - 1} 102 L${cx - 3} 150 L${cx - 5} 192 L${cx - 12} 192 L${cx - 14} 150 Z"/>
  <path d="M${cx + 17} 100 L${cx + 1} 102 L${cx + 3} 150 L${cx + 5} 192 L${cx + 12} 192 L${cx + 14} 150 Z"/>`;

// [muscle, shape] — shapes mirrored where the second arg is "both"
const e = (x, y, rx, ry, rot = 0) => ({ t: 'e', x, y, rx, ry, rot });
const p = (d) => ({ t: 'p', d });

const FRONT = (c) => [
  ['traps', p(`M${c - 5} 26 L${c - 15} 31 L${c - 6} 32 Z M${c + 5} 26 L${c + 15} 31 L${c + 6} 32 Z`)],
  ['frontDelts', e(c - 21, 38, 5.5, 7, -15)], ['frontDelts', e(c + 21, 38, 5.5, 7, 15)],
  ['sideDelts', e(c - 26, 40, 3.2, 7, -10)], ['sideDelts', e(c + 26, 40, 3.2, 7, 10)],
  ['chest', p(`M${c - 1} 35 L${c - 15} 35 Q${c - 19} 42 ${c - 16} 50 Q${c - 8} 54 ${c - 1} 50 Z`)],
  ['chest', p(`M${c + 1} 35 L${c + 15} 35 Q${c + 19} 42 ${c + 16} 50 Q${c + 8} 54 ${c + 1} 50 Z`)],
  ['biceps', e(c - 26, 56, 3.8, 9)], ['biceps', e(c + 26, 56, 3.8, 9)],
  ['forearms', e(c - 27, 80, 3.4, 11)], ['forearms', e(c + 27, 80, 3.4, 11)],
  ['abs', p(`M${c - 6} 53 L${c + 6} 53 L${c + 6.5} 88 Q${c} 93 ${c - 6.5} 88 Z`)],
  ['obliques', p(`M${c - 8} 56 L${c - 15} 58 Q${c - 16} 74 ${c - 14} 90 L${c - 8} 86 Z`)],
  ['obliques', p(`M${c + 8} 56 L${c + 15} 58 Q${c + 16} 74 ${c + 14} 90 L${c + 8} 86 Z`)],
  ['abductors', e(c - 16, 98, 2.6, 6)], ['abductors', e(c + 16, 98, 2.6, 6)],
  ['quads', p(`M${c - 15} 104 L${c - 4} 106 Q${c - 3} 125 ${c - 6} 144 L${c - 12} 144 Q${c - 16} 125 ${c - 15} 104 Z`)],
  ['quads', p(`M${c + 15} 104 L${c + 4} 106 Q${c + 3} 125 ${c + 6} 144 L${c + 12} 144 Q${c + 16} 125 ${c + 15} 104 Z`)],
  ['adductors', p(`M${c - 2} 103 L${c - 4} 106 Q${c - 4} 116 ${c - 3} 124 L${c - 1} 108 Z M${c + 2} 103 L${c + 4} 106 Q${c + 4} 116 ${c + 3} 124 L${c + 1} 108 Z`)],
  ['calves', e(c - 10, 164, 2.5, 11)], ['calves', e(c + 10, 164, 2.5, 11)],
];

const BACK = (c) => [
  ['traps', p(`M${c} 24 L${c - 16} 32 L${c} 56 L${c + 16} 32 Z`)],
  ['rearDelts', e(c - 21, 38, 5.5, 7, 15)], ['rearDelts', e(c + 21, 38, 5.5, 7, -15)],
  ['sideDelts', e(c - 26, 40, 3.2, 7, 10)], ['sideDelts', e(c + 26, 40, 3.2, 7, -10)],
  ['upperBack', p(`M${c - 2} 36 L${c - 13} 36 L${c - 12} 50 L${c - 2} 54 Z M${c + 2} 36 L${c + 13} 36 L${c + 12} 50 L${c + 2} 54 Z`)],
  ['lats', p(`M${c - 13} 46 Q${c - 21} 50 ${c - 17} 66 L${c - 7} 80 L${c - 6} 62 Z`)],
  ['lats', p(`M${c + 13} 46 Q${c + 21} 50 ${c + 17} 66 L${c + 7} 80 L${c + 6} 62 Z`)],
  ['lowerBack', p(`M${c - 5} 66 L${c + 5} 66 L${c + 6} 90 L${c - 6} 90 Z`)],
  ['triceps', e(c - 26, 56, 3.8, 9.5)], ['triceps', e(c + 26, 56, 3.8, 9.5)],
  ['forearms', e(c - 27, 80, 3.4, 11)], ['forearms', e(c + 27, 80, 3.4, 11)],
  ['obliques', p(`M${c - 15} 70 Q${c - 16} 80 ${c - 14} 90 L${c - 8} 90 L${c - 9} 76 Z M${c + 15} 70 Q${c + 16} 80 ${c + 14} 90 L${c + 8} 90 L${c + 9} 76 Z`)],
  ['abductors', e(c - 13, 94, 4, 4.5)], ['abductors', e(c + 13, 94, 4, 4.5)],
  ['glutes', p(`M${c - 1} 94 Q${c - 16} 92 ${c - 16} 104 Q${c - 12} 113 ${c - 1} 110 Z`)],
  ['glutes', p(`M${c + 1} 94 Q${c + 16} 92 ${c + 16} 104 Q${c + 12} 113 ${c + 1} 110 Z`)],
  ['hamstrings', p(`M${c - 15} 111 L${c - 3} 112 Q${c - 3} 130 ${c - 5} 146 L${c - 12} 146 Q${c - 16} 128 ${c - 15} 111 Z`)],
  ['hamstrings', p(`M${c + 15} 111 L${c + 3} 112 Q${c + 3} 130 ${c + 5} 146 L${c + 12} 146 Q${c + 16} 128 ${c + 15} 111 Z`)],
  ['adductors', p(`M${c - 2} 110 L${c - 3} 124 L${c - 1} 114 Z M${c + 2} 110 L${c + 3} 124 L${c + 1} 114 Z`)],
  ['calves', e(c - 8.5, 162, 4.2, 13)], ['calves', e(c + 8.5, 162, 4.2, 13)],
];

function shape(s, fill) {
  if (s.t === 'e') return `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}"${s.rot ? ` transform="rotate(${s.rot} ${s.x} ${s.y})"` : ''} fill="${fill}"/>`;
  return `<path d="${s.d}" fill="${fill}"/>`;
}

function layer(list, pri, sec) {
  return list.map(([m, s]) => shape(s, pri.includes(m) ? PRI : sec.includes(m) ? SEC : BASE)).join('');
}

/** bodyMap(primary, secondary, {height, labels}) → inline SVG string */
export function bodyMap(primary = [], secondary = [], { height = 180, labels = true, cls = '' } = {}) {
  const w = Math.round(height * 200 / 206);
  return `<svg class="bodymap ${cls}" viewBox="0 0 200 206" width="${w}" height="${height}" role="img" aria-label="กล้ามเนื้อที่ใช้">
    <g fill="${SIL}">${sil(50)}${sil(150)}</g>
    <g stroke="#14171d" stroke-width="0.6">${layer(FRONT(50), primary, secondary)}${layer(BACK(150), primary, secondary)}</g>
    ${labels ? `<text x="50" y="204" text-anchor="middle" font-size="9" fill="#8d95a5">ด้านหน้า</text><text x="150" y="204" text-anchor="middle" font-size="9" fill="#8d95a5">ด้านหลัง</text>` : ''}
  </svg>`;
}

/** small single-icon version for lists (front or back, whichever shows the primary muscle better) */
const BACK_MUSCLES = new Set(['rearDelts', 'upperBack', 'lats', 'lowerBack', 'triceps', 'glutes', 'hamstrings', 'calves', 'traps']);
export function bodyIcon(primary = [], secondary = [], size = 40) {
  const back = primary.filter((m) => BACK_MUSCLES.has(m)).length > primary.length / 2;
  const c = back ? 150 : 50, list = back ? BACK(150) : FRONT(50);
  return `<svg class="bodyicon" viewBox="${c - 34} 0 68 196" width="${Math.round(size * 68 / 196 * 2.2)}" height="${size}" aria-hidden="true">
    <g fill="${SIL}">${sil(c)}</g><g>${layer(list, primary, secondary)}</g></svg>`;
}
