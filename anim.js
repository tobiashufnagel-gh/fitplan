'use strict';
/*
 * Animierte Figuren für die Übungen (Seitenansicht, eigene Zeichnung).
 * Die Figur bewegt sich flüssig zwischen den Posen hin und her (Gelenkpositionen werden interpoliert).
 * Pose: h = Kopf, s = Schulter, p = Hüfte, k/f = Knie/Fuß (1 = vorne, 2 = hinten), e/w = Ellbogen/Hand.
 */
const ANIM = {
  squatChair: { prop: 'chair', poses: [
    { h: [112, 38], s: [112, 56], p: [112, 95], k1: [114, 122], f1: [112, 150], e1: [128, 64], w1: [146, 64] },
    { h: [104, 62], s: [98, 77], p: [80, 108], k1: [114, 110], f1: [112, 150], e1: [116, 82], w1: [136, 80] },
  ] },
  squat: { poses: [
    { h: [112, 38], s: [112, 56], p: [112, 95], k1: [114, 122], f1: [112, 150], e1: [128, 64], w1: [146, 64] },
    { h: [104, 68], s: [98, 83], p: [80, 112], k1: [116, 112], f1: [112, 150], e1: [116, 88], w1: [138, 86] },
  ] },
  pushWall: { prop: 'wall', poses: [
    { h: [131, 47], s: [124, 61], p: [104, 100], k1: [94, 125], f1: [84, 150], e1: [146, 62], w1: [168, 62] },
    { h: [149, 51], s: [140, 64], p: [112, 102], k1: [98, 126], f1: [84, 150], e1: [150, 83], w1: [168, 62] },
  ] },
  pushKnee: { prop: 'mat', poses: [
    { h: [169, 100], s: [152, 109], p: [104, 130], k1: [78, 148], f1: [54, 136], e1: [152, 128], w1: [152, 148] },
    { h: [171, 128], s: [152, 135], p: [104, 140], k1: [78, 148], f1: [54, 136], e1: [134, 133], w1: [152, 148] },
  ] },
  bridge: { prop: 'mat', poses: [
    { h: [42, 140], s: [60, 145], p: [102, 146], k1: [126, 120], f1: [140, 150], e1: [82, 148], w1: [102, 149] },
    { h: [42, 140], s: [60, 144], p: [100, 114], k1: [128, 109], f1: [140, 150], e1: [82, 148], w1: [102, 149] },
  ] },
  row: { prop: 'weight', poses: [
    { h: [147, 66], s: [132, 77], p: [96, 96], k1: [106, 122], f1: [100, 150], e1: [132, 99], w1: [132, 121] },
    { h: [147, 66], s: [132, 77], p: [96, 96], k1: [106, 122], f1: [100, 150], e1: [110, 86], w1: [124, 103] },
  ] },
  lungeChair: { prop: 'chairFront', poses: [
    { h: [104, 38], s: [104, 56], p: [104, 95], k1: [124, 122], f1: [130, 150], k2: [90, 122], f2: [78, 150], e1: [124, 73], w1: [150, 88] },
    { h: [104, 62], s: [104, 80], p: [104, 118], k1: [132, 118], f1: [132, 150], k2: [92, 146], f2: [68, 150], e1: [124, 95], w1: [150, 96] },
  ] },
  lunge: { poses: [
    { h: [104, 38], s: [104, 56], p: [104, 95], k1: [124, 122], f1: [130, 150], k2: [90, 122], f2: [78, 150], e1: [112, 77], w1: [114, 98] },
    { h: [104, 62], s: [104, 80], p: [104, 118], k1: [132, 118], f1: [132, 150], k2: [92, 146], f2: [68, 150], e1: [112, 101], w1: [114, 121] },
  ] },
  plankKnee: { prop: 'mat', poses: [
    { h: [167, 116], s: [150, 124], p: [104, 130], k1: [76, 148], f1: [54, 138], e1: [150, 148], w1: [172, 148] },
    { h: [167, 115], s: [150, 123], p: [104, 128], k1: [76, 148], f1: [54, 138], e1: [150, 148], w1: [172, 148] },
  ] },
  plank: { prop: 'mat', poses: [
    { h: [167, 116], s: [150, 124], p: [104, 130], k1: [72, 138], f1: [40, 147], e1: [150, 148], w1: [172, 148] },
    { h: [167, 115], s: [150, 123], p: [104, 128], k1: [72, 137], f1: [40, 147], e1: [150, 148], w1: [172, 148] },
  ] },
  birddog: { prop: 'mat', poses: [
    { h: [147, 98], s: [130, 110], p: [80, 110], k1: [80, 148], f1: [52, 148], e1: [130, 129], w1: [130, 148] },
    { h: [147, 98], s: [130, 110], p: [80, 110], k1: [80, 148], f1: [52, 148], k2: [50, 108], f2: [20, 106], e1: [130, 129], w1: [130, 148], e2: [154, 104], w2: [178, 98] },
  ] },
  march: { poses: [
    { h: [110, 38], s: [110, 56], p: [110, 95], k1: [130, 98], f1: [128, 126], k2: [110, 122], f2: [110, 150], e1: [100, 75], w1: [94, 93], e2: [122, 71], w2: [134, 61] },
    { h: [110, 38], s: [110, 56], p: [110, 95], k1: [110, 122], f1: [110, 150], k2: [130, 98], f2: [128, 126], e1: [122, 71], w1: [134, 61], e2: [100, 75], w2: [94, 93] },
  ] },
  arms: { poses: [
    { h: [100, 38], s: [100, 56], p: [100, 95], k1: [94, 122], f1: [90, 150], k2: [106, 122], f2: [110, 150], e1: [84, 40], w1: [74, 22], e2: [116, 40], w2: [126, 22] },
    { h: [100, 38], s: [100, 56], p: [100, 95], k1: [94, 122], f1: [90, 150], k2: [106, 122], f2: [110, 150], e1: [80, 60], w1: [58, 62], e2: [120, 60], w2: [142, 62] },
  ] },
};

