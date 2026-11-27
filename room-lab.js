// =====================================================================
//  LABORATOIRE IA 2050 — SALLE DE CONTRÔLE DU CLUSTER SOUVERAIN
//  Bâtiment Eiffel · CentraleSupélec
//
//  Zones de la salle (repère local, x vers la droite, z vers la caméra) :
//   - Tête de réseau (x -7.5 → -2.7) : 4 baies de liaison et de stockage local.
//     Le calcul lui-même a été descendu au niveau -2 (salle dédiée) : ici ne
//     restent que les arrivées de fibre et les colonnes d'eau qui montent.
//     Ancien texte : 2 rangées de 5 baies à refroidissement
//     liquide, allée froide au centre, vitrage acoustique double + porte-sas.
//   - Poste de supervision (centre) : mur d'écrans, 3 pupitres, techniciens.
//   - Local technique (fond droite) : échangeur, pompe à chaleur, stockage
//     thermique, géocooling, toiture avec aérorefroidisseur adiabatique.
//   - Espace usagers (devant) : postes étudiants, terminal scolarité, borne.
//
//  Saison : HIVER → la chaleur des serveurs chauffe le bâtiment ;
//           CANICULE → la chaleur est évacuée (géocooling + toiture).
// =====================================================================
import {
  box,
  chair,
  contactShadow,
  registerPickable,
  registerGroupPickable,
  addLabelAbove
} from './helpers.js';

// ---------------------------------------------------------------------
//  Utilitaires généraux
// ---------------------------------------------------------------------
const clamp01 = v => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const FONT_T = '"Space Grotesk", "Segoe UI", sans-serif';
const FONT_M = '"IBM Plex Mono", Consolas, monospace';

// Générateur pseudo-aléatoire déterministe (rendu identique à chaque chargement)
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.anisotropy = 4;
  return t;
}

function stdMat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.5,
    metalness: o.metalness ?? 0.2,
    emissive: o.emissive ?? 0x000000,
    emissiveIntensity: o.emissiveIntensity ?? 0,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity ?? 1,
    map: o.map ?? null
  });
}

function cyl(rt, rb, h, color, o = {}, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), stdMat(color, o));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Écran « emissif » : plan texturé non éclairé
function screenPlane(w, h, tex) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
}

const glassMat = new THREE.MeshStandardMaterial({
  color: 0x9fd8ee, transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0.1, depthWrite: false
});

// ---------------------------------------------------------------------
//  Textures dessinées au canvas (statiques)
// ---------------------------------------------------------------------
function floorTexture() {
  const W = 1500, H = 1050;               // 100 px par mètre
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const X = x => (x + 7.5) * 100;
  const Y = z => (z + 5.25) * 100;

  g.fillStyle = '#9ba7b2';
  g.fillRect(0, 0, W, H);

  // Dalles techniques de 60 cm
  g.strokeStyle = 'rgba(50,62,76,0.38)';
  g.lineWidth = 2;
  for (let x = 0; x <= 15; x += 0.6) { g.beginPath(); g.moveTo(X(x - 7.5), 0); g.lineTo(X(x - 7.5), H); g.stroke(); }
  for (let z = 0; z <= 10.5; z += 0.6) { g.beginPath(); g.moveTo(0, Y(z - 5.25)); g.lineTo(W, Y(z - 5.25)); g.stroke(); }

  // Hall serveurs : sol résine gris-vert
  g.fillStyle = 'rgba(88,120,118,0.30)';
  g.fillRect(X(-7.5), Y(-5.25), X(-2.7) - X(-7.5), Y(1.3) - Y(-5.25));

  // Allée froide : dalles perforées bleutées
  g.fillStyle = 'rgba(120,200,235,0.38)';
  g.fillRect(X(-5.9), Y(-4.7), X(-4.5) - X(-5.9), Y(1.3) - Y(-4.7));

  // Zone de supervision : moquette technique sombre
  g.fillStyle = 'rgba(52,66,84,0.55)';
  g.fillRect(X(-2.3), Y(-2.3), X(4.5) - X(-2.3), Y(1.7) - Y(-2.3));

  // Zone usagers
  g.fillStyle = 'rgba(47,155,224,0.16)';
  g.fillRect(X(-2.3), Y(2.4), X(3.2) - X(-2.3), Y(5.25) - Y(2.4));

  // Local technique : sol anthracite
  g.fillStyle = 'rgba(60,66,76,0.38)';
  g.fillRect(X(4.4), Y(-5.25), X(7.5) - X(4.4), Y(-0.6) - Y(-5.25));

  // Marquage jaune de sécurité devant la porte du hall
  g.fillStyle = '#e9b400';
  for (let i = 0; i < 14; i++) {
    g.save();
    g.translate(X(-5.9) + i * 10, Y(1.45));
    g.rotate(-0.6);
    g.fillRect(0, 0, 6, 34);
    g.restore();
  }
  g.fillStyle = '#e9b400';
  g.fillRect(X(-7.5), Y(1.3) + 6, X(-2.7) - X(-7.5), 5);
  g.fillRect(X(-2.7) + 6, Y(-5.25), 5, Y(1.3) - Y(-5.25));

  // Couloir piéton vers le local technique
  g.strokeStyle = 'rgba(233,180,0,0.85)';
  g.lineWidth = 5;
  g.setLineDash([22, 14]);
  g.beginPath();
  g.moveTo(X(-2.1), Y(-3.2)); g.lineTo(X(4.2), Y(-3.2)); g.stroke();
  g.setLineDash([]);

  // Inscriptions au sol (en français)
  g.fillStyle = 'rgba(30,45,60,0.55)';
  g.font = `700 26px ${FONT_T}`;
  g.textAlign = 'center';
  g.fillText('TÊTE DE RÉSEAU', X(-5.2), Y(1.72));
  g.fillText('ZONE BRUYANTE', X(-5.2), Y(1.98));
  g.font = `700 24px ${FONT_T}`;
  g.fillStyle = 'rgba(235,245,255,0.7)';
  g.fillText('POSTE DE SUPERVISION', X(1.1), Y(1.45));
  g.fillStyle = 'rgba(30,60,90,0.55)';
  g.fillText('ESPACE USAGERS', X(0.45), Y(4.95));
  g.fillStyle = 'rgba(235,245,255,0.65)';
  g.fillText('LOCAL TECHNIQUE', X(5.95), Y(-0.9));

  const t = canvasTex(c);
  return t;
}

function rackFrontTexture() {
  const c = makeCanvas(256, 512);
  const g = c.getContext('2d');
  const r = rng(7);
  g.fillStyle = '#10151c';
  g.fillRect(0, 0, 256, 512);
  const units = 20, uh = 512 / units;
  const ledCols = ['#22d38a', '#3aa8ff', '#22d38a', '#f0a63e', '#a67bff', '#22d38a'];
  for (let i = 0; i < units; i++) {
    const y = i * uh;
    g.fillStyle = '#1d2530';
    g.fillRect(8, y + 2, 240, uh - 4);
    // grille de ventilation
    g.fillStyle = '#0a0e13';
    for (let v = 0; v < 14; v++) g.fillRect(70 + v * 8, y + 6, 4, uh - 12);
    // voyants
    for (let l = 0; l < 3; l++) {
      g.fillStyle = ledCols[Math.floor(r() * ledCols.length)];
      g.fillRect(16 + l * 14, y + uh / 2 - 3, 8, 6);
    }
    g.fillStyle = '#2c3746';
    g.fillRect(200, y + 6, 36, uh - 12);
  }
  return canvasTex(c);
}

