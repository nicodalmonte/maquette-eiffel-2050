// =====================================================================
//  ABRI DE RÉSILIENCE — NIVEAU -1 — SCÉNARIO 2050
//  Bâtiment Eiffel · CentraleSupélec
//
//  Un abri souterrain d'environ 1 000 personnes qui reste
//  opérationnel en cas de canicule extrême, de coupure d'électricité,
//  de crise climatique ou d'événement majeur.
//
//  Zones (repère local, x vers la droite, z vers la caméra) :
//   - Vivres & eau (fond gauche) : étagères, chambre froide, citernes.
//   - Communication & IA hors-ligne (fond centre) : écran d'information,
//     poste radio, mini-serveur d'IA locale.
//   - Énergie autonome (fond droite) : batteries, groupe électrogène,
//     arrivée solaire, ventilation filtrée, géocooling.
//   - Dortoir (devant gauche), infirmerie de crise (devant centre),
//     salle fraîche (devant droite).
//
//  Deux modes : VEILLE (normal) et ALERTE (réseau coupé, canicule).
// =====================================================================
import {
  box,
  concreteWallTexture,
  contactShadow,
  registerPickable,
  registerGroupPickable,
  addLabelAbove
} from './helpers.js';

// ---------------------------------------------------------------------
//  Utilitaires
// ---------------------------------------------------------------------
const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const FONT_T = '"Space Grotesk", "Segoe UI", sans-serif';
const FONT_M = '"IBM Plex Mono", Consolas, monospace';
const fmt = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}
function makeLive(w, h) {
  const canvas = makeCanvas(w, h);
  return { canvas, ctx: canvas.getContext('2d'), tex: canvasTex(canvas), w, h };
}
function stdMat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.5,
    metalness: o.metalness ?? 0.2,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 0,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity ?? 1
  });
}
function cyl(rt, rb, h, color, o = {}, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), stdMat(color, o));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function screenPlane(w, h, tex) {
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
}
function txt(ctx, s, x, y, size, color, weight = 600, font = FONT_M, align = 'left') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}
function signTexture(lines, bg, fg = '#ffffff', w = 256, h = 96) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    g.font = `700 ${i === 0 ? Math.floor(h * 0.3) : Math.floor(h * 0.22)}px ${FONT_T}`;
    g.fillText(ln, w / 2, (h / (lines.length + 1)) * (i + 1) + 2);
  });
  return canvasTex(c);
}
const SKIP_LABELS = new Set(['Dortoir A (12 couchages)', 'Chambre froide', 'Réserve d\'eau potable', 'Radio & communication', 'IA locale hors-ligne', 'Batteries & circuit prioritaire',
  'Arrivée solaire (toiture)', 'Groupe électrogène', 'Ventilation filtrée', 'Géocooling', 'Écran d\'information']);
const lbl = (g, text, y) => {
  if (SKIP_LABELS.has(text)) return;
  addLabelAbove(g, text, y);
  g.children[g.children.length - 1].scale.multiplyScalar(3.8);
};
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x9fd8ee, transparent: true, opacity: 0.15, roughness: 0.05, metalness: 0.1, depthWrite: false
});

// ---------------------------------------------------------------------
//  Textures statiques
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
//  Les crises auxquelles l'abri doit répondre, et ce qui se passe à
//  chaque fois. Le bouton en bas à gauche choisit le scénario.
// ---------------------------------------------------------------------
const SCENARIOS = [
  {
    id: 'veille', bouton: 'Veille', nom: 'Veille', bandeau: 'MODE VEILLE · AUCUNE ALERTE',
    css: '#15803d', beaconHex: 0xff5a1f, lumiere: 0xe0f2fe, dark: 0, beacon: 0, gen: false, vent: 0.15,
    porte: 'ouverte', eau: false, temp: 19.2,
    zones: { fraiche: 0, dortoir: 0, aule: 0, cantine: 0, amphi: 0, infirmerie: 0 },
    dehors: '24 °C · réseau électrique et internet normaux',
    reseau: 'Réseau mobile et internet disponibles',
    ia: 'IA locale du campus : veille',
    consignes: ['Exercice d\'évacuation : prochain en janvier', 'Inventaire des vivres : conforme',
                'Contrôle des batteries et des filtres : conforme', 'Aucune alerte en cours'],
    quoi: ['L\'abri est vide, entretenu et prêt', 'Les aules servent de salles de secours libres',
           'Les vivres et l\'eau tournent avec la cantine du campus']
  },
  {
    id: 'canicule', bouton: 'Canicule', nom: 'Canicule extrême', bandeau: 'ALERTE CANICULE · 46 °C DEHORS',
    css: '#c2410c', beaconHex: 0xffa028, lumiere: 0xffc98a, dark: 0.18, beacon: 0.45, gen: false, vent: 0.95,
    porte: 'ouverte', eau: true, temp: 23.6,
    // on se réfugie au frais : la salle fraîche déborde, les dortoirs restent vides
    zones: { fraiche: 1, dortoir: 0.3, aule: 1, cantine: 0.55, amphi: 0.2, infirmerie: 1 },
    dehors: '46 °C · réseau électrique disponible',
    reseau: 'Réseaux normaux, abri ouvert aux riverains',
    ia: 'IA locale : suivi des personnes fragiles',
    consignes: ['Rejoindre la salle fraîche si vous êtes fragile', 'Boire régulièrement, eau distribuée en continu',
                'Signaler tout malaise à l\'infirmerie', 'Rester au niveau -1 aux heures les plus chaudes'],
    quoi: ['La salle fraîche est saturée, le géocooling tourne au maximum', 'L\'eau est distribuée toutes les heures',
           'L\'infirmerie surveille les coups de chaleur', 'Les cours continuent dans les aules, plus fraîches que dehors']
  },
  {
    id: 'coupure', bouton: 'Coupure', nom: 'Coupure d\'électricité', bandeau: 'ALERTE · RÉSEAU ÉLECTRIQUE COUPÉ',
    css: '#b91c1c', beaconHex: 0xff5a1f, lumiere: 0xff7a4d, dark: 1, beacon: 1, gen: true, vent: 0.45,
    porte: 'ouverte', eau: false, temp: 21.4,
    // tout le monde dort sur place : les dortoirs et l'amphithéâtre se remplissent
    zones: { fraiche: 0.3, dortoir: 1, aule: 0.6, cantine: 0.85, amphi: 1, infirmerie: 1 },
    dehors: '31 °C · réseau électrique hors service',
    reseau: 'Réseau mobile saturé · internet coupé',
    ia: 'IA locale hors-ligne : consignes et cartes',
    consignes: ['Éclairage de secours uniquement, économisez les lampes', 'Ne pas ouvrir les chambres froides sans raison',
                'Le calcul du niveau -2 est arrêté, priorité aux soins', 'Autonomie annoncée : 72 h'],
    quoi: ['Les batteries prennent le relais, puis le groupe électrogène', 'Seul le circuit prioritaire reste alimenté',
           'Le centre de données du niveau -2 se met en veille', 'Les ascenseurs sont arrêtés, escaliers balisés']
  },
  {
    id: 'confinement', bouton: 'Confinement', nom: 'Tempête, inondation ou fumées', bandeau: 'ALERTE · CONFINEMENT, NE PAS SORTIR',
    css: '#0369a1', beaconHex: 0x38bdf8, lumiere: 0x8ec8ff, dark: 0.42, beacon: 0.7, gen: false, vent: 1,
    porte: 'fermee', eau: false, temp: 20.6,
    // personne ne sort : l'abri est plein et les portes sont verrouillées
    zones: { fraiche: 0.6, dortoir: 1, aule: 1, cantine: 1, amphi: 1, infirmerie: 1 },
    dehors: 'Air extérieur impropre · ne pas ouvrir',
    reseau: 'Réseaux instables, radio en secours',
    ia: 'IA locale : suivi de la qualité de l\'air',
    consignes: ['Personne ne sort, portes maintenues fermées', 'Ventilation filtrée en surpression',
                'Signaler toute gêne respiratoire', 'Attendre la levée de l\'alerte par la radio'],
    quoi: ['Les portes sont fermées et l\'abri est mis en surpression', 'L\'air entre uniquement par les filtres',
           'Les pompes de relevage tournent en cas d\'eau', 'Tout le monde reste au niveau -1, cours compris']
  }
];
const scenById = id => SCENARIOS.find(x => x.id === id) || SCENARIOS[0];

// Salles de continuité pédagogique : 2 rangées de 5 aules (côté couloir)
const CLASS_SUBJECTS = ['Mathématiques', 'Physique', 'Informatique', 'Langues', 'Mécanique', 'Chimie', 'Économie', 'Électronique', 'Énergie', 'Biologie'];
const CLASSES = [];
['back', 'front'].forEach((row, ri) => {
  for (let k = 0; k < 5; k++) {
    const x0 = 8.6 + 7.4 * k;
    CLASSES.push({
      id: 'a' + (ri * 5 + k + 1), name: 'Aule ' + (ri * 5 + k + 1), subject: CLASS_SUBJECTS[ri * 5 + k],
      x0, x1: x0 + 7.0, z0: row === 'back' ? -5.7 : 0.9, z1: row === 'back' ? -0.6 : 5.8,
      gx: x0 + 2.0, row, last: k === 4
    });
  }
});

function floorTexture() {
  const PPM = 50;                        // pixels par mètre
  const W = 54 * PPM, H = 36 * PPM;      // x : -8..46 ; z : -6..30
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const X = x => (x + 8) * PPM, Y = z => (z + 6) * PPM;
  g.fillStyle = '#6b7280'; g.fillRect(0, 0, W, H);
  const r = rng(3);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = `rgba(${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},${r() > 0.5 ? 255 : 0},0.025)`;
    g.fillRect(r() * W, r() * H, 3 + r() * 10, 3 + r() * 10);
  }
  g.strokeStyle = 'rgba(30,41,59,0.35)'; g.lineWidth = 2;
  for (let x = 0; x <= 54; x += 2) { g.beginPath(); g.moveTo(x * PPM, 0); g.lineTo(x * PPM, H); g.stroke(); }
  for (let z = 0; z <= 36; z += 2) { g.beginPath(); g.moveTo(0, z * PPM); g.lineTo(W, z * PPM); g.stroke(); }
  const zone = (x1, z1, x2, z2, col, label, lc) => {
    g.fillStyle = col; g.fillRect(X(x1), Y(z1), X(x2) - X(x1), Y(z2) - Y(z1));
    g.strokeStyle = lc; g.lineWidth = 3; g.strokeRect(X(x1), Y(z1), X(x2) - X(x1), Y(z2) - Y(z1));
    txt(g, label, (X(x1) + X(x2)) / 2, Y(z2) - 8, 15, lc, 700, FONT_T, 'center');
  };
  zone(-7.7, -5.7, -2.2, -0.6, 'rgba(34,179,120,0.16)', 'VIVRES & EAU', 'rgba(167,243,208,0.85)');
  zone(-1.9, -5.7, 3.3, -1.6, 'rgba(167,139,250,0.16)', 'COMMUNICATION & IA', 'rgba(221,214,254,0.85)');
  zone(3.6, -5.7, 7.9, -0.6, 'rgba(240,166,62,0.18)', 'ÉNERGIE AUTONOME', 'rgba(253,230,138,0.9)');
  zone(-7.7, 0.9, -2.3, 5.8, 'rgba(96,165,250,0.14)', 'DORTOIR A', 'rgba(191,219,254,0.85)');
  zone(-1.9, 0.9, 3.3, 5.8, 'rgba(239,68,68,0.14)', 'INFIRMERIE DE CRISE', 'rgba(254,202,202,0.9)');
  zone(3.6, 0.9, 7.9, 5.8, 'rgba(56,189,248,0.14)', 'SALLE FRAÎCHE', 'rgba(186,230,253,0.9)');
  CLASSES.forEach(cl => zone(cl.x0, cl.z0, cl.x1, cl.z1, 'rgba(250,204,21,0.12)', cl.name.toUpperCase(), 'rgba(253,230,138,0.9)'));
  zone(-7.7, 6.7, 14.6, 16.2, 'rgba(96,165,250,0.12)', 'DORTOIR PRINCIPAL', 'rgba(191,219,254,0.85)');
  zone(15.4, 6.7, 36.6, 16.2, 'rgba(96,165,250,0.12)', 'DORTOIR B', 'rgba(191,219,254,0.85)');
  zone(37.4, 6.7, 45.4, 16.2, 'rgba(45,212,191,0.13)', 'SANITAIRES & DOUCHES', 'rgba(153,246,228,0.85)');
  zone(-7.7, 17.2, 21.8, 29.4, 'rgba(34,179,120,0.13)', 'CANTINE', 'rgba(167,243,208,0.85)');
  zone(23.0, 17.2, 45.4, 29.4, 'rgba(167,139,250,0.12)', 'AMPHITHÉÂTRE DE CRISE', 'rgba(221,214,254,0.85)');
  // couloir : flèches photoluminescentes vers la sortie (à gauche)
  g.fillStyle = 'rgba(74,222,128,0.85)';
  for (let x = 45; x > -7; x -= 1.6) {
    g.beginPath();
    g.moveTo(X(x - 0.4), Y(0.1)); g.lineTo(X(x + 0.1), Y(-0.12)); g.lineTo(X(x + 0.1), Y(0.32)); g.closePath(); g.fill();
  }
  txt(g, 'SORTIE →', X(-6.3), Y(0.62), 14, 'rgba(74,222,128,0.9)', 700, FONT_T, 'center');
  return canvasTex(c);
}

function planTexture() {
  const c = makeCanvas(256, 340);
  const g = c.getContext('2d');
  g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 256, 340);
  g.fillStyle = '#16a34a'; g.fillRect(0, 0, 256, 44);
  g.fillStyle = '#fff'; g.font = `700 20px ${FONT_T}`; g.textAlign = 'center';
  g.fillText('PLAN D\'ÉVACUATION', 128, 29);
  g.strokeStyle = '#334155'; g.lineWidth = 3;
  g.strokeRect(24, 70, 208, 190);
  g.strokeRect(24, 70, 100, 90); g.strokeRect(124, 70, 108, 90);
  g.strokeRect(24, 160, 70, 100); g.strokeRect(94, 160, 80, 100); g.strokeRect(174, 160, 58, 100);
  g.strokeStyle = '#16a34a'; g.lineWidth = 5; g.setLineDash([10, 6]);
  g.beginPath(); g.moveTo(210, 160); g.lineTo(34, 160); g.lineTo(34, 150); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#dc2626'; g.beginPath(); g.arc(150, 120, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16a34a'; g.fillRect(8, 140, 18, 34);
  g.fillStyle = '#0f172a'; g.font = `600 13px ${FONT_M}`; g.textAlign = 'left';
  g.fillText('Vous êtes ici', 120, 288);
  g.fillText('Sortie / escalier', 120, 308);
  g.fillStyle = '#dc2626'; g.beginPath(); g.arc(104, 284, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#16a34a'; g.fillRect(98, 300, 12, 12);
  return canvasTex(c);
}

function crossSignTexture() {
  const c = makeCanvas(512, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#dc2626'; g.lineWidth = 8; g.strokeRect(4, 4, 504, 120);
  g.fillStyle = '#dc2626';
  g.fillRect(34, 44, 44, 14); g.fillRect(49, 29, 14, 44);
  g.fillRect(34, 76, 44, 14);
  g.fillRect(49, 61, 14, 44);
  g.font = `700 40px ${FONT_T}`; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.fillText('INFIRMERIE DE CRISE', 96, 66);
  return canvasTex(c);
}

// ---------------------------------------------------------------------
//  Écrans animés
// ---------------------------------------------------------------------
function frame(ctx, w, h, title, accent, status, statusColor) {
  ctx.fillStyle = '#0a1422'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 40);
  txt(ctx, title, 14, 27, 21, '#06101c', 700, FONT_T);
  txt(ctx, status, w - 14, 26, 16, '#06101c', 700, FONT_M, 'right');
  ctx.strokeStyle = 'rgba(120,170,220,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, w - 2, h - 2);
}

