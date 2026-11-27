// =====================================================================
//  CENTRE DE DONNÉES SOUVERAIN — NIVEAU -2 — SCÉNARIO 2050
//  Bâtiment Eiffel · CentraleSupélec
//
//  Le calcul a été séparé de la salle de contrôle : les machines vivent
//  ici, sous terre, dans une salle fermée, fraîche et silencieuse.
//  La salle de contrôle (niveau 0) ne garde que la supervision.
//
//  Zones (repère local, x vers la droite, z vers la caméra) :
//   - Sas biométrique (mur de gauche) : accès contrôlé à la zone souveraine.
//   - Allées de baies (centre) : 3 rangées de 10 baies à refroidissement
//     liquide, allée froide confinée sous un plafond vitré.
//   - Bacs à immersion (devant droite) : calcul immergé dans un fluide.
//   - Local électrique (fond droite) : onduleurs, batteries, tableau général.
//   - Récupération de chaleur (droite) : collecteurs et colonnes vers le
//     bâtiment ; en hiver la chaleur chauffe Eiffel, en été elle part au sol.
//   - Archive froide hors-ligne (fond gauche) : copies de sauvegarde
//     déconnectées du réseau.
//
//  Charge : ÉCO (nuit) · SERVICE (journée) · ENTRAÎNEMENT (pleine charge).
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
    g.font = `700 ${i === 0 ? Math.floor(h * 0.3) : Math.floor(h * 0.2)}px ${FONT_T}`;
    g.fillText(ln, w / 2, (h / (lines.length + 1)) * (i + 1) + 2);
  });
  return canvasTex(c);
}
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x9fd8ee, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0.1, depthWrite: false
});

// ---------------------------------------------------------------------
//  Fusion de géométries (mobilier répété en un seul mesh)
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
const _tmpV = new THREE.Vector3(), _tmpQ = new THREE.Quaternion(), _tmpE = new THREE.Euler(), _one = new THREE.Vector3(1, 1, 1);
function bbox(b, w, h, d, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = new THREE.Matrix4().compose(_tmpV.set(x, y, z), _tmpQ.setFromEuler(_tmpE.set(rx, ry, rz)), _one);
  b.push({ geo: boxG(w, h, d), m, c: new THREE.Color(color) });
}
function bflush(b, parent, pickId, o = {}) {
  if (!b.length) return null;
  const mesh = new THREE.Mesh(mergeParts(b), new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: o.roughness ?? 0.6, metalness: o.metalness ?? 0.3
  }));
  mesh.receiveShadow = true; mesh.castShadow = true;
  parent.add(mesh);
  if (pickId) registerPickable(mesh, pickId);
  return mesh;
}

// ---------------------------------------------------------------------
//  Textures
// ---------------------------------------------------------------------
function floorTexture() {
  const PPM = 70, W = 26 * PPM, H = 18 * PPM;      // x : -13..13 ; z : -9..9
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const X = x => (x + 13) * PPM, Y = z => (z + 9) * PPM;
  g.fillStyle = '#2b3443'; g.fillRect(0, 0, W, H);
  const r = rng(11);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = `rgba(255,255,255,${0.012 + r() * 0.02})`;
    g.fillRect(r() * W, r() * H, 3 + r() * 9, 3 + r() * 9);
  }
  // dalles techniques 60 x 60 cm
  g.strokeStyle = 'rgba(148,163,184,0.22)'; g.lineWidth = 2;
  for (let x = -13; x <= 13; x += 0.6) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); }
  for (let z = -9; z <= 9; z += 0.6) { g.beginPath(); g.moveTo(0, Y(z)); g.lineTo(W, Y(z)); g.stroke(); }
  const zone = (x1, z1, x2, z2, col, label, lc) => {
    g.fillStyle = col; g.fillRect(X(x1), Y(z1), X(x2) - X(x1), Y(z2) - Y(z1));
    g.strokeStyle = lc; g.lineWidth = 4; g.strokeRect(X(x1), Y(z1), X(x2) - X(x1), Y(z2) - Y(z1));
    txt(g, label, (X(x1) + X(x2)) / 2, Y(z2) - 14, 22, lc, 700, FONT_T, 'center');
  };
  zone(-12.6, -8.6, -8.2, -3.4, 'rgba(167,139,250,0.14)', 'ARCHIVE FROIDE', 'rgba(221,214,254,0.9)');
  zone(-12.6, -2.6, -8.2, 4.6, 'rgba(34,211,138,0.10)', 'SAS BIOMÉTRIQUE', 'rgba(167,243,208,0.9)');
  zone(-7.4, -8.6, 4.6, 6.4, 'rgba(58,168,255,0.10)', 'ALLÉES DE BAIES · ALLÉE FROIDE CONFINÉE', 'rgba(186,230,253,0.85)');
  zone(5.4, -8.6, 12.6, -2.0, 'rgba(240,166,62,0.16)', 'LOCAL ÉLECTRIQUE', 'rgba(253,230,138,0.9)');
  zone(5.4, -1.2, 12.6, 2.6, 'rgba(239,107,58,0.14)', 'RÉCUPÉRATION DE CHALEUR', 'rgba(254,215,170,0.9)');
  zone(5.4, 3.4, 12.6, 8.6, 'rgba(45,212,191,0.13)', 'BACS À IMMERSION', 'rgba(153,246,228,0.9)');
  // allée froide marquée au sol
  g.fillStyle = 'rgba(56,189,248,0.16)';
  [-4.3, -0.1, 4.1].forEach(x => g.fillRect(X(x - 0.95), Y(-8.2), 1.9 * PPM, 13.8 * PPM));
  g.fillStyle = 'rgba(74,222,128,0.8)';
  for (let x = 4.0; x > -11.5; x -= 1.3) {
    g.beginPath();
    g.moveTo(X(x - 0.38), Y(7.6)); g.lineTo(X(x + 0.1), Y(7.38)); g.lineTo(X(x + 0.1), Y(7.82)); g.closePath(); g.fill();
  }
  txt(g, 'SORTIE →', X(-10.6), Y(8.2), 20, 'rgba(74,222,128,0.9)', 700, FONT_T, 'center');
  return canvasTex(c);
}

// Façade des baies : LED et activité de calcul, redessinée en direct
function drawRackFront(ctx, w, h, s) {
  const r = rng(5);
  ctx.fillStyle = '#0a0e15'; ctx.fillRect(0, 0, w, h);
  const load = s.load;
  for (let u = 0; u < 21; u++) {
    const y = 6 + u * (h - 12) / 21;
    ctx.fillStyle = '#141a24';
    ctx.fillRect(4, y, w - 8, (h - 12) / 21 - 3);
    // poignée
    ctx.fillStyle = '#2b3443';
    ctx.fillRect(w - 20, y + 3, 12, (h - 12) / 21 - 9);
    for (let i = 0; i < 9; i++) {
      const a = r();
      const on = a < 0.25 + load * 0.6;
      const blink = Math.sin(s.time * (3 + a * 9) + u * 2.1 + i) > (1 - load * 1.4);
      let col;
      if (!on) col = '#1f2937';
      else if (i < 5) col = blink ? '#9ef0c6' : '#22d38a';
      else if (i < 7) col = blink ? '#9ad4ff' : '#3aa8ff';
      else col = load > 0.75 ? (blink ? '#ffd9a0' : '#f0a63e') : '#2a3545';
      ctx.fillStyle = col;
      ctx.fillRect(10 + i * 10, y + 4, 7, (h - 12) / 21 - 11);
    }
  }
  return ctx;
}

function frame(ctx, w, h, title, accent, status) {
  ctx.fillStyle = '#080f1a'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 40);
  txt(ctx, title, 14, 27, 20, '#06101c', 700, FONT_T);
  txt(ctx, status, w - 14, 26, 15, '#06101c', 700, FONT_M, 'right');
  ctx.strokeStyle = 'rgba(120,170,220,0.3)'; ctx.lineWidth = 2; ctx.strokeRect(1, 1, w - 2, h - 2);
}