const PROPS = {
  chair: '<path d="M58 150V114M90 150V114M56 114H94M58 114V72" class="prop"/>',
  chairFront: '<path d="M150 150V112M176 150V112M146 112H180M176 112V84M150 92H176" class="prop"/>',
  wall: '<rect x="170" y="18" width="12" height="134" rx="2" class="wallr"/>',
  mat: '<rect x="14" y="148" width="172" height="6" rx="3" class="mat"/>',
};

// Zeichenreihenfolge: hintere Gliedmaßen, Rumpf, vordere Gliedmaßen, Kopf
const SEGS = [
  ['p', 'k2', 'leg far'], ['k2', 'f2', 'leg far'], ['s', 'e2', 'arm far'], ['e2', 'w2', 'arm far'],
  ['s', 'p', 'torso'], ['p', 'k1', 'leg'], ['k1', 'f1', 'leg'], ['s', 'e1', 'arm'], ['e1', 'w1', 'arm'],
];
const fullPose = p => ({ ...p, k2: p.k2 || p.k1, f2: p.f2 || p.f1, e2: p.e2 || p.e1, w2: p.w2 || p.w1 });

// Liefert das SVG einer Übungsanimation; size = 'big' | 'small'
function animSvg(key, size = 'big') {
  const a = ANIM[key];
  if (!a) return '';
  const p = fullPose(a.poses[0]);
  const lines = SEGS.map(([a1, b1, cls], i) => `<line data-i="${i}" class="${cls}" x1="${p[a1][0]}" y1="${p[a1][1]}" x2="${p[b1][0]}" y2="${p[b1][1]}"/>`).join('');
  const wt = a.prop === 'weight' ? `<rect class="wt" x="${p.w1[0] - 6}" y="${p.w1[1] - 3}" width="12" height="16" rx="3"/>` : '';
  return `<svg class="anim ${size}" data-anim="${key}" viewBox="0 0 200 160" aria-hidden="true">
    <line x1="10" y1="153" x2="190" y2="153" class="ground"/>${PROPS[a.prop] || ''}
    ${lines}${wt}<circle class="head" cx="${p.h[0]}" cy="${p.h[1]}" r="11"/></svg>`;
}

// Eine gemeinsame Animationsschleife für alle sichtbaren Figuren (weiches Hin und Her)
const CYCLE = 2600;
function animFrame(t) {
  const svgs = document.querySelectorAll('svg.anim[data-anim]');
  if (svgs.length) {
    const u = 0.5 - 0.5 * Math.cos((t % CYCLE) / CYCLE * 2 * Math.PI); // 0 → 1 → 0, sanft beschleunigt
    for (const svg of svgs) {
      if (svg.closest('.paused')) continue;
      const a = ANIM[svg.dataset.anim];
      if (!a || a.poses.length < 2) continue;
      const A = fullPose(a.poses[0]), B = fullPose(a.poses[1]);
      const P = k => [A[k][0] + (B[k][0] - A[k][0]) * u, A[k][1] + (B[k][1] - A[k][1]) * u];
      const lines = svg.querySelectorAll('line[data-i]');
      SEGS.forEach(([a1, b1], i) => {
        const l = lines[i], p1 = P(a1), p2 = P(b1);
        l.setAttribute('x1', p1[0].toFixed(1)); l.setAttribute('y1', p1[1].toFixed(1));
        l.setAttribute('x2', p2[0].toFixed(1)); l.setAttribute('y2', p2[1].toFixed(1));
      });
      const h = P('h'), head = svg.querySelector('.head');
      head.setAttribute('cx', h[0].toFixed(1)); head.setAttribute('cy', h[1].toFixed(1));
      const wt = svg.querySelector('.wt');
      if (wt) { const w = P('w1'); wt.setAttribute('x', (w[0] - 6).toFixed(1)); wt.setAttribute('y', (w[1] - 3).toFixed(1)); }
    }
  }
  requestAnimationFrame(animFrame);
}
requestAnimationFrame(animFrame);