function drawInfo(ctx, w, h, s) {
  const sc = s.scen;
  const al = sc.id !== 'veille';
  ctx.fillStyle = '#080f1a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = sc.css; ctx.fillRect(0, 0, w, 74);
  txt(ctx, 'ABRI DE RÉSILIENCE · NIVEAU -1 · SECTEUR B', 24, 34, 26, '#ffffff', 700, FONT_T);
  txt(ctx, sc.bandeau, 24, 62, 20, '#ffffff', 600, FONT_M);
  txt(ctx, fmt(s.occupants) + ' / 1 000', w - 24, 48, 36, '#ffffff', 700, FONT_T, 'right');
  txt(ctx, 'dans ce secteur · 4 000 au total', w - 24, 68, 12, '#f1f5f9', 500, FONT_M, 'right');
  ctx.fillStyle = '#0f1d30'; ctx.fillRect(20, 92, 480, 140);
  txt(ctx, 'EXTÉRIEUR', 34, 118, 15, '#94a3b8', 700);
  txt(ctx, sc.dehors, 34, 152, 20, al ? '#fca5a5' : '#86efac', 700, FONT_T);
  txt(ctx, sc.reseau, 34, 182, 16, '#cbd5e1', 500);
  txt(ctx, sc.ia, 34, 208, 16, '#a78bfa', 600);
  ctx.fillStyle = '#0f1d30'; ctx.fillRect(520, 92, 484, 140);
  txt(ctx, 'CONSIGNES', 534, 118, 15, '#94a3b8', 700);
  sc.consignes.forEach((l, i) => txt(ctx, l, 534, 148 + i * 26, 16, al ? '#fde68a' : '#cbd5e1', 600));
  const metrics = [
    ['EAU', fmt(s.water) + ' %', s.water > 40 ? '#22d38a' : '#f0a63e'],
    ['VIVRES', fmt(s.foodDays) + ' j', '#22d38a'],
    ['BATTERIES', fmt(s.battery) + ' %', s.battery > 40 ? '#22d38a' : '#f0a63e'],
    ['AUTONOMIE', fmt(s.autonomy) + ' h', '#38bdf8'],
    ['T° INTÉRIEURE', fmt(s.tInt, 1) + ' °C', '#7dd3fc'],
    ['CO2', fmt(s.co2) + ' ppm', s.co2 < 1000 ? '#22d38a' : '#f87171']
  ];
  metrics.forEach((m, i) => {
    const x = 20 + (i % 3) * 330, y = 252 + Math.floor(i / 3) * 140;
    ctx.fillStyle = '#0f1d30'; ctx.fillRect(x, y, 316, 124);
    txt(ctx, m[0], x + 16, y + 30, 16, '#94a3b8', 700);
    txt(ctx, m[1], x + 16, y + 88, 44, m[2], 700, FONT_T);
  });
  txt(ctx, '4 secteurs identiques · 4 000 places · 72 h sans électricité ni internet', 20, h - 14, 15, '#94a3b8', 500);
}

// Plan des quatre secteurs du niveau -1
function drawSecteurs(ctx, w, h, s) {
  const sc = s.scen;
  ctx.fillStyle = '#0d1522'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, w, 56);
  txt(ctx, 'NIVEAU -1 · PLAN DES QUATRE SECTEURS', 18, 37, 24, '#f8fafc', 700, FONT_T);
  const names = ['A', 'B', 'C', 'D'];
  names.forEach((n, i) => {
    const x = 24 + (i % 2) * 300, y = 86 + Math.floor(i / 2) * 150;
    const here = n === 'B';
    ctx.fillStyle = here ? 'rgba(56,189,248,0.18)' : 'rgba(148,163,184,0.08)';
    ctx.fillRect(x, y, 276, 128);
    ctx.strokeStyle = here ? '#38bdf8' : '#475569'; ctx.lineWidth = here ? 4 : 2;
    ctx.strokeRect(x, y, 276, 128);
    txt(ctx, 'SECTEUR ' + n, x + 16, y + 38, 24, here ? '#e0f2fe' : '#94a3b8', 700, FONT_T);
    txt(ctx, '1 000 places', x + 16, y + 66, 16, '#cbd5e1', 600);
    const occ = here ? s.occupants : Math.round(s.occupants * [0.86, 1, 0.78, 0.92][i]);
    txt(ctx, fmt(occ) + ' présents', x + 16, y + 92, 18, sc.id === 'veille' ? '#86efac' : '#fde68a', 700);
    if (here) txt(ctx, 'VOUS ÊTES ICI', x + 16, y + 116, 14, '#38bdf8', 700);
  });
  txt(ctx, 'TOTAL : ' + fmt(Math.round(s.occupants * 3.56)) + ' / 4 000 personnes', 24, h - 46, 26, '#f8fafc', 700, FONT_T);
  txt(ctx, 'Capacité calée sur la population de CentraleSupélec', 24, h - 18, 15, '#94a3b8', 500);
}

// Ce qui se passe dans le scénario en cours
function drawScenario(ctx, w, h, s) {
  const sc = s.scen;
  ctx.fillStyle = '#0a1120'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = sc.css; ctx.fillRect(0, 0, w, 60);
  txt(ctx, sc.nom.toUpperCase(), 18, 39, 24, '#ffffff', 700, FONT_T);
  txt(ctx, 'CE QUI SE PASSE DANS L\'ABRI', 18, 94, 16, '#94a3b8', 700);
  sc.quoi.forEach((l, i) => {
    ctx.fillStyle = sc.css; ctx.fillRect(18, 112 + i * 42, 6, 26);
    const words = l.split(' ');
    let line = '', ly = 132 + i * 42;
    let out = [];
    words.forEach(wd => { if ((line + wd).length > 54) { out.push(line); line = ''; } line += wd + ' '; });
    out.push(line);
    out.forEach((ln, k) => txt(ctx, ln, 34, ly + k * 20, 17, '#e2e8f0', 600));
  });
  txt(ctx, 'Les autres scénarios sont dans le bouton en bas à gauche', 18, h - 16, 14, '#64748b', 500);
}

function drawEnergy(ctx, w, h, s) {
  const sc = s.scen;
  const al = s.alert;
  const cut = sc.id === 'coupure';
  frame(ctx, w, h, 'ÉNERGIE AUTONOME', '#f0a63e', cut ? 'ÎLOTAGE' : 'RÉSEAU', cut ? '#f87171' : '#22d38a');
  const rows = [
    ['Réseau', cut ? 'COUPÉ' : 'ACTIF', cut ? '#f87171' : '#22d38a'],
    ['Solaire toiture', fmt(s.solarKw, 1) + ' kW', '#facc15'],
    ['Batteries', fmt(s.battery) + ' %', s.battery > 40 ? '#22d38a' : '#f0a63e'],
    ['Groupe électrogène', sc.gen ? 'ACTIF' : 'VEILLE', sc.gen ? '#f0a63e' : '#94a3b8']
  ];
  rows.forEach((r, i) => {
    txt(ctx, r[0], 16, 74 + i * 30, 16, '#cbd5e1', 600);
    txt(ctx, r[1], w - 16, 74 + i * 30, 18, r[2], 700, FONT_T, 'right');
  });
  txt(ctx, 'CIRCUIT PRIORITAIRE', 16, 206, 14, '#94a3b8', 700);
  const loads = [
    ['Éclairage de secours', al ? 0.3 + 0.7 * sc.dark : 0.2],
    ['Ventilation filtrée', 0.3 + 1.3 * sc.vent],
    ['Infirmerie', al ? (sc.id === 'canicule' ? 1.2 : 0.8) : 0.1],
    ['Communication / IA', al ? 1.1 : 0.9],
    ['Chambre froide', 0.6]
  ];
  loads.forEach((l, i) => {
    txt(ctx, l[0], 16, 232 + i * 22, 13, '#e2e8f0', 500);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(200, 220 + i * 22, 200, 10);
    ctx.fillStyle = '#f0a63e'; ctx.fillRect(200, 220 + i * 22, 200 * clamp01(l[1] / 1.6), 10);
    txt(ctx, fmt(l[1], 1) + ' kW', w - 16, 232 + i * 22, 13, '#cbd5e1', 600, FONT_M, 'right');
  });
  txt(ctx, 'Autonomie estimée : ' + fmt(s.autonomy) + ' h', 16, h - 14, 15, '#38bdf8', 700);
}

function drawBoard(ctx, w, h, s, cl) {
  const al = s.alert;
  const n = cl.n || 0;
  ctx.fillStyle = al ? '#10231a' : '#0f172a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = al ? s.scen.css : '#475569'; ctx.fillRect(0, 0, w, 44);
  txt(ctx, cl.name.toUpperCase() + ' · ' + cl.subject.toUpperCase(), 14, 31, 22, '#ffffff', 700, FONT_T);
  const etat = !al ? 'DISPONIBLE'
    : s.scen.id === 'coupure' ? 'ÉCLAIRAGE DE SECOURS'
    : s.scen.id === 'canicule' ? 'COURS AU FRAIS'
    : 'COURS MAINTENU';
  txt(ctx, etat, w - 14, 30, 15, '#ffffff', 700, FONT_M, 'right');
  if (al) {
    const sous = s.scen.id === 'coupure' ? 'Sur batterie · tableau en basse consommation'
      : s.scen.id === 'canicule' ? 'Plus frais ici que dans les étages'
      : 'Personne ne sort · le cours continue';
    txt(ctx, sous, 16, 84, 19, '#bbf7d0', 700, FONT_T);
    const t = s.time;
    ctx.strokeStyle = '#86efac'; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 16; x < w - 16; x += 4) {
      const y = 160 + 34 * Math.sin((x + t * 40) / 30) * Math.sin(x / 90);
      if (x === 16) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    txt(ctx, 'Élèves présents : ' + n + ' / 12', 16, h - 54, 18, '#e2e8f0', 600);
    txt(ctx, 'Assistant IA local · ressources sans internet', 16, h - 24, 16, '#c4b5fd', 600);
  } else {
    txt(ctx, 'Salle de secours prête', 16, 100, 22, '#cbd5e1', 700, FONT_T);
    txt(ctx, 'Cours maintenus en cas d\'alerte', 16, 140, 16, '#94a3b8', 500);
    txt(ctx, 'Capacité : 12 élèves + 1 enseignant', 16, 172, 16, '#94a3b8', 500);
  }
}

function drawMedic(ctx, w, h, s) {
  ctx.fillStyle = '#04110c'; ctx.fillRect(0, 0, w, h);
  txt(ctx, 'MONITEUR · INFIRMERIE', 8, 20, 14, '#86efac', 700);
  ctx.strokeStyle = '#22d38a'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < w - 16; x++) {
    const ph = ((x + s.time * 90) % 90) / 90;
    let y = 0;
    if (ph > 0.35 && ph < 0.4) y = -26; else if (ph >= 0.4 && ph < 0.45) y = 16; else if (ph > 0.65 && ph < 0.78) y = -7 * Math.sin((ph - 0.65) / 0.13 * Math.PI);
    if (x === 0) ctx.moveTo(8, 70 + y); else ctx.lineTo(8 + x, 70 + y);
  }
  ctx.stroke();
  txt(ctx, 'FC ' + fmt(s.hr) + ' bpm', 8, h - 12, 16, '#f0a63e', 700);
  txt(ctx, 'SpO2 97 %', w - 8, h - 12, 16, '#38bdf8', 700, FONT_M, 'right');
}

function drawCold(ctx, w, h, s) {
  ctx.fillStyle = '#071826'; ctx.fillRect(0, 0, w, h);
  txt(ctx, 'CHAMBRE FROIDE', w / 2, 30, 18, '#7dd3fc', 700, FONT_T, 'center');
  txt(ctx, fmt(s.cold, 1) + ' °C', w / 2, 88, 44, '#e0f2fe', 700, FONT_T, 'center');
  txt(ctx, 'froid du sous-sol · conforme', w / 2, 116, 13, '#86efac', 600, FONT_M, 'center');
}

// ---------------------------------------------------------------------
//  Personnages
// ---------------------------------------------------------------------
// ---------------------------------------------------------------------
//  Fusion de géométries (meubles répétés et foule : un seul mesh)
// ---------------------------------------------------------------------
function mergeParts(parts) {
  const gs = parts.map(p => { const g = p.geo.clone(); g.applyMatrix4(p.m); return g; });
  let nv = 0, ni = 0;
  gs.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; });
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3);
  const idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  gs.forEach((g, k) => {
    const n = g.attributes.position.count, c = parts[k].c;
    pos.set(g.attributes.position.array, vo * 3);
    nor.set(g.attributes.normal.array, vo * 3);
    for (let i = 0; i < n; i++) { col[(vo + i) * 3] = c.r; col[(vo + i) * 3 + 1] = c.g; col[(vo + i) * 3 + 2] = c.b; }
    const ia = g.index.array;
    for (let i = 0; i < ia.length; i++) idx[io + i] = ia[i] + vo;
    vo += n; io += ia.length; g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}
const _boxG = {};
const boxG = (w, h, d) => _boxG[w + '_' + h + '_' + d] || (_boxG[w + '_' + h + '_' + d] = new THREE.BoxGeometry(w, h, d));
const _sphG = {};
const sphG = (r, ws, hs, ps, pl) => { const k = [r, ws, hs, ps, pl].join('_'); return _sphG[k] || (_sphG[k] = new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ps, pl)); };
const _tmpV = new THREE.Vector3(), _tmpQ = new THREE.Quaternion(), _tmpE = new THREE.Euler(), _one = new THREE.Vector3(1, 1, 1);
function bpush(b, geo, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(_tmpV.set(x, y, z), _tmpQ.setFromEuler(_tmpE.set(rx, ry, rz)), _one);
  b.push({ geo, m, c: new THREE.Color(color) });
}
const bbox = (b, w, h, d, color, x, y, z, rx, ry, rz) => bpush(b, boxG(w, h, d), color, x, y, z, rx, ry, rz);
function bflush(b, parent, pickId) {
  if (!b.length) return null;
  const mesh = new THREE.Mesh(mergeParts(b), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.15 }));
  mesh.receiveShadow = true;
  parent.add(mesh);
  if (pickId) registerPickable(mesh, pickId);
  return mesh;
}

// Personnage « foule » : un seul mesh, trois poses (debout, assis) fusionnées
const crowdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0 });
const _crowdGeo = {};
function crowdGeo(pose, o) {
  const key = [pose, o.shirt, o.pants, o.skin, o.hair, o.longHair ? 1 : 0, o.arm ?? 0].join('|');
  if (_crowdGeo[key]) return _crowdGeo[key];
  const P = [];
  const add = (w, h, d, col, x, y, z, rx) => bbox(P, w, h, d, col, x, y, z, rx);
  const sph = (r, ps, pl, col, x, y, z) => bpush(P, sphG(r, 8, 6, ps, pl), col, x, y, z);
  const dy = pose === 'sit' ? -0.3 : 0;
  add(0.36, 0.56, 0.2, o.shirt, 0, 1.10 + dy, 0);
  sph(0.13, 0, Math.PI, o.skin, 0, 1.54 + dy, 0);
  sph(0.138, 0, Math.PI * 0.55, o.hair, 0, 1.56 + dy, -0.01);
  if (o.longHair) add(0.26, 0.26, 0.1, o.hair, 0, 1.46 + dy, -0.1);
  if (pose === 'stand') {
    [-1, 1].forEach(sx => {
      add(0.1, 0.5, 0.11, o.shirt, sx * 0.24, 1.10, 0);
      add(0.08, 0.08, 0.08, o.skin, sx * 0.24, 0.84, 0);
      add(0.14, 0.82, 0.15, o.pants, sx * 0.09, 0.41, 0);
      add(0.15, 0.07, 0.25, 0x1f2937, sx * 0.09, 0.035, 0.04);
    });
  } else {
    const th = o.arm ?? -1.0, cs = Math.cos(th), sn = Math.sin(th);
    [-1, 1].forEach(sx => {
      add(0.1, 0.5, 0.11, o.shirt, sx * 0.24, 1.02 - 0.22 * cs, -0.22 * sn, th);
      add(0.08, 0.08, 0.08, o.skin, sx * 0.24, 1.02 - 0.48 * cs, -0.48 * sn);
      add(0.14, 0.41, 0.15, o.pants, sx * 0.09, 0.52, 0.205, -Math.PI / 2);
      add(0.13, 0.41, 0.14, o.pants, sx * 0.09, 0.315, 0.41);
      add(0.15, 0.07, 0.25, 0x1f2937, sx * 0.09, 0.115, 0.45);
    });
  }
  const g = mergeParts(P);
  _crowdGeo[key] = g;
  return g;
}