function drawCharge(ctx, w, h, s) {
  frame(ctx, w, h, 'CHARGE DU CLUSTER', '#3aa8ff', s.modeLabel.toUpperCase());
  txt(ctx, fmt(s.gpuUsed) + ' / 480', 16, 94, 44, '#e2e8f0', 700, FONT_T);
  txt(ctx, 'accélérateurs actifs', 16, 118, 14, '#94a3b8', 500);
  // histogramme des 24 dernières heures
  const base = h - 24;
  for (let i = 0; i < 24; i++) {
    const v = 0.25 + 0.6 * Math.abs(Math.sin(i * 0.7 + s.time * 0.08)) * (0.5 + s.load * 0.6);
    const bh = v * 110;
    ctx.fillStyle = i > 20 ? '#3aa8ff' : '#1e3a5f';
    ctx.fillRect(16 + i * 19, base - bh, 14, bh);
  }
  txt(ctx, 'Jetons servis : ' + fmt(s.tokens) + ' M/h', 16, 160, 17, '#a78bfa', 700);
  txt(ctx, '24 h de charge · usage interne uniquement', 16, h - 6, 13, '#64748b', 500);
}

function drawThermique(ctx, w, h, s) {
  frame(ctx, w, h, 'THERMIQUE & CHALEUR', '#ef6b3a', s.winter ? 'HIVER' : 'CANICULE');
  const rows = [
    ['Eau froide entrée', fmt(s.tIn, 1) + ' °C', '#3aa8ff'],
    ['Eau chaude sortie', fmt(s.tOut, 1) + ' °C', '#ef6b3a'],
    ['Chaleur récupérée', fmt(s.heatKw) + ' kW', '#f0a63e'],
    ['Air de la salle', fmt(s.tAir, 1) + ' °C', '#7dd3fc'],
    ['PUE', fmt(s.pue, 2), s.pue < 1.15 ? '#22d38a' : '#f0a63e']
  ];
  rows.forEach((r, i) => {
    txt(ctx, r[0], 16, 74 + i * 28, 15, '#cbd5e1', 600);
    txt(ctx, r[1], w - 16, 74 + i * 28, 18, r[2], 700, FONT_T, 'right');
  });
  txt(ctx, s.winter ? 'Chaleur envoyée au chauffage du bâtiment'
                    : 'Chaleur évacuée par le géocooling et la toiture', 16, h - 36, 14, '#fde68a', 600);
  txt(ctx, 'Refroidissement liquide direct · pas de climatisation', 16, h - 10, 13, '#64748b', 500);
}

function drawSouverain(ctx, w, h, s) {
  frame(ctx, w, h, 'SOUVERAINETÉ & ACCÈS', '#a78bfa', 'LOCAL');
  const lines = [
    ['Données hébergées', 'sur le campus', '#22d38a'],
    ['Liens vers l\'extérieur', 'aucun pour le calcul', '#22d38a'],
    ['Modèle utilisé', 'entraîné sur place', '#a78bfa'],
    ['Entrées dans la salle', fmt(s.entries) + ' aujourd\'hui', '#e2e8f0'],
    ['Dernier audit', 'il y a ' + fmt(s.auditDays) + ' jours', '#cbd5e1']
  ];
  lines.forEach((l, i) => {
    txt(ctx, l[0], 16, 74 + i * 28, 15, '#94a3b8', 600);
    txt(ctx, l[1], w - 16, 74 + i * 28, 16, l[2], 700, FONT_M, 'right');
  });
  txt(ctx, 'Aucun abonnement extérieur · aucune donnée ne sort', 16, h - 10, 13, '#c4b5fd', 600);
}

function drawStockage(ctx, w, h, s) {
  frame(ctx, w, h, 'STOCKAGE & ARCHIVE', '#22d38a', 'OK');
  txt(ctx, fmt(s.storage, 1) + ' Po', 16, 92, 40, '#e2e8f0', 700, FONT_T);
  txt(ctx, 'données de recherche et d\'enseignement', 16, 116, 13, '#94a3b8', 500);
  const bars = [['En ligne', 0.72, '#3aa8ff'], ['Archive froide', 0.41, '#a78bfa'], ['Copie hors-ligne', 0.38, '#22d38a']];
  bars.forEach((b, i) => {
    txt(ctx, b[0], 16, 152 + i * 30, 14, '#cbd5e1', 600);
    ctx.fillStyle = '#152033'; ctx.fillRect(150, 140 + i * 30, w - 170, 14);
    ctx.fillStyle = b[2]; ctx.fillRect(150, 140 + i * 30, (w - 170) * b[1], 14);
  });
  txt(ctx, 'Trois copies, dont une déconnectée du réseau', 16, h - 10, 13, '#64748b', 500);
}

// Journal de ce que l'IA a fait toute seule pendant la nuit
const JOURNAL = [
  ['23:41', 'Charge d\'entraînement décalée sur les heures creuses', '#3aa8ff'],
  ['01:07', 'Baie B7 isolée : ventilateur hors tolérance', '#f0a63e'],
  ['01:08', 'Travaux de B7 répartis sur B4 et B9', '#22d38a'],
  ['02:19', 'Débit de la boucle froide réduit de 12 %', '#3aa8ff'],
  ['03:52', 'Portique 1 : carte remplacée sur la baie B7', '#f0a63e'],
  ['04:40', 'Chaleur renvoyée au chauffage du bâtiment', '#ef6b3a'],
  ['05:26', 'Copie hors-ligne vérifiée : conforme', '#a78bfa'],
  ['06:03', 'Montée en charge pour la journée', '#22d38a']
];

function drawAutopilote(ctx, w, h, s) {
  ctx.fillStyle = '#070d16'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#22d38a'; ctx.fillRect(0, 0, w, 54);
  txt(ctx, 'PILOTE AUTOMATIQUE', 18, 37, 28, '#06101c', 700, FONT_T);
  txt(ctx, 'SALLE SANS PERSONNEL', w - 18, 35, 17, '#06101c', 700, FONT_M, 'right');

  // trois compteurs : c'est là que se lit « c'est l'IA qui tient la salle »
  const cps = [
    [fmt(Math.round(1180 + s.time * 0.4)), 'décisions prises seule aujourd\'hui', '#e2e8f0'],
    ['0', 'intervention humaine aujourd\'hui', '#22d38a'],
    ['42 j', 'depuis la dernière entrée dans la salle', '#a78bfa']
  ];
  cps.forEach((c, i) => {
    const x = 18 + i * 232;
    ctx.fillStyle = '#0f1d30'; ctx.fillRect(x, 70, 218, 104);
    txt(ctx, c[0], x + 14, 128, 40, c[2], 700, FONT_T);
    const words = c[1].split(' ');
    let line = '', out = [];
    words.forEach(wd => { if ((line + wd).length > 24) { out.push(line); line = ''; } line += wd + ' '; });
    out.push(line);
    out.forEach((ln, k) => txt(ctx, ln, x + 14, 148 + k * 15, 12, '#94a3b8', 500));
  });

  // journal des actions de la nuit, qui défile lentement
  txt(ctx, 'CE QUE L\'IA A FAIT CETTE NUIT, SANS PERSONNE', 18, 202, 15, '#94a3b8', 700);
  const dec = Math.floor(s.time / 4) % JOURNAL.length;
  for (let i = 0; i < 6; i++) {
    const e = JOURNAL[(dec + i) % JOURNAL.length];
    const y = 232 + i * 30;
    ctx.fillStyle = e[2]; ctx.fillRect(18, y - 13, 4, 20);
    txt(ctx, e[0], 32, y, 17, e[2], 700);
    txt(ctx, e[1], 98, y, 16, i === 0 ? '#f8fafc' : '#cbd5e1', 600);
  }
  txt(ctx, 'Arbitrage humain demandé : aucun · la salle de contrôle peut couper à tout moment', 18, h - 14, 14, '#64748b', 500);
}