function perforatedTexture() {
  const c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  g.fillStyle = '#7fb9d6';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#35688a';
  for (let x = 8; x < 128; x += 16) for (let y = 8; y < 128; y += 16) {
    g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill();
  }
  const t = canvasTex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function signTexture(lines, bg = '#d7263d', fg = '#ffffff', w = 512, h = 160) {
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = fg;
  g.lineWidth = 5;
  g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const n = lines.length;
  lines.forEach((ln, i) => {
    const size = i === 0 ? Math.floor(h * 0.30) : Math.floor(h * 0.20);
    g.font = `700 ${size}px ${FONT_T}`;
    g.fillText(ln, w / 2, (h / (n + 1)) * (i + 1) + 2);
  });
  return canvasTex(c);
}

function chatTexture() {
  const c = makeCanvas(480, 320);
  const g = c.getContext('2d');
  g.fillStyle = '#0f1a2b'; g.fillRect(0, 0, 480, 320);
  g.fillStyle = '#16263d'; g.fillRect(0, 0, 480, 34);
  g.fillStyle = '#7dd3fc'; g.font = `600 17px ${FONT_M}`; g.textAlign = 'left';
  g.fillText('IA CAMPUS · modèle local', 14, 23);
  g.fillStyle = '#2f9be0'; g.fillRect(24, 54, 300, 54);
  g.fillStyle = '#fff'; g.font = `500 17px ${FONT_M}`;
  g.fillText('Explique le cycle de Carnot', 36, 86);
  g.fillStyle = '#6d4bd8'; g.fillRect(120, 124, 340, 84);
  g.fillStyle = '#fff';
  g.fillText('Voici une synthèse en 4', 134, 152);
  g.fillText('étapes, avec schéma et', 134, 176);
  g.fillText('exercice corrigé…', 134, 200);
  g.fillStyle = '#22b378'; g.fillRect(24, 232, 220, 28);
  g.fillStyle = '#fff'; g.font = `500 14px ${FONT_M}`;
  g.fillText('Aucun compte externe requis', 34, 251);
  g.fillStyle = '#1e2f48'; g.fillRect(24, 280, 432, 26);
  return canvasTex(c);
}

function planningTexture() {
  const c = makeCanvas(480, 320);
  const g = c.getContext('2d');
  g.fillStyle = '#0f1a2b'; g.fillRect(0, 0, 480, 320);
  g.fillStyle = '#16263d'; g.fillRect(0, 0, 480, 34);
  g.fillStyle = '#86efac'; g.font = `600 17px ${FONT_M}`; g.textAlign = 'left';
  g.fillText('SCOLARITÉ · emplois du temps', 14, 23);
  const cols = ['#2f9be0', '#22b378', '#8b5cf6', '#f0a63e', '#14b8a6'];
  const r = rng(11);
  const days = ['LUN', 'MAR', 'MER', 'JEU', 'VEN'];
  days.forEach((d, i) => {
    g.fillStyle = '#9fb2c8'; g.font = `600 13px ${FONT_M}`;
    g.fillText(d, 30 + i * 86, 56);
    let y = 66;
    while (y < 270) {
      const h = 30 + Math.floor(r() * 3) * 20;
      if (r() > 0.25) {
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.fillRect(24 + i * 86, y, 76, h - 4);
      }
      y += h;
    }
  });
  g.fillStyle = '#22b378'; g.font = `600 14px ${FONT_M}`;
  g.fillText('Créneaux creux : -38 %', 24, 303);
  return canvasTex(c);
}

// ---------------------------------------------------------------------
//  Écrans animés (mur de supervision, panneaux d'affichage)
// ---------------------------------------------------------------------
function makeLive(w, h) {
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const tex = canvasTex(canvas);
  return { canvas, ctx, tex, w, h };
}

function frame(ctx, w, h, title, accent, status, statusColor = '#22d38a') {
  ctx.fillStyle = '#0a1422';
  ctx.fillRect(0, 0, w, h);
  const grd = ctx.createLinearGradient(0, 0, 0, h);
  grd.addColorStop(0, 'rgba(60,110,170,0.10)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, w, 38);
  ctx.fillStyle = '#06101c';
  ctx.font = `700 21px ${FONT_T}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 14, 20);
  ctx.textAlign = 'right';
  ctx.font = `600 15px ${FONT_M}`;
  ctx.fillText(status, w - 14, 20);
  ctx.fillStyle = statusColor;
  ctx.beginPath(); ctx.arc(w - 14 - ctx.measureText(status).width - 14, 20, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,170,220,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  ctx.textBaseline = 'alphabetic';
}

function spark(ctx, data, x, y, w, h, color, minV, maxV) {
  if (data.length < 2) return;
  ctx.strokeStyle = 'rgba(120,170,220,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x, y + (h / 3) * i); ctx.lineTo(x + w, y + (h / 3) * i); ctx.stroke(); }
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  data.forEach((v, i) => {
    const px = x + (i / (data.length - 1)) * w;
    const py = y + h - clamp01((v - minV) / (maxV - minV)) * h;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  });
  ctx.stroke();
  ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); ctx.closePath();
  ctx.fillStyle = color + '28';
  ctx.fill();
}

function txt(ctx, s, x, y, size, color, weight = 600, font = FONT_M, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

const fmt = (v, d = 0) => v.toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d });

// Ce que l'IA fait toute seule, et le peu qui remonte à un humain
const DECISIONS = [
  ['06:12', 'Charge répartie entre les baies du niveau -2', 'auto', '#3aa8ff'],
  ['06:40', 'Chaleur renvoyée au chauffage du bâtiment', 'auto', '#ef6b3a'],
  ['07:05', 'Baie B7 isolée · portique envoyé sur place', 'auto', '#f0a63e'],
  ['07:48', 'Quota de jetons relevé pour les travaux dirigés', 'auto', '#8b5cf6'],
  ['08:20', 'Demande d\'accès à un jeu de données de santé', 'humain', '#e11d48'],
  ['08:55', 'Entraînement reporté à la nuit (prix du réseau)', 'auto', '#22d38a'],
  ['09:30', 'Géocooling enclenché, roof-cooler en appoint', 'auto', '#7dd3fc'],
  ['10:02', 'Copie hors-ligne vérifiée : conforme', 'auto', '#a78bfa']
];

// --- Les 6 écrans du mur ---
const SCREEN_DRAW = {
  pilote(ctx, w, h, s) {
    frame(ctx, w, h, 'PILOTE AUTOMATIQUE', '#22d38a', 'IA LOCALE');
    // deux compteurs : ce que l'IA a décidé seule, ce qui attend un humain
    txt(ctx, fmt(Math.round(286 + s.time * 0.25)), 16, 104, 46, '#e2e8f0', 700, FONT_T);
    txt(ctx, 'décisions prises seule aujourd\'hui', 16, 124, 13, '#8aa0b8', 500);
    const att = (Math.floor(s.time / 11) % 4 === 0) ? 1 : 0;
    txt(ctx, String(att), w - 16, 104, 46, att ? '#fca5a5' : '#22d38a', 700, FONT_T, 'right');
    txt(ctx, 'en attente d\'un humain', w - 16, 124, 13, '#8aa0b8', 500, FONT_M, 'right');
    // journal
    const dec = Math.floor(s.time / 5) % DECISIONS.length;
    for (let i = 0; i < 5; i++) {
      const e = DECISIONS[(dec + i) % DECISIONS.length];
      const y = 162 + i * 29;
      ctx.fillStyle = e[3]; ctx.fillRect(16, y - 12, 4, 18);
      txt(ctx, e[0], 28, y, 15, e[3], 700);
      txt(ctx, e[2] === 'humain' ? 'ARBITRAGE' : 'auto', w - 16, y, 13, e[2] === 'humain' ? '#fca5a5' : '#64748b', 700, FONT_M, 'right');
      txt(ctx, e[1], 86, y, 14, i === 0 ? '#f8fafc' : '#cbd5e1', 600);
    }
    txt(ctx, 'La salle supervise et arbitre · elle ne pilote plus', 16, h - 12, 13, '#8aa0b8', 500);
  },
  energie(ctx, w, h, s) {
    frame(ctx, w, h, 'ÉLECTRICITÉ', '#f0a63e', 'EN DIRECT');
    txt(ctx, fmt(s.pTotal), 16, 110, 62, '#fde68a', 700, FONT_T);
    txt(ctx, 'kW', 16 + ctx.measureText(fmt(s.pTotal)).width + 8, 110, 24, '#f0a63e', 600);
    txt(ctx, 'PUE ' + fmt(s.pue, 2), w - 16, 76, 24, '#7dd3fc', 700, FONT_T, 'right');
    txt(ctx, 'consommation totale', w - 16, 98, 13, '#8aa0b8', 500, FONT_M, 'right');
    // répartition IT / refroidissement / auxiliaires
    const bx = 16, bw = w - 32, by = 126;
    const tot = s.pIT + s.pCool + s.pAux;
    let x = bx;
    [[s.pIT, '#8b5cf6', 'Calcul IA'], [s.pCool, '#22b8d9', 'Froid'], [s.pAux, '#94a3b8', 'Aux.']].forEach(seg => {
      const sw = bw * seg[0] / tot;
      ctx.fillStyle = seg[1]; ctx.fillRect(x, by, sw, 18); x += sw;
    });
    txt(ctx, 'Calcul ' + fmt(s.pIT) + ' · Froid ' + fmt(s.pCool) + ' · Aux. ' + fmt(s.pAux) + ' kW', bx, by + 36, 13, '#cbd5e1', 500);
    spark(ctx, s.hist.power, 16, 186, w - 32, 56, '#f0a63e', 380, 620);
    // mix d'alimentation
    ctx.fillStyle = '#1e293b'; ctx.fillRect(16, 256, w - 32, 12);
    ctx.fillStyle = '#facc15'; ctx.fillRect(16, 256, (w - 32) * s.solar, 12);
    txt(ctx, 'Solaire campus ' + fmt(s.solar * 100) + ' % · Réseau ' + fmt((1 - s.solar) * 100) + ' %', 16, 284, 13, '#cbd5e1', 500);
  },

  jetons(ctx, w, h, s) {
    frame(ctx, w, h, 'JETONS · IA LOCALE', '#8b5cf6', 'MODÈLE OUVERT');
    txt(ctx, fmt(s.tokS), 16, 108, 58, '#ddd6fe', 700, FONT_T);
    txt(ctx, 'jetons / s', 16 + ctx.measureText(fmt(s.tokS)).width + 8, 108, 20, '#a78bfa', 600);
    spark(ctx, s.hist.tok, 16, 124, w - 32, 66, '#a78bfa', 3200, 6400);
    txt(ctx, fmt(s.tokDay / 1e6, 2) + ' M', 16, 226, 30, '#e9d5ff', 700, FONT_T);
    txt(ctx, 'jetons aujourd\'hui', 16, 246, 13, '#8aa0b8', 500);
    txt(ctx, fmt(s.reqMin) + ' req/min', 190, 226, 22, '#e9d5ff', 700, FONT_T);
    txt(ctx, 'latence p95 ' + fmt(s.lat) + ' ms', 190, 246, 13, '#8aa0b8', 500);
    ctx.fillStyle = '#12301f'; ctx.fillRect(16, 258, w - 32, 22);
    txt(ctx, '⛨ Appels sortants vers l\'étranger : 0', 24, 274, 14, '#86efac', 600);
    txt(ctx, 'Aucun abonnement externe', 16, 298, 12, '#8aa0b8', 500);
  },

  charge(ctx, w, h, s) {
    frame(ctx, w, h, 'UTILISATION DU CLUSTER', '#2f9be0', fmt(s.users) + ' UTILISATEURS');
    const n = s.nodes.length, bw = (w - 32) / n;
    for (let i = 0; i < n; i++) {
      const v = s.nodes[i];
      const bh = 150 * v;
      ctx.fillStyle = v > 0.9 ? '#f87171' : v > 0.78 ? '#f0a63e' : '#22d38a';
      ctx.fillRect(18 + i * bw, 224 - bh, bw - 8, bh);
      ctx.fillStyle = '#334155'; ctx.fillRect(18 + i * bw, 224, bw - 8, 3);
      txt(ctx, 'N' + String(i + 1).padStart(2, '0'), 18 + i * bw + (bw - 8) / 2, 244, 11, '#9fb2c8', 500, FONT_M, 'center');
    }
    txt(ctx, 'Charge moyenne ' + fmt(s.loadAvg * 100) + ' %', 16, 276, 18, '#e2e8f0', 700, FONT_T);
    txt(ctx, 'File d\'attente : ' + fmt(s.queue) + ' requêtes', 16, 298, 13, '#8aa0b8', 500);
  },

  acces(ctx, w, h, s) {
    frame(ctx, w, h, 'PERMISSIONS & ACCÈS', '#22b378', 'AUDIT CONFORME');
    const roles = [
      ['Étudiants', s.roles[0], 1.0, '#38bdf8'],
      ['Enseignants', s.roles[1], 0.42, '#a78bfa'],
      ['Recherche', s.roles[2], 0.30, '#f0a63e'],
      ['Scolarité', s.roles[3], 0.12, '#4ade80'],
      ['Admin / tech.', s.roles[4], 0.05, '#f87171']
    ];
    roles.forEach((r, i) => {
      const y = 62 + i * 36;
      txt(ctx, r[0], 16, y + 8, 15, '#cbd5e1', 600);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(138, y - 6, 250, 18);
      ctx.fillStyle = r[3]; ctx.fillRect(138, y - 6, 250 * clamp01(r[1] / 2400), 18);
      txt(ctx, fmt(r[1]), w - 16, y + 8, 15, '#e2e8f0', 700, FONT_M, 'right');
    });
    txt(ctx, 'Accordés ' + fmt(s.allow, 1) + ' % · Refusés ' + fmt(100 - s.allow, 1) + ' %', 16, 262, 16, '#e2e8f0', 700, FONT_T);
    txt(ctx, 'SSO campus · journal signé · droits par rôle', 16, 284, 12, '#8aa0b8', 500);
    txt(ctx, 'Données hébergées sur site : 100 %', 16, 303, 12, '#86efac', 600);
  },

  thermique(ctx, w, h, s) {
    const hiver = s.k < 0.5;
    frame(ctx, w, h, 'CHALEUR & REFROIDISSEMENT', hiver ? '#fb923c' : '#22b8d9',
      hiver ? 'MODE HIVER' : 'MODE CANICULE', hiver ? '#fb923c' : '#38bdf8');
    const rows = [
      ['Extérieur', fmt(s.tExt, 1) + ' °C', s.k > 0.5 ? '#f87171' : '#7dd3fc'],
      ['Air allée froide', fmt(s.tAir, 1) + ' °C', '#7dd3fc'],
      ['Eau départ baies', fmt(s.tSup, 1) + ' °C', '#38bdf8'],
      ['Eau retour baies', fmt(s.tRet, 1) + ' °C', '#fb923c']
    ];
    rows.forEach((r, i) => {
      txt(ctx, r[0], 16, 68 + i * 24, 14, '#9fb2c8', 500);
      txt(ctx, r[1], 230, 68 + i * 24, 18, r[2], 700, FONT_T, 'right');
    });
    // schéma simplifié
    const bx = 262, by = 52;
    const box2 = (x, y, ww, hh, c, l) => {
      ctx.fillStyle = c; ctx.fillRect(x, y, ww, hh);
      txt(ctx, l, x + ww / 2, y + hh / 2 + 4, 11, '#06101c', 700, FONT_M, 'center');
    };
    box2(bx, by, 70, 28, '#a78bfa', 'BAIES');
    box2(bx + 90, by, 70, 28, '#cbd5e1', 'ÉCHANG.');
    box2(bx + 180, by, 60, 28, hiver ? '#fb923c' : '#334155', 'BÂTIM.');
    box2(bx + 180, by + 44, 60, 28, hiver ? '#334155' : '#38bdf8', 'TOIT');
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(bx + 70, by + 12, 20, 4); ctx.fillRect(bx + 160, by + 12, 20, 4);
    ctx.fillRect(bx + 160, by + 56, 20, 4);
    // grandes valeurs
    ctx.fillStyle = hiver ? 'rgba(251,146,60,0.16)' : 'rgba(34,184,217,0.16)';
    ctx.fillRect(14, 172, w - 28, 62);
    if (hiver) {
      txt(ctx, fmt(s.pReuse) + ' kW', 24, 214, 38, '#fdba74', 700, FONT_T);
      txt(ctx, 'chaleur fatale injectée dans le chauffage', 24, 228, 12, '#fdba74', 500);
    } else {
      txt(ctx, fmt(s.pReject) + ' kW', 24, 214, 38, '#7dd3fc', 700, FONT_T);
      txt(ctx, 'évacués : géocooling + toiture adiabatique', 24, 228, 12, '#7dd3fc', 500);
    }
    txt(ctx, 'COP pompe à chaleur ' + fmt(s.cop, 1), 16, 262, 14, '#e2e8f0', 600);
    txt(ctx, 'Stock chaud ' + fmt(s.stockHot * 100) + ' % · Stock froid ' + fmt(s.stockCold * 100) + ' %', 16, 284, 13, '#cbd5e1', 500);
    txt(ctx, 'Régulation prédictive : alerte canicule J+2 prise en compte', 16, 304, 11, '#8aa0b8', 500);
  },

  bruit(ctx, w, h, s) {
    frame(ctx, w, h, 'ACOUSTIQUE', '#f0a63e', s.noiseHall > 70 ? 'VIGILANCE' : 'NORMAL', s.noiseHall > 70 ? '#f0a63e' : '#22d38a');
    const bars = [
      ['Tête de réseau', s.noiseHall, 80, '#f0a63e'],
      ['Poste supervision', s.noiseCtl, 45, '#22d38a'],
      ['Couloir extérieur', s.noiseOut, 40, '#38bdf8']
    ];
    bars.forEach((b, i) => {
      const y = 62 + i * 52;
      txt(ctx, b[0], 16, y, 14, '#9fb2c8', 500);
      txt(ctx, fmt(b[1]) + ' dB(A)', w - 16, y + 6, 24, '#f1f5f9', 700, FONT_T, 'right');
      ctx.fillStyle = '#1e293b'; ctx.fillRect(16, y + 12, w - 32, 12);
      ctx.fillStyle = b[3]; ctx.fillRect(16, y + 12, (w - 32) * clamp01(b[1] / 100), 12);
      ctx.fillStyle = '#f87171'; ctx.fillRect(16 + (w - 32) * (b[2] / 100) - 1, y + 8, 3, 20);
    });
    // spectre animé
    for (let i = 0; i < 24; i++) {
      const v = clamp01(0.25 + 0.35 * Math.abs(Math.sin(s.time * 2 + i * 0.7)) * (1 - i / 34) + 0.1 * s.k);
      ctx.fillStyle = '#f0a63e99';
      ctx.fillRect(16 + i * 20, 262 - v * 40, 14, v * 40);
    }
    txt(ctx, 'Ventilateurs ' + fmt(s.fan * 100) + ' % · vitrage acoustique −' + fmt(s.noiseHall - s.noiseCtl) + ' dB', 16, 286, 12, '#cbd5e1', 500);
    txt(ctx, 'Casque obligatoire au-dessus de 80 dB(A)', 16, 304, 12, '#fca5a5', 600);
  }
};

// Panneau de mode saisonnier (toiture)
function drawModeSign(ctx, w, h, s) {
  const hiver = s.k < 0.5;
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = hiver ? '#fb923c' : '#38bdf8';
  ctx.fillRect(0, 0, 18, h);
  txt(ctx, hiver ? 'MODE HIVER · RÉCUPÉRATION DE CHALEUR' : 'MODE CANICULE · REFROIDISSEMENT ACTIF', 34, 38, 25, '#f8fafc', 700, FONT_T);
  txt(ctx, 'Extérieur ' + fmt(s.tExt, 1) + ' °C · baies ' + fmt(s.pIT) + ' kW · stock ' + fmt((hiver ? s.stockHot : s.stockCold) * 100) + ' %', 34, 70, 18, hiver ? '#fdba74' : '#7dd3fc', 600);
}

function drawNoiseSign(ctx, w, h, label, db, bg) {
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, w - 10, h - 10);
  txt(ctx, label, w / 2, 40, 22, '#ffffff', 700, FONT_T, 'center');
  txt(ctx, fmt(db) + ' dB(A)', w / 2, 100, 48, '#ffffff', 700, FONT_T, 'center');
}

function drawConsoleScreen(ctx, w, h, s, variant) {
  ctx.fillStyle = '#0a1422'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#16263d'; ctx.fillRect(0, 0, w, 22);
  txt(ctx, variant === 0 ? 'ALERTES' : 'JUMEAU NUMÉRIQUE', 8, 16, 14, '#7dd3fc', 600);
  if (variant === 0) {
    const al = [['OK', '#22d38a', 'Sondes baies N01-N10'], ['OK', '#22d38a', 'Boucle primaire'], [s.k > 0.5 ? 'ATTN' : 'OK', s.k > 0.5 ? '#f0a63e' : '#22d38a', 'Température extérieure'], ['OK', '#22d38a', 'Journal d\'accès']];
    al.forEach((a, i) => {
      ctx.fillStyle = a[1]; ctx.fillRect(8, 34 + i * 26, 42, 18);
      txt(ctx, a[0], 29, 48 + i * 26, 12, '#06101c', 700, FONT_M, 'center');
      txt(ctx, a[2], 58, 48 + i * 26, 13, '#cbd5e1', 500);
    });
  } else {
    const r = rng(5);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const hot = s.k > 0.5 ? 0.35 + r() * 0.5 : r() * 0.5;
      ctx.fillStyle = `hsl(${(1 - hot) * 200}, 80%, 52%)`;
      ctx.fillRect(10 + i * 62, 32 + j * 46, 56, 40);
    }
  }
}

// ---------------------------------------------------------------------
//  Tuyauterie et flux animés
// ---------------------------------------------------------------------
const UP = new THREE.Vector3(0, 1, 0);
const jointGeoCache = {};

function segment(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  if (len < 1e-4) return null;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, dir.normalize());
  m.castShadow = true;
  return m;
}

function buildPipe(parent, pts, r, mat, id) {
  const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  const g = new THREE.Group();
  for (let i = 0; i < v.length - 1; i++) {
    const s = segment(v[i], v[i + 1], r, mat);
    if (s) g.add(s);
  }
  const key = r.toFixed(3);
  if (!jointGeoCache[key]) jointGeoCache[key] = new THREE.SphereGeometry(r * 1.03, 10, 8);
  for (let i = 1; i < v.length - 1; i++) {
    const j = new THREE.Mesh(jointGeoCache[key], mat);
    j.position.copy(v[i]);
    g.add(j);
  }
  parent.add(g);
  if (id) registerGroupPickable(g, id);
  return g;
}

function makePath(pts) {
  const v = pts.map(p => new THREE.Vector3(p[0], p[1], p[2]));
  const cum = [0];
  for (let i = 1; i < v.length; i++) cum.push(cum[i - 1] + v[i].distanceTo(v[i - 1]));
  return { v, cum, total: cum[cum.length - 1] };
}

function samplePath(p, d, out) {
  d = ((d % p.total) + p.total) % p.total;
  let i = 1;
  while (i < p.cum.length - 1 && p.cum[i] < d) i++;
  const seg = p.cum[i] - p.cum[i - 1] || 1;
  out.lerpVectors(p.v[i - 1], p.v[i], (d - p.cum[i - 1]) / seg);
}

const particleGeo = new THREE.SphereGeometry(0.055, 8, 8);

// ---------------------------------------------------------------------
//  Techniciens (petits personnages animés)
// ---------------------------------------------------------------------
const skinMat = stdMat(0xe2b48c, { roughness: 0.65, metalness: 0 });
const hairMats = [stdMat(0x27272a, { roughness: 0.85, metalness: 0 }), stdMat(0x6b4a2b, { roughness: 0.85, metalness: 0 }), stdMat(0xb8b8b8, { roughness: 0.85, metalness: 0 })];
const darkMat = stdMat(0x111827, { roughness: 0.6, metalness: 0.2 });

function makeTech(o) {
  const g = new THREE.Group();
  const hipY = o.seated ? 0.52 : 0.82;
  const upper = new THREE.Group();
  upper.position.y = hipY;
  g.add(upper);

  const torso = box(0.36, 0.56, 0.2, o.shirt, { roughness: 0.75 });
  torso.position.y = 0.28;
  upper.add(torso);

  if (o.vest) {
    const vest = box(0.385, 0.46, 0.225, o.vest, { roughness: 0.6 });
    vest.position.y = 0.27;
    upper.add(vest);
    [0.2, 0.34].forEach(y => {
      const st = box(0.39, 0.035, 0.23, 0xe5e7eb, { roughness: 0.3, metalness: 0.4 });
      st.position.y = y - 0.01;
      upper.add(st);
    });
  }
  if (o.lanyard) {
    const l = box(0.04, 0.3, 0.215, 0x22b378);
    l.position.set(0, 0.36, 0);
    upper.add(l);
    const badge = box(0.09, 0.12, 0.02, 0xffffff);
    badge.position.set(0, 0.2, 0.11);
    upper.add(badge);
  }

  // Tête
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skinMat);
  head.position.y = 0.72;
  head.castShadow = true;
  upper.add(head);
  if (o.helmet) {
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdMat(o.helmet, { roughness: 0.4, metalness: 0.1 }));
    hat.position.y = 0.745;
    hat.castShadow = true;
    upper.add(hat);
    const brim = cyl(0.17, 0.17, 0.015, o.helmet, { roughness: 0.4 }, 16);
    brim.position.set(0, 0.745, 0.02);
    upper.add(brim);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMats[o.hair ?? 0]);
    hair.position.set(0, 0.74, -0.01);
    upper.add(hair);
  }
  if (o.ear) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 18, Math.PI), darkMat);
    band.position.y = 0.72;
    upper.add(band);
    [-1, 1].forEach(sx => {
      const cup = cyl(0.058, 0.058, 0.06, 0xf2c200, { roughness: 0.5 }, 12);
      cup.rotation.z = Math.PI / 2;
      cup.position.set(sx * 0.14, 0.72, 0);
      upper.add(cup);
    });
  }

  // Bras (pivot à l'épaule)
  const mkArm = sx => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.24, 0.5, 0);
    const arm = box(0.1, 0.5, 0.11, o.sleeve ?? o.shirt, { roughness: 0.75 });
    arm.position.y = -0.22;
    piv.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
    hand.position.y = -0.48;
    piv.add(hand);
    upper.add(piv);
    return piv;
  };
  const armL = mkArm(-1);
  const armR = mkArm(1);

  // Jambes
  let legL = null, legR = null;
  if (o.seated) {
    [-1, 1].forEach(sx => {
      const th = box(0.14, 0.14, 0.42, o.pants, { roughness: 0.8 });
      th.position.set(sx * 0.09, 0.53, 0.2);
      g.add(th);
      const sh = box(0.13, 0.5, 0.13, o.pants, { roughness: 0.8 });
      sh.position.set(sx * 0.09, 0.26, 0.41);
      g.add(sh);
      const shoe = box(0.14, 0.07, 0.24, 0x1f2937);
      shoe.position.set(sx * 0.09, 0.035, 0.47);
      g.add(shoe);
    });
  } else {
    const mkLeg = sx => {
      const piv = new THREE.Group();
      piv.position.set(sx * 0.09, 0.82, 0);
      const leg = box(0.14, 0.82, 0.15, o.pants, { roughness: 0.8 });
      leg.position.y = -0.41;
      piv.add(leg);
      const shoe = box(0.15, 0.07, 0.25, 0x1f2937);
      shoe.position.set(0, -0.785, 0.04);
      piv.add(shoe);
      g.add(piv);
      return piv;
    };
    legL = mkLeg(-1);
    legR = mkLeg(1);
  }

  // Objet tenu (tablette ou ordinateur portable)
  if (o.tablet) {
    const tab = box(0.2, 0.014, 0.28, 0x0f172a);
    tab.position.set(0, -0.5, 0.12);
    armR.add(tab);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }));
    scr.rotation.x = -Math.PI / 2;
    scr.position.set(0, -0.492, 0.12);
    armR.add(scr);
  }

  return { group: g, upper, armL, armR, legL, legR, o };
}

// ---------------------------------------------------------------------
//  Salle
// ---------------------------------------------------------------------
export const labRoom = {
  id: 'lab',
  position: { x: -15.3, y: 0, z: 14 },
  hotspotPos: { x: -15.3, y: 12.2, z: 16 },
  kicker: "Bâtiment Eiffel · Bloc Ouest (Laboratoires) · Scénario 2050",
  title: "Centre de contrôle — la salle supervise, l'IA pilote",
  legend: [
    { color: "#8b5cf6", label: "Tête de réseau & liaison" },
    { color: "#2f9be0", label: "Supervision & usagers" },
    { color: "#22b378", label: "Pilotage automatique" },
    { color: "#ef6b3a", label: "Boucle chaude (hiver : chauffage)" },
    { color: "#22b8d9", label: "Boucle froide (canicule)" },
    { color: "#f0a63e", label: "Acoustique" }
  ],
  camPos: { x: -15.3 + 10.6, y: 7.8, z: 14 + 12.2 },
  lookAt: { x: -15.3 + 0.2, y: 1.6, z: 14 - 0.6 },

  content: {
    "lab-cluster": { tag: "TÊTE DE RÉSEAU", accent: "#8b5cf6", title: "Tête de réseau — 4 baies", desc: "Le calcul n'est plus ici : les 480 accélérateurs du cluster souverain sont descendus au niveau -2, dans une salle dédiée, fermée et fraîche. Il ne reste au niveau 0 que les baies de liaison, le stockage de travail et les colonnes d'eau qui remontent du bas.", items: ["Le bruit et la chaleur restent au niveau -2", "Fibres et colonnes d'eau vers la salle du calcul", "Coupure physique du cluster possible depuis ici"] },
    "lab-vers-dc": { tag: "LIAISON", accent: "#8b5cf6", title: "↓ Centre de données (niveau -2)", desc: "Trémie par laquelle passent les fibres et les deux colonnes d'eau. La salle de contrôle garde la supervision, la salle du niveau -2 garde les machines.", items: ["480 accélérateurs au niveau -2", "Eau froide descendante, eau chaude montante", "Salle visitable depuis la vue générale"] },
    "lab-ecran-energie": { tag: "SUPERVISION · ÉNERGIE", accent: "#f0a63e", title: "Écran Électricité", desc: "Puissance totale du hall, répartition calcul / froid / auxiliaires, PUE et part de solaire autoconsommé.", items: ["PUE d'environ 1,07 en hiver", "Hausse du froid en canicule", "Appoint solaire des ombrières du campus"] },
    "lab-ecran-jetons": { tag: "SUPERVISION · USAGE IA", accent: "#8b5cf6", title: "Écran Jetons", desc: "Débit de jetons, requêtes par minute et latence du modèle local. Le compteur d'appels sortants reste à zéro.", items: ["Suivi du cumul quotidien", "Latence p95 surveillée", "Souveraineté vérifiable en direct"] },
    "lab-ecran-charge": { tag: "SUPERVISION · CHARGE", accent: "#2f9be0", title: "Écran Utilisation du cluster", desc: "Charge de chaque nœud (N01 à N10), utilisateurs connectés et file d'attente.", items: ["Équilibrage entre les nœuds", "Alerte au-delà de 90 %", "Anticipation des pics de cours"] },
    "lab-ecran-acces": { tag: "SUPERVISION · SÉCURITÉ", accent: "#22b378", title: "Écran Permissions & accès", desc: "Sessions par rôle (étudiants, enseignants, recherche, scolarité, administration) et taux d'accès accordés ou refusés.", items: ["Droits par rôle et par usage", "Journal d'audit signé", "Authentification unique du campus"] },
    "lab-ecran-thermique": { tag: "SUPERVISION · THERMIQUE", accent: "#fb923c", title: "Écran Chaleur & refroidissement", desc: "Températures des boucles, mode saisonnier, énergie valorisée l'hiver ou évacuée en canicule, état des stocks.", items: ["Eau de retour à environ 54 °C", "Bascule automatique hiver / canicule", "Prévision météo intégrée"] },
    "lab-ecran-bruit": { tag: "SUPERVISION · PILOTAGE", accent: "#22b378", title: "Écran Pilote automatique", desc: "Le journal de ce que l'IA locale a décidé toute seule depuis ce matin, et le compteur de ce qui attend une signature humaine. La plupart des jours, ce compteur reste à zéro.", items: ["Chaque décision est horodatée et relisible", "Les cas sensibles sont marqués « arbitrage »", "La salle supervise, elle ne pilote plus"] },
    "lab-primaire": { tag: "REFROIDISSEMENT · BOUCLE PRIMAIRE", accent: "#ef6b3a", title: "Boucle d'eau des serveurs", desc: "Circuit fermé : l'eau froide (bleu) entre dans les baies, ressort chaude (rouge) vers l'échangeur du local technique.", items: ["Départ environ 32 °C, retour environ 54 °C", "Débit asservi à la charge de calcul", "Chaleur de haute qualité, facile à valoriser"] },
    "lab-echangeur": { tag: "REFROIDISSEMENT · ÉCHANGEUR", accent: "#cbd5e1", title: "Échangeur à plaques", desc: "Sépare la boucle des serveurs du réseau du bâtiment : la chaleur passe, l'eau ne se mélange jamais.", items: ["Protège le cluster des variations du réseau", "Aiguille la chaleur vers l'hiver ou l'été", "Maintenance sans arrêt du calcul"] },
    "lab-pac": { tag: "HIVER · VALORISATION", accent: "#ef6b3a", title: "Pompe à chaleur haute température", desc: "Relève la température de l'eau récupérée pour alimenter planchers chauffants et radiateurs du bâtiment Eiffel.", items: ["Chaleur fatale au lieu de chaudière", "COP d'environ 4 grâce à une source déjà chaude", "Colonne montante vers les étages"] },
    "lab-stockage": { tag: "INERTIE THERMIQUE", accent: "#22b8d9", title: "Stockage chaud et froid", desc: "Deux ballons tampons : le chaud lisse les besoins de chauffage, le froid se charge la nuit pour passer les pics de canicule.", items: ["Chargement aux heures fraîches", "Réduit la puissance de froid installée", "Secours en cas de coupure de l'extérieur"] },
    "lab-geocooling": { tag: "CANICULE · GÉOCOOLING", accent: "#14b8a6", title: "Sonde géothermique (nappe à 14 °C)", desc: "En canicule, l'eau chaude cède ses calories au sous-sol, bien plus frais que l'air extérieur à 40 °C et plus.", items: ["Refroidissement sans compresseur", "Recharge du sol l'hiver", "Très faible consommation électrique"] },
    "lab-toiture": { tag: "CANICULE · TOITURE", accent: "#22b8d9", title: "Aérorefroidisseur adiabatique", desc: "Ventilateurs et brumisation d'eau de pluie récupérée : renforcent le géocooling quand le sol seul ne suffit plus.", items: ["Eau de pluie récupérée", "Ventilateurs modulés pour limiter le bruit", "Panneau de mode saisonnier visible"] },
    "lab-reseau-hiver": { tag: "HIVER · RÉSEAU DE CHALEUR", accent: "#ef6b3a", title: "Départ vers le chauffage du bâtiment", desc: "Eau chaude (orange) envoyée vers les étages ; retour tiède (bleu) vers la pompe à chaleur.", items: ["Remplace une partie du gaz ou du réseau urbain", "Actif surtout de novembre à mars", "Réduit l'empreinte carbone du campus"] },
    "lab-reseau-ete": { tag: "CANICULE · BOUCLE D'ÉVACUATION", accent: "#22b8d9", title: "Boucle d'évacuation de la chaleur", desc: "L'eau chargée de calories monte à la toiture, puis redescend refroidie vers l'échangeur.", items: ["Activée par la bascule automatique", "Priorité au géocooling", "Appoint toiture seulement si nécessaire"] },
    "lab-acoustique": { tag: "ACOUSTIQUE", accent: "#f0a63e", title: "Vitrage acoustique et traitement du bruit", desc: "Double vitrage feuilleté, porte-sas, panneaux en feutre sur les murs, nuages acoustiques au plafond et baies sur plots antivibratoires.", items: ["Environ 64 dB(A) dans le hall, 38 dB(A) au poste", "Traversées de tuyaux étanchées", "Casques antibruit à l'entrée du hall"] },
    "lab-techniciens": { tag: "ÉQUIPE", accent: "#22b378", title: "Superviseur de garde", desc: "Une seule personne, assise. Le cluster et le centre de données du niveau -2 se pilotent eux-mêmes : elle ne fait pas tourner la salle, elle arbitre les quelques cas que l'IA lui remonte et peut tout couper. Les autres pupitres restent vides, et c'est voulu.", items: ["Plus de ronde ni de maintenance humaine ici", "Quelques arbitrages par jour, parfois aucun", "Astreinte : une personne, pas une équipe"] },
    "lab-arbitrage": { tag: "GOUVERNANCE", accent: "#e11d48", title: "Poste d'arbitrage humain", desc: "La seule commande que l'IA ne peut pas actionner : une clé physique et un bouton de coupure du cluster. C'est ce qui reste du pilotage humain, et c'est volontairement un geste physique.", items: ["Coupure du cluster en un geste", "Clé détenue par le responsable de garde", "Toute coupure est tracée et expliquée"] },
    "lab-supervision": { tag: "SUPERVISION", accent: "#2f9be0", title: "Pupitres de supervision", desc: "Trois pupitres face au mur d'écrans : alertes, jumeau numérique du bâtiment, journaux d'accès.", items: ["Deux écrans par poste", "Procédures canicule intégrées", "Fauteuils et éclairage anti-éblouissement"] },
    "lab-jumeau": { tag: "JUMEAU NUMÉRIQUE", accent: "#38bdf8", title: "Table du jumeau numérique", desc: "Maquette holographique du bâtiment : montre où la chaleur du cluster est distribuée (hiver) ou où il faut rafraîchir (canicule).", items: ["Simulation avant action", "Aide à la décision en cellule de crise", "Pédagogie pour les visiteurs"] },
    "lab-usagers": { tag: "ESPACE USAGERS", accent: "#2f9be0", title: "Postes de consultation étudiants", desc: "Postes en libre accès pour dialoguer avec l'IA locale, sans compte externe.", items: ["Accès via l'identité du campus", "Documentation intégrée", "Matériel robuste"] },
    "lab-scolarite": { tag: "ESPACE USAGERS", accent: "#22b378", title: "Terminal scolarité — planification", desc: "Optimisation prédictive des emplois du temps et des salles avec le modèle local.", items: ["Moins de créneaux creux", "Aide à la décision", "Synchronisation en temps réel"] },
    "lab-borne": { tag: "ESPACE USAGERS", accent: "#2f9be0", title: "Borne de requêtes rapides", desc: "Poste debout pour poser une question rapide ou être guidé dans le campus.", items: ["Interface épurée", "Guidage dans le bâtiment", "Réponses sans enregistrement personnel"] },
    "lab-plante": { tag: "CONFORT", accent: "#22b378", title: "Plante d'intérieur", desc: "Une touche de verdure pour le confort visuel de l'équipe.", items: ["Bien-être au travail", "Régulation de l'humidité"] }
  },

  build(parent) {
    let dcFlowParts = [];
    const flows = [];
    const techs = [];
    const lives = [];            // textures animées {live, draw(ctx,w,h,s), every}
    const dyn = {};              // éléments dont l'aspect dépend de la saison
    const T = THREE;

    // ------------------ État simulé ------------------
    const S = {
      time: 0, last: performance.now(), k: 0, kTarget: 0, mode: 'auto',
      pIT: 420, pCool: 20, pAux: 22, pTotal: 462, pue: 1.1, solar: 0.2,
      tokS: 4800, tokDay: 11.2e6, reqMin: 380, lat: 420, users: 840, queue: 6,
      nodes: new Array(10).fill(0.7), loadAvg: 0.7,
      roles: [1900, 260, 180, 36, 6], allow: 99.7,
      tExt: 3, tAir: 24, tSup: 32, tRet: 54, pReuse: 300, pReject: 0, cop: 4.1,
      stockHot: 0.8, stockCold: 0.3, fan: 0.4,
      noiseHall: 62, noiseCtl: 37, noiseOut: 31,
      hist: { power: [], tok: [] }
    };
    S.hist.power = new Array(48).fill(460);
    S.hist.tok = new Array(48).fill(4800);
    let histTimer = 0;

    // ------------------ Matériaux partagés ------------------
    const greyCol = new T.Color(0x7b8794);
    const cHot = new T.Color(0xe5432c), cCold = new T.Color(0x2f9be0), cWarm = new T.Color(0xff8a2a);
    const cBuf = new T.Color(), cSky = new T.Color(0x38bdf8), cTmp = new T.Color();
    const matHot = stdMat(0xe5432c, { emissive: 0xe5432c, emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.4 });
    const matCold = stdMat(0x2f9be0, { emissive: 0x2f9be0, emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.4 });
    const matWinter = stdMat(0xff8a2a, { emissive: 0xff8a2a, emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.4 });
    const matWinterRet = stdMat(0x5aa9e6, { emissive: 0x5aa9e6, emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.4 });
    const matSummerOut = stdMat(0xff6a3d, { emissive: 0xff6a3d, emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.4 });
    const matSummerRet = stdMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.4 });
    const matBuffer = stdMat(0xff8a2a, { emissive: 0xff8a2a, emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.4 });
    const matGeo = stdMat(0x14b8a6, { emissive: 0x14b8a6, emissiveIntensity: 0.16, roughness: 0.4, metalness: 0.4 });

    // Définit un flux : paths = liste de polylignes, activité 0-1 selon S
    function addFlow(cfg) {
      const paths = cfg.paths.map(makePath);
      const f = {
        paths, mat: cfg.mat, base: new T.Color(cfg.mat.color.getHex()), activity: cfg.activity,
        speed: cfg.speed ?? 0.9, reverse: !!cfg.reverse, tint: cfg.tint || null,
        pmat: new T.MeshBasicMaterial({ color: cfg.particle ?? 0xffffff, transparent: true, opacity: 0.95, toneMapped: false }),
        parts: [], phase: 0
      };
      paths.forEach(p => {
        const n = Math.max(2, Math.round(p.total / (cfg.spacing ?? 0.55)));
        for (let i = 0; i < n; i++) {
          const m = new T.Mesh(particleGeo, f.pmat);
          m.userData.off = (i / n) * p.total;
          m.userData.path = p;
          parent.add(m);
          f.parts.push(m);
        }
      });
      flows.push(f);
      return f;
    }

    // =====================================================================
    //  STRUCTURE : sol, murs, éclairage
    // =====================================================================
    const floor = new T.Mesh(
      new T.PlaneGeometry(15, 10.5),
      new T.MeshStandardMaterial({ map: floorTexture(), roughness: 0.55, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    floor.receiveShadow = true;
    parent.add(floor);

    const wallBack = box(15, 3.8, 0.14, 0xeef2f6, { roughness: 0.9 });
    wallBack.position.set(0, 1.9, -5.25);
    const wallLeft = box(0.14, 3.8, 10.5, 0xe6ebf0, { roughness: 0.9 });
    wallLeft.position.set(-7.5, 1.9, 0);
    parent.add(wallBack, wallLeft);

    const b1 = box(15, 0.12, 0.03, 0x4b5563);
    b1.position.set(0, 0.06, -5.16);
    const b2 = box(10.5, 0.12, 0.03, 0x4b5563);
    b2.rotation.y = Math.PI / 2;
    b2.position.set(-7.41, 0.06, 0);
    parent.add(b1, b2);

    // Éclairage : lumière blanche froide + accents
    const labLight = new T.PointLight(0xeaf4ff, 0.6, 24);
    labLight.position.set(0.5, 4.8, 0.5);
    parent.add(labLight);
    const hallLight = new T.PointLight(0xcfe9ff, 0.7, 9);
    hallLight.position.set(-5.2, 3.4, -1.8);
    parent.add(hallLight);
    const wallGlow = new T.PointLight(0x4fd1ff, 0.55, 9);
    wallGlow.position.set(1, 2.4, -3.8);
    parent.add(wallGlow);
    const plantGlow = new T.PointLight(0xff9a4a, 0.7, 7);
    plantGlow.position.set(5.8, 2.4, -3.2);
    parent.add(plantGlow);

    // =====================================================================
    //  TRAITEMENT ACOUSTIQUE : panneaux feutre (murs), nuages, porte-sas
    // =====================================================================
    const feltColors = [0x2d5f73, 0x3f7f8c, 0x23394b, 0xc9873a, 0x3f7f8c];
    const acousticGrp = new T.Group();
    // mur gauche (derrière les baies, visible au-dessus)
    for (let i = 0; i < 6; i++) {
      const p = box(0.06, 1.0, 0.96, feltColors[i % feltColors.length], { roughness: 1, metalness: 0 });
      p.position.set(-7.4, 2.95, -4.7 + i * 1.0);
      acousticGrp.add(p);
      const p2 = box(0.06, 0.7, 0.96, feltColors[(i + 2) % feltColors.length], { roughness: 1, metalness: 0 });
      p2.position.set(-7.4, 1.25, -4.7 + i * 1.0);
      acousticGrp.add(p2);
    }
    // mur du fond, côté hall
    for (let i = 0; i < 4; i++) {
      const p = box(1.0, 0.8, 0.06, feltColors[(i + 1) % feltColors.length], { roughness: 1, metalness: 0 });
      p.position.set(-6.7 + i * 1.1, 0.95, -5.17);
      acousticGrp.add(p);
    }
    // nuages acoustiques au-dessus de la supervision
    [-0.6, 1.5, 3.6].forEach((x, i) => {
      const cloud = box(1.7, 0.06, 1.0, feltColors[i], { roughness: 1, metalness: 0 });
      cloud.position.set(x, 3.65, -0.6);
      acousticGrp.add(cloud);
      [[-0.7, -0.35], [0.7, 0.35]].forEach(o2 => {
        const cable = cyl(0.008, 0.008, 0.2, 0x9ca3af, {}, 6);
        cable.position.set(x + o2[0], 3.78, -0.6 + o2[1]);
        acousticGrp.add(cable);
      });
    });
    parent.add(acousticGrp);
    registerGroupPickable(acousticGrp, 'lab-acoustique');

    // =====================================================================
    //  HALL SERVEURS : vitrage acoustique, porte-sas, panneaux d'avertissement
    // =====================================================================
    const hallGrp = new T.Group();
    const postMat = 0x394150;
    const post = (x, z) => {
      const p = box(0.09, 3.8, 0.09, postMat, { metalness: 0.5 });
      p.position.set(x, 1.9, z);
      hallGrp.add(p);
    };
    // cloison côté supervision (x = -2.7)
    const panesZ = [-5.25, -3.1, -0.95, 1.3];
    for (let i = 0; i < 3; i++) {
      const w = panesZ[i + 1] - panesZ[i];
      const gl = new T.Mesh(new T.BoxGeometry(0.05, 3.7, w - 0.08), glassMat);
      gl.position.set(-2.7, 1.9, (panesZ[i] + panesZ[i + 1]) / 2);
      hallGrp.add(gl);
      post(-2.7, panesZ[i + 1]);
    }
    // traverses basse et haute
    const railLo = box(0.1, 0.1, 6.55, postMat, { metalness: 0.5 });
    railLo.position.set(-2.7, 0.08, -1.97);
    const railHi = box(0.1, 0.08, 6.55, postMat, { metalness: 0.5 });
    railHi.position.set(-2.7, 3.76, -1.97);
    hallGrp.add(railLo, railHi);
    // cloison de façade (z = 1.3) avec ouverture pour la porte (x -5.9 → -4.5)
    [[-7.5, -5.9], [-4.5, -2.7]].forEach(sp => {
      const w = sp[1] - sp[0];
      const gl = new T.Mesh(new T.BoxGeometry(w - 0.08, 3.7, 0.05), glassMat);
      gl.position.set((sp[0] + sp[1]) / 2, 1.9, 1.3);
      hallGrp.add(gl);
    });
    post(-5.9, 1.3); post(-4.5, 1.3); post(-2.7, 1.3); post(-7.45, 1.3);
    // linteau + imposte vitrée au-dessus de la porte
    const lintel = box(1.5, 0.12, 0.12, postMat, { metalness: 0.5 });
    lintel.position.set(-5.2, 2.28, 1.3);
    hallGrp.add(lintel);
    const transom = new T.Mesh(new T.BoxGeometry(1.32, 1.4, 0.05), glassMat);
    transom.position.set(-5.2, 3.05, 1.3);
    hallGrp.add(transom);
    // porte-sas ouverte (battante, pivot côté baie A)
    const doorPivot = new T.Group();
    doorPivot.position.set(-5.9, 0, 1.3);
    doorPivot.rotation.y = 1.4;
    const doorLeaf = box(1.3, 2.2, 0.07, 0x4b5563, { metalness: 0.4 });
    doorLeaf.position.set(0.65, 1.1, 0);
    const doorWin = new T.Mesh(new T.BoxGeometry(0.4, 0.8, 0.075), glassMat);
    doorWin.position.set(0.65, 1.5, 0);
    const doorSeal = box(0.04, 2.2, 0.09, 0x111827);
    doorSeal.position.set(1.3, 1.1, 0);
    doorPivot.add(doorLeaf, doorWin, doorSeal);
    hallGrp.add(doorPivot);
    // collerettes d'étanchéité acoustique là où les tuyaux traversent le vitrage
    [[3.55, -4.93], [3.72, -5.08]].forEach(pp => {
      const col = cyl(0.14, 0.14, 0.14, 0x1f2937, { roughness: 0.9, metalness: 0 }, 14);
      col.rotation.z = Math.PI / 2;
      col.position.set(-2.7, pp[0], pp[1]);
      hallGrp.add(col);
    });
    // panneaux d'avertissement
    const signW = new T.Mesh(new T.PlaneGeometry(1.35, 0.42), new T.MeshBasicMaterial({ map: signTexture(['ZONE BRUYANTE', 'CASQUE OBLIGATOIRE'], '#d7263d'), toneMapped: false }));
    signW.position.set(-5.2, 2.7, 1.34);
    hallGrp.add(signW);
    // niveau sonore interne (animé)
    const liveHall = makeLive(256, 128);
    const hallMeter = screenPlane(0.62, 0.31, liveHall.tex);
    hallMeter.position.set(-5.2, 2.1, 1.36);
    hallGrp.add(hallMeter);
    lives.push({ live: liveHall, every: 0.5, draw: (c, w, h, s) => drawNoiseSign(c, w, h, 'TÊTE DE RÉSEAU', s.noiseHall, '#9a3412') });
    // niveau sonore côté supervision (animé)
    const liveCtl = makeLive(256, 128);
    const ctlMeter = screenPlane(0.9, 0.45, liveCtl.tex);
    ctlMeter.rotation.y = Math.PI / 2;
    ctlMeter.position.set(-2.62, 1.75, -3.1);
    hallGrp.add(ctlMeter);
    lives.push({ live: liveCtl, every: 0.5, draw: (c, w, h, s) => drawNoiseSign(c, w, h, 'POSTE SUPERVISION', s.noiseCtl, '#166534') });
    // distributeur de casques antibruit
    const casques = box(0.5, 0.4, 0.16, 0xf5c542, { roughness: 0.6 });
    casques.position.set(-4.0, 1.35, 1.4);
    hallGrp.add(casques);
    const casqLabel = new T.Mesh(new T.PlaneGeometry(0.44, 0.14), new T.MeshBasicMaterial({ map: signTexture(['CASQUES ANTIBRUIT'], '#111827', '#f5c542', 256, 80), toneMapped: false }));
    casqLabel.position.set(-4.0, 1.46, 1.485);
    hallGrp.add(casqLabel);
    [-0.1, 0.1].forEach(dx => {
      const earmuff = cyl(0.06, 0.06, 0.07, 0xf2c200, {}, 12);
      earmuff.rotation.x = Math.PI / 2;
      earmuff.position.set(-4.0 + dx, 1.24, 1.5);
      hallGrp.add(earmuff);
    });
    parent.add(hallGrp);
    // seuls les éléments « pleins » sont cliquables (le verre ne bloque pas les baies)
    [lintel, doorLeaf, signW, hallMeter, ctlMeter, casques, railLo, railHi].forEach(m => registerPickable(m, 'lab-acoustique'));
    addLabelAbove(hallGrp, 'Vitrage acoustique', 4.3);
    hallGrp.children[hallGrp.children.length - 1].position.set(-2.7, 4.3, -0.9);

    // =====================================================================
    //  CLUSTER : 2 rangées de 5 baies
    // =====================================================================
    const rackTex = rackFrontTexture();
    const rackBodyMat = stdMat(0x20242c, { roughness: 0.45, metalness: 0.55 });
    const rackFrontMat = new T.MeshStandardMaterial({ map: rackTex, emissive: 0xffffff, emissiveMap: rackTex, emissiveIntensity: 0.55, roughness: 0.6 });
    const rackDoorMat = new T.MeshStandardMaterial({ color: 0x0b0f14, transparent: true, opacity: 0.28, roughness: 0.2, metalness: 0.4, side: T.DoubleSide });
    const rearMat = stdMat(0xa9411c, { emissive: 0xa9411c, emissiveIntensity: 0.12, roughness: 0.5, metalness: 0.4 });
    dyn.rearMat = rearMat;
    const ledMats = [];
    const rackLEDColors = [0x22d38a, 0x3aa8ff, 0xa67bff, 0xf0a63e];
    const clusterGrp = new T.Group();
    parent.add(clusterGrp);

    function makeRack(cx, cz, face, idx, open) {
      const g = new T.Group();
      g.position.set(cx, 0, cz);
      if (face < 0) g.rotation.y = Math.PI;
      // plots antivibratoires jaunes
      [[-0.4, -0.3], [0.4, -0.3], [-0.4, 0.3], [0.4, 0.3]].forEach(o2 => {
        const pl = cyl(0.055, 0.07, 0.06, 0xf5c542, { roughness: 0.6, metalness: 0 }, 10);
        pl.position.set(o2[0], 0.03, o2[1]);
        g.add(pl);
      });
      const body = new T.Mesh(new T.BoxGeometry(1.0, 2.1, 0.75), rackBodyMat);
      body.position.y = 0.06 + 1.05;
      body.castShadow = true; body.receiveShadow = true;
      g.add(body);
      // serveurs visibles
      const front = new T.Mesh(new T.PlaneGeometry(0.71, 2.0), rackFrontMat);
      front.rotation.y = Math.PI / 2;
      front.position.set(0.502, 1.11, 0);
      g.add(front);
      // porte vitrée fumée (ouverte pour une baie)
      const doorPiv = new T.Group();
      doorPiv.position.set(0.52, 1.11, -0.355);
      const door = new T.Mesh(new T.PlaneGeometry(0.71, 2.0), rackDoorMat);
      door.rotation.y = Math.PI / 2;
      door.position.z = 0.355;
      doorPiv.add(door);
      if (open) doorPiv.rotation.y = 1.25;
      g.add(doorPiv);
      // porte arrière à échangeur d'eau
      const rear = new T.Mesh(new T.BoxGeometry(0.08, 2.0, 0.72), rearMat);
      rear.position.set(-0.54, 1.11, 0);
      rear.castShadow = true;
      g.add(rear);
      for (let i = 0; i < 9; i++) {
        const fin = box(0.02, 0.02, 0.7, 0x7c2d12, { roughness: 0.6 });
        fin.position.set(-0.585, 0.35 + i * 0.2, 0);
        g.add(fin);
      }
      // voyants clignotants en tête de baie
      for (let i = 0; i < 6; i++) {
        const c = rackLEDColors[(idx + i) % rackLEDColors.length];
        const m = new T.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1 });
        const led = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.05), m);
        led.position.set(0.53, 2.12 - i * 0.04 - 0.0, -0.25 + i * 0.1);
        g.add(led);
        ledMats.push({ m, ph: Math.random() * 10, sp: 2 + Math.random() * 6 });
      }
      // piquages sur les collecteurs (côté froid = bleu, côté chaud = rouge)
      const stubB = cyl(0.04, 0.04, 0.29, 0x2f9be0, {}, 8); stubB.material = matCold;
      stubB.position.set(0.4, 2.305, 0);
      const stubR = cyl(0.04, 0.04, 0.49, 0xe5432c, {}, 8); stubR.material = matHot;
      stubR.position.set(-0.4, 2.405, 0);
      g.add(stubB, stubR);
      registerGroupPickable(g, 'lab-cluster');
      clusterGrp.add(g);
      return g;
    }
    // Le calcul est descendu au niveau -2 : il ne reste ici que quatre baies
    // de liaison et de stockage de travail.
    const zRacks = [-4.2, -3.2];
    zRacks.forEach((z, i) => makeRack(-6.4, z, +1, i, false));
    zRacks.forEach((z, i) => makeRack(-4.0, z, -1, i + 5, i === 1));

    // Trémie vers le niveau -2 : fibres et colonnes d'eau
    const tremieGrp = new T.Group();
    const tremie = new T.Mesh(new T.PlaneGeometry(2.6, 2.2), new T.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.8 }));
    tremie.rotation.x = -Math.PI / 2;
    tremie.position.set(-5.2, 0.035, -1.1);
    const tremieBord = box(2.9, 0.12, 2.5, 0x394150, { metalness: 0.55 });
    tremieBord.position.set(-5.2, 0.06, -1.1);
    const fibreCol = cyl(0.17, 0.17, 2.6, 0x8b5cf6, { emissive: 0x8b5cf6, emissiveIntensity: 0.3, metalness: 0.4 }, 12);
    fibreCol.position.set(-5.2, 1.3, -0.35);
    const fibreTray = box(0.34, 0.1, 2.4, 0x8b5cf6, { emissive: 0x8b5cf6, emissiveIntensity: 0.2, metalness: 0.4 });
    fibreTray.position.set(-5.2, 2.58, 0.6);
    const gardeCorps = [];
    [[-6.5, -1.1, 0.09, 2.5], [-3.9, -1.1, 0.09, 2.5], [-5.2, -2.3, 2.7, 0.09]].forEach(q => {
      const r1 = box(q[2], 0.06, q[3], 0xf0a63e, { metalness: 0.5 });
      r1.position.set(q[0], 1.05, q[1]);
      tremieGrp.add(r1);
    });
    tremieGrp.add(tremie, tremieBord, fibreCol, fibreTray);
    parent.add(tremieGrp);
    registerGroupPickable(tremieGrp, 'lab-vers-dc');
    const dcLbl = new T.Group(); dcLbl.position.set(-5.2, 0, -1.1); parent.add(dcLbl);
    addLabelAbove(dcLbl, '↓ Centre de données (niveau -2)', 3.0);
    const dcFlow = [];
    const dcFlowMat = new T.MeshBasicMaterial({ color: 0xc4b5fd, toneMapped: false });
    for (let i = 0; i < 7; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.055, 6, 6), dcFlowMat);
      m.userData.off = i / 7;
      parent.add(m);
      dcFlow.push(m);
    }
    dcFlowParts = dcFlow;

    // allée froide : dalles perforées (apparaissent en surimpression)
    const ptex = perforatedTexture();
    ptex.repeat.set(4, 22);
    const aisle = new T.Mesh(new T.PlaneGeometry(1.4, 5.9), new T.MeshStandardMaterial({ map: ptex, transparent: true, opacity: 0.55, roughness: 0.7 }));
    aisle.rotation.x = -Math.PI / 2;
    aisle.position.set(-5.2, 0.025, -1.65);
    parent.add(aisle);

    // =====================================================================
    //  TUYAUTERIE PRIMAIRE (baies ⇄ échangeur)
    // =====================================================================
    const Hr = 0.055, Mr = 0.065;
    // retour chaud (rouge) : collecteurs de rangée → colonne → chemin de câbles → échangeur
    const hotA = [[-6.8, 2.65, 0.1], [-6.8, 2.65, -5.08]];
    const hotB = [[-3.6, 2.65, 0.1], [-3.6, 2.65, -5.08]];
    const hotMain = [[-6.8, 2.65, -5.08], [-3.2, 2.65, -5.08], [-3.2, 3.72, -5.08], [4.85, 3.72, -5.08], [4.85, 1.1, -5.08], [4.85, 1.1, -4.8]];
    buildPipe(parent, hotA, Hr, matHot, 'lab-primaire');
    buildPipe(parent, hotB, Hr, matHot, 'lab-primaire');
    buildPipe(parent, hotMain, Mr, matHot, 'lab-primaire');
    // départ froid (bleu) : échangeur → colonne → hall → collecteurs de rangée
    const coldMain = [[5.15, 0.5, -4.8], [5.15, 0.5, -4.93], [5.15, 3.55, -4.93], [-3.0, 3.55, -4.93], [-3.0, 2.45, -4.93], [-4.4, 2.45, -4.93]];
    const coldA = [[-4.4, 2.45, -4.93], [-6.0, 2.45, -4.93], [-6.0, 2.45, 0.1]];
    const coldB = [[-4.4, 2.45, -4.93], [-4.4, 2.45, 0.1]];
    buildPipe(parent, coldMain, Mr, matCold, 'lab-primaire');
    buildPipe(parent, coldA, Hr, matCold, 'lab-primaire');
    buildPipe(parent, coldB, Hr, matCold, 'lab-primaire');
    addFlow({ paths: [hotA, hotB, hotMain], mat: matHot, particle: 0xffb199, activity: s => 0.55 + 0.45 * clamp01(s.pIT / 520), speed: 0.9 });
    addFlow({ paths: [coldMain, coldA, coldB], mat: matCold, particle: 0xbfe4ff, activity: s => 0.55 + 0.45 * clamp01(s.pIT / 520), speed: 0.9 });

    // =====================================================================
    //  AIR : courants froid (allée) et chaud (arrières de baies)
    // =====================================================================
    const airParts = [];
    const coldAirMat = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false });
    const hotAirMat = new T.MeshBasicMaterial({ color: 0xff9a5a, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    const airGeo = new T.SphereGeometry(0.045, 6, 6);
    for (let i = 0; i < 36; i++) {
      const m = new T.Mesh(airGeo, coldAirMat);
      m.userData = { kind: 'cold', x0: -5.2 + (Math.random() - 0.5) * 0.9, z0: -4.4 + Math.random() * 5.0, ph: Math.random(), side: Math.random() < 0.5 ? -1 : 1 };
      parent.add(m); airParts.push(m);
    }
    for (let i = 0; i < 30; i++) {
      const left = i % 2 === 0;
      const m = new T.Mesh(airGeo, hotAirMat);
      m.userData = { kind: 'hot', x0: left ? -7.15 : -3.15, z0: -4.4 + Math.random() * 4.8, ph: Math.random() };
      parent.add(m); airParts.push(m);
    }

    // anneaux sonores (bruit confiné par le vitrage)
    const ringMat = new T.MeshBasicMaterial({ color: 0xf0a63e, transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false, toneMapped: false });
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const m = new T.Mesh(new T.RingGeometry(0.96, 1.0, 64), ringMat.clone());
      m.rotation.x = -Math.PI / 2; m.position.set(-5.2, 0.06, -1.8);
      parent.add(m); rings.push({ m, ph: i / 3, outer: false });
    }
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(new T.RingGeometry(0.97, 1.0, 40, 1, -0.7, 1.4), ringMat.clone());
      m.material.color.set(0xfff0c8);
      m.rotation.x = -Math.PI / 2; m.position.set(-5.2, 0.065, -1.8);
      parent.add(m); rings.push({ m, ph: i / 2, outer: true });
    }

    // =====================================================================
    //  MUR DE SUPERVISION : 6 écrans animés
    // =====================================================================
    const wallGrp = new T.Group();
    const wallBack2 = box(6.75, 2.72, 0.08, 0x0b1220, { roughness: 0.4, metalness: 0.5 });
    wallBack2.position.set(0.9, 2.13, -5.14);
    wallGrp.add(wallBack2);
    const defs = [
      ['energie', -1.25, 2.8], ['jetons', 0.9, 2.8], ['charge', 3.05, 2.8],
      ['acces', -1.25, 1.46], ['thermique', 0.9, 1.46], ['pilote', 3.05, 1.46]
    ];
    defs.forEach(d => {
      const live = makeLive(512, 320);
      const scr = screenPlane(2.05, 1.28, live.tex);
      scr.position.set(d[1], d[2], -5.085);
      wallGrp.add(scr);
      registerPickable(scr, 'lab-ecran-' + d[0]);
      lives.push({ live, every: 0.4, draw: (c, w, h, s) => SCREEN_DRAW[d[0]](c, w, h, s) });
    });
    // bandeau lumineux d'état (change de couleur selon la saison)
    const statusMat = new T.MeshBasicMaterial({ color: 0xfb923c, toneMapped: false });
    const strip = new T.Mesh(new T.BoxGeometry(6.75, 0.05, 0.05), statusMat);
    strip.position.set(0.9, 0.74, -5.08);
    wallGrp.add(strip);
    parent.add(wallGrp);
    const wallLabelG = new T.Group();
    wallLabelG.position.set(0.9, 0, -4.9);
    parent.add(wallLabelG);
    addLabelAbove(wallLabelG, 'Mur de supervision', 3.95);

    // =====================================================================
    //  PUPITRES DE SUPERVISION
    // =====================================================================
    const consGrp = new T.Group();
    parent.add(consGrp);
    const consLive = [makeLive(256, 160), makeLive(256, 160)];
    consLive.forEach((l, i) => lives.push({ live: l, every: 0.7, draw: (c, w, h, s) => drawConsoleScreen(c, w, h, s, i) }));
    [-0.6, 1.5, 3.6].forEach((cx, ci) => {
      const g = new T.Group();
      g.position.set(cx, 0, -0.6);
      const top = box(1.9, 0.05, 0.85, 0x2b3340, { roughness: 0.4, metalness: 0.3 });
      top.position.y = 0.74;
      const side1 = box(0.05, 0.72, 0.8, 0x1f2630);
      side1.position.set(-0.9, 0.36, 0);
      const side2 = box(0.05, 0.72, 0.8, 0x1f2630);
      side2.position.set(0.9, 0.36, 0);
      const back = box(1.8, 0.5, 0.04, 0x1f2630);
      back.position.set(0, 0.5, -0.38);
      g.add(top, side1, side2, back);
      [-0.45, 0.45].forEach((mx, mi) => {
        const stand = box(0.05, 0.14, 0.05, 0x111827);
        stand.position.set(mx, 0.83, -0.28);
        const mon = box(0.78, 0.46, 0.04, 0x0b1220);
        mon.position.set(mx, 1.1, -0.28);
        const sc = screenPlane(0.72, 0.4, consLive[(ci + mi) % 2].tex);
        sc.position.set(mx, 1.1, -0.255);
        const kb = box(0.4, 0.015, 0.14, 0x111827);
        kb.position.set(mx, 0.775, 0.12);
        g.add(stand, mon, sc, kb);
      });
      consGrp.add(g);
      [-0.45, 0.45].forEach(ox => {
        const ch = chair(cx + ox, 0.0 + 0.0, 0x2f9be0, Math.PI);
        ch.position.z = -0.6 + 0.85;
        consGrp.add(ch);
      });
      contactShadow(parent, cx, -0.4, 1.1, 0.8);
    });
    registerGroupPickable(consGrp, 'lab-supervision');
    const consLabelG = new T.Group();
    consLabelG.position.set(1.5, 0, -0.6);
    parent.add(consLabelG);
    addLabelAbove(consLabelG, 'Postes de supervision', 2.2);

    // =====================================================================
    //  JUMEAU NUMÉRIQUE (table holographique)
    // =====================================================================
    const twinGrp = new T.Group();
    twinGrp.position.set(5.5, 0, 1.7);
    const tPed = cyl(0.12, 0.2, 0.74, 0x1f2937, { metalness: 0.5 });
    tPed.position.y = 0.37;
    const tTop = cyl(0.85, 0.85, 0.07, 0x111827, { metalness: 0.4, roughness: 0.3 }, 36);
    tTop.position.y = 0.78;
    const tRing = new T.Mesh(new T.TorusGeometry(0.84, 0.015, 8, 48), new T.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }));
    tRing.rotation.x = Math.PI / 2; tRing.position.y = 0.82;
    twinGrp.add(tPed, tTop, tRing);
    const holo = new T.Group();
    holo.position.y = 0.86;
    const holoMat = new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, toneMapped: false });
    [[0, 0, 0.7, 0.28, 0.32], [0.4, 0.15, 0.4, 0.4, 0.3], [-0.38, -0.12, 0.34, 0.22, 0.26]].forEach(b => {
      const bm = new T.Mesh(new T.BoxGeometry(b[2], b[3], b[4]), holoMat);
      bm.position.set(b[0], b[3] / 2, b[1]);
      holo.add(bm);
    });
    const pulse = new T.Mesh(new T.SphereGeometry(0.1, 12, 12), new T.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.8, toneMapped: false }));
    pulse.position.set(-0.2, 0.5, 0);
    holo.add(pulse);
    twinGrp.add(holo);
    dyn.holoMat = holoMat; dyn.pulse = pulse; dyn.holo = holo;
    registerGroupPickable(twinGrp, 'lab-jumeau');
    parent.add(twinGrp);
    addLabelAbove(twinGrp, 'Jumeau numérique', 1.3);

    // =====================================================================
    //  LOCAL TECHNIQUE : échangeur, vanne, PAC, stockage, géocooling
    // =====================================================================
    const plantGrp = new T.Group();
    parent.add(plantGrp);
    // Échangeur à plaques (x 4.65→5.35, z -4.8→-4.0)
    const ex = new T.Group();
    ex.position.set(5.0, 0, -4.4);
    const exBody = box(0.7, 1.6, 0.8, 0xb8c2cc, { roughness: 0.3, metalness: 0.8 });
    exBody.position.y = 0.8;
    ex.add(exBody);
    for (let i = 0; i < 12; i++) {
      const pl = box(0.72, 1.5, 0.02, 0x7f8c99, { metalness: 0.8 });
      pl.position.set(0, 0.8, -0.34 + i * 0.062);
      ex.add(pl);
    }
    const exHead = box(0.74, 1.64, 0.06, 0x374151, { metalness: 0.5 });
    exHead.position.set(0, 0.82, 0.43);
    ex.add(exHead);
    registerGroupPickable(ex, 'lab-echangeur');
    plantGrp.add(ex);
    contactShadow(parent, 5.0, -4.4, 0.6, 0.6);

    // PAC haute température (x 6.05→7.15, z -4.85→-3.95)
    const pac = new T.Group();
    pac.position.set(6.6, 0, -4.4);
    const pacBody = box(1.1, 1.2, 0.9, 0xe5e7eb, { roughness: 0.5, metalness: 0.3 });
    pacBody.position.y = 0.6;
    pac.add(pacBody);
    const pacGrill = new T.Mesh(new T.CircleGeometry(0.34, 24), new T.MeshBasicMaterial({ color: 0x1f2937 }));
    pacGrill.position.set(-0.1, 0.62, 0.455);
    pac.add(pacGrill);
    const pacFan = new T.Group();
    pacFan.position.set(-0.1, 0.62, 0.46);
    for (let i = 0; i < 4; i++) {
      const bl = box(0.3, 0.05, 0.01, 0x9ca3af, { metalness: 0.5 });
      bl.position.set(0.16, 0, 0);
      const bg = new T.Group();
      bg.rotation.z = (i * Math.PI) / 2;
      bg.add(bl);
      pacFan.add(bg);
    }
    pac.add(pacFan);
    dyn.pacFan = pacFan;
    const pacPlate = new T.Mesh(new T.PlaneGeometry(0.4, 0.12), new T.MeshBasicMaterial({ map: signTexture(['PAC HT'], '#ef6b3a', '#fff', 128, 48), toneMapped: false }));
    pacPlate.position.set(0.36, 1.0, 0.456);
    pac.add(pacPlate);
    registerGroupPickable(pac, 'lab-pac');
    plantGrp.add(pac);
    contactShadow(parent, 6.6, -4.4, 0.8, 0.7);

    // Stockages thermiques (z -2.5)
    function makeTank(x, col) {
      const g = new T.Group();
      g.position.set(x, 0, -2.5);
      const shell = cyl(0.42, 0.42, 1.9, 0xcfd8e0, { opacity: 0.28, roughness: 0.1, metalness: 0.2 }, 24);
      shell.position.y = 0.95;
      shell.material.depthWrite = false;
      const liq = cyl(0.37, 0.37, 1.0, col, { emissive: col, emissiveIntensity: 0.4, roughness: 0.4 }, 24);
      const capT = cyl(0.44, 0.44, 0.06, 0x4b5563, { metalness: 0.6 }, 24); capT.position.y = 1.93;
      const capB = cyl(0.44, 0.44, 0.06, 0x4b5563, { metalness: 0.6 }, 24); capB.position.y = 0.03;
      g.add(shell, liq, capT, capB);
      registerGroupPickable(g, 'lab-stockage');
      plantGrp.add(g);
      return liq;
    }
    dyn.tankHot = makeTank(5.2, 0xff8a2a);
    dyn.tankCold = makeTank(6.2, 0x38bdf8);
    contactShadow(parent, 5.7, -2.5, 1.1, 0.6);
    const tankLbl = new T.Group();
    tankLbl.position.set(5.7, 0, -2.5);
    parent.add(tankLbl);
    addLabelAbove(tankLbl, 'Stockage chaud/froid', 2.3);

    // Tuyauterie secondaire du local technique
    // hiver : échangeur → PAC → colonne montante vers le bâtiment
    const wIn = [[5.35, 1.25, -4.4], [6.05, 1.25, -4.4]];
    const wUp = [[6.9, 1.2, -4.65], [6.9, 5.0, -4.65], [7.45, 5.0, -4.65]];
    const wRet = [[7.45, 5.25, -4.15], [7.1, 5.25, -4.15], [7.1, 1.2, -4.15]];
    buildPipe(parent, wIn, 0.06, matWinter, 'lab-reseau-hiver');
    buildPipe(parent, wUp, 0.06, matWinter, 'lab-reseau-hiver');
    buildPipe(parent, wRet, 0.05, matWinterRet, 'lab-reseau-hiver');
    addFlow({ paths: [wIn, wUp], mat: matWinter, particle: 0xffd2a0, activity: s => 1 - smooth(clamp01((s.k - 0.2) / 0.6)), speed: 0.8 });
    addFlow({ paths: [wRet], mat: matWinterRet, particle: 0xcfe8ff, activity: s => 1 - smooth(clamp01((s.k - 0.2) / 0.6)), speed: 0.8 });
    // boucle de chauffage : flèche et libellé
    const arrow = new T.Mesh(new T.ConeGeometry(0.14, 0.32, 14), matWinter);
    arrow.position.set(7.6, 5.0, -4.65);
    arrow.rotation.z = -Math.PI / 2;
    parent.add(arrow);
    registerPickable(arrow, 'lab-reseau-hiver');
    const heatLbl = new T.Group();
    heatLbl.position.set(6.9, 0, -4.4);
    parent.add(heatLbl);
    addLabelAbove(heatLbl, 'Vers chauffage bâtiment', 5.7);
    // été : échangeur → toiture (aller) → échangeur (retour)
    const sOut = [[5.35, 1.45, -4.7], [5.6, 1.45, -4.7], [5.6, 4.05, -4.7]];
    const sRet = [[5.85, 4.05, -4.1], [5.85, 0.55, -4.1], [5.35, 0.55, -4.1]];
    buildPipe(parent, sOut, 0.055, matSummerOut, 'lab-reseau-ete');
    buildPipe(parent, sRet, 0.055, matSummerRet, 'lab-reseau-ete');
    addFlow({ paths: [sOut], mat: matSummerOut, particle: 0xffc2a8, activity: s => smooth(clamp01((s.k - 0.2) / 0.6)), speed: 0.9 });
    addFlow({ paths: [sRet], mat: matSummerRet, particle: 0xcdeeff, activity: s => smooth(clamp01((s.k - 0.2) / 0.6)), speed: 0.9 });
    // piquage vers les ballons de stockage
    const buf = [[5.7, 1.25, -4.4], [5.7, 1.25, -2.5]];
    const bufL = [[5.7, 1.25, -2.5], [5.2, 1.25, -2.5]];
    const bufR = [[5.7, 1.25, -2.5], [6.2, 1.25, -2.5]];
    [buf, bufL, bufR].forEach(p => buildPipe(parent, p, 0.045, matBuffer, 'lab-stockage'));
    addFlow({ paths: [buf, bufL, bufR], mat: matBuffer, particle: 0xffe0b0, activity: () => 0.6, speed: 0.6, tint: k => cBuf.copy(cWarm).lerp(cSky, smooth(k)) });
    // géocooling : du ballon froid vers la sonde (trappe au sol)
    const geo = [[6.2, 0.25, -2.5], [6.2, 0.25, -0.9], [6.2, 0.02, -0.9]];
    buildPipe(parent, geo, 0.05, matGeo, 'lab-geocooling');
    addFlow({ paths: [geo], mat: matGeo, particle: 0xa7f3d0, activity: s => 0.15 + 0.85 * smooth(clamp01((s.k - 0.1) / 0.7)), speed: 0.6 });
    const hatch = cyl(0.3, 0.3, 0.04, 0x4b5563, { metalness: 0.6 }, 24);
    hatch.position.set(6.2, 0.03, -0.9);
    parent.add(hatch);
    registerPickable(hatch, 'lab-geocooling');
    const geoLbl = new T.Group();
    geoLbl.position.set(6.2, 0, -0.9);
    parent.add(geoLbl);
    addLabelAbove(geoLbl, 'Géocooling (nappe)', 2.0);
    // plots de comptage / pompes sur les boucles
    const pumpA = cyl(0.13, 0.13, 0.3, 0x1d4ed8, { metalness: 0.5 }, 16);
    pumpA.rotation.z = Math.PI / 2; pumpA.position.set(-1.0, 3.55, -4.93);
    parent.add(pumpA);
    registerPickable(pumpA, 'lab-primaire');

    // Toiture technique avec aérorefroidisseur adiabatique (x 4.4→6.6, z -5.0→-3.3, y 3.95)
    const roofGrp = new T.Group();
    parent.add(roofGrp);
    const slab = box(2.3, 0.08, 1.75, 0x6b7280, { roughness: 0.8 });
    slab.position.set(5.5, 3.95, -4.15);
    roofGrp.add(slab);
    [[4.45, -3.35], [6.55, -3.35]].forEach(pp => {
      const pole = box(0.08, 3.9, 0.08, 0x4b5563, { metalness: 0.5 });
      pole.position.set(pp[0], 1.95, pp[1]);
      roofGrp.add(pole);
    });
    const dc = box(2.0, 0.5, 1.2, 0xd1d5db, { roughness: 0.4, metalness: 0.5 });
    dc.position.set(5.5, 4.25, -4.25);
    roofGrp.add(dc);
    const fans = [];
    [5.0, 6.0].forEach(fx => {
      const ring = new T.Mesh(new T.TorusGeometry(0.34, 0.03, 8, 24), stdMat(0x374151, { metalness: 0.6 }));
      ring.rotation.x = Math.PI / 2; ring.position.set(fx, 4.51, -4.25);
      roofGrp.add(ring);
      const fan = new T.Group(); fan.position.set(fx, 4.5, -4.25);
      for (let i = 0; i < 4; i++) {
        const b = box(0.32, 0.015, 0.09, 0x9ca3af, { metalness: 0.4 });
        b.position.set(0.17, 0, 0);
        const bg = new T.Group(); bg.rotation.y = (i * Math.PI) / 2; bg.add(b); fan.add(bg);
      }
      roofGrp.add(fan); fans.push(fan);
    });
    dyn.fans = fans;
    registerGroupPickable(roofGrp, 'lab-toiture');
    // panneau d'état saisonnier sur le rebord de la toiture
    const liveMode = makeLive(512, 96);
    const modeSign = screenPlane(2.3, 0.43, liveMode.tex);
    modeSign.position.set(5.5, 3.72, -3.26);
    parent.add(modeSign);
    registerPickable(modeSign, 'lab-toiture');
    lives.push({ live: liveMode, every: 0.5, draw: (c, w, h, s) => drawModeSign(c, w, h, s) });
    // brumisation adiabatique
    const mist = [];
    const mistMat = new T.MeshBasicMaterial({ color: 0xd8f1ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const mistGeo = new T.SphereGeometry(0.06, 6, 6);
    for (let i = 0; i < 26; i++) {
      const m = new T.Mesh(mistGeo, mistMat.clone());
      m.userData = { fx: i % 2 ? 5.0 : 6.0, ph: Math.random(), dx: (Math.random() - 0.5) * 0.5, dz: (Math.random() - 0.5) * 0.5 };
      parent.add(m); mist.push(m);
    }
    dyn.mist = mist;
    const roofLbl = new T.Group();
    roofLbl.position.set(5.5, 0, -4.2);
    parent.add(roofLbl);
    addLabelAbove(roofLbl, 'Toiture adiabatique', 5.05);
    const exLbl = new T.Group();
    exLbl.position.set(5.0, 0, -4.4);
    parent.add(exLbl);
    addLabelAbove(exLbl, 'Échangeur à plaques', 2.95);
    const pacLbl = new T.Group();
    pacLbl.position.set(6.6, 0, -4.4);
    parent.add(pacLbl);
    addLabelAbove(pacLbl, 'Pompe à chaleur', 1.7);
    const clLbl = new T.Group();
    clLbl.position.set(-5.2, 0, -1.8);
    parent.add(clLbl);
    addLabelAbove(clLbl, 'Tête de réseau (4 baies)', 3.2);

    // =====================================================================
    //  ESPACE USAGERS : postes étudiants, terminal scolarité, borne
    // =====================================================================
    const usersGrp = new T.Group();
    parent.add(usersGrp);
    const chatTex = chatTexture();
    [-1.3, -0.2, 0.9].forEach(x => {
      const g = new T.Group();
      g.position.set(x, 0, 3.4);
      const top = box(0.9, 0.06, 0.55, 0xe8dcc4);
      top.position.y = 0.72;
      const mf = box(0.58, 0.4, 0.04, 0x1f2937);
      mf.position.set(0, 1.03, -0.2);
      const scr = screenPlane(0.5, 0.32, chatTex);
      scr.position.set(0, 1.03, -0.175);
      g.add(top, mf, scr);
      [-0.38, 0.38].forEach(lx => [-0.22, 0.22].forEach(lz => {
        const leg = box(0.05, 0.72, 0.05, 0xc9b78f);
        leg.position.set(lx, 0.36, lz);
        g.add(leg);
      }));
      const ch = chair(0, 0.55, 0x2f9be0, Math.PI);
      g.add(ch);
      usersGrp.add(g);
    });
    // Deux étudiants aux postes de consultation : la salle reste un lieu
    // d'usage, même si plus personne n'y pilote les machines.
    [[-1.3, 0, 0x16a34a], [0.9, 2, 0xf59e0b]].forEach(q => {
      const st = makeTech({ shirt: q[2], pants: 0x334155, seated: true, hair: q[1] });
      st.mode = 'seated'; st.phase = q[1] + 1.3;
      st.group.position.set(q[0], 0, 3.95);
      st.group.rotation.y = Math.PI;
      parent.add(st.group);
      registerGroupPickable(st.group, 'lab-usagers');
      techs.push(st);
    });
    registerGroupPickable(usersGrp, 'lab-usagers');
    const termGrp = new T.Group();
    termGrp.position.set(2.3, 0, 3.4);
    const topT = box(0.9, 0.06, 0.55, 0xe8dcc4);
    topT.position.y = 0.72;
    const mfT = box(0.58, 0.42, 0.04, 0x1f2937);
    mfT.position.set(0, 1.04, -0.2);
    const scrT = screenPlane(0.5, 0.34, planningTexture());
    scrT.position.set(0, 1.04, -0.175);
    termGrp.add(topT, mfT, scrT);
    [-0.38, 0.38].forEach(lx => [-0.22, 0.22].forEach(lz => {
      const leg = box(0.05, 0.72, 0.05, 0xc9b78f);
      leg.position.set(lx, 0.36, lz);
      termGrp.add(leg);
    }));
    termGrp.add(chair(0, 0.55, 0x22b378, Math.PI));
    registerGroupPickable(termGrp, 'lab-scolarite');
    parent.add(termGrp);
    const usersLbl = new T.Group();
    usersLbl.position.set(0.9, 0, 3.4);
    parent.add(usersLbl);
    addLabelAbove(usersLbl, 'Espace usagers (IA locale)', 1.75);
    const termLbl = new T.Group();
    termLbl.position.set(2.3, 0, 3.4);
    parent.add(termLbl);
    // borne
    const kioskGrp = new T.Group();
    kioskGrp.position.set(4.3, 0, 3.2);
    const pole = box(0.32, 1.2, 0.32, 0xf3f4f6);
    pole.position.y = 0.6;
    kioskGrp.add(pole);
    const scrK = screenPlane(0.3, 0.4, signTexture(['QUESTION ?', 'Posez-la ici'], '#1d4ed8', '#fff', 192, 256));
    scrK.position.set(0, 1.35, 0.17);
    scrK.rotation.x = -0.3;
    kioskGrp.add(scrK);
    registerGroupPickable(kioskGrp, 'lab-borne');
    parent.add(kioskGrp);
    // plante
    const pot = cyl(0.26, 0.2, 0.36, 0xb5651d, { roughness: 0.8, metalness: 0 }, 16);
    pot.position.set(6.9, 0.18, 3.4);
    parent.add(pot);
    registerPickable(pot, 'lab-plante');
    const leafMat = stdMat(0x2f9e5a, { roughness: 0.7, metalness: 0 });
    [[-0.05, 0.75, 0, 0.34], [0.18, 0.62, 0.12, 0.24], [-0.16, 0.58, -0.14, 0.22], [0.05, 0.9, -0.1, 0.2]].forEach(l => {
      const leaf = new T.Mesh(new T.SphereGeometry(l[3], 10, 10), leafMat);
      leaf.position.set(6.9 + l[0], l[1], 3.4 + l[2]);
      leaf.scale.set(1, 1.5, 1);
      parent.add(leaf);
      registerPickable(leaf, 'lab-plante');
    });

    // =====================================================================
    //  TECHNICIENS
    // =====================================================================
    // En 2050 la salle n'est plus tenue par une équipe : le cluster et le
    // centre de données du niveau -2 se pilotent seuls. Il reste un
    // superviseur de garde, assis, qui arbitre les rares cas que l'IA
    // lui remonte. Les autres pupitres restent vides, et c'est voulu.
    const t3 = makeTech({ shirt: 0x2563eb, pants: 0x111827, lanyard: true, seated: true, hair: 0 });
    t3.mode = 'seated'; t3.pos = [-1.05, -0.6 + 0.85 - 0.02]; t3.phase = 0;
    parent.add(t3.group);
    registerGroupPickable(t3.group, 'lab-techniciens');
    techs.push(t3);
    t3.group.position.set(t3.pos[0], 0, t3.pos[1]); t3.group.rotation.y = Math.PI;
    const techLbl = new T.Group();
    techLbl.position.set(-1.05, 0, -0.1);
    parent.add(techLbl);
    addLabelAbove(techLbl, 'Superviseur de garde', 2.0);

    // Poste d'arbitrage : la seule commande que l'IA ne peut pas actionner.
    // Clé physique + bouton de coupure du cluster.
    const arbitrage = new T.Group();
    arbitrage.position.set(-2.95, 0, -0.75);
    const arbCorps = box(0.6, 1.05, 0.45, 0x2b3340, { roughness: 0.45, metalness: 0.35 });
    arbCorps.position.y = 0.53;
    const arbPlan = box(0.64, 0.05, 0.5, 0x3b4454, { roughness: 0.4, metalness: 0.4 });
    arbPlan.position.y = 1.07;
    const arbCle = cyl(0.05, 0.05, 0.08, 0xd4a017, { metalness: 0.8 }, 12);
    arbCle.position.set(-0.14, 1.12, 0);
    const arbBoutonM = new T.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xdc2626, emissiveIntensity: 0.6, roughness: 0.4 });
    const arbBouton = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 14), arbBoutonM);
    arbBouton.position.set(0.12, 1.11, 0.06);
    arbitrage.add(arbCorps, arbPlan, arbCle, arbBouton);
    parent.add(arbitrage);
    registerGroupPickable(arbitrage, 'lab-arbitrage');
    const arbLbl = new T.Group();
    arbLbl.position.set(-2.95, 0, -0.75);
    parent.add(arbLbl);
    addLabelAbove(arbLbl, 'Poste d\'arbitrage humain', 2.65);

    // ombres de contact principales
    contactShadow(parent, -6.4, -2.2, 0.8, 2.8);
    contactShadow(parent, -4.0, -2.2, 0.8, 2.8);
    contactShadow(parent, -0.2, 3.4, 2.4, 0.7);
    contactShadow(parent, 2.3, 3.4, 0.7, 0.55);
    contactShadow(parent, 4.3, 3.2, 0.5, 0.5);
    contactShadow(parent, 5.5, 1.7, 1.0, 1.0);
    contactShadow(parent, 6.9, 3.4, 0.6, 0.6);

    // =====================================================================
    //  COMMANDE DE SAISON (bouton HTML visible seulement dans la salle)
    // =====================================================================
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const lab = document.createElement('span');
    lab.textContent = 'Saison simulée :';
    lab.style.marginRight = '4px';
    panel.appendChild(lab);
    const btns = {};
    [['auto', 'Auto'], ['hiver', 'Hiver'], ['canicule', 'Canicule 2050']].forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refreshBtns(); });
      panel.appendChild(el);
      btns[b[0]] = el;
    });
    function refreshBtns() {
      Object.keys(btns).forEach(k2 => {
        const on = S.mode === k2;
        btns[k2].style.background = on ? '#0f172a' : '#fff';
        btns[k2].style.color = on ? '#fff' : '#51697d';
      });
    }
    refreshBtns();
    document.body.appendChild(panel);

    // =====================================================================
    //  BOUCLE D'ANIMATION
    // =====================================================================
    const tmpV = new T.Vector3();
    const liveClock = lives.map(() => 0);
    let liveIdx = 0;
    let statusColor = new T.Color();

    function updateState(dt) {
      S.time += dt;
      const t = S.time;
      // saison : en mode auto, 18 s d'hiver puis 18 s de canicule
      if (S.mode === 'auto') S.kTarget = (Math.floor(t / 18) % 2 === 0) ? 0 : 1;
      else S.kTarget = S.mode === 'hiver' ? 0 : 1;
      S.k += (S.kTarget - S.k) * Math.min(1, dt * 0.9);
      const k = S.k;

      S.pIT = 400 + 36 * Math.sin(t * 0.5) + 14 * Math.sin(t * 1.9) + 20 * k;
      S.pCool = S.pIT * (0.035 + 0.115 * k) + 4 * Math.sin(t * 0.8);
      S.pAux = 18 + 5 * Math.sin(t * 0.3) + 6 * k;
      S.pTotal = S.pIT + S.pCool + S.pAux;
      S.pue = S.pTotal / S.pIT;
      S.solar = lerp(0.12, 0.46, k);
      S.tokS = 4800 + 900 * Math.sin(t * 0.6) + 260 * Math.sin(t * 2.3);
      S.tokDay += S.tokS * dt * 40; // temps accéléré pour la maquette
      S.reqMin = 380 + 45 * Math.sin(t * 0.7);
      S.lat = 410 + 60 * Math.sin(t * 0.9 + 1);
      S.users = 840 + 70 * Math.sin(t * 0.4);
      S.queue = Math.max(0, 6 + 5 * Math.sin(t * 0.8));
      let sum = 0;
      for (let i = 0; i < 10; i++) { S.nodes[i] = clamp01(0.7 + 0.2 * Math.sin(t * (0.5 + i * 0.07) + i) + 0.05 * Math.sin(t * 3 + i * 2)); sum += S.nodes[i]; }
      S.loadAvg = sum / 10;
      S.roles = [1900 + 140 * Math.sin(t * 0.3), 260 + 25 * Math.sin(t * 0.4 + 1), 180 + 18 * Math.sin(t * 0.5 + 2), 36 + 4 * Math.sin(t * 0.6), 6];
      S.allow = 99.6 + 0.2 * Math.sin(t * 0.5);
      S.tExt = lerp(3, 41, k);
      S.tAir = lerp(23.5, 26.5, k) + 0.3 * Math.sin(t);
      S.tSup = lerp(31, 36, k);
      S.tRet = lerp(53, 58, k) + 0.6 * Math.sin(t * 0.7);
      S.pReuse = S.pIT * 0.82 * (1 - smooth(clamp01((k - 0.2) / 0.6)));
      S.pReject = S.pIT * 0.92 * smooth(clamp01((k - 0.2) / 0.6));
      S.cop = lerp(4.2, 3.4, k);
      S.stockHot = lerp(0.85, 0.2, k);
      S.stockCold = lerp(0.3, 0.92, k);
      S.fan = lerp(0.34, 0.86, k) + 0.04 * Math.sin(t * 1.3);
      S.noiseHall = 62 + 12 * k + 1.2 * Math.sin(t * 1.7);
      S.noiseCtl = 37 + 3 * k + 0.6 * Math.sin(t * 1.1);
      S.noiseOut = 30 + 3 * k + 0.5 * Math.sin(t * 0.9);
      histTimer += dt;
      if (histTimer > 0.5) {
        histTimer = 0;
        S.hist.power.push(S.pTotal); S.hist.power.shift();
        S.hist.tok.push(S.tokS); S.hist.tok.shift();
      }
    }

    function updateFlows(dt) {
      flows.forEach(f => {
        const a = f.activity(S);
        // couleur du tuyau : gris si inactif
        const baseC = f.tint ? f.tint(S.k) : f.base;
        f.mat.color.copy(greyCol).lerp(baseC, 0.25 + 0.75 * a);
        f.mat.emissive.copy(baseC);
        f.mat.emissiveIntensity = 0.04 + 0.22 * a;
        f.pmat.opacity = a;
        const sp = f.speed * (0.2 + 0.8 * a) * (f.reverse ? -1 : 1);
        f.phase += sp * dt;
        f.parts.forEach(m => {
          m.visible = a > 0.05;
          if (!m.visible) return;
          samplePath(m.userData.path, m.userData.off + f.phase, m.position);
        });
      });
    }

    function updateAir() {
      const fan = S.fan;
      airParts.forEach(m => {
        const u = m.userData;
        const p = (S.time * (0.12 + 0.3 * fan) + u.ph) % 1;
        if (u.kind === 'cold') {
          m.position.set(u.x0 + u.side * p * 0.25, 0.05 + p * 1.9, u.z0);
          m.material.opacity = 0.6 * (1 - p);
        } else {
          m.position.set(u.x0 + Math.sin(S.time + u.ph * 9) * 0.1, 0.4 + p * 2.2, u.z0);
          m.material.opacity = 0.55 * (1 - p * 0.6);
        }
      });
      // anneaux sonores
      rings.forEach(r => {
        const p = (S.time * 0.35 + r.ph) % 1;
        if (!r.outer) {
          r.m.scale.setScalar(0.3 + p * 2.0);
          r.m.material.opacity = 0.42 * (1 - p) * (0.7 + 0.5 * S.k);
        } else {
          r.m.scale.setScalar(2.5 + p * 2.5);
          r.m.material.opacity = 0.1 * (1 - p) * (0.6 + 0.6 * S.k);
        }
      });
    }

    function updateSeason() {
      const k = S.k;
      // couleurs d'ambiance
      statusColor.setRGB(1, 0.54, 0.2).lerp(cSky, smooth(k));
      statusMat.color.copy(statusColor);
      plantGlow.color.copy(statusColor);
      plantGlow.intensity = 0.7;
      // portes arrière des baies : plus chaudes en canicule
      dyn.rearMat.color.setRGB(lerp(0.5, 0.75, k), lerp(0.16, 0.08, k), lerp(0.06, 0.04, k));
      dyn.rearMat.emissive.copy(dyn.rearMat.color);
      dyn.rearMat.emissiveIntensity = 0.12 + 0.3 * k;
      // niveaux des ballons
      dyn.tankHot.scale.y = Math.max(0.05, S.stockHot * 1.8);
      dyn.tankHot.position.y = 0.1 + (S.stockHot * 1.8) * 0.5 * 1.0;
      dyn.tankCold.scale.y = Math.max(0.05, S.stockCold * 1.8);
      dyn.tankCold.position.y = 0.1 + (S.stockCold * 1.8) * 0.5;
      // ventilateurs : toiture et pompe à chaleur
      const roofSpeed = 0.5 + 12 * smooth(clamp01((k - 0.2) / 0.6)) * S.fan;
      dyn.fans.forEach((f, i) => { f.rotation.y += roofSpeed * 0.016 * (i ? -1 : 1); });
      dyn.pacFan.rotation.z += (1 - smooth(clamp01((k - 0.2) / 0.6))) * 0.12;
      dyn.mist.forEach(m => {
        const u = m.userData;
        const p = (S.time * 0.5 + u.ph) % 1;
        const act = smooth(clamp01((k - 0.4) / 0.4));
        m.visible = act > 0.05;
        m.position.set(u.fx + u.dx * p, 4.55 + p * 0.9, -4.25 + u.dz * p);
        m.material.opacity = 0.5 * act * (1 - p);
      });
      // jumeau numérique : chaud en hiver (distribution), froid en canicule
      dyn.holoMat.color.setRGB(1, 0.54, 0.2).lerp(cSky, smooth(k));
      dyn.pulse.material.color.copy(dyn.holoMat.color);
      dyn.pulse.scale.setScalar(1 + 0.25 * Math.sin(S.time * 4));
      dyn.holo.rotation.y += 0.01;
    }

    function updateTechs() {
      const t = S.time;
      techs.forEach(T2 => {
        const o = T2;
        if (o.mode === 'walk') {
          // avance le long du tracé (aller-retour ou boucle)
          if (!o.s) { o.s = 0; o.dir = 1; o.pts = o.path.map(p => new THREE.Vector2(p[0], p[1])); o.cum = [0]; for (let i = 1; i < o.pts.length; i++) o.cum.push(o.cum[i - 1] + o.pts[i].distanceTo(o.pts[i - 1])); if (o.loop) { o.cum.push(o.cum[o.cum.length - 1] + o.pts[o.pts.length - 1].distanceTo(o.pts[0])); o.pts.push(o.pts[0].clone()); } o.len = o.cum[o.cum.length - 1]; }
          o.s += o.dir * o.speed * 0.016;
          if (o.loop) { o.s = (o.s + o.len) % o.len; }
          else if (o.s > o.len) { o.s = o.len; o.dir = -1; }
          else if (o.s < 0) { o.s = 0; o.dir = 1; }
          let i = 1; while (i < o.cum.length - 1 && o.cum[i] < o.s) i++;
          const seg = (o.cum[i] - o.cum[i - 1]) || 1;
          const u = (o.s - o.cum[i - 1]) / seg;
          const px = lerp(o.pts[i - 1].x, o.pts[i].x, u), pz = lerp(o.pts[i - 1].y, o.pts[i].y, u);
          const dx = (o.pts[i].x - o.pts[i - 1].x) * o.dir, dz = (o.pts[i].y - o.pts[i - 1].y) * o.dir;
          o.group.position.set(px, 0, pz);
          const target = Math.atan2(dx, dz);
          let d = target - o.group.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          o.group.rotation.y += d * 0.08;
          const sw = Math.sin(t * 5 * o.speed * 2 + o.phase);
          o.legL.rotation.x = sw * 0.55; o.legR.rotation.x = -sw * 0.55;
          o.armL.rotation.x = -sw * 0.5;
          o.armR.rotation.x = o.armRPose ?? sw * 0.5;
          o.upper.position.y = 0.82 + Math.abs(sw) * 0.012;
          if (o.labelAnchor) o.labelAnchor.position.set(px, 0, pz);
        } else if (o.mode === 'work') {
          o.armL.rotation.x = -1.15 + 0.06 * Math.sin(t * 6);
          o.armR.rotation.x = -1.15 + 0.06 * Math.sin(t * 6 + 1.3);
          o.upper.rotation.x = 0.1 + 0.02 * Math.sin(t * 1.2);
        } else if (o.mode === 'seated') {
          o.armL.rotation.x = -1.3 + 0.05 * Math.sin(t * 7 + o.phase);
          o.armR.rotation.x = -1.3 + 0.05 * Math.sin(t * 6.2 + o.phase + 1);
          o.upper.rotation.y = 0.12 * Math.sin(t * 0.5 + o.phase);
        } else if (o.mode === 'point') {
          o.armR.rotation.x = -1.9 + 0.08 * Math.sin(t * 1.4);
          o.armL.rotation.x = -0.9;
          o.upper.rotation.y = 0.2 * Math.sin(t * 0.35 + o.phase);
        }
      });
    }

    function updateLives() {
      // un écran à la fois pour rester léger
      const l = lives[liveIdx % lives.length];
      liveIdx++;
      const ctx = l.live.ctx;
      l.draw(ctx, l.live.w, l.live.h, S);
      l.live.tex.needsUpdate = true;
    }

    // stockage des mises à jour dans l'objet salle
    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      panel.style.display = parent.visible ? 'flex' : 'none';
      if (!parent.visible) return;
      updateState(dt);
      updateFlows(dt);
      updateAir();
      updateSeason();
      updateTechs();
      updateLives();
      // clignotement des voyants des baies
      ledMats.forEach(l => { l.m.emissiveIntensity = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(S.time * l.sp + l.ph)) * (0.7 + 0.3 * S.loadAvg); });
      // légère variation de l'éclairage de la salle
      hallLight.intensity = 0.7 + 0.05 * Math.sin(S.time * 3);
      // données qui descendent vers le centre de données du niveau -2
      dcFlowParts.forEach(m => {
        const u = (S.time * 0.32 + m.userData.off) % 1;
        if (u < 0.55) m.position.set(-5.2, 2.58, 1.8 - (u / 0.55) * 2.15);
        else m.position.set(-5.2, 2.58 - ((u - 0.55) / 0.45) * 2.6, -0.35);
      });
    };
    // premier rendu complet des écrans
    lives.forEach(l => { l.draw(l.live.ctx, l.live.w, l.live.h, S); l.live.tex.needsUpdate = true; });
  },

  update() {
    if (this._tick) this._tick();
  }
};