function drawAmphi(ctx, w, h, s) {
  const al = s.alert;
  const sc = s.scen;
  ctx.fillStyle = '#0a1422'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = al ? sc.css : '#334155'; ctx.fillRect(0, 0, w, 56);
  txt(ctx, 'AMPHITHÉÂTRE DE CRISE · POINT DE SITUATION', 20, 38, 28, '#ffffff', 700, FONT_T);
  txt(ctx, al ? 'EN DIRECT' : 'VEILLE', w - 20, 38, 22, '#ffffff', 700, FONT_M, 'right');
  const lines = al
    ? [sc.nom, sc.dehors, sc.consignes[0], 'Cours maintenus dans les aules 1 à 10', 'Prochain point de situation dans 30 min']
    : ['Amphithéâtre disponible : 240 places', 'Utilisé pour les exercices d\'évacuation', 'Diffusion des consignes à toute l\'école', 'Aucune alerte en cours'];
  lines.forEach((l, i) => txt(ctx, l, 28, 108 + i * 42, 24, al ? '#fde68a' : '#cbd5e1', 600));
  txt(ctx, 'Secteur B : ' + fmt(s.occupants) + ' / 1 000 · abri complet : 4 000', 28, h - 22, 22, '#86efac', 700);
}

const geoCache = {};
function bgeo(w, h, d) {
  const k = w + '_' + h + '_' + d;
  return geoCache[k] || (geoCache[k] = new THREE.BoxGeometry(w, h, d));
}
const matCache = {};
function mat(color, rough = 0.75) {
  const k = color + '_' + rough;
  return matCache[k] || (matCache[k] = stdMat(color, { roughness: rough, metalness: 0 }));
}
const SKINS = [0xf1c27d, 0xe2b48c, 0xc68642, 0x8d5524, 0xffdbac];
const HAIRS = [0x27272a, 0x6b4a2b, 0xb8b8b8, 0x8b5a2b, 0xd4a017, 0x111111];
function part(parent, geo, m, x, y, z) {
  const me = new THREE.Mesh(geo, m);
  me.position.set(x, y, z); me.castShadow = true;
  parent.add(me);
  return me;
}

function makeFolk(o) {
  const g = new THREE.Group();
  const upper = new THREE.Group();
  upper.position.y = 0.82;
  g.add(upper);
  part(upper, bgeo(0.36, 0.56, 0.2), mat(o.shirt), 0, 0.28, 0);
  if (o.vest) {
    part(upper, bgeo(0.385, 0.46, 0.225), mat(o.vest, 0.6), 0, 0.27, 0);
    part(upper, bgeo(0.39, 0.035, 0.23), mat(0xe5e7eb, 0.3), 0, 0.2, 0);
    part(upper, bgeo(0.39, 0.035, 0.23), mat(0xe5e7eb, 0.3), 0, 0.34, 0);
  }
  if (o.cross) {
    part(upper, bgeo(0.1, 0.03, 0.01), mat(0xdc2626), 0.08, 0.4, 0.108);
    part(upper, bgeo(0.03, 0.1, 0.01), mat(0xdc2626), 0.08, 0.4, 0.108);
  }
  const head = new THREE.Group();
  head.position.y = 0.72;
  upper.add(head);
  const hm = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mat(o.skin ?? SKINS[0], 0.65));
  hm.castShadow = true; head.add(hm);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(o.hair ?? HAIRS[0], 0.85));
  hair.position.set(0, 0.02, -0.01); head.add(hair);
  if (o.longHair) part(head, bgeo(0.26, 0.26, 0.1), mat(o.hair ?? HAIRS[0], 0.85), 0, -0.08, -0.1);
  if (o.helmet) {
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(o.helmet, 0.4));
    hat.position.set(0, 0.025, 0); hat.castShadow = true; head.add(hat);
  }
  const mkArm = sx => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.24, 0.5, 0);
    part(piv, bgeo(0.1, 0.5, 0.11), mat(o.sleeve ?? o.shirt), 0, -0.22, 0);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(o.skin ?? SKINS[0], 0.65));
    hand.position.y = -0.48; piv.add(hand);
    upper.add(piv);
    return piv;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  const mkLeg = sx => {
    const hip = new THREE.Group();
    hip.position.set(sx * 0.09, 0.82, 0);
    part(hip, bgeo(0.14, 0.41, 0.15), mat(o.pants, 0.8), 0, -0.205, 0);
    const knee = new THREE.Group();
    knee.position.y = -0.41;
    part(knee, bgeo(0.13, 0.41, 0.14), mat(o.pants, 0.8), 0, -0.205, 0);
    part(knee, bgeo(0.15, 0.07, 0.25), mat(0x1f2937), 0, -0.4, 0.04);
    hip.add(knee);
    g.add(hip);
    return { hip, knee };
  };
  const legL = mkLeg(-1), legR = mkLeg(1);
  return {
    group: g, upper, head, armL, armR, legL, legR, o,
    sit: 0, sitT: 0, lie: 0, lieT: 0, walk: 0,
    x: 0, z: 0, face: 0, path: null, pi: 0, speed: 0.9, bed: null, alive: true, ph: Math.random() * 10
  };
}