// ---------------------------------------------------------------------
//  Techniciens
// ---------------------------------------------------------------------
const SKINS = [0xf1c27d, 0xe2b48c, 0xc68642, 0x8d5524, 0xffdbac];
const HAIRS = [0x27272a, 0x6b4a2b, 0xb8b8b8, 0x8b5a2b, 0xd4a017];
function makeTech(o) {
  const T = THREE;
  const g = new T.Group();
  const upper = new T.Group();
  upper.position.y = 0.82;
  g.add(upper);
  const add = (w, h, d, col, x, y, z, parentG) => {
    const m = new T.Mesh(boxG(w, h, d), stdMat(col, { roughness: 0.8, metalness: 0 }));
    m.position.set(x, y, z); m.castShadow = true; (parentG || upper).add(m);
    return m;
  };
  add(0.36, 0.56, 0.2, o.shirt, 0, 0.28, 0);
  add(0.385, 0.46, 0.225, o.vest, 0, 0.27, 0);
  add(0.39, 0.035, 0.23, 0xe5e7eb, 0, 0.2, 0);
  add(0.39, 0.035, 0.23, 0xe5e7eb, 0, 0.34, 0);
  const head = new T.Group(); head.position.y = 0.72; upper.add(head);
  const hm = new T.Mesh(new T.SphereGeometry(0.13, 12, 10), stdMat(o.skin, { roughness: 0.65 }));
  head.add(hm);
  const hair = new T.Mesh(new T.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), stdMat(o.hair, { roughness: 0.85 }));
  hair.position.y = 0.02; head.add(hair);
  if (o.helmet) {
    const hat = new T.Mesh(new T.SphereGeometry(0.15, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), stdMat(o.helmet, { roughness: 0.4 }));
    hat.position.y = 0.025; head.add(hat);
  }
  if (o.headset) {
    const hs = new T.Mesh(new T.TorusGeometry(0.14, 0.018, 6, 14, Math.PI), stdMat(0x1f2937, { roughness: 0.5 }));
    hs.rotation.y = Math.PI / 2; hs.position.y = 0.03; head.add(hs);
  }
  const mkArm = sx => {
    const piv = new T.Group();
    piv.position.set(sx * 0.24, 0.5, 0);
    add(0.1, 0.5, 0.11, o.shirt, 0, -0.22, 0, piv);
    const hand = new T.Mesh(new T.SphereGeometry(0.05, 8, 8), stdMat(o.skin, { roughness: 0.65 }));
    hand.position.y = -0.48; piv.add(hand);
    upper.add(piv);
    return piv;
  };
  const armL = mkArm(-1), armR = mkArm(1);
  const mkLeg = sx => {
    const hip = new T.Group();
    hip.position.set(sx * 0.09, 0.82, 0);
    add(0.14, 0.41, 0.15, o.pants, 0, -0.205, 0, hip);
    const knee = new T.Group(); knee.position.y = -0.41;
    add(0.13, 0.41, 0.14, o.pants, 0, -0.205, 0, knee);
    add(0.15, 0.07, 0.25, 0x1f2937, 0, -0.4, 0.04, knee);
    hip.add(knee); g.add(hip);
    return { hip, knee };
  };
  return { group: g, upper, head, armL, armR, legL: mkLeg(-1), legR: mkLeg(1), x: 0, z: 0, face: 0, moving: false, ph: Math.random() * 9 };
}