// ---------------------------------------------------------------------
//  Salle
// ---------------------------------------------------------------------
export const sousSolRoom = {
  id: 'sous_sol',
  position: { x: -15.3, y: 0, z: -17.75 },
  hotspotPos: { x: -15.3, y: 14.6, z: -17.75 },
  kicker: "Bâtiment Eiffel · Niveau -1 (Résilience) · Secteur B · Scénario 2050",
  title: "Abri de résilience — secteur B sur 4 · 4 000 places au total",
  legend: [
    { color: "#22b378", label: "Vivres & eau" },
    { color: "#ef4444", label: "Santé & premiers secours" },
    { color: "#f0a63e", label: "Énergie autonome" },
    { color: "#38bdf8", label: "Air, climat & salle fraîche" },
    { color: "#a78bfa", label: "Communication & IA hors-ligne" },
    { color: "#facc15", label: "Aules & amphithéâtre" }
  ],
  camPos: { x: -15.3 + 19 + 33, y: 42.0, z: -17.75 + 12 + 47 },
  lookAt: { x: -15.3 + 19, y: 0.0, z: -17.75 + 11 },

  content: {
    "abri-vivres": { tag: "VIVRES & EAU", accent: "#22b378", title: "Stockage de vivres", desc: "Étagères de denrées à longue conservation, conditionnées et étiquetées avec leur date limite, pour environ 1 000 personnes pendant plusieurs jours.", items: ["Environ 14 jours d'autonomie alimentaire", "Rotation des stocks par la cantine du campus", "Rations adaptées (régimes, allergies)"] },
    "abri-froid": { tag: "VIVRES & EAU", accent: "#22b378", title: "Chambre froide", desc: "Conserve les denrées fraîches et les médicaments sensibles. Elle profite du froid naturel du sous-sol et d'un circuit électrique prioritaire.", items: ["Température affichée en continu", "Peu de consommation grâce à l'inertie du sol", "Alimentée même en mode îlotage"] },
    "abri-eau": { tag: "VIVRES & EAU", accent: "#38bdf8", title: "Réserve d'eau potable", desc: "Deux citernes avec filtres, remplies par le réseau en veille et par la récupération d'eau de pluie du toit.", items: ["Plusieurs milliers de litres", "Filtration sans électricité (gravité)", "Niveau suivi sur l'écran d'information"] },
    "abri-infirmerie": { tag: "SANTÉ & SECOURS", accent: "#ef4444", title: "Infirmerie de crise", desc: "Six lits médicalisés, un moniteur, une armoire de médicaments, un défibrillateur et un poste de tri pour les cas urgents.", items: ["Lit d'isolement vitré", "Défibrillateur et trousse de secours", "Personnel soignant formé au tri"] },
    "abri-lits": { tag: "ACCUEIL", accent: "#60a5fa", title: "Dortoirs (lits superposés)", desc: "Trois dortoirs : le dortoir A (12 couchages), le dortoir principal (84) et le dortoir B (78), soit 174 lits superposés avec literie lavable, auxquels s'ajoutent des couchages pliables en réserve.", items: ["Couchages pliables pour atteindre 1 000 places", "Éclairage doux en cas de coupure", "Lampes de poche rechargeables à chaque lit"] },
    "abri-fraiche": { tag: "CANICULE", accent: "#38bdf8", title: "Salle fraîche", desc: "Espace maintenu à environ 20 °C pour accueillir les personnes fragiles lors des canicules, avec bancs, eau fraîche et brumisation.", items: ["Refroidi par le géocooling du sous-sol", "Fontaine à eau et brumisateur", "Ouvert au public lors des vagues de chaleur"] },
    "abri-energie": { tag: "ÉNERGIE AUTONOME", accent: "#f0a63e", title: "Batteries et circuit prioritaire", desc: "Baies de batteries qui prennent le relais dès la coupure du réseau et n'alimentent que les fonctions vitales.", items: ["Éclairage, ventilation, soins, communication, froid", "Charge en veille par le réseau et le solaire", "Autonomie estimée affichée en direct"] },
    "abri-groupe": { tag: "ÉNERGIE AUTONOME", accent: "#f0a63e", title: "Groupe électrogène de secours", desc: "Relais des batteries lors d'une coupure longue, avec échappement vers l'extérieur et réserve de carburant.", items: ["Démarrage automatique en mode alerte", "Évacuation des gaz par la gaine verticale", "Utilisé en dernier recours"] },
    "abri-solaire": { tag: "ÉNERGIE AUTONOME", accent: "#facc15", title: "Arrivée solaire de la toiture", desc: "Conduit de câbles qui amène l'énergie des panneaux solaires du bâtiment jusqu'aux batteries, même quand le réseau est coupé.", items: ["Production réinjectée dans les batteries", "Plus de soleil en canicule", "Redondance avec le groupe électrogène"] },
    "abri-ventilation": { tag: "AIR & CLIMAT", accent: "#38bdf8", title: "Ventilation filtrée et géocooling", desc: "Centrale de traitement d'air avec filtres anti-particules, refroidie par la nappe du sous-sol : l'air reste sain et frais même en cas de fumées ou de 46 °C dehors.", items: ["Filtres à particules et charbon actif", "Géocooling : eau du sous-sol à environ 14 °C", "Débit augmenté quand l'abri est plein"] },
    "abri-comm": { tag: "COMMUNICATION", accent: "#a78bfa", title: "Poste radio et information", desc: "Radio d'urgence, écran d'information et plan d'évacuation, pour garder le lien quand le réseau mobile est saturé.", items: ["Radio longue portée", "Écran d'information en temps réel", "Plan d'évacuation affiché"] },
    "abri-ia": { tag: "COMMUNICATION", accent: "#a78bfa", title: "IA locale hors-ligne", desc: "Mini-serveur du cluster du laboratoire, capable de répondre aux questions pratiques (consignes, premiers secours, cartes) sans internet.", items: ["Fonctionne sans connexion externe", "Consignes de premiers secours", "Souveraineté : aucune donnée envoyée à l'extérieur"] },
    "abri-ecran": { tag: "INFORMATION", accent: "#22b378", title: "Écran d'information", desc: "Affiche le mode (veille ou alerte), le nombre de personnes, les conditions extérieures et les réserves d'eau, de vivres et d'énergie.", items: ["Bascule automatique veille / alerte", "Consignes claires pour les occupants", "Autonomie estimée à 72 h"] },
    "abri-secteurs": { tag: "CAPACITÉ", accent: "#38bdf8", title: "Quatre secteurs, 4 000 places", desc: "Le niveau -1 est découpé en quatre secteurs identiques de 1 000 places. Vous visitez le secteur B. Ensemble ils couvrent les 4 000 personnes que compte CentraleSupélec sur le campus.", items: ["1 000 places par secteur, 4 000 au total", "Chaque secteur a ses vivres, son eau et son infirmerie", "Un secteur peut être fermé sans arrêter les autres"] },
    "abri-scenarios": { tag: "SCÉNARIOS", accent: "#f0a63e", title: "Les trois crises prévues", desc: "L'abri ne sert pas qu'à un seul type d'urgence, et chaque crise ne déclenche pas les mêmes choses. Le bouton en bas à gauche permet de les comparer : la lumière, les machines, les portes et surtout la répartition des gens changent à chaque fois.", items: ["Canicule : salle fraîche pleine, dortoirs vides, eau distribuée en continu", "Coupure : salle dans le noir, groupe électrogène, tout le monde dort sur place", "Confinement : portes fermées, ventilation en surpression, abri complet"] },
    "abri-securite": { tag: "ÉQUIPE", accent: "#f0a63e", title: "Équipe de l'abri", desc: "Responsable de sécurité, soignants, opérateur radio et technicien d'énergie accueillent et organisent les occupants.", items: ["Accueil à la porte et comptage", "Ronde dans les zones techniques", "Distribution de vivres et d'eau"] },
    "abri-aules": { tag: "CONTINUITÉ PÉDAGOGIQUE", accent: "#facc15", title: "Aules de continuité pédagogique", desc: "Dix salles de classe de secours (12 élèves et un enseignant chacune) et un amphithéâtre pour continuer à enseigner pendant une crise : tableau numérique, assistant IA local et ressources disponibles sans internet.", items: ["Mathématiques, physique, informatique, langues, chimie et plus", "Cours hors-ligne grâce à l'IA locale du laboratoire", "Capacité : 120 élèves en aule et 240 places à l'amphithéâtre"] },
    "abri-cantine": { tag: "VIVRES & EAU", accent: "#22b378", title: "Cantine de crise", desc: "Douze grandes tables de dix places (120 convives) et un comptoir de distribution de repas chauds préparés à partir des stocks de l'abri, servis en plusieurs rotations.", items: ["120 places assises, service en plusieurs rotations", "Repas adaptés aux régimes et allergies", "Alimentée par le circuit électrique prioritaire"] },
    "abri-sanitaires": { tag: "ACCUEIL", accent: "#2dd4bf", title: "Sanitaires et douches", desc: "Cabines de toilettes, lavabos et douches alimentés par les citernes, pour garder des conditions d'hygiène correctes pendant plusieurs jours. Les sanitaires de l'abri sont complétés par des toilettes sèches en réserve.", items: ["6 toilettes, 5 douches, 6 lavabos (renforcés par des modules mobiles)", "Eau stockée dans les citernes de l'abri", "Évacuation par gravité sans pompe électrique"] },
    "abri-amphi": { tag: "CONTINUITÉ PÉDAGOGIQUE", accent: "#a78bfa", title: "Amphithéâtre de crise", desc: "Un amphithéâtre de 240 places pour les points de situation, les cours en grand groupe et les annonces à toute l'école ; un grand écran affiche les consignes en direct.", items: ["240 places en deux blocs", "Écran de diffusion des consignes", "Utilisé aussi pour les exercices d'évacuation"] },
    "abri-occupants": { tag: "OCCUPANTS", accent: "#60a5fa", title: "Occupants de l'abri", desc: "Ce secteur accueille 1 000 personnes. Avec les quatre secteurs du niveau -1, l'abri couvre les 4 000 personnes du campus : étudiants, enseignants, personnel et riverains fragiles.", items: ["Arrivée progressive par l'escalier", "Priorité aux plus fragiles", "Répartis entre dortoirs, infirmerie, salle fraîche, aules, amphithéâtre et cantine"] }
  },

  build(parent) {
    const T = THREE;
    const S = {
      time: 0, last: performance.now(), mode: 'auto', alert: false, a: 0, aTime: 0,
      scen: SCENARIOS[0], scenPrev: SCENARIOS[0],
      occupants: 4, water: 98, foodDays: 14, battery: 100, autonomy: 72, tInt: 19, co2: 520,
      solarKw: 6.2, hr: 74, cold: 3.8
    };

    // =====================================================================
    //  STRUCTURE
    // =====================================================================
    const floor = new T.Mesh(new T.PlaneGeometry(54, 36), new T.MeshStandardMaterial({ map: floorTexture(), roughness: 0.82 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(19, 0.01, 12); floor.receiveShadow = true;
    parent.add(floor);

    const wallTex = concreteWallTexture('ABRI DE RÉSILIENCE · NIVEAU -1');
    wallTex.wrapS = T.RepeatWrapping; wallTex.repeat.set(3.4, 1);
    const wallBack = box(54, 4.0, 0.2, 0x94a3b8, { map: wallTex, roughness: 0.85 });
    wallBack.position.set(19, 2.0, -6.0);
    const wallLeft = box(0.2, 4.0, 36, 0x94a3b8, { roughness: 0.85 });
    wallLeft.position.set(-8.0, 2.0, 12);
    parent.add(wallBack, wallLeft);
    // piliers béton
    [[-2.05, -0.6], [3.45, -0.6], [8.2, -0.6], [15.8, -0.6], [23.2, -0.6], [30.6, -0.6], [38.0, -0.6], [45.4, -0.6]].forEach(p => {
      const pil = box(0.5, 4.0, 0.5, 0x8d97a5, { roughness: 0.9 });
      pil.position.set(p[0], 2.0, p[1]);
      parent.add(pil);
    });

    // porte blindée d'accès (mur de gauche) + panneau SORTIE
    const door = new T.Group();
    door.position.set(-7.85, 0, 0.1);
    const dFrame = box(0.3, 2.4, 1.5, 0x374151, { metalness: 0.5 });
    dFrame.position.set(0, 1.2, 0);
    const dLeaf = box(0.12, 2.2, 1.1, 0x64748b, { metalness: 0.6, roughness: 0.4 });
    dLeaf.position.set(0.12, 1.1, -0.35); dLeaf.rotation.y = 0.9;
    const dWheel = new T.Mesh(new T.TorusGeometry(0.12, 0.02, 6, 16), stdMat(0x9ca3af, { metalness: 0.8 }));
    dWheel.position.set(0.3, 1.15, -0.1);
    door.add(dFrame, dLeaf, dWheel);
    parent.add(door);
    // barre de verrouillage, visible seulement quand l'abri est confiné
    const dBarre = box(0.16, 0.14, 1.5, 0xdc2626, { metalness: 0.5 });
    dBarre.position.set(0.22, 1.5, 0);
    dBarre.visible = false;
    door.add(dBarre);
    const dVerrou = new T.Mesh(new T.PlaneGeometry(1.2, 0.42),
      new T.MeshBasicMaterial({ map: signTexture(['PORTES VERROUILLÉES', 'ne pas sortir'], '#b91c1c', '#ffffff', 384, 128), toneMapped: false }));
    dVerrou.rotation.y = Math.PI / 2;
    dVerrou.position.set(-7.7, 2.2, 0.1);
    dVerrou.visible = false;
    parent.add(dVerrou);
    registerGroupPickable(door, 'abri-securite');
    const exitMat = new T.MeshBasicMaterial({ map: signTexture(['SORTIE', 'Escalier d\'accès'], '#16a34a', '#ffffff', 256, 96), toneMapped: false });
    const exitSign = new T.Mesh(new T.PlaneGeometry(0.9, 0.34), exitMat);
    exitSign.rotation.y = Math.PI / 2;
    exitSign.position.set(-7.72, 2.7, 0.1);
    parent.add(exitSign);

    // =====================================================================
    //  POINT DE DISTRIBUTION D'EAU (canicule uniquement)
    // =====================================================================
    const pointEau = new T.Group();
    pointEau.position.set(11.0, 0, 0.15);
    parent.add(pointEau);
    const eauBatch = [];
    bbox(eauBatch, 2.4, 0.14, 1.1, 0x8a6a4a, 0, 0.07, 0);
    for (let i = 0; i < 12; i++) {
      const cx2 = -0.85 + (i % 4) * 0.57, cy2 = 0.24 + Math.floor(i / 4) * 0.3, cz2 = (i % 2) * 0.45 - 0.22;
      bbox(eauBatch, 0.52, 0.28, 0.4, [0x38bdf8, 0x0ea5e9, 0x7dd3fc][i % 3], cx2, cy2, cz2);
    }
    bbox(eauBatch, 1.8, 0.05, 0.8, 0xe8dcc4, 2.3, 0.78, 0);
    [-0.8, 0.8].forEach(dx => bbox(eauBatch, 0.06, 0.74, 0.7, 0x64748b, 2.3 + dx, 0.39, 0));
    for (let i = 0; i < 8; i++) bbox(eauBatch, 0.09, 0.22, 0.09, 0xbfe8ff, 1.6 + (i % 4) * 0.36, 0.91, (i < 4 ? -0.18 : 0.18));
    bflush(eauBatch, pointEau, 'abri-eau', { roughness: 0.7, metalness: 0.1 });
    const eauSign = new T.Mesh(new T.PlaneGeometry(2.2, 0.62),
      new T.MeshBasicMaterial({ map: signTexture(['DISTRIBUTION D\'EAU', 'servez-vous, buvez souvent'], '#0369a1', '#ffffff', 448, 128), toneMapped: false }));
    eauSign.position.set(0.6, 2.0, -0.6);
    pointEau.add(eauSign);
    const eauLbl2 = new T.Group(); eauLbl2.position.set(11.6, 0, 0.15); parent.add(eauLbl2);
    lbl(eauLbl2, 'Distribution d\'eau (canicule)', 2.5);
    pointEau.visible = false;

    // =====================================================================
    //  ÉCLAIRAGE (veille / secours)
    // =====================================================================
    const mainLights = [[0, 4.5, 0], [26, 4.5, -1], [8, 4.5, 12], [34, 4.5, 12], [10, 4.5, 24], [34, 4.5, 24]].map(q => {
      const l = new T.PointLight(0xe0f2fe, 0.85, 40);
      l.position.set(q[0], q[1], q[2]);
      parent.add(l);
      return l;
    });
    const beacons = [];
    [[-5.5, 3.5, 0.5], [30, 3.5, 3.0], [12, 3.5, 12], [30, 3.5, 24]].forEach(p => {
      const l = new T.PointLight(0xff5a1f, 0, 30);
      l.position.set(p[0], p[1], p[2]);
      parent.add(l);
      const bulb = new T.Mesh(new T.SphereGeometry(0.1, 10, 10), new T.MeshBasicMaterial({ color: 0xff5a1f, toneMapped: false }));
      bulb.position.copy(l.position);
      parent.add(bulb);
      beacons.push({ l, bulb });
    });
    // réglettes lumineuses suspendues (éteintes en alerte)
    const stripMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1 });
    (() => { const a = []; for (let x = -4; x <= 44; x += 6) [-3, 3, 9, 13, 19, 25].forEach(z => a.push([x, 3.7, z])); return a; })().forEach(p => {
      const st = new T.Mesh(new T.BoxGeometry(2.2, 0.06, 0.25), stripMat);
      st.position.set(p[0], p[1], p[2]);
      parent.add(st);
      [-0.9, 0.9].forEach(dx => {
        const cable = cyl(0.008, 0.008, 0.3, 0x9ca3af, {}, 6);
        cable.position.set(p[0] + dx, p[1] + 0.18, p[2]);
        parent.add(cable);
      });
    });

    // =====================================================================
    //  VIVRES & EAU
    // =====================================================================
    const vivres = new T.Group();
    parent.add(vivres);
    const r1 = rng(21);
    [-6.7, -5.0, -3.3].forEach(x => {
      const unit = new T.Group();
      unit.position.set(x, 0, -5.55);
      [[-0.78, -0.28], [0.78, -0.28], [-0.78, 0.28], [0.78, 0.28]].forEach(p => {
        const post = box(0.05, 2.2, 0.05, 0x475569, { metalness: 0.6 });
        post.position.set(p[0], 1.1, p[1]); unit.add(post);
      });
      [0.15, 0.78, 1.41, 2.04].forEach((y, si) => {
        const sh = box(1.6, 0.04, 0.6, 0x94a3b8, { metalness: 0.5 });
        sh.position.set(0, y, 0); unit.add(sh);
        for (let i = 0; i < 5; i++) {
          const t = r1();
          let it;
          if (t < 0.3) { it = cyl(0.085, 0.085, 0.16, [0xdc2626, 0xf59e0b, 0x16a34a][Math.floor(r1() * 3)], { metalness: 0.5 }, 10); it.position.set(-0.62 + i * 0.31, y + 0.1, -0.1 + r1() * 0.2); }
          else if (t < 0.55) { it = box(0.28, 0.2, 0.3, 0xb08968, { roughness: 0.9 }); it.position.set(-0.62 + i * 0.31, y + 0.12, 0); }
          else if (t < 0.8) { it = box(0.3, 0.2, 0.22, 0x3b82f6, { roughness: 0.4 }); it.position.set(-0.62 + i * 0.31, y + 0.12, 0); }
          else { it = box(0.3, 0.22, 0.2, 0xe5d9b6, { roughness: 0.95 }); it.position.set(-0.62 + i * 0.31, y + 0.13, 0); }
          unit.add(it);
        }
      });
      vivres.add(unit);
    });
    registerGroupPickable(vivres, 'abri-vivres');
    const vivLbl = new T.Group(); vivLbl.position.set(-5.0, 0, -5.55); parent.add(vivLbl);
    lbl(vivLbl, 'Stockage de vivres', 2.7);

    // chambre froide
    const froid = new T.Group();
    froid.position.set(-6.85, 0, -3.1);
    const fBody = box(2.0, 2.3, 1.9, 0xe2e8f0, { roughness: 0.5 }); fBody.position.y = 1.15;
    const fDoor = box(0.06, 1.9, 0.9, 0x94a3b8, { metalness: 0.5 }); fDoor.position.set(1.03, 1.0, 0.1);
    const fHandle = box(0.06, 0.4, 0.05, 0x1f2937); fHandle.position.set(1.08, 1.0, 0.45);
    const liveCold = makeLive(256, 128);
    const fScr = screenPlane(0.6, 0.3, liveCold.tex); fScr.rotation.y = Math.PI / 2; fScr.position.set(1.04, 1.95, 0.1);
    froid.add(fBody, fDoor, fHandle, fScr);
    parent.add(froid);
    registerGroupPickable(froid, 'abri-froid');
    const froidLbl = new T.Group(); froidLbl.position.set(-6.85, 0, -3.1); parent.add(froidLbl);
    lbl(froidLbl, 'Chambre froide', 2.9);
    contactShadow(parent, -6.85, -3.1, 1.2, 1.1);

    // citernes d'eau
    const eau = new T.Group();
    eau.position.set(-3.6, 0, -3.3);
    const waterLevels = [];
    [0, 1.3].forEach(dx => {
      const shell = cyl(0.52, 0.52, 1.7, 0xcfe8f5, { opacity: 0.3, roughness: 0.1 }, 24);
      shell.position.set(dx, 0.9, 0); shell.material.depthWrite = false;
      const liq = cyl(0.47, 0.47, 1.0, 0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.3 }, 24);
      const capT = cyl(0.54, 0.54, 0.05, 0x475569, { metalness: 0.6 }, 24); capT.position.set(dx, 1.77, 0);
      const capB = cyl(0.54, 0.54, 0.05, 0x475569, { metalness: 0.6 }, 24); capB.position.set(dx, 0.03, 0);
      eau.add(shell, liq, capT, capB);
      waterLevels.push({ liq, dx });
    });
    [0.35, 0.65, 0.95].forEach(dx => {
      const f = cyl(0.1, 0.1, 0.6, 0x1d4ed8, { metalness: 0.4 }, 12);
      f.position.set(dx, 0.35, 0.95); eau.add(f);
    });
    const tapRail = box(1.3, 0.04, 0.04, 0x64748b); tapRail.position.set(0.65, 0.95, 0.95); eau.add(tapRail);
    parent.add(eau);
    registerGroupPickable(eau, 'abri-eau');
    const eauLbl = new T.Group(); eauLbl.position.set(-2.95, 0, -3.3); parent.add(eauLbl);
    lbl(eauLbl, 'Réserve d\'eau potable', 2.45);
    contactShadow(parent, -2.95, -3.3, 1.5, 0.8);

    // =====================================================================
    //  COMMUNICATION & IA HORS-LIGNE
    // =====================================================================
    const liveInfo = makeLive(1024, 576);
    const infoGrp = new T.Group();
    infoGrp.position.set(0.6, 0, -5.88);
    const infoFrame = box(3.5, 2.0, 0.1, 0x111827, { metalness: 0.5 }); infoFrame.position.y = 2.45;
    const infoScr = screenPlane(3.4, 1.9125, liveInfo.tex); infoScr.position.set(0, 2.45, 0.06);
    infoGrp.add(infoFrame, infoScr);
    parent.add(infoGrp);
    registerGroupPickable(infoGrp, 'abri-ecran');
    lbl(infoGrp, 'Écran d\'information', 3.75);

    // plan d'évacuation
    const planGrp = new T.Group(); planGrp.position.set(-1.45, 0, -5.88); parent.add(planGrp);
    const planFrame = box(0.95, 1.25, 0.05, 0x111827); planFrame.position.y = 1.9;
    const planScr = screenPlane(0.85, 1.12, planTexture()); planScr.position.set(0, 1.9, 0.03);
    planGrp.add(planFrame, planScr);
    registerGroupPickable(planGrp, 'abri-comm');

    // poste radio
    const commGrp = new T.Group();
    commGrp.position.set(0.6, 0, -4.7);
    const desk = box(2.2, 0.05, 0.8, 0xe8dcc4); desk.position.y = 0.75;
    [[-1.0, -0.33], [1.0, -0.33], [-1.0, 0.33], [1.0, 0.33]].forEach(l => {
      const leg = box(0.05, 0.72, 0.05, 0x334155); leg.position.set(l[0], 0.36, l[1]); commGrp.add(leg);
    });
    const radio = box(0.5, 0.22, 0.3, 0x1f2937, { metalness: 0.5 }); radio.position.set(-0.6, 0.89, -0.15);
    const antenna = cyl(0.01, 0.01, 1.0, 0x9ca3af, { metalness: 0.7 }, 6); antenna.position.set(-0.8, 1.4, -0.2);
    const mon = box(0.6, 0.38, 0.04, 0x0b1220); mon.position.set(0.3, 1.1, -0.25);
    const monScr = screenPlane(0.54, 0.32, signTexture(['IA LOCALE', 'hors-ligne'], '#4c1d95', '#ede9fe', 256, 160));
    monScr.position.set(0.3, 1.1, -0.225);
    const kb = box(0.4, 0.015, 0.14, 0x111827); kb.position.set(0.3, 0.785, 0.1);
    commGrp.add(desk, radio, antenna, mon, monScr, kb);
    parent.add(commGrp);
    registerGroupPickable(commGrp, 'abri-comm');
    const commLbl = new T.Group(); commLbl.position.set(0.6, 0, -4.7); parent.add(commLbl);
    lbl(commLbl, 'Radio & communication', 2.0);

    // mini-serveur d'IA locale
    const ia = new T.Group();
    ia.position.set(2.7, 0, -5.4);
    const iaBody = box(0.75, 1.8, 0.8, 0x20242c, { metalness: 0.5 }); iaBody.position.y = 0.9;
    ia.add(iaBody);
    const iaLeds = [];
    for (let i = 0; i < 12; i++) {
      const c = [0x22d38a, 0x3aa8ff, 0xa67bff][i % 3];
      const m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
      const led = new T.Mesh(new T.BoxGeometry(0.06, 0.04, 0.02), m);
      led.position.set(-0.25 + (i % 3) * 0.25, 0.3 + Math.floor(i / 3) * 0.38, 0.41);
      ia.add(led); iaLeds.push({ m, ph: i * 1.3 });
    }
    parent.add(ia);
    registerGroupPickable(ia, 'abri-ia');
    const iaLbl = new T.Group(); iaLbl.position.set(2.7, 0, -5.4); parent.add(iaLbl);
    lbl(iaLbl, 'IA locale hors-ligne', 2.35);

    // =====================================================================
    //  ÉNERGIE AUTONOME
    // =====================================================================
    const liveEnergy = makeLive(512, 360);
    const energy = new T.Group();
    parent.add(energy);
    const batLeds = [];
    [4.6, 5.6, 6.6].forEach((x, i) => {
      const g = new T.Group();
      g.position.set(x, 0, -5.4);
      const cab = box(0.9, 2.0, 0.7, 0x1e293b, { metalness: 0.45, roughness: 0.4 }); cab.position.y = 1.0;
      g.add(cab);
      for (let k = 0; k < 6; k++) {
        const m = new T.MeshStandardMaterial({ color: 0x22d38a, emissive: 0x22d38a, emissiveIntensity: 1 });
        const led = new T.Mesh(new T.BoxGeometry(0.62, 0.05, 0.02), m);
        led.position.set(0, 0.5 + k * 0.16, 0.36);
        g.add(led); batLeds.push({ m, k, i });
      }
      energy.add(g);
    });
    const enScr = screenPlane(1.5, 1.05, liveEnergy.tex);
    enScr.position.set(7.0, 1.95, -5.86);
    const enFrame = box(1.6, 1.15, 0.06, 0x111827); enFrame.position.set(7.0, 1.95, -5.9);
    energy.add(enFrame, enScr);
    // tableau électrique prioritaire
    const panel = box(0.8, 1.2, 0.2, 0x374151, { metalness: 0.4 }); panel.position.set(3.55, 1.4, -5.75);
    energy.add(panel);
    [0xdc2626, 0xf59e0b, 0x16a34a, 0x2563eb].forEach((c, i) => {
      const br = box(0.12, 0.12, 0.05, c); br.position.set(3.35 + i * 0.14, 1.5, -5.62); energy.add(br);
    });
    registerGroupPickable(energy, 'abri-energie');
    const enLbl = new T.Group(); enLbl.position.set(5.6, 0, -5.4); parent.add(enLbl);
    lbl(enLbl, 'Batteries & circuit prioritaire', 2.7);

    // arrivée solaire (conduit descendant du plafond)
    const solarPipe = cyl(0.07, 0.07, 3.0, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.25, metalness: 0.5 }, 10);
    solarPipe.position.set(4.0, 2.5, -5.7);
    const solarElbow = cyl(0.07, 0.07, 0.5, 0xfacc15, { emissive: 0xfacc15, emissiveIntensity: 0.25, metalness: 0.5 }, 10);
    solarElbow.rotation.z = Math.PI / 2; solarElbow.position.set(3.75, 1.0, -5.7);
    parent.add(solarPipe, solarElbow);
    registerPickable(solarPipe, 'abri-solaire'); registerPickable(solarElbow, 'abri-solaire');
    const solLbl = new T.Group(); solLbl.position.set(4.0, 0, -5.7); parent.add(solLbl);
    lbl(solLbl, 'Arrivée solaire (toiture)', 4.3);
    const solarParts = [];
    const solarMat = new T.MeshBasicMaterial({ color: 0xfde047, toneMapped: false });
    for (let i = 0; i < 12; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 8, 8), solarMat);
      m.userData.off = i / 12; parent.add(m); solarParts.push(m);
    }

    // groupe électrogène
    const gen = new T.Group();
    gen.position.set(6.7, 0, -3.3);
    const gBody = box(1.7, 1.15, 0.95, 0xf59e0b, { metalness: 0.3, roughness: 0.5 }); gBody.position.y = 0.6;
    const gGrill = box(0.04, 0.8, 0.8, 0x111827); gGrill.position.set(-0.86, 0.6, 0);
    const gTank = cyl(0.22, 0.22, 0.7, 0x374151, { metalness: 0.5 }, 14); gTank.rotation.z = Math.PI / 2; gTank.position.set(0.0, 1.35, 0.1);
    const gLed = new T.Mesh(new T.BoxGeometry(0.1, 0.1, 0.02), new T.MeshBasicMaterial({ color: 0x94a3b8, toneMapped: false }));
    gLed.position.set(0.5, 1.0, 0.49);
    gen.add(gBody, gGrill, gTank, gLed);
    parent.add(gen);
    registerGroupPickable(gen, 'abri-groupe');
    // échappement
    const exhaust = cyl(0.09, 0.09, 4.2, 0x4b5563, { metalness: 0.6 }, 10);
    exhaust.position.set(7.4, 2.1, -3.3);
    parent.add(exhaust); registerPickable(exhaust, 'abri-groupe');
    const genLbl = new T.Group(); genLbl.position.set(6.7, 0, -3.3); parent.add(genLbl);
    lbl(genLbl, 'Groupe électrogène', 2.1);
    contactShadow(parent, 6.7, -3.3, 1.1, 0.7);
    const smoke = [];
    const smokeMat = new T.MeshBasicMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 14; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.1, 8, 8), smokeMat.clone());
      m.userData.ph = i / 14; parent.add(m); smoke.push(m);
    }

    // ventilation filtrée + géocooling
    const cta = new T.Group();
    cta.position.set(6.9, 0, -1.4);
    const ctaBody = box(1.2, 1.3, 0.95, 0xcbd5e1, { metalness: 0.4, roughness: 0.4 }); ctaBody.position.y = 0.65;
    const filter = box(0.12, 1.0, 0.8, 0x2563eb, { roughness: 0.7 }); filter.position.set(-0.66, 0.65, 0);
    const fan = new T.Group(); fan.position.set(0, 0.65, 0.49);
    for (let i = 0; i < 6; i++) {
      const b = box(0.28, 0.07, 0.01, 0x64748b); b.position.set(0.16, 0, 0);
      const bg = new T.Group(); bg.rotation.z = (i * Math.PI) / 3; bg.add(b); fan.add(bg);
    }
    const fanRing = new T.Mesh(new T.TorusGeometry(0.36, 0.02, 8, 24), stdMat(0x1f2937, { metalness: 0.6 }));
    fanRing.position.set(0, 0.65, 0.49);
    cta.add(ctaBody, filter, fan, fanRing);
    const duct = cyl(0.14, 0.14, 3.0, 0x94a3b8, { metalness: 0.5 }, 14); duct.position.set(0.2, 2.8, -0.2);
    cta.add(duct);
    parent.add(cta);
    const surpSign = new T.Mesh(new T.PlaneGeometry(1.5, 0.5),
      new T.MeshBasicMaterial({ map: signTexture(['SURPRESSION', 'air filtré uniquement'], '#0369a1', '#ffffff', 384, 128), toneMapped: false }));
    surpSign.position.set(0, 2.1, 0.6);
    surpSign.visible = false;
    cta.add(surpSign);
    registerGroupPickable(cta, 'abri-ventilation');
    const ctaLbl = new T.Group(); ctaLbl.position.set(6.9, 0, -1.4); parent.add(ctaLbl);
    lbl(ctaLbl, 'Ventilation filtrée', 2.2);
    contactShadow(parent, 6.9, -1.4, 0.9, 0.8);
    // tuyau de géocooling (du sol vers la centrale)
    const geoMat = stdMat(0x14b8a6, { emissive: 0x14b8a6, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.4 });
    const geoPts = [[4.7, 0.06, -1.2], [4.7, 0.5, -1.2], [6.3, 0.5, -1.3]];
    const geoGrp = new T.Group();
    for (let i = 0; i < geoPts.length - 1; i++) {
      const a = new T.Vector3(...geoPts[i]), b = new T.Vector3(...geoPts[i + 1]);
      const d = new T.Vector3().subVectors(b, a);
      const m = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, d.length(), 8), geoMat);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
      geoGrp.add(m);
    }
    const hatch = cyl(0.3, 0.3, 0.04, 0x4b5563, { metalness: 0.6 }, 20); hatch.position.set(4.7, 0.03, -1.2);
    geoGrp.add(hatch);
    parent.add(geoGrp);
    registerGroupPickable(geoGrp, 'abri-ventilation');
    const geoLbl = new T.Group(); geoLbl.position.set(4.7, 0, -1.2); parent.add(geoLbl);
    lbl(geoLbl, 'Géocooling', 1.3);
    // particules d'air filtré (bleu) montant dans la gaine
    const airParts = [];
    const airMat = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.8, toneMapped: false });
    for (let i = 0; i < 12; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.045, 8, 8), airMat);
      m.userData.off = i / 12; parent.add(m); airParts.push(m);
    }

    // =====================================================================
    //  DORTOIR : 6 lits superposés (12 couchages)
    // =====================================================================
    const dormGrp = new T.Group();
    parent.add(dormGrp);
    const bedSlots = [];     // couchages {x, z, y} pour le dortoir
    const bunkX = [-7.0, -5.4, -3.8];
    const bunkZ = [2.6, 4.9];
    bunkZ.forEach(zc => bunkX.forEach(x => {
      const g = new T.Group();
      g.position.set(x, 0, zc);
      [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]].forEach(p => {
        const post = box(0.06, 1.75, 0.06, 0x475569, { metalness: 0.6 });
        post.position.set(p[0], 0.875, p[1]); g.add(post);
      });
      [0.4, 1.2].forEach((y, lv) => {
        const frame = box(0.9, 0.05, 2.0, 0x64748b, { metalness: 0.5 }); frame.position.set(0, y, 0);
        const matt = box(0.84, 0.12, 1.92, lv ? 0x3b82f6 : 0x2f6fa0, { roughness: 0.95 }); matt.position.set(0, y + 0.085, 0);
        const pillow = box(0.5, 0.08, 0.28, 0xf8fafc, { roughness: 0.95 }); pillow.position.set(0, y + 0.17, -0.78);
        g.add(frame, matt, pillow);
        bedSlots.push({ x, z: zc, y: y + 0.16, lv });
      });
      const lad = box(0.04, 1.2, 0.04, 0x94a3b8); lad.position.set(0.5, 0.65, 0.5); lad.rotation.z = 0.12; g.add(lad);
      dormGrp.add(g);
      contactShadow(parent, x, zc, 0.6, 1.15);
    }));
    registerGroupPickable(dormGrp, 'abri-lits');
    const dormLbl = new T.Group(); dormLbl.position.set(-5.4, 0, 3.7); parent.add(dormLbl);
    lbl(dormLbl, 'Dortoir A (12 couchages)', 2.1);

    // =====================================================================
    //  INFIRMERIE DE CRISE
    // =====================================================================
    const infirm = new T.Group();
    parent.add(infirm);
    const medSlots = [];
    const mkMedBed = (x, z) => {
      const g = new T.Group();
      g.position.set(x, 0, z);
      const base = box(0.9, 0.1, 2.0, 0xe5e7eb, { metalness: 0.4 }); base.position.y = 0.52;
      const mat2 = box(0.84, 0.12, 1.94, 0xbfdbfe, { roughness: 0.95 }); mat2.position.y = 0.63;
      const pil = box(0.5, 0.08, 0.28, 0xffffff, { roughness: 0.95 }); pil.position.set(0, 0.73, -0.78);
      const head = box(0.9, 0.5, 0.05, 0xe5e7eb, { metalness: 0.4 }); head.position.set(0, 0.8, -1.02);
      g.add(base, mat2, pil, head);
      [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]].forEach(p => {
        const lg = box(0.04, 0.45, 0.04, 0x94a3b8, { metalness: 0.6 }); lg.position.set(p[0], 0.25, p[1]); g.add(lg);
        const wh = cyl(0.045, 0.045, 0.04, 0x111827, {}, 8); wh.rotation.z = Math.PI / 2; wh.position.set(p[0], 0.04, p[1]); g.add(wh);
      });
      [-0.44, 0.44].forEach(sx => {
        const rail = box(0.03, 0.18, 1.2, 0xcbd5e1, { metalness: 0.5 }); rail.position.set(sx, 0.78, 0.1); g.add(rail);
      });
      infirm.add(g);
      medSlots.push({ x, z, y: 0.69 });
      contactShadow(parent, x, z, 0.65, 1.15);
      return g;
    };
    [[-0.6, 2.6], [1.0, 2.6], [2.6, 2.6], [-0.6, 4.9], [1.0, 4.9]].forEach(p => mkMedBed(p[0], p[1]));
    // chambre d'isolement vitrée
    const iso = new T.Group();
    iso.position.set(2.6, 0, 4.9);
    const isoBox = new T.Mesh(new T.BoxGeometry(1.55, 2.3, 2.3), glassMat);
    isoBox.position.y = 1.15;
    iso.add(isoBox);
    [[-0.77, -1.15], [0.77, -1.15], [-0.77, 1.15], [0.77, 1.15]].forEach(p => {
      const pst = box(0.06, 2.3, 0.06, 0x94a3b8, { metalness: 0.6 }); pst.position.set(p[0], 1.15, p[1]); iso.add(pst);
    });
    const isoTop = box(1.6, 0.05, 2.35, 0x94a3b8, { metalness: 0.5 }); isoTop.position.y = 2.3; iso.add(isoTop);
    infirm.add(iso);
    mkMedBed(2.6, 4.9);
    // rideau de séparation (côté dortoir)
    const curtain = new T.Mesh(new T.BoxGeometry(0.04, 2.1, 4.8), new T.MeshStandardMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.4, roughness: 1, depthWrite: false }));
    curtain.position.set(-1.9, 1.35, 3.45);
    infirm.add(curtain);
    // armoire à pharmacie et défibrillateur
    const cabinet = box(0.45, 1.8, 0.95, 0xf8fafc, { roughness: 0.5 }); cabinet.position.set(-1.35, 0.9, 1.15);
    const cabCross = new T.Mesh(new T.PlaneGeometry(0.4, 0.4), new T.MeshBasicMaterial({ map: signTexture(['+'], '#dc2626', '#fff', 64, 64), toneMapped: false }));
    cabCross.rotation.y = Math.PI / 2; cabCross.position.set(-1.12, 1.45, 1.15);
    const dae = box(0.1, 0.28, 0.32, 0x16a34a, { roughness: 0.4 }); dae.position.set(-1.12, 1.0, 1.15);
    infirm.add(cabinet, cabCross, dae);
    // poste de tri
    const tri = box(1.6, 0.05, 0.7, 0xe8dcc4); tri.position.set(1.3, 0.75, 1.1);
    [[-0.7, -0.28], [0.7, -0.28], [-0.7, 0.28], [0.7, 0.28]].forEach(p => {
      const l = box(0.05, 0.72, 0.05, 0x334155); l.position.set(1.3 + p[0], 0.36, 1.1 + p[1]); infirm.add(l);
    });
    infirm.add(tri);
    // moniteur
    const liveMed = makeLive(256, 160);
    const medMon = box(0.6, 0.4, 0.04, 0x0b1220); medMon.position.set(1.3, 1.1, 0.95);
    const medScr = screenPlane(0.54, 0.34, liveMed.tex); medScr.position.set(1.3, 1.1, 0.975);
    infirm.add(medMon, medScr);
    // portique avec panneau « croix rouge »
    [[-1.3, 0.62], [3.3, 0.62]].forEach(p => {
      const pole = box(0.08, 2.9, 0.08, 0x475569, { metalness: 0.5 }); pole.position.set(p[0], 1.45, p[1]); infirm.add(pole);
    });
    const crossSign = new T.Mesh(new T.PlaneGeometry(2.4, 0.6), new T.MeshBasicMaterial({ map: crossSignTexture(), toneMapped: false }));
    crossSign.position.set(1.0, 2.6, 0.64);
    infirm.add(crossSign);
    registerGroupPickable(infirm, 'abri-infirmerie');
    const infLbl = new T.Group(); infLbl.position.set(1.0, 0, 3.5); parent.add(infLbl);
    lbl(infLbl, 'Infirmerie de crise', 2.4);

    // =====================================================================
    //  SALLE FRAÎCHE
    // =====================================================================
    const fraiche = new T.Group();
    parent.add(fraiche);
    const benchSlots = [];
    [1.7, 3.3, 4.9].forEach(zb => {
      const seat = box(2.3, 0.06, 0.4, 0xc9b78f); seat.position.set(5.0, 0.46, zb);
      [-1.0, 1.0].forEach(lx => {
        const l = box(0.06, 0.44, 0.36, 0x64748b, { metalness: 0.4 }); l.position.set(5.0 + lx, 0.22, zb); fraiche.add(l);
      });
      fraiche.add(seat);
      [-0.75, 0, 0.75].forEach(dx => benchSlots.push({ x: 5.0 + dx, z: zb, row: zb }));
    });
    // fontaine à eau et brumisateur
    const fount = box(0.4, 1.25, 0.4, 0x0ea5e9, { roughness: 0.4 }); fount.position.set(7.3, 0.63, 1.2);
    fraiche.add(fount);
    const mistFan = new T.Group();
    mistFan.position.set(7.3, 0, 3.5);
    const mfPole = cyl(0.04, 0.05, 1.5, 0x64748b, { metalness: 0.5 }, 8); mfPole.position.y = 0.75;
    const mfHead = cyl(0.3, 0.3, 0.1, 0x94a3b8, { metalness: 0.5 }, 16); mfHead.rotation.x = Math.PI / 2; mfHead.position.set(-0.08, 1.55, 0);
    mfHead.rotation.z = Math.PI / 2;
    mistFan.add(mfPole, mfHead);
    fraiche.add(mistFan);
    // portique « salle fraîche »
    [[3.9, 0.72], [6.1, 0.72]].forEach(p => {
      const pole = box(0.08, 2.9, 0.08, 0x475569, { metalness: 0.5 }); pole.position.set(p[0], 1.45, p[1]); fraiche.add(pole);
    });
    const frSign = new T.Mesh(new T.PlaneGeometry(2.1, 0.55), new T.MeshBasicMaterial({ map: signTexture(['SALLE FRAÎCHE', '20 °C · eau et brumisation'], '#0369a1', '#ffffff', 512, 128), toneMapped: false }));
    frSign.position.set(5.0, 2.6, 0.74);
    fraiche.add(frSign);
    registerGroupPickable(fraiche, 'abri-fraiche');
    const frLbl = new T.Group(); frLbl.position.set(5.0, 0, 3.3); parent.add(frLbl);
    lbl(frLbl, 'Salle fraîche', 1.9);
    const mist = [];
    const mistMat = new T.MeshBasicMaterial({ color: 0xd8f1ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 20; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 6, 6), mistMat.clone());
      m.userData.ph = i / 20; m.userData.dz = (Math.random() - 0.5) * 0.6;
      parent.add(m); mist.push(m);
    }


    // =====================================================================
    //  DORTOIRS PRINCIPAL ET B (lits superposés)
    // =====================================================================
    const dormBatch = [];
    const bedSlotsP = [], bedSlotsB = [];
    const dormRows = [8.5, 11.4, 14.3];
    const mattCols = [0x3b82f6, 0x2f6fa0, 0x38a3a5];
    const addDorm = (cols, x0, out) => {
      dormRows.forEach((zc, ri) => {
        for (let i = 0; i < cols; i++) {
          const x = x0 + 1.6 * i;
          [[-0.45, -1.0], [0.45, -1.0], [-0.45, 1.0], [0.45, 1.0]].forEach(q => bbox(dormBatch, 0.06, 1.75, 0.06, 0x475569, x + q[0], 0.875, zc + q[1]));
          [0.4, 1.2].forEach((y, lv) => {
            bbox(dormBatch, 0.9, 0.05, 2.0, 0x64748b, x, y, zc);
            bbox(dormBatch, 0.84, 0.12, 1.92, lv ? mattCols[(i + ri) % 3] : 0x2f6fa0, x, y + 0.085, zc);
            bbox(dormBatch, 0.5, 0.08, 0.28, 0xf8fafc, x, y + 0.17, zc - 0.78);
            out.push({ x, z: zc, y: y + 0.16, lv, ri, i });
          });
        }
      });
    };
    addDorm(14, -7.0, bedSlotsP);
    addDorm(13, 16.2, bedSlotsB);
    bflush(dormBatch, parent, 'abri-lits');
    const dormPLbl = new T.Group(); dormPLbl.position.set(3.5, 0, 11.4); parent.add(dormPLbl);
    lbl(dormPLbl, 'Dortoir principal (84 couchages)', 2.6);
    const dormBLbl = new T.Group(); dormBLbl.position.set(26, 0, 11.4); parent.add(dormBLbl);
    lbl(dormBLbl, 'Dortoir B (78 couchages)', 2.6);

    // =====================================================================
    //  SALLES DE CONTINUITÉ PÉDAGOGIQUE (10 aules)
    // =====================================================================
    const classGrp = new T.Group();
    parent.add(classGrp);
    const classBatch = [];
    const classSeats = {};
    const classLives = [];
    CLASSES.forEach(cl => {
      const cx = (cl.x0 + cl.x1) / 2;
      const zWall = cl.row === 'back' ? cl.z1 + 0.05 : cl.z0 - 0.05;
      const seg = (xa, xb) => {
        const m = new T.Mesh(new T.BoxGeometry(xb - xa, 2.4, 0.05), glassMat);
        m.position.set((xa + xb) / 2, 1.2, zWall); classGrp.add(m);
        bbox(classBatch, xb - xa, 0.06, 0.07, 0x94a3b8, (xa + xb) / 2, 2.4, zWall);
      };
      seg(cl.x0, cl.gx - 0.6); seg(cl.gx + 0.6, cl.x1);
      [-0.6, 0.6].forEach(dx => bbox(classBatch, 0.06, 2.4, 0.08, 0x94a3b8, cl.gx + dx, 1.2, zWall));
      const sgn = new T.Mesh(new T.PlaneGeometry(1.3, 0.48), new T.MeshBasicMaterial({ map: signTexture([cl.name, cl.subject], '#b45309', '#ffffff', 256, 96), toneMapped: false }));
      sgn.position.set(cl.gx, 2.85, zWall + 0.05); classGrp.add(sgn);
      if (!cl.last) {
        const part2 = new T.Mesh(new T.BoxGeometry(0.06, 2.4, cl.z1 - cl.z0 + 0.1), glassMat);
        part2.position.set(cl.x1 + 0.2, 1.2, (cl.z0 + cl.z1) / 2); classGrp.add(part2);
        bbox(classBatch, 0.08, 0.06, cl.z1 - cl.z0 + 0.1, 0x94a3b8, cl.x1 + 0.2, 2.4, (cl.z0 + cl.z1) / 2);
      }
      // tableau numérique
      const bx = cl.row === 'back' ? cx : cx + 1.2;
      const bz = cl.row === 'back' ? -5.82 : cl.z0 + 0.04;
      const lv = makeLive(384, 192);
      const bFrame = box(3.4, 1.75, 0.07, 0x111827, { metalness: 0.5 }); bFrame.position.set(bx, 1.75, bz);
      const bScr = screenPlane(3.28, 1.64, lv.tex); bScr.position.set(bx, 1.75, bz + 0.045);
      classGrp.add(bFrame, bScr);
      classLives.push({ live: lv, draw: (ctx, w, h, st) => drawBoard(ctx, w, h, st, cl) });
      // tables et chaises (4 colonnes x 3 rangées = 12 places)
      const seats = [];
      for (let r = 0; r < 3; r++) {
        for (let j = 0; j < 4; j++) {
          const sx = cl.x0 + 1.2 + j * 1.6, sz = cl.z0 + 2.1 + r;
          bbox(classBatch, 1.0, 0.04, 0.5, 0xe8dcc4, sx, 0.72, sz - 0.5);
          [-0.44, 0.44].forEach(dx => bbox(classBatch, 0.04, 0.7, 0.44, 0x64748b, sx + dx, 0.35, sz - 0.5));
          bbox(classBatch, 0.4, 0.04, 0.4, 0x2563eb, sx, 0.45, sz);
          bbox(classBatch, 0.4, 0.38, 0.04, 0x2563eb, sx, 0.68, sz + 0.2);
          bbox(classBatch, 0.05, 0.43, 0.05, 0x1f2937, sx, 0.22, sz);
          seats.push({ x: sx, z: sz, r, j });
        }
      }
      classSeats[cl.id] = seats;
    });
    bflush(classBatch, classGrp, 'abri-aules');
    [[8.6, -3.2, 'Aules 1 à 5'], [8.6, 3.4, 'Aules 6 à 10']].forEach(a => {
      const g = new T.Group(); g.position.set(8.6 + 18.5, 0, a[1]); parent.add(g);
      lbl(g, a[2] + ' · continuité pédagogique', 3.3);
    });

    // =====================================================================
    //  CANTINE (12 tables, 120 places)
    // =====================================================================
    const cantBatch = [];
    const cantCols = [-3.9, 2.6, 9.1, 15.6];
    const cantGap = [-6.8, -0.65, 5.85, 12.35];
    const tablesZ = [19.4, 22.4, 25.4];
    const cantSeats = [];
    tablesZ.forEach((tz, ti) => cantCols.forEach((cxT, ci) => {
      bbox(cantBatch, 5.2, 0.05, 0.9, 0xe8dcc4, cxT, 0.76, tz);
      [-2.4, 2.4].forEach(dx => bbox(cantBatch, 0.08, 0.74, 0.8, 0x64748b, cxT + dx, 0.37, tz));
      [-1, 1].forEach(sd => {
        bbox(cantBatch, 5.0, 0.05, 0.3, 0xc9b78f, cxT, 0.45, tz + sd * 0.65);
        [-2.2, 2.2].forEach(dx => bbox(cantBatch, 0.06, 0.43, 0.26, 0x64748b, cxT + dx, 0.22, tz + sd * 0.65));
        for (let i = 0; i < 5; i++) cantSeats.push({ x: cxT - 2.2 + i * 1.1, z: tz + sd * 0.65, face: sd < 0 ? 0 : Math.PI, aisle: sd < 0 ? tz - 1.25 : tz + 1.25, xa: cantGap[ci], k: cantSeats.length });
      });
      for (let i = 0; i < 5; i++) [-0.2, 0.2].forEach(dz => bpush(cantBatch, boxG(0.22, 0.02, 0.22), 0xf8fafc, cxT - 2.2 + i * 1.1, 0.8, tz + dz));
    }));
    bbox(cantBatch, 0.7, 0.95, 8.0, 0xcbd5e1, 20.0, 0.48, 22.4);
    [0xf59e0b, 0x16a34a, 0xdc2626, 0xeab308, 0x2563eb, 0xf97316, 0x84cc16].forEach((c, i) => {
      bbox(cantBatch, 0.5, 0.12, 0.85, 0x9ca3af, 20.0, 1.0, 18.9 + i * 1.0);
      bbox(cantBatch, 0.44, 0.06, 0.8, c, 20.0, 1.08, 18.9 + i * 1.0);
    });
    bflush(cantBatch, parent, 'abri-cantine');
    const guard = new T.Mesh(new T.BoxGeometry(0.04, 0.5, 7.8), glassMat); guard.position.set(19.75, 1.4, 22.4); parent.add(guard);
    const cantLbl = new T.Group(); cantLbl.position.set(7, 0, 22.4); parent.add(cantLbl);
    lbl(cantLbl, 'Cantine (120 places)', 2.2);

    // =====================================================================
    //  AMPHITHÉÂTRE DE CRISE (240 places)
    // =====================================================================
    const amphi = new T.Group();
    parent.add(amphi);
    const amphiSeats = [];
    const amphiXL = i => 24.4 + 0.6 * i, amphiXR = i => 33.6 + 0.6 * i;
    const rowZ = r => 19.4 + 0.9 * r;
    for (let r = 0; r < 10; r++) {
      for (let i = 0; i < 12; i++) {
        amphiSeats.push({ x: amphiXL(i), z: rowZ(r), blk: 0, r, i });
        amphiSeats.push({ x: amphiXR(i), z: rowZ(r), blk: 1, r, i });
      }
    }
    const seatI = new T.InstancedMesh(new T.BoxGeometry(0.46, 0.05, 0.42), stdMat(0x334155, { roughness: 0.7 }), amphiSeats.length);
    const backI = new T.InstancedMesh(new T.BoxGeometry(0.46, 0.4, 0.05), stdMat(0x1e3a8a, { roughness: 0.7 }), amphiSeats.length);
    const mtx = new T.Matrix4();
    amphiSeats.forEach((st, k) => {
      seatI.setMatrixAt(k, mtx.makeTranslation(st.x, 0.45, st.z));
      backI.setMatrixAt(k, mtx.makeTranslation(st.x, 0.68, st.z + 0.2));
    });
    amphi.add(seatI, backI);
    registerPickable(seatI, 'abri-amphi'); registerPickable(backI, 'abri-amphi');
    const stage = box(11, 0.25, 1.4, 0x475569, { metalness: 0.3 }); stage.position.set(34.2, 0.12, 18.0);
    const liveAmphi = makeLive(768, 320);
    const aFrame = box(9.6, 3.6, 0.1, 0x111827, { metalness: 0.5 }); aFrame.position.set(34.2, 2.4, 17.45);
    const aScr = screenPlane(9.4, 3.4, liveAmphi.tex); aScr.position.set(34.2, 2.4, 17.51);
    amphi.add(stage, aFrame, aScr);
    registerPickable(stage, 'abri-amphi'); registerPickable(aFrame, 'abri-amphi'); registerPickable(aScr, 'abri-amphi');
    const amphiLbl = new T.Group(); amphiLbl.position.set(34.2, 0, 23.5); parent.add(amphiLbl);
    lbl(amphiLbl, 'Amphithéâtre de crise (240 places)', 3.0);

    // =====================================================================
    //  SANITAIRES & DOUCHES
    // =====================================================================
    const sanBatch = [];
    for (let i = 0; i < 6; i++) {
      const x = 38.4 + i * 1.0;
      bbox(sanBatch, 0.92, 2.1, 1.2, 0xe2e8f0, x, 1.05, 7.4);
      bbox(sanBatch, 0.76, 1.85, 0.04, 0x2dd4bf, x, 0.98, 8.03);
    }
    for (let i = 0; i < 5; i++) {
      const x = 38.8 + i * 1.3;
      bbox(sanBatch, 1.1, 2.1, 1.2, 0xcbd5e1, x, 1.05, 15.3);
      bbox(sanBatch, 0.9, 1.9, 0.03, 0x93c5fd, x, 1.0, 14.67);
    }
    bbox(sanBatch, 6.2, 0.85, 0.55, 0xf1f5f9, 41.6, 0.43, 11.2);
    bbox(sanBatch, 6.2, 0.8, 0.04, 0x93c5fd, 41.6, 1.55, 10.9);
    for (let i = 0; i < 6; i++) bbox(sanBatch, 0.05, 0.18, 0.05, 0x9ca3af, 38.9 + i * 1.0, 0.95, 11.1);
    bflush(sanBatch, parent, 'abri-sanitaires');
    const sanLbl = new T.Group(); sanLbl.position.set(41.4, 0, 11.4); parent.add(sanLbl);
    lbl(sanLbl, 'Sanitaires & douches', 2.6);

    // =====================================================================
    //  PERSONNES (environ 550 en scène)
    // =====================================================================
    const folks = [];
    const mk = o => { const p = makeFolk(o); parent.add(p.group); registerGroupPickable(p.group, o.pickId || 'abri-occupants'); folks.push(p); return p; };
    const shirts = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xec4899, 0x0ea5e9, 0x64748b, 0xf97316, 0x14b8a6, 0xa855f7, 0x84cc16];
    const pants = [0x1f2937, 0x334155, 0x0f172a, 0x4b5563];
    let rr = 0;
    const refugee = (extra = {}) => {
      const o = Object.assign({
        shirt: shirts[(rr * 5) % shirts.length], pants: pants[rr % 4], skin: SKINS[(rr * 3) % SKINS.length],
        hair: HAIRS[(rr * 2) % HAIRS.length], longHair: rr % 3 === 0
      }, extra);
      const g = new T.Group();
      const mesh = new T.Mesh(crowdGeo('stand', o), crowdMat);
      g.add(mesh);
      g.visible = false;
      parent.add(g);
      registerPickable(mesh, 'abri-occupants');
      const p = { group: g, mesh, o, kind: 'refugee', order: 0, speed: 2.0 + (rr % 6) * 0.1, ph: rr * 1.7, state: 'away', settled: false, path: null, pi: 0 };
      folks.push(p);
      rr++;
      return p;
    };
    const staff = (o, home) => {
      const p = mk(Object.assign({ pickId: 'abri-securite' }, o));
      p.kind = 'staff';
      p.x = home.x; p.z = home.z; p.face = home.face ?? 0;
      p.group.position.set(p.x, 0, p.z); p.group.rotation.y = p.face;
      return p;
    };

    // équipe
    const security = staff({ shirt: 0x1e293b, pants: 0x111827, vest: 0xff7a1a, helmet: 0xffffff, skin: SKINS[3] }, { x: -7.0, z: 0.9, face: 0 });
    security.role = 'security';
    const nurse1 = staff({ shirt: 0x14b8a6, pants: 0xe2e8f0, cross: true, skin: SKINS[0], hair: HAIRS[4], longHair: true }, { x: 1.3, z: 0.55, face: 0 });
    nurse1.role = 'nurse1';
    const nurse2 = staff({ shirt: 0x14b8a6, pants: 0xe2e8f0, cross: true, skin: SKINS[2], hair: HAIRS[0] }, { x: 0.2, z: 3.8, face: 0 });
    nurse2.role = 'nurse2'; nurse2.alertOnly = true;
    const tech = staff({ shirt: 0x1e3a5f, pants: 0x1f2937, vest: 0xff7a1a, helmet: 0xfacc15, skin: SKINS[1] }, { x: 5.5, z: -4.2, face: Math.PI });
    tech.role = 'tech';
    const operator = staff({ shirt: 0x7c3aed, pants: 0x1f2937, skin: SKINS[4], hair: HAIRS[1], longHair: true }, { x: 0.3, z: -4.0, face: Math.PI });
    operator.role = 'operator'; operator.sitT = 1;
    operator.group.position.y = -0.3;
    // chaise de l'opérateur
    const opChair = new T.Group(); opChair.position.set(0.3, 0, -4.0);
    const seatM = box(0.42, 0.05, 0.42, 0x6d28d9); seatM.position.y = 0.45;
    const backM = box(0.42, 0.5, 0.05, 0x6d28d9); backM.position.set(0, 0.7, 0.19);
    const stemM = cyl(0.03, 0.03, 0.4, 0x1f2937, {}, 8); stemM.position.y = 0.22;
    opChair.add(seatM, backM, stemM); parent.add(opChair);
    // porteurs de vivres (alerte uniquement)
    const carrier1 = staff({ shirt: 0x16a34a, pants: 0x1f2937, vest: 0xff7a1a, skin: SKINS[1] }, { x: -3.0, z: -0.1, face: Math.PI / 2 });
    carrier1.role = 'carrier'; carrier1.alertOnly = true; carrier1.dir = 1; carrier1.ph0 = 0;
    const carrier2 = staff({ shirt: 0x16a34a, pants: 0x1f2937, vest: 0xff7a1a, skin: SKINS[0], hair: HAIRS[3] }, { x: -2.0, z: 0.3, face: Math.PI / 2 });
    carrier2.role = 'carrier'; carrier2.alertOnly = true; carrier2.dir = -1; carrier2.ph0 = 1;
    [carrier1, carrier2].forEach(c => {
      const crate = box(0.38, 0.22, 0.28, 0xb08968, { roughness: 0.9 });
      crate.position.set(0, -0.5, 0.25);
      c.armL.add(crate.clone());
      c.armR.add(crate);
      c.armL.rotation.x = c.armR.rotation.x = -1.3;
    });

    // occupants : dortoir (9), infirmerie (5), salle fraîche (8) → 22, + équipe 8 = 30 environ
    let order = 0;
    const aisleCorridorZ = 0.15;
    // dortoir
    const dormOrder = [0, 3, 1, 5, 7, 2, 9, 4, 11];
    dormOrder.forEach(si => {
      const slot = bedSlots[si];
      const p = refugee();
      p.zone = 'dortoir';
      p.order = order++;
      p.dest = { type: 'bed', x: slot.x, z: slot.z, y: slot.y };
      const ax = slot.x + 0.85;
      p.path = [[-7.2, aisleCorridorZ], [ax, aisleCorridorZ], [ax, slot.z]];
    });
    // infirmerie (patients)
    [[0, 0], [1, 0], [3, 0], [4, 0], [5, 0]].forEach((s, i) => {
      const slot = medSlots[s[0]];
      const p = refugee({ shirt: 0xe0f2fe, pants: 0x93c5fd });
      p.zone = 'infirmerie';
      p.order = order++;
      p.dest = { type: 'bed', x: slot.x, z: slot.z, y: slot.y };
      const ax = slot.x + 0.85;
      p.path = [[-7.2, aisleCorridorZ], [ax, aisleCorridorZ], [ax, slot.z]];
    });
    // salle fraîche
    [0, 1, 2, 3, 4, 6, 7, 8].forEach(bi => {
      const slot = benchSlots[bi];
      const older = bi % 2 === 0;
      const p = refugee(older ? { hair: HAIRS[2] } : {});
      p.zone = 'fraiche';
      p.order = order++;
      p.dest = { type: 'sit', x: slot.x, z: slot.z, face: 0 };
      p.path = [[-7.2, aisleCorridorZ], [3.65, aisleCorridorZ], [3.65, slot.z - 0.85], [slot.x, slot.z - 0.85], [slot.x, slot.z - 0.1]];
    });
    const spine = -3.0;
    const pathTo = pts => [[-7.2, aisleCorridorZ], [spine, aisleCorridorZ]].concat(pts);
    const rowAisle = [6.9, 9.95, 12.85];
    // dortoir principal : tous les lits du bas + un lit du haut sur trois
    bedSlotsP.filter(b => b.lv === 0 || b.i % 3 === 1).forEach(slot => {
      const p = refugee();
      p.zone = 'dortoir';
      const ax = slot.x + 0.8, ra = rowAisle[slot.ri];
      p.dest = { type: 'bed', x: slot.x, z: slot.z, y: slot.y };
      p.path = pathTo([[spine, ra], [ax, ra], [ax, slot.z]]);
    });
    // dortoir B
    bedSlotsB.filter(b => b.lv === 0 || b.i % 3 === 1).forEach(slot => {
      const p = refugee();
      p.zone = 'dortoir';
      const ax = slot.x + 0.8, ra = rowAisle[slot.ri];
      p.dest = { type: 'bed', x: slot.x, z: slot.z, y: slot.y };
      p.path = pathTo([[spine, 6.3], [15.0, 6.3], [15.0, ra], [ax, ra], [ax, slot.z]]);
    });
    // cantine : environ les trois quarts des places occupées
    cantSeats.filter(c => (c.k * 5 + 3) % 4 !== 0).forEach(c => {
      const p = refugee();
      p.zone = 'cantine';
      p.dest = { type: 'sit', x: c.x, z: c.z, face: c.face, arms: -0.6 };
      p.path = pathTo([[spine, 16.7], [c.xa, 16.7], [c.xa, c.aisle], [c.x, c.aisle], [c.x, c.z]]);
    });
    // amphithéâtre
    amphiSeats.filter(a => (a.r * 7 + a.i * 3 + a.blk * 5) % 10 < 7).forEach(a => {
      const p = refugee();
      p.zone = 'amphi';
      const ax = a.blk === 0 ? 23.6 : 41.8;
      p.dest = { type: 'sit', x: a.x, z: a.z, face: Math.PI, arms: -0.4 };
      p.path = pathTo([[spine, 16.7], [ax, 16.7], [ax, a.z], [a.x, a.z]]);
    });
    // aules : 12 élèves + 1 enseignant chacune
    const tcols = [0x1d4ed8, 0xbe123c, 0x15803d, 0x7e22ce, 0x0f766e];
    CLASSES.forEach((cl, ci) => {
      const entryZ = cl.row === 'back' ? -1.0 : 1.4;
      classSeats[cl.id].forEach(seat => {
        const p = refugee({ shirt: shirts[(seat.r * 4 + seat.j + ci * 3) % shirts.length] });
        p.zone = 'aule';
        p.classId = cl.id;
        p.dest = { type: 'sit', x: seat.x, z: seat.z, face: Math.PI, arms: -1.0 };
        const ax = seat.x - 0.8;
        p.path = [[-7.2, aisleCorridorZ], [cl.gx, aisleCorridorZ], [cl.gx, entryZ], [ax, entryZ], [ax, seat.z], [seat.x, seat.z]];
      });
      const bx = cl.row === 'back' ? (cl.x0 + cl.x1) / 2 - 1.0 : (cl.x0 + cl.x1) / 2 + 1.2;
      const hz = cl.row === 'back' ? -4.9 : 1.95;
      const tc = staff({ shirt: tcols[ci % 5], pants: 0x1f2937, skin: SKINS[(ci + 1) % 5], hair: HAIRS[(ci * 2 + 1) % 6], longHair: ci % 2 === 0, pickId: 'abri-aules' }, { x: bx, z: hz, face: 0 });
      tc.role = 'teacher'; tc.alertOnly = true; tc.hx = bx; tc.hz = hz; tc.restFace = 0; tc.ph = ci * 2.1;
    });
    // cuisiniers à la cantine
    [[20.9, 20.6], [20.9, 24.2]].forEach((q, i) => {
      const cook = staff({ shirt: 0xf8fafc, pants: 0x1f2937, helmet: 0xffffff, skin: SKINS[(i + 2) % 5], pickId: 'abri-cantine' }, { x: q[0], z: q[1], face: -Math.PI / 2 });
      cook.role = 'cook'; cook.alertOnly = true; cook.ph = i * 3;
    });
    // mélange déterministe de l'ordre d'arrivée
    const rnd = rng(77);
    const refs = folks.filter(f => f.kind === 'refugee');
    const idx = refs.map((_, i) => i).sort(() => rnd() - 0.5);
    refs.forEach((f, i) => { f.order = idx[i]; });
    // rang de chacun à l'intérieur de sa zone : permet de ne remplir
    // qu'une partie d'une zone selon le scénario
    const parZone = {};
    refs.forEach(f => { (parZone[f.zone] = parZone[f.zone] || []).push(f); });
    Object.values(parZone).forEach(list => {
      list.sort((a, b) => a.order - b.order);
      list.forEach((f, i) => { f.zFrac = (i + 0.5) / list.length; });
    });

    // =====================================================================
    //  PANNEAUX D'ENTRÉE : PLAN DES SECTEURS ET SCÉNARIO EN COURS
    // =====================================================================
    const liveSect = makeLive(640, 420);
    const liveScen = makeLive(640, 420);
    const mkWallPanel = (lv, z, id, label, lblY) => {
      const g = new T.Group();
      const fr = box(0.09, 1.72, 3.0, 0x111827, { metalness: 0.5 });
      fr.position.set(-7.9, 3.1, z);
      const sc = screenPlane(2.9, 1.6, lv.tex);
      sc.rotation.y = Math.PI / 2;
      sc.position.set(-7.83, 3.1, z);
      g.add(fr, sc);
      parent.add(g);
      registerGroupPickable(g, id);
      const l = new T.Group(); l.position.set(-7.6, 0, z); parent.add(l);
      lbl(l, label, lblY);
    };
    mkWallPanel(liveSect, 2.6, 'abri-secteurs', 'Plan des 4 secteurs', 4.35);
    mkWallPanel(liveScen, 9.4, 'abri-scenarios', 'Scénario en cours', 4.35);

    // =====================================================================
    //  COMMANDE DU MODE (bouton HTML visible seulement dans la salle)
    // =====================================================================
    const panel2 = document.createElement('div');
    panel2.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const lab = document.createElement('span'); lab.textContent = 'Scénario :'; lab.style.marginRight = '4px';
    panel2.appendChild(lab);
    const btns = {};
    [['auto', 'Auto']].concat(SCENARIOS.map(x => [x.id, x.bouton])).forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refresh(); });
      panel2.appendChild(el); btns[b[0]] = el;
    });
    function refresh() {
      Object.keys(btns).forEach(k => {
        const on = S.mode === k;
        const sc = SCENARIOS.find(x => x.id === k);
        btns[k].style.background = on ? (sc ? sc.css : '#0f172a') : '#fff';
        btns[k].style.color = on ? '#fff' : '#51697d';
      });
    }
    refresh();
    document.body.appendChild(panel2);

    // =====================================================================
    //  ANIMATION
    // =====================================================================
    const lives = [
      { live: liveInfo, draw: drawInfo }, { live: liveEnergy, draw: drawEnergy },
      { live: liveMed, draw: drawMedic }, { live: liveCold, draw: drawCold }, { live: liveAmphi, draw: drawAmphi },
      { live: liveSect, draw: drawSecteurs }, { live: liveScen, draw: drawScenario }
    ].concat(classLives);
    let liveIdx = 0, liveTimer = 0;
    // lumières globales de la scène (assombries en alerte, restaurées en sortant)
    let sceneLights = null;
    const tmpV = new T.Vector3();

    function findSceneLights() {
      sceneLights = [];
      let root = parent;
      while (root.parent) root = root.parent;
      root.traverse(o => {
        if (o.isAmbientLight || o.isDirectionalLight) sceneLights.push({ l: o, base: o.intensity });
      });
    }
    function restoreLights() {
      if (!sceneLights) return;
      sceneLights.forEach(s => { s.l.intensity = s.base; });
    }

    function updateState(dt) {
      S.time += dt;
      const t = S.time;
      // mode auto : on fait défiler la veille puis les quatre crises
      if (S.mode === 'auto') {
        const cyc = ['veille', 'canicule', 'coupure', 'confinement'];
        S.scen = scenById(cyc[Math.floor(t / 70) % cyc.length]);
      } else {
        S.scen = scenById(S.mode);
      }
      if (S.scen !== S.scenPrev) { S.scenPrev = S.scen; S.aTime = 0; }
      S.alert = S.scen.id !== 'veille';
      S.a += ((S.alert ? 1 : 0) - S.a) * Math.min(1, dt * 1.6);
      if (S.alert) S.aTime += dt; else S.aTime = 0;
      const a = S.a;
      const sc = S.scen;
      const drain = sc.gen ? 0.22 : sc.id === 'confinement' ? 0.1 : 0.03;
      S.battery = S.alert ? Math.max(30, 100 - S.aTime * drain) : Math.min(100, S.battery + dt * 6);
      S.autonomy = S.battery * 0.72;
      S.solarKw = 6.2 + 1.6 * Math.sin(t * 0.3) + (sc.id === 'canicule' ? 2.6 : 0);
      S.water = S.alert ? Math.max(62, 98 - S.aTime * (sc.id === 'canicule' ? 0.9 : 0.5)) : Math.min(98, S.water + dt * 3);
      S.foodDays = 14;
      S.tInt = lerp(19, S.scen.id === 'canicule' ? 23.6 : 21.4, a) + 0.1 * Math.sin(t);
      const settled = folks.filter(f => f.kind === 'refugee' && f.settled).length;
      const staffOn = folks.filter(f => f.kind === 'staff' && f.group.visible).length;
      CLASSES.forEach(cl => { cl.n = folks.filter(f => f.classId === cl.id && f.settled).length; });
      S.occupants = settled + staffOn;
      S.co2 = lerp(520, 520 + 0.9 * S.occupants, a) + 25 * Math.sin(t * 0.8);
      S.hr = 74 + 6 * Math.sin(t * 0.7);
      S.cold = 3.8 + 0.2 * Math.sin(t * 0.5);
    }

    function updateLighting() {
      const a = S.a;
      const sc = S.scen;
      const d = a * sc.dark;                       // à quel point la salle s'assombrit
      const bk = a * sc.beacon;                    // intensité des feux de secours
      mainLights.forEach(l => {
        l.intensity = lerp(0.85, 0.09, d);
        l.color.setHex(sc.lumiere);
      });
      stripMat.emissiveIntensity = lerp(1, 0.02, d);
      stripMat.color.setRGB(lerp(1, 0.2, d), lerp(1, 0.2, d), lerp(1, 0.2, d));
      beacons.forEach((b, i) => {
        const pulse = 0.5 + 0.5 * Math.sin(S.time * 4 + i * 1.5);
        b.l.color.setHex(sc.beaconHex);
        b.bulb.material.color.setHex(sc.beaconHex);
        b.l.intensity = 1.6 * bk * (0.4 + 0.6 * pulse);
        b.bulb.visible = bk > 0.05;
        b.bulb.scale.setScalar(0.8 + 0.5 * pulse);
      });
      exitMat.color.setScalar(lerp(0.65, 1, a));
      if (!sceneLights) findSceneLights();
      sceneLights.forEach(s => { s.l.intensity = s.base * lerp(1, s.l.isAmbientLight ? 0.45 : 0.25, d); });
    }

    function updateMachines() {
      const a = S.a;
      // batteries : voyants qui descendent peu à peu
      batLeds.forEach(b => {
        const lvl = S.battery / 100 * 6;
        const on = b.k < lvl;
        const col = S.battery > 60 ? 0x22d38a : S.battery > 35 ? 0xf0a63e : 0xf87171;
        b.m.color.setHex(on ? col : 0x1f2937);
        b.m.emissive.setHex(on ? col : 0x000000);
        b.m.emissiveIntensity = on ? 0.9 + 0.1 * Math.sin(S.time * 3 + b.i) : 0;
      });
      // IA locale
      iaLeds.forEach(l => { l.m.emissiveIntensity = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(S.time * 6 + l.ph)); });
      // groupe électrogène
      gLed.material.color.setHex(S.scen.gen ? 0xf0a63e : 0x94a3b8);
      gen.position.x = 6.7 + (S.scen.gen ? 0.003 * Math.sin(S.time * 60) : 0);
      const genA = S.scen.gen ? a : 0;
      smoke.forEach(m => {
        const p = (S.time * 0.35 + m.userData.ph) % 1;
        m.visible = genA > 0.3;
        m.position.set(7.4 + Math.sin(S.time + m.userData.ph * 8) * 0.12, 4.0 + p * 0.6, -3.3);
        m.scale.setScalar(0.6 + p * 1.6);
        m.material.opacity = 0.4 * genA * (1 - p);
      });
      // solaire
      solarParts.forEach(m => {
        const p = (S.time * 0.4 + m.userData.off) % 1;
        m.position.set(4.0, 4.0 - p * 3.0, -5.7);
        if (p > 0.97) m.position.set(3.75, 1.0, -5.7);
      });
      // ventilation : ventilateur plus rapide en alerte, air dans la gaine
      fan.rotation.z += 0.08 + 0.5 * a * S.scen.vent;
      airParts.forEach(m => {
        const p = (S.time * (0.12 + 0.3 * a * S.scen.vent) + m.userData.off) % 1;
        m.position.set(7.1, 0.9 + p * 3.4, -1.6);
      });
      // niveaux d'eau
      waterLevels.forEach(w => {
        const h = 1.55 * (S.water / 100);
        w.liq.scale.y = h; w.liq.position.set(w.dx, 0.1 + h / 2, 0);
      });
      // porte, verrouillage et point d'eau : la grande différence visible
      const ferme = S.scen.porte === 'fermee';
      dLeaf.rotation.y = lerp(dLeaf.rotation.y, ferme ? 0.03 : 0.9, Math.min(1, 0.04));
      dBarre.visible = ferme && a > 0.4;
      dVerrou.visible = ferme && a > 0.4;
      surpSign.visible = ferme && a > 0.4;
      pointEau.visible = S.scen.eau && a > 0.25;
      eauLbl2.visible = pointEau.visible;
      // brumisateur
      const mistA = S.scen.id === 'canicule' ? a : a * 0.25;
      mist.forEach(m => {
        const p = (S.time * 0.45 + m.userData.ph) % 1;
        m.visible = mistA > 0.08;
        m.position.set(7.2 - p * 0.7, 1.55 - p * 0.4, 3.5 + m.userData.dz * p);
        m.material.opacity = 0.5 * mistA * (1 - p);
      });
    }

    function walkPose(p, sw, amt) {
      p.legL.hip.rotation.x = sw * 0.55 * amt; p.legR.hip.rotation.x = -sw * 0.55 * amt;
      p.legL.knee.rotation.x = Math.max(0, -sw) * 0.5 * amt; p.legR.knee.rotation.x = Math.max(0, sw) * 0.5 * amt;
    }

    const nRefug = folks.filter(f => f.kind === 'refugee').length;

    function updateFolks(dt) {
      const t = S.time;
      folks.forEach(p => {
        if (p.kind === 'refugee') updateRefugee(p, dt, t);
        else updateStaff(p, dt, t);
      });
    }

    function updateRefugee(p, dt, t) {
      const g = p.group;
      const taux = S.scen.zones[p.zone] ?? 1;
      const should = S.alert && p.zFrac <= taux && S.aTime > 1.0 + p.order * 0.06;
      if (!should) {
        if (g.visible) g.visible = false;
        p.state = 'away'; p.settled = false;
        return;
      }
      if (p.state === 'away') {
        p.state = 'walk'; p.pi = 1; p.x = p.path[0][0]; p.z = p.path[0][1];
        p.face = Math.PI / 2; g.visible = true;
        p.mesh.geometry = crowdGeo('stand', p.o);
        p.mesh.position.set(0, 0, 0); p.mesh.rotation.set(0, 0, 0);
        g.position.set(p.x, 0, p.z); g.rotation.set(0, p.face, 0);
        p.settled = false; p.tSettle = 0;
      }
      if (p.state === 'walk') {
        const tgt = p.path[p.pi];
        const dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.hypot(dx, dz);
        const step = p.speed * dt;
        if (d <= step) {
          p.x = tgt[0]; p.z = tgt[1]; p.pi++;
          if (p.pi >= p.path.length) { p.state = 'settle'; p.tSettle = 0; p.fromX = p.x; p.fromZ = p.z; p.fromFace = p.face; }
        } else { p.x += dx / d * step; p.z += dz / d * step; }
        const tf = Math.atan2(dx, dz);
        let df = tf - p.face; df = Math.atan2(Math.sin(df), Math.cos(df));
        p.face += df * Math.min(1, dt * 8);
        g.rotation.set(0, p.face, 0);
        g.position.set(p.x, 0, p.z);
        p.mesh.position.y = Math.abs(Math.sin(t * 7 + p.ph)) * 0.05;
        p.mesh.rotation.z = Math.sin(t * 7 + p.ph) * 0.05;
      } else if (p.state === 'settle') {
        p.tSettle += dt;
        const k = smooth(clamp01(p.tSettle / 1.0));
        p.mesh.position.y = 0; p.mesh.rotation.z = 0;
        if (p.dest.type === 'bed') {
          g.rotation.set(-k * Math.PI / 2, 0, 0);
          g.position.set(lerp(p.fromX, p.dest.x, k), lerp(0, p.dest.y + 0.11, k), lerp(p.fromZ, p.dest.z + 0.85, k));
        } else {
          if (p.mesh.geometry !== p.sitGeo) {
            p.sitGeo = crowdGeo('sit', Object.assign({}, p.o, { arm: p.dest.arms ?? -0.7 }));
            p.mesh.geometry = p.sitGeo;
          }
          const sf = p.dest.face ?? 0;
          g.rotation.set(0, p.fromFace + Math.atan2(Math.sin(sf - p.fromFace), Math.cos(sf - p.fromFace)) * k, 0);
          g.position.set(lerp(p.fromX, p.dest.x, k), 0, lerp(p.fromZ, p.dest.z, k));
        }
        if (k >= 1) { p.state = 'rest'; p.settled = true; }
      } else if (p.state === 'rest') {
        p.settled = true;
        if (p.dest.type === 'bed') g.position.y = p.dest.y + 0.11 + 0.012 * Math.sin(t * 1.8 + p.ph);
        else p.mesh.rotation.y = 0.12 * Math.sin(t * 0.4 + p.ph);
      }
    }

    function updateStaff(p, dt, t) {
      const g = p.group;
      if (p.alertOnly) {
        const on = S.a > 0.3;
        g.visible = on;
        if (!on) return;
      }
      if (p.role === 'security') {
        // veille : poste à la porte ; alerte : ronde dans le couloir
        const targetX = S.alert ? -6.0 + 2.5 * Math.sin(t * 0.15) : -7.0;
        const targetZ = S.alert ? 0.15 : 0.9;
        moveTo(p, targetX, targetZ, dt, 0.7);
        if (!p.moving) { p.armR.rotation.x = S.alert ? -1.9 + 0.1 * Math.sin(t * 2) : -0.1; p.armL.rotation.x = -0.15; }
        else p.armR.rotation.x = 0.45 * Math.sin(t * 6);
      } else if (p.role === 'nurse1') {
        // soignante au poste de tri
        p.face = 0; g.rotation.y = 0;
        p.armL.rotation.x = -0.9 + 0.2 * Math.sin(t * 2); p.armR.rotation.x = -1.1 + 0.1 * Math.sin(t * 1.4);
      } else if (p.role === 'nurse2') {
        // fait sa tournée entre les lits
        const wp = [[0.2, 3.7], [0.2, 5.4], [1.8, 5.4], [1.8, 3.7]];
        p.wpI = p.wpI ?? 0;
        const w = wp[p.wpI];
        moveTo(p, w[0], w[1], dt, 0.6);
        if (!p.moving) { p.wait = (p.wait || 0) + dt; if (p.wait > 2) { p.wait = 0; p.wpI = (p.wpI + 1) % wp.length; } }
        p.armL.rotation.x = -0.8; p.armR.rotation.x = -1.0;
      } else if (p.role === 'tech') {
        // technicien : ronde entre batteries et groupe électrogène
        const wp = S.alert ? [[5.6, -3.9], [6.0, -2.4], [5.2, -2.2]] : [[4.6, -4.2], [6.6, -4.2], [5.6, -3.9]];
        p.wpI = (p.wpI ?? 0) % wp.length;
        const w = wp[p.wpI];
        moveTo(p, w[0], w[1], dt, 0.55);
        if (!p.moving) { p.wait = (p.wait || 0) + dt; p.face = p.face; if (p.wait > 2.5) { p.wait = 0; p.wpI = (p.wpI + 1) % wp.length; } }
        p.armR.rotation.x = -1.0; p.armL.rotation.x = -0.2;
      } else if (p.role === 'operator') {
        g.position.y = -0.3;
        p.legL.hip.rotation.x = p.legR.hip.rotation.x = -Math.PI / 2;
        p.legL.knee.rotation.x = p.legR.knee.rotation.x = Math.PI / 2;
        p.armL.rotation.x = -1.2 + 0.05 * Math.sin(t * 6); p.armR.rotation.x = -1.2 + 0.05 * Math.sin(t * 5 + 1);
        p.head.rotation.y = 0.3 * Math.sin(t * 0.4);
        g.rotation.y = Math.PI;
      } else if (p.role === 'teacher') {
        const tx = p.hx + (Math.floor(t / 6 + p.ph) % 2 ? 0.8 : -0.8);
        moveTo(p, tx, p.hz, dt, 0.4);
        if (!p.moving) { p.armR.rotation.x = -1.3 + 0.25 * Math.sin(t * 1.7 + p.ph); p.armL.rotation.x = -0.4; }
        else { p.armR.rotation.x = 0.3 * Math.sin(t * 5); p.armL.rotation.x = -0.3 * Math.sin(t * 5); }
      } else if (p.role === 'cook') {
        p.armL.rotation.x = -1.0 + 0.2 * Math.sin(t * 2.2); p.armR.rotation.x = -1.1 + 0.2 * Math.sin(t * 1.7 + 1);
        p.head.rotation.y = 0.3 * Math.sin(t * 0.5);
      } else if (p.role === 'carrier') {
        // aller-retour avec une caisse entre les étagères et l'infirmerie
        const xa = -4.0, xb = 0.5;
        p.x += p.dir * 0.8 * dt;
        if (p.x > xb) { p.x = xb; p.dir = -1; } if (p.x < xa) { p.x = xa; p.dir = 1; }
        p.z = 0.0 + 0.0;
        g.position.set(p.x, 0, p.z);
        g.rotation.y = p.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        walkPose(p, Math.sin(t * 6 + p.ph0 * 2), 1);
      }
    }

    function moveTo(p, x, z, dt, speed) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      const g = p.group;
      if (d > 0.06) {
        p.moving = true;
        const step = Math.min(d, speed * dt);
        p.x += dx / d * step; p.z += dz / d * step;
        const tf = Math.atan2(dx, dz);
        let df = tf - p.face; df = Math.atan2(Math.sin(df), Math.cos(df));
        p.face += df * Math.min(1, dt * 6);
        g.position.set(p.x, 0, p.z); g.rotation.y = p.face;
        walkPose(p, Math.sin(S.time * 6 + p.ph), 1);
      } else {
        p.moving = false;
        walkPose(p, 0, 0);
        if (p.restFace !== undefined) { p.face += Math.atan2(Math.sin(p.restFace - p.face), Math.cos(p.restFace - p.face)) * Math.min(1, dt * 4); }
        g.rotation.y = p.face;
      }
    }

    function updateLives(dt) {
      liveTimer += dt;
      if (liveTimer < 0.06) return;
      liveTimer = 0;
      const l = lives[liveIdx % lives.length];
      liveIdx++;
      l.draw(l.live.ctx, l.live.w, l.live.h, S);
      l.live.tex.needsUpdate = true;
    }

    let wasVisible = false;
    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      panel2.style.display = parent.visible ? 'flex' : 'none';
      if (!parent.visible) {
        if (wasVisible) { restoreLights(); wasVisible = false; }
        return;
      }
      wasVisible = true;
      updateState(dt);
      updateLighting();
      updateMachines();
      updateFolks(dt);
      updateLives(dt);
    };
    lives.forEach(l => { l.draw(l.live.ctx, l.live.w, l.live.h, S); l.live.tex.needsUpdate = true; });
  },

  update() {
    if (this._tick) this._tick();
  }
};