// ---------------------------------------------------------------------
//  Salle
// ---------------------------------------------------------------------
export const dataCenterRoom = {
  id: 'datacenter',
  position: { x: 0, y: 0, z: -17.75 },
  hotspotPos: { x: -4.5, y: 6.8, z: -30 },
  kicker: "Bâtiment Eiffel · Niveau -2 (Calcul) · Exploitation automatique · Scénario 2050",
  title: "Centre de données souverain — une salle sans personnel",
  legend: [
    { color: "#3aa8ff", label: "Baies & allée froide" },
    { color: "#f0a63e", label: "Portiques robotisés" },
    { color: "#2dd4bf", label: "Bacs à immersion" },
    { color: "#ef6b3a", label: "Chaleur & électricité" },
    { color: "#a78bfa", label: "Souveraineté & archive" }
  ],
  camPos: { x: 0 + 19.5, y: 14.0, z: -17.75 + 23.5 },
  lookAt: { x: 0 - 0.4, y: 0.8, z: -17.75 - 0.4 },

  content: {
    "dc-baies": { tag: "CALCUL", accent: "#3aa8ff", title: "Baies de calcul", desc: "Trente baies d'accélérateurs refroidis directement par eau : c'est ici que vit le modèle d'IA du campus, séparé de la salle de contrôle du niveau 0.", items: ["480 accélérateurs au total", "Refroidissement liquide à la puce, sans climatisation", "Charge modulée selon l'heure et le prix de l'électricité"] },
    "dc-allee": { tag: "CALCUL", accent: "#3aa8ff", title: "Allée froide confinée", desc: "L'air frais est enfermé entre deux rangées de baies sous un plafond vitré : rien ne se mélange, donc rien n'est gaspillé.", items: ["Confinement vitré et portes en bout d'allée", "Air soufflé à environ 24 °C", "Les baies aspirent par l'avant, rejettent derrière"] },
    "dc-immersion": { tag: "CALCUL", accent: "#2dd4bf", title: "Bacs à immersion", desc: "Les machines les plus denses plongent dans un fluide isolant qui emporte la chaleur bien mieux que l'air : c'est la solution retenue en 2050 pour l'entraînement des modèles.", items: ["Fluide diélectrique, aucun ventilateur", "Densité très élevée au mètre carré", "Chaleur récupérée à plus de 50 °C"] },
    "dc-chaleur": { tag: "THERMIQUE", accent: "#ef6b3a", title: "Récupération de chaleur", desc: "Collecteurs et colonnes qui remontent vers le bâtiment : en hiver la chaleur des calculs chauffe Eiffel, en été elle part dans le sol par le géocooling.", items: ["Eau chaude de sortie autour de 54 °C", "Hiver : chauffage du bâtiment", "Canicule : évacuation par le sol et la toiture"] },
    "dc-electrique": { tag: "ÉNERGIE", accent: "#f0a63e", title: "Local électrique", desc: "Onduleurs, batteries et tableau général : le calcul ne tombe jamais d'un coup, et il s'efface devant l'abri de résilience en cas de crise.", items: ["Onduleurs et batteries pour la coupure", "Priorité donnée à l'abri et aux soins", "Le cluster se met en veille en mode alerte"] },
    "dc-sas": { tag: "ACCÈS", accent: "#22d38a", title: "Sas biométrique", desc: "Seule entrée de la salle, et elle sert rarement : personne ne travaille ici. On n'entre que pour une intervention que les portiques ne savent pas faire, et chaque passage est enregistré.", items: ["Salle sans personnel en fonctionnement normal", "Accès nominatif et tracé", "Dernière entrée : il y a plus d'un mois"] },
    "dc-archive": { tag: "SOUVERAINETÉ", accent: "#a78bfa", title: "Archive froide hors-ligne", desc: "Copies de sauvegarde rangées sur bandes et physiquement déconnectées du réseau : ni une panne ni une attaque informatique ne peut les atteindre.", items: ["Trois copies, dont une hors-ligne", "Données de recherche et d'enseignement", "Robot de rangement des bandes"] },
    "dc-ecrans": { tag: "SUPERVISION", accent: "#3aa8ff", title: "Mur de supervision", desc: "Les quatre écrans que l'on retrouve aussi dans la salle de contrôle : charge, thermique, souveraineté et stockage. Personne ne les regarde d'ici : ils sont là pour les rares visites.", items: ["Charge des accélérateurs et jetons servis", "Températures et chaleur récupérée", "Lus depuis la salle de contrôle du niveau 0"] },
    "dc-robots": { tag: "EXPLOITATION", accent: "#f0a63e", title: "Portiques de maintenance", desc: "Deux portiques roulent sur des rails au-dessus des allées froides. Quand l'IA isole une baie, le portique s'y rend, son bras extrait la carte en défaut et en remet une neuve. Personne ne descend pour ça.", items: ["Changement de carte sans arrêter le calcul", "Déclenché par l'IA, pas par un planning", "La lumière ne s'allume que là où il travaille"] },
    "dc-capteurs": { tag: "EXPLOITATION", accent: "#f0a63e", title: "Surveillance automatique", desc: "Des caméras et des capteurs de plafond balaient les rangées en continu : température, bruit, vibration, fuite. C'est ce qui remplace la ronde du technicien.", items: ["Balayage permanent des trois rangées", "Détection de fuite et de point chaud", "Carte thermique remontée à la salle de contrôle"] },
    "dc-autopilote": { tag: "EXPLOITATION", accent: "#22d38a", title: "Pilote automatique", desc: "La salle tourne seule. L'écran donne le nombre de décisions que l'IA a prises sans personne, le nombre d'interventions humaines du jour et depuis combien de temps plus aucun humain n'est entré.", items: ["Aucune intervention humaine la plupart des jours", "Journal lisible de chaque décision prise la nuit", "La salle de contrôle garde le droit de couper"] },
    "dc-liaison": { tag: "RÉSEAU", accent: "#a78bfa", title: "Liaison vers la salle de contrôle", desc: "Faisceau de fibres qui remonte au niveau 0 : la salle de contrôle pilote et surveille, mais aucune machine n'y reste.", items: ["Le bruit et la chaleur restent au niveau -2", "La supervision reste accessible à tous", "Coupure physique possible depuis le haut"] }
  },

  build(parent) {
    const T = THREE;
    const S = {
      time: 0, last: performance.now(), mode: 'auto', load: 0.55, loadTarget: 0.55,
      modeLabel: 'Service', winter: true, gpuUsed: 260, tokens: 42, tIn: 32, tOut: 54,
      heatKw: 310, tAir: 24, pue: 1.08, entries: 6, auditDays: 12, storage: 18.4
    };

    // ---------------- structure ----------------
    const floor = new T.Mesh(new T.PlaneGeometry(26, 18), new T.MeshStandardMaterial({ map: floorTexture(), roughness: 0.7 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true;
    parent.add(floor);

    const wallTex = concreteWallTexture('CENTRE DE DONNÉES · NIVEAU -2');
    wallTex.wrapS = T.RepeatWrapping; wallTex.repeat.set(1.6, 1);
    const wallBack = box(26, 4.6, 0.2, 0x8b949f, { map: wallTex, roughness: 0.85 });
    wallBack.position.set(0, 2.3, -9.0);
    const wallLeft = box(0.2, 4.6, 18, 0x8b949f, { roughness: 0.85 });
    wallLeft.position.set(-13.0, 2.3, 0);
    parent.add(wallBack, wallLeft);

    const struct = [];
    [[-7.9, -0.9], [5.0, -0.9]].forEach(p => bbox(struct, 0.5, 4.6, 0.5, 0x79828d, p[0], 2.3, p[1]));
    // chemins de câbles au plafond
    [-5.5, -1.0, 3.5].forEach(x => {
      bbox(struct, 0.5, 0.09, 14.2, 0x546070, x, 3.9, -1.4);
      for (let z = -7.6; z <= 4.6; z += 1.6) bbox(struct, 0.07, 0.6, 0.07, 0x546070, x, 4.2, z);
    });
    bflush(struct, parent, null, { roughness: 0.75, metalness: 0.35 });

    // ---------------- éclairage ----------------
    const mainLights = [[-5, 4.0, -3], [2, 4.0, 2], [9, 4.0, -4], [-10, 4.0, 2]].map(q => {
      const l = new T.PointLight(0xdbeafe, 0.12, 26);
      l.position.set(q[0], q[1], q[2]);
      parent.add(l);
      return l;
    });
    const aisleGlow = new T.PointLight(0x5ab6ff, 0.5, 16);
    aisleGlow.position.set(-1.0, 2.0, -1.5);
    parent.add(aisleGlow);
    // les réglettes restent éteintes : elles ne servent qu'aux rares visites
    const stripMat = new T.MeshStandardMaterial({ color: 0x2c3340, emissive: 0xffffff, emissiveIntensity: 0.04 });
    [-5.5, -1.0, 3.5].forEach(x => {
      for (let z = -7.0; z <= 4.5; z += 3.8) {
        const st = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 2.6), stripMat);
        st.position.set(x, 3.78, z);
        parent.add(st);
      }
    });

    // ---------------- baies de calcul ----------------
    const rackBatch = [];
    const liveRackA = makeLive(192, 420), liveRackB = makeLive(192, 420);
    const rackMatA = new T.MeshBasicMaterial({ map: liveRackA.tex, toneMapped: false });
    const rackMatB = new T.MeshBasicMaterial({ map: liveRackB.tex, toneMapped: false });
    const rackRows = [-5.5, -1.0, 3.5];
    const rackZ = [];
    for (let i = 0; i < 10; i++) rackZ.push(-7.5 + i * 1.3);
    const racksGrp = new T.Group();
    parent.add(racksGrp);
    rackRows.forEach((rx, ri) => {
      // la façade regarde l'allée froide : rangée 0 vers +x, rangée 1 vers -x et +x, rangée 2 vers -x
      rackZ.forEach((rz, zi) => {
        bbox(rackBatch, 1.1, 2.15, 1.2, 0x20242c, rx, 1.075, rz);
        bbox(rackBatch, 1.14, 0.08, 1.24, 0x39414e, rx, 2.17, rz);
        const faceDir = ri === 2 ? -1 : 1;
        const fr = new T.Mesh(new T.PlaneGeometry(1.0, 1.95), (zi + ri) % 2 ? rackMatA : rackMatB);
        fr.position.set(rx + faceDir * 0.561, 1.1, rz);
        fr.rotation.y = faceDir * Math.PI / 2;
        racksGrp.add(fr);
        if (ri === 1) {
          const fr2 = new T.Mesh(new T.PlaneGeometry(1.0, 1.95), (zi + 1) % 2 ? rackMatA : rackMatB);
          fr2.position.set(rx - 0.561, 1.1, rz);
          fr2.rotation.y = -Math.PI / 2;
          racksGrp.add(fr2);
        }
      });
      // collecteur d'eau en bout de rangée
      bbox(rackBatch, 1.1, 0.9, 0.7, 0x475569, rx, 0.45, 5.2);
    });
    bflush(rackBatch, racksGrp, 'dc-baies', { roughness: 0.45, metalness: 0.55 });
    const racksLbl = new T.Group(); racksLbl.position.set(-1.0, 0, 1.2); parent.add(racksLbl);
    addLabelAbove(racksLbl, '30 baies · 480 accélérateurs', 2.9);

    // allée froide confinée : plafond et portes vitrés
    const aisleGrp = new T.Group();
    parent.add(aisleGrp);
    [-3.25, 1.25].forEach(ax => {
      const roofG = new T.Mesh(new T.BoxGeometry(0.95, 0.05, 13.4), glassMat);
      roofG.position.set(ax - 0.72, 2.25, -1.3);
      const roofG2 = new T.Mesh(new T.BoxGeometry(0.95, 0.05, 13.4), glassMat);
      roofG2.position.set(ax + 0.72, 2.25, -1.3);
      aisleGrp.add(roofG2);
      const frameTop = box(2.5, 0.07, 0.07, 0x94a3b8, { metalness: 0.6 }); frameTop.position.set(ax, 2.3, -8.1);
      const frameTop2 = box(2.5, 0.07, 0.07, 0x94a3b8, { metalness: 0.6 }); frameTop2.position.set(ax, 2.3, 5.5);
      const doorG = new T.Mesh(new T.BoxGeometry(2.3, 2.2, 0.05), glassMat);
      doorG.position.set(ax, 1.1, 5.48);
      aisleGrp.add(roofG, frameTop, frameTop2, doorG);
      [-1.15, 1.15].forEach(dx => {
        const pst = box(0.07, 2.25, 0.07, 0x94a3b8, { metalness: 0.6 }); pst.position.set(ax + dx, 1.12, 5.48); aisleGrp.add(pst);
      });
    });
    registerGroupPickable(aisleGrp, 'dc-allee');
    const aisleLbl = new T.Group(); aisleLbl.position.set(-3.25, 0, 5.6); parent.add(aisleLbl);
    addLabelAbove(aisleLbl, 'Allée froide confinée', 3.3);

    // flux d'air frais dans les allées
    const airParts = [];
    const airMat = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.75, toneMapped: false });
    for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 6, 6), airMat);
      m.userData = { off: i / 26, ax: i % 2 ? -3.25 : 1.25, dx: (i % 5 - 2) * 0.35 };
      parent.add(m); airParts.push(m);
    }

    // ---------------- mur de supervision ----------------
    const lives = [];
    const screenWall = new T.Group();
    parent.add(screenWall);
    [['CHARGE', drawCharge], ['THERMIQUE', drawThermique], ['SOUVERAIN', drawSouverain], ['STOCKAGE', drawStockage]].forEach((d, i) => {
      const lv = makeLive(512, 300);
      const x = -5.6 + i * 2.85;
      const fr = box(2.7, 1.65, 0.08, 0x111827, { metalness: 0.5 }); fr.position.set(x, 3.4, -8.86);
      const sc = screenPlane(2.6, 1.52, lv.tex); sc.position.set(x, 3.4, -8.81);
      screenWall.add(fr, sc);
      lives.push({ live: lv, draw: d[1] });
    });
    registerGroupPickable(screenWall, 'dc-ecrans');

    // ---------------- écran « pilote automatique » (mur de gauche) --------
    const liveAuto = makeLive(700, 420);
    const autoGrp = new T.Group();
    const autoFr = box(0.1, 2.2, 3.6, 0x111827, { metalness: 0.5 });
    autoFr.position.set(-12.9, 2.6, 6.0);
    const autoScr = screenPlane(3.45, 2.06, liveAuto.tex);
    autoScr.rotation.y = Math.PI / 2;
    autoScr.position.set(-12.83, 2.6, 6.0);
    autoGrp.add(autoFr, autoScr);
    parent.add(autoGrp);
    registerGroupPickable(autoGrp, 'dc-autopilote');
    lives.push({ live: liveAuto, draw: drawAutopilote });
    const autoLbl = new T.Group(); autoLbl.position.set(-12.5, 0, 6.0); parent.add(autoLbl);
    addLabelAbove(autoLbl, 'Pilote automatique', 4.1);

    // ---------------- sas biométrique ----------------
    const sas = new T.Group();
    sas.position.set(-11.4, 0, 1.0);
    const sasFloorMat = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6 });
    const sasFloor = new T.Mesh(new T.PlaneGeometry(3.0, 3.2), sasFloorMat);
    sasFloor.rotation.x = -Math.PI / 2; sasFloor.position.set(0.4, 0.03, 0);
    sas.add(sasFloor);
    [-1.6, 1.6].forEach(dz => {
      const gl = new T.Mesh(new T.BoxGeometry(3.0, 2.4, 0.05), glassMat);
      gl.position.set(0.4, 1.2, dz);
      const fr = box(3.0, 0.07, 0.08, 0x94a3b8, { metalness: 0.6 }); fr.position.set(0.4, 2.4, dz);
      sas.add(gl, fr);
    });
    const tourn = new T.Group(); tourn.position.set(0.4, 0, 0);
    const tCol = cyl(0.14, 0.16, 1.0, 0x374151, { metalness: 0.6 }, 12); tCol.position.y = 0.5;
    tourn.add(tCol);
    const tArms = new T.Group(); tArms.position.y = 0.95;
    for (let i = 0; i < 3; i++) {
      const arm = cyl(0.035, 0.035, 0.75, 0x9ca3af, { metalness: 0.7 }, 8);
      arm.rotation.z = Math.PI / 2; arm.position.set(0.37, 0, 0);
      const ag = new T.Group(); ag.rotation.y = i * Math.PI * 2 / 3; ag.add(arm); tArms.add(ag);
    }
    tourn.add(tArms);
    sas.add(tourn);
    const reader = box(0.12, 0.3, 0.2, 0x0f172a, { metalness: 0.4 }); reader.position.set(1.5, 1.25, -0.5);
    const readerLed = new T.Mesh(new T.PlaneGeometry(0.14, 0.14), new T.MeshBasicMaterial({ color: 0x22d38a, toneMapped: false }));
    readerLed.rotation.y = Math.PI / 2; readerLed.position.set(1.57, 1.28, -0.5);
    sas.add(reader, readerLed);
    const sasSign = new T.Mesh(new T.PlaneGeometry(1.5, 0.56), new T.MeshBasicMaterial({ map: signTexture(['SALLE SANS PERSONNEL', 'accès sur intervention'], '#166534', '#ffffff', 448, 140), toneMapped: false }));
    sasSign.rotation.y = Math.PI / 2; sasSign.position.set(-1.45, 2.8, 0);
    sas.add(sasSign);
    parent.add(sas);
    registerGroupPickable(sas, 'dc-sas');
    const sasLbl = new T.Group(); sasLbl.position.set(-11.0, 0, 1.0); parent.add(sasLbl);
    addLabelAbove(sasLbl, 'Sas biométrique', 2.0);

    // ---------------- archive froide hors-ligne ----------------
    const arch = new T.Group();
    parent.add(arch);
    const archBatch = [];
    for (let i = 0; i < 4; i++) {
      const z = -7.9 + i * 1.25;
      bbox(archBatch, 3.2, 2.0, 0.85, 0x2f3a4a, -10.6, 1.0, z);
      for (let k = 0; k < 7; k++) bbox(archBatch, 3.0, 0.035, 0.88, 0x8a97a8, -10.6, 0.45 + k * 0.22, z);
    }
    bflush(archBatch, arch, 'dc-archive', { roughness: 0.6, metalness: 0.35 });
    // robot de rangement sur rail
    const archRail = box(0.12, 0.06, 5.2, 0x475569, { metalness: 0.6 }); archRail.position.set(-8.75, 0.05, -5.9);
    const archBot = box(0.5, 1.5, 0.5, 0xf0a63e, { metalness: 0.4 }); archBot.position.set(-8.75, 0.78, -7.5);
    const archBotHead = box(0.55, 0.14, 0.6, 0x1f2937); archBotHead.position.set(-8.75, 1.5, -7.5);
    arch.add(archRail, archBot, archBotHead);
    registerPickable(archBot, 'dc-archive');
    const archLbl = new T.Group(); archLbl.position.set(-10.6, 0, -5.9); parent.add(archLbl);
    addLabelAbove(archLbl, 'Archive froide hors-ligne', 2.6);
    const archOffline = new T.Mesh(new T.PlaneGeometry(1.7, 0.6), new T.MeshBasicMaterial({ map: signTexture(['HORS-LIGNE', 'aucune connexion réseau'], '#4c1d95', '#ede9fe', 384, 140), toneMapped: false }));
    archOffline.position.set(-10.6, 2.6, -8.86);
    parent.add(archOffline);

    // ---------------- local électrique ----------------
    const elec = new T.Group();
    parent.add(elec);
    const elecBatch = [];
    const upsLeds = [];
    for (let i = 0; i < 4; i++) {
      const x = 6.4 + i * 1.5;
      bbox(elecBatch, 1.2, 2.2, 0.9, 0x1e293b, x, 1.1, -8.0);
      bbox(elecBatch, 1.24, 0.08, 0.94, 0x334155, x, 2.22, -8.0);
      for (let k = 0; k < 5; k++) {
        const m = new T.MeshStandardMaterial({ color: 0x22d38a, emissive: 0x22d38a, emissiveIntensity: 0.9 });
        const led = new T.Mesh(new T.BoxGeometry(0.8, 0.055, 0.02), m);
        led.position.set(x, 0.75 + k * 0.22, -7.54);
        elec.add(led); upsLeds.push({ m, k, i });
      }
    }
    // batteries
    for (let i = 0; i < 3; i++) {
      const z = -5.6 + i * 1.1;
      bbox(elecBatch, 2.4, 1.6, 0.8, 0x273345, 11.2, 0.8, z);
      for (let k = 0; k < 4; k++) bbox(elecBatch, 2.3, 0.04, 0.84, 0x4b5a70, 11.2, 0.3 + k * 0.38, z);
    }
    // tableau général
    bbox(elecBatch, 0.9, 1.9, 0.35, 0x374151, 6.0, 0.95, -5.2);
    [0xdc2626, 0xf59e0b, 0x16a34a, 0x2563eb].forEach((c, i) => bbox(elecBatch, 0.13, 0.13, 0.06, c, 5.75 + i * 0.17, 1.35, -5.0));
    bflush(elecBatch, elec, 'dc-electrique', { roughness: 0.5, metalness: 0.45 });
    const elecLbl = new T.Group(); elecLbl.position.set(8.6, 0, -7.0); parent.add(elecLbl);
    addLabelAbove(elecLbl, 'Onduleurs & batteries', 2.8);
    const prioSign = new T.Mesh(new T.PlaneGeometry(2.0, 0.62), new T.MeshBasicMaterial({ map: signTexture(['PRIORITÉ À L\'ABRI', 'le calcul s\'efface en alerte'], '#b45309', '#ffffff', 448, 140), toneMapped: false }));
    prioSign.position.set(9.4, 3.2, -8.86);
    parent.add(prioSign);
    registerPickable(prioSign, 'dc-electrique');

    // ---------------- récupération de chaleur ----------------
    const heat = new T.Group();
    parent.add(heat);
    const pipeHot = stdMat(0xef6b3a, { emissive: 0xef6b3a, emissiveIntensity: 0.22, roughness: 0.4, metalness: 0.45 });
    const pipeCold = stdMat(0x3aa8ff, { emissive: 0x3aa8ff, emissiveIntensity: 0.22, roughness: 0.4, metalness: 0.45 });
    function pipeRun(pts, matP, rad) {
      const g = new T.Group();
      for (let i = 0; i < pts.length - 1; i++) {
        const a = new T.Vector3(...pts[i]), b = new T.Vector3(...pts[i + 1]);
        const d = new T.Vector3().subVectors(b, a);
        const m = new T.Mesh(new T.CylinderGeometry(rad, rad, d.length(), 10), matP);
        m.position.copy(a).add(b).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
        g.add(m);
        if (i > 0) {
          const j = new T.Mesh(new T.SphereGeometry(rad * 1.25, 8, 8), matP);
          j.position.copy(a); g.add(j);
        }
      }
      heat.add(g);
      return g;
    }
    // collecteurs en bout de rangées -> local thermique -> colonne vers le bâtiment
    const hotPts = [[-5.5, 0.9, 5.2], [-1.0, 0.9, 5.2], [3.5, 0.9, 5.2], [7.6, 0.9, 4.4], [7.6, 0.9, 1.0], [7.6, 4.3, 1.0]];
    const coldPts = [[9.3, 4.3, 1.0], [9.3, 0.6, 1.0], [9.3, 0.6, 5.0], [3.5, 0.6, 5.6], [-5.5, 0.6, 5.6]];
    pipeRun(hotPts, pipeHot, 0.1);
    pipeRun(coldPts, pipeCold, 0.1);
    // échangeur + pompes
    const ech = box(1.0, 1.6, 0.6, 0xcbd5e1, { metalness: 0.5 }); ech.position.set(8.45, 0.8, 1.0);
    heat.add(ech);
    [[7.6, 2.4], [9.3, 2.4]].forEach(q => {
      const p = cyl(0.22, 0.22, 0.4, 0x64748b, { metalness: 0.6 }, 12);
      p.position.set(q[0], 0.55, q[1]);
      const mot = cyl(0.14, 0.14, 0.35, 0x1f2937, { metalness: 0.5 }, 10);
      mot.rotation.z = Math.PI / 2; mot.position.set(q[0], 0.55, q[1] + 0.3);
      heat.add(p, mot);
    });
    registerGroupPickable(heat, 'dc-chaleur');
    const heatLbl = new T.Group(); heatLbl.position.set(8.45, 0, 1.0); parent.add(heatLbl);
    addLabelAbove(heatLbl, 'Chaleur vers le bâtiment', 3.0);
    const heatSign = new T.Mesh(new T.PlaneGeometry(1.9, 0.6), new T.MeshBasicMaterial({ map: signTexture(['↑ VERS LE BÂTIMENT', 'chauffage ou géocooling'], '#9a3412', '#ffffff', 448, 140), toneMapped: false }));
    heatSign.position.set(8.45, 4.0, 0.55);
    parent.add(heatSign);

    // particules dans les tuyaux
    function flowLine(pts) {
      const v = pts.map(p => new T.Vector3(...p));
      const segs = [], lens = [];
      let total = 0;
      for (let i = 0; i < v.length - 1; i++) { const d = v[i].distanceTo(v[i + 1]); segs.push([v[i], v[i + 1]]); lens.push(d); total += d; }
      return { segs, lens, total };
    }
    function flowAt(fl, u) {
      let d = u * fl.total;
      for (let i = 0; i < fl.segs.length; i++) {
        if (d <= fl.lens[i]) return fl.segs[i][0].clone().lerp(fl.segs[i][1], d / fl.lens[i]);
        d -= fl.lens[i];
      }
      return fl.segs[fl.segs.length - 1][1].clone();
    }
    const flowHot = flowLine(hotPts), flowCold = flowLine(coldPts);
    const flows = [];
    [[flowHot, 0xffb27a, 10], [flowCold, 0x9ad4ff, 10]].forEach(cfg => {
      const mt = new T.MeshBasicMaterial({ color: cfg[1], toneMapped: false });
      for (let i = 0; i < cfg[2]; i++) {
        const m = new T.Mesh(new T.SphereGeometry(0.07, 8, 8), mt);
        parent.add(m);
        flows.push({ m, fl: cfg[0], off: i / cfg[2] });
      }
    });

    // ---------------- bacs à immersion ----------------
    const imm = new T.Group();
    parent.add(imm);
    const immBatch = [];
    const immFluids = [];
    for (let i = 0; i < 4; i++) {
      const z = 4.2 + i * 1.35;
      bbox(immBatch, 3.0, 0.14, 1.0, 0x374151, 9.2, 0.07, z);
      bbox(immBatch, 0.08, 0.85, 1.0, 0x4b5563, 7.74, 0.45, z);
      bbox(immBatch, 0.08, 0.85, 1.0, 0x4b5563, 10.66, 0.45, z);
      bbox(immBatch, 3.0, 0.85, 0.08, 0x4b5563, 9.2, 0.45, z - 0.46);
      bbox(immBatch, 3.1, 0.06, 1.08, 0x475569, 9.2, 0.89, z);
      const front = new T.Mesh(new T.BoxGeometry(3.0, 0.82, 0.05), glassMat);
      front.position.set(9.2, 0.46, z + 0.47);
      imm.add(front);
      const fl = new T.Mesh(new T.BoxGeometry(2.84, 0.78, 0.88),
        new T.MeshStandardMaterial({ color: 0x14b8a6, transparent: true, opacity: 0.82, emissive: 0x2dd4bf, emissiveIntensity: 0.45, roughness: 0.12 }));
      fl.position.set(9.2, 0.5, z);
      imm.add(fl);
      immFluids.push(fl);
      // cartes immergées
      for (let k = 0; k < 6; k++) bbox(immBatch, 0.06, 0.55, 0.75, 0x0f172a, 8.05 + k * 0.46, 0.5, z);
    }
    bflush(immBatch, imm, 'dc-immersion', { roughness: 0.5, metalness: 0.5 });
    registerGroupPickable(imm, 'dc-immersion');
    const immLbl = new T.Group(); immLbl.position.set(9.2, 0, 6.3); parent.add(immLbl);
    addLabelAbove(immLbl, 'Bacs à immersion', 1.9);
    const bubbles = [];
    const bubMat = new T.MeshBasicMaterial({ color: 0xd8fff8, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 16; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.035, 6, 6), bubMat);
      m.userData = { ph: i / 16, x: 8.1 + (i % 6) * 0.45, z: 4.2 + (i % 4) * 1.35 };
      parent.add(m); bubbles.push(m);
    }

    // ---------------- liaison fibre vers la salle de contrôle ----------------
    const fib = new T.Group();
    const fibTray = box(0.35, 0.1, 6.0, 0x7c3aed, { metalness: 0.4, emissive: 0x7c3aed, emissiveIntensity: 0.15 });
    fibTray.position.set(-7.9, 4.25, 1.6);
    const fibUp = cyl(0.16, 0.16, 1.2, 0x7c3aed, { metalness: 0.4, emissive: 0x7c3aed, emissiveIntensity: 0.2 }, 12);
    fibUp.position.set(-7.9, 4.3, 4.6);
    fib.add(fibTray, fibUp);
    parent.add(fib);
    registerGroupPickable(fib, 'dc-liaison');
    const fibLbl = new T.Group(); fibLbl.position.set(-7.9, 0, 4.6); parent.add(fibLbl);
    addLabelAbove(fibLbl, '↑ Salle de contrôle (niveau 0)', 5.0);
    const fibParts = [];
    const fibMat = new T.MeshBasicMaterial({ color: 0xc4b5fd, toneMapped: false });
    for (let i = 0; i < 8; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.05, 6, 6), fibMat);
      m.userData.off = i / 8; parent.add(m); fibParts.push(m);
    }

    // ---------------- exploitation robotisée (salle sans personnel) ----------
    //  Personne ne travaille ici : deux portiques roulent au-dessus des allées
    //  froides, un bras change les cartes, et la lumière ne s'allume que là
    //  où le portique intervient.
    const portiques = [];
    [-3.25, 1.25].forEach((ax, pi) => {
      // rails de roulement de part et d'autre de l'allée
      [-1.25, 1.25].forEach(dx => {
        const rail = box(0.11, 0.1, 13.6, 0x6b7686, { metalness: 0.7, roughness: 0.3 });
        rail.position.set(ax + dx, 2.42, -1.3);
        parent.add(rail);
      });
      const g = new T.Group();
      g.position.set(ax, 0, -6.0);
      // poutre transversale du portique
      const poutre = box(2.8, 0.22, 0.44, 0xf0a63e, { metalness: 0.45, roughness: 0.35, emissive: 0xf0a63e, emissiveIntensity: 0.3 });
      poutre.position.y = 2.56;
      // chariots sur les rails
      [-1.25, 1.25].forEach(dx => {
        const ch = box(0.3, 0.22, 0.5, 0x334155, { metalness: 0.6 });
        ch.position.set(dx, 2.4, 0);
        g.add(ch);
      });
      // mât vertical qui descend dans l'allée
      const mat = box(0.18, 1.9, 0.18, 0xf0a63e, { metalness: 0.5, emissive: 0xf0a63e, emissiveIntensity: 0.18 });
      mat.position.set(0, 1.55, 0);
      // bras articulé qui va chercher une carte dans la baie
      const epaule = new T.Group();
      epaule.position.set(0, 1.1, 0);
      const bras1 = box(0.1, 0.1, 0.8, 0xe2e8f0, { metalness: 0.55 });
      bras1.position.set(0, 0, 0.4);
      const coude = new T.Group();
      coude.position.set(0, 0, 0.8);
      const bras2 = box(0.09, 0.09, 0.62, 0xe2e8f0, { metalness: 0.55 });
      bras2.position.set(0, 0, 0.31);
      const pince = box(0.16, 0.14, 0.14, 0x1f2937, { metalness: 0.6 });
      pince.position.set(0, 0, 0.66);
      // la carte que le bras transporte
      const carteM = new T.MeshStandardMaterial({ color: 0x14532d, emissive: 0x22d38a, emissiveIntensity: 0.5, roughness: 0.5 });
      const carte = new T.Mesh(new T.BoxGeometry(0.3, 0.05, 0.22), carteM);
      carte.position.set(0, 0, 0.78);
      carte.visible = false;
      coude.add(bras2, pince, carte);
      epaule.add(bras1, coude);
      g.add(poutre, mat, epaule);
      // gyrophare du portique
      const gyroM = new T.MeshBasicMaterial({ color: 0xf0a63e, toneMapped: false });
      const gyro = new T.Mesh(new T.SphereGeometry(0.08, 10, 10), gyroM);
      gyro.position.set(0, 2.68, 0);
      g.add(gyro);
      // la seule lumière de la salle : celle qui accompagne le portique
      const lampe = new T.PointLight(0xfff0d4, 0, 15);
      lampe.position.set(0, 2.2, 0);
      g.add(lampe);
      parent.add(g);
      registerGroupPickable(g, 'dc-robots');
      portiques.push({
        g, epaule, coude, carte, carteM, gyro, gyroM, lampe,
        z: -6.0 + pi * 3, cible: -6.0, etat: 'route', tEtat: 0, pause: 2 + pi * 1.7, side: pi ? -1 : 1
      });
    });
    const robLbl = new T.Group(); robLbl.position.set(-3.25, 0, 3.4); parent.add(robLbl);
    addLabelAbove(robLbl, 'Portique de maintenance', 3.5);

    // capteurs et caméras de plafond qui balaient les rangées
    const capteurs = [];
    const coneMat = new T.MeshBasicMaterial({ color: 0x5ab6ff, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false });
    [-5.5, -1.0, 3.5].forEach((cx, ci) => {
      for (let k = 0; k < 2; k++) {
        const cz = -5.6 + k * 6.0;
        const pod = box(0.3, 0.16, 0.3, 0x475569, { metalness: 0.6 });
        pod.position.set(cx, 3.72, cz);
        const oeilM = new T.MeshBasicMaterial({ color: 0x22d38a, toneMapped: false });
        const oeil = new T.Mesh(new T.SphereGeometry(0.055, 8, 8), oeilM);
        oeil.position.set(cx, 3.6, cz);
        const cone = new T.Mesh(new T.ConeGeometry(0.75, 3.3, 14, 1, true), coneMat);
        cone.position.set(cx, 1.95, cz);
        cone.rotation.x = Math.PI;
        parent.add(pod, oeil, cone);
        capteurs.push({ cone, oeilM, cx, cz, ph: ci * 2 + k * 3.1 });
      }
    });
    registerPickable(capteurs[0].cone, 'dc-robots');
    const capLbl = new T.Group(); capLbl.position.set(3.5, 0, 0.4); parent.add(capLbl);
    addLabelAbove(capLbl, 'Surveillance automatique', 4.4);

    // ---------------- commande de charge ----------------
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const lab = document.createElement('span');
    lab.textContent = 'Charge du cluster :'; lab.style.marginRight = '4px';
    panel.appendChild(lab);
    const btns = {};
    [['auto', 'Auto'], ['eco', 'Éco (nuit)'], ['service', 'Service'], ['train', 'Entraînement']].forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refresh(); });
      panel.appendChild(el); btns[b[0]] = el;
    });
    function refresh() {
      Object.keys(btns).forEach(k => {
        const on = S.mode === k;
        btns[k].style.background = on ? (k === 'train' ? '#b45309' : '#0f172a') : '#fff';
        btns[k].style.color = on ? '#fff' : '#51697d';
      });
    }
    refresh();
    document.body.appendChild(panel);

    // ---------------- animation ----------------
    let liveIdx = 0, liveTimer = 0, rackTimer = 0, rackPhase = 0;
    let sceneLights = null, etaitVisible = false;
    function findSceneLights() {
      sceneLights = [];
      let root = parent;
      while (root.parent) root = root.parent;
      root.traverse(o => { if (o.isAmbientLight || o.isDirectionalLight) sceneLights.push({ l: o, base: o.intensity }); });
    }
    function restoreLights() {
      if (sceneLights) sceneLights.forEach(o => { o.l.intensity = o.base; });
    }

    function updateState(dt) {
      S.time += dt;
      const t = S.time;
      let target;
      if (S.mode === 'auto') {
        const ph = (t % 54) / 54;
        if (ph < 0.3) { target = 0.2; S.modeLabel = 'Éco (nuit)'; }
        else if (ph < 0.66) { target = 0.58; S.modeLabel = 'Service'; }
        else { target = 0.96; S.modeLabel = 'Entraînement'; }
      } else if (S.mode === 'eco') { target = 0.2; S.modeLabel = 'Éco (nuit)'; }
      else if (S.mode === 'service') { target = 0.58; S.modeLabel = 'Service'; }
      else { target = 0.96; S.modeLabel = 'Entraînement'; }
      S.load += (target - S.load) * Math.min(1, dt * 0.9);
      S.winter = (t % 72) < 36;
      S.gpuUsed = Math.round(480 * S.load);
      S.tokens = 18 + 86 * S.load + 4 * Math.sin(t * 0.6);
      S.tIn = S.winter ? 31 + 0.6 * Math.sin(t * 0.4) : 33.5 + 0.6 * Math.sin(t * 0.4);
      S.tOut = S.tIn + 16 + 8 * S.load;
      S.heatKw = Math.round(90 + 420 * S.load);
      S.tAir = 23.4 + 2.2 * S.load + 0.2 * Math.sin(t);
      S.pue = 1.05 + 0.09 * (1 - S.load) + (S.winter ? 0 : 0.03);
      S.entries = 3 + Math.floor((t % 54) / 12);
      S.storage = 18.4 + t * 0.0004;
    }

    function updateMachines(dt) {
      const t = S.time, load = S.load;
      // façades des baies
      rackTimer += dt;
      if (rackTimer > 0.13) {
        rackTimer = 0; rackPhase++;
        const sA = { time: t, load };
        const sB = { time: t + 3.1, load };
        drawRackFront(liveRackA.ctx, liveRackA.w, liveRackA.h, sA); liveRackA.tex.needsUpdate = true;
        drawRackFront(liveRackB.ctx, liveRackB.w, liveRackB.h, sB); liveRackB.tex.needsUpdate = true;
      }
      // onduleurs
      upsLeds.forEach(b => {
        const lvl = 3.2 + load * 1.8;
        const on = b.k < lvl;
        b.m.color.setHex(on ? (load > 0.85 ? 0xf0a63e : 0x22d38a) : 0x1f2937);
        b.m.emissive.setHex(on ? (load > 0.85 ? 0xf0a63e : 0x22d38a) : 0x000000);
        b.m.emissiveIntensity = on ? 0.75 + 0.25 * Math.sin(t * 3 + b.i + b.k) : 0;
      });
      // air dans les allées
      airParts.forEach(m => {
        const p = (t * (0.08 + 0.12 * load) + m.userData.off) % 1;
        m.position.set(m.userData.ax + m.userData.dx, 0.35 + p * 1.75, -7.8 + p * 2.0 + m.userData.off * 11);
        m.material.opacity = 0.3 + 0.5 * load;
      });
      // circuits d'eau
      flows.forEach(f => {
        f.off = (f.off + dt * (0.05 + 0.1 * load)) % 1;
        f.m.position.copy(flowAt(f.fl, f.off));
      });
      pipeHot.emissiveIntensity = 0.15 + 0.3 * load;
      pipeHot.color.setRGB(1, lerp(0.55, 0.3, load), lerp(0.4, 0.18, load));
      // fibre
      fibParts.forEach(m => {
        const p = (t * 0.35 + m.userData.off) % 1;
        m.position.set(-7.9, 4.3, -1.4 + p * 6.0);
      });
      // immersion
      immFluids.forEach((f, i) => {
        f.material.emissiveIntensity = 0.25 + 0.45 * load + 0.05 * Math.sin(t * 2 + i);
      });
      bubbles.forEach(m => {
        const p = (t * (0.3 + 0.5 * load) + m.userData.ph) % 1;
        m.position.set(m.userData.x, 0.2 + p * 0.62, m.userData.z);
        m.material.opacity = 0.65 * (1 - p) * (0.4 + load);
      });
      // ambiance : la salle reste dans le noir, seules les machines éclairent
      aisleGlow.intensity = 0.22 + 0.3 * load;
      mainLights.forEach(l => { l.intensity = 0.1 + 0.05 * load; });
      if (!sceneLights) findSceneLights();
      sceneLights.forEach(o => { o.l.intensity = o.base * (o.l.isAmbientLight ? 0.4 : 0.16); });
    }

    // Les portiques : ils roulent jusqu'à une baie, le bras sort, change une
    // carte, puis ils repartent. C'est la seule activité de la salle.
    const baiesZ = rackZ;
    function updateRobots(dt) {
      const t = S.time;
      portiques.forEach((p, pi) => {
        p.tEtat += dt;
        if (p.etat === 'route') {
          const d = p.cible - p.z;
          const pas = 0.75 * dt * (0.6 + 0.6 * S.load);
          if (Math.abs(d) <= pas) {
            p.z = p.cible; p.etat = 'travail'; p.tEtat = 0;
          } else {
            p.z += Math.sign(d) * pas;
          }
          p.epaule.rotation.x = lerp(p.epaule.rotation.x, 0, Math.min(1, dt * 3));
          p.coude.rotation.x = lerp(p.coude.rotation.x, 0, Math.min(1, dt * 3));
          p.g.rotation.y = p.side > 0 ? 0 : Math.PI;
          p.carte.visible = false;
        } else {
          // le bras se déploie vers la baie, saisit la carte, puis se replie
          const u = clamp01(p.tEtat / p.pause);
          const sortie = Math.sin(clamp01(u * 1.6) * Math.PI);
          p.epaule.rotation.x = -0.55 * sortie;
          p.coude.rotation.x = 0.8 * sortie;
          p.carte.visible = u > 0.35 && u < 0.85;
          p.carteM.emissiveIntensity = 0.3 + 0.5 * Math.sin(t * 6);
          if (u >= 1) {
            p.etat = 'route'; p.tEtat = 0;
            // prochaine baie à visiter
            const k = Math.floor(Math.random() * baiesZ.length);
            p.cible = baiesZ[k];
            p.side = Math.random() > 0.5 ? 1 : -1;
            p.pause = 3 + Math.random() * 3;
          }
        }
        p.g.position.z = p.z;
        // gyrophare et halo de travail
        const actif = p.etat === 'travail';
        p.gyroM.color.setHex(actif ? 0xf0a63e : 0x3f4a5a);
        p.gyro.scale.setScalar(actif ? 0.9 + 0.5 * Math.abs(Math.sin(t * 5 + pi)) : 0.7);
        p.lampe.intensity = lerp(p.lampe.intensity, actif ? 2.8 : 0.9, Math.min(1, dt * 2.5));
      });
      // capteurs de plafond : balayage lent
      capteurs.forEach(c => {
        const sweep = Math.sin(t * 0.35 + c.ph);
        c.cone.rotation.z = sweep * 0.22;
        c.cone.position.x = c.cx + sweep * 0.5;
        c.oeilM.color.setHex(Math.sin(t * 2 + c.ph) > 0.8 ? 0xf0a63e : 0x22d38a);
        c.cone.material.opacity = 0.07 + 0.06 * (0.5 + 0.5 * Math.sin(t * 1.2 + c.ph));
      });
    }

    function updateLives(dt) {
      liveTimer += dt;
      if (liveTimer < 0.07) return;
      liveTimer = 0;
      const l = lives[liveIdx % lives.length];
      liveIdx++;
      l.draw(l.live.ctx, l.live.w, l.live.h, S);
      l.live.tex.needsUpdate = true;
    }

    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      panel.style.display = parent.visible ? 'flex' : 'none';
      if (!parent.visible) {
        if (etaitVisible) { restoreLights(); etaitVisible = false; }
        return;
      }
      etaitVisible = true;
      updateState(dt);
      updateMachines(dt);
      updateRobots(dt);
      updateLives(dt);
    };
    lives.forEach(l => { l.draw(l.live.ctx, l.live.w, l.live.h, S); l.live.tex.needsUpdate = true; });
    drawRackFront(liveRackA.ctx, liveRackA.w, liveRackA.h, S); liveRackA.tex.needsUpdate = true;
    drawRackFront(liveRackB.ctx, liveRackB.w, liveRackB.h, { time: 3.1, load: S.load }); liveRackB.tex.needsUpdate = true;
  },

  update() {
    if (this._tick) this._tick();
  }
};
