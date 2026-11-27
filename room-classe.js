// =====================================================================
//  SALLE DE CLASSE MODULABLE — SCÉNARIO 2050
//  Bâtiment Eiffel · CentraleSupélec
//
//  Une classe de 12 places (11 étudiants + 1 enseignant) :
//   - Mur interactif relié à l'IA locale du centre de contrôle.
//   - Tables modulables sur roulettes, disposées en îlots de travail.
//   - Confort climatique automatique (alternance hiver / canicule) :
//       hiver    → plancher chauffant alimenté par la chaleur du centre IA,
//                  brise-soleil ouverts pour profiter du soleil bas ;
//       canicule → plafond rafraîchissant, brise-soleil fermés,
//                  ventilation double-flux avec récupération de chaleur.
//   - Display d'ambiance (température, CO2, bruit, lumière).
//   - Assistant IA de classe (totem vocal).
// =====================================================================
import {
  box,
  woodTexture,
  chair,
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
function cyl(rt, rb, h, color, o = {}, seg = 18) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), stdMat(color, o));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function screenPlane(w, h, tex) {
  return new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
}
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
const glassMat = new THREE.MeshStandardMaterial({
  color: 0x9fd8ee, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.1, depthWrite: false
});

function txt(ctx, s, x, y, size, color, weight = 600, font = FONT_M, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// Retour à la ligne automatique dans une zone de largeur maxW
function wrapText(ctx, s, x, y, maxW, lineH, size, color, weight = 500, font = FONT_M, maxLines = 99) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = s.split(' ');
  let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + n * lineH);
      n++; line = words[i];
      if (n >= maxLines) return n;
    } else line = test;
  }
  if (line) { ctx.fillText(line, x, y + n * lineH); n++; }
  return n;
}

// ---------------------------------------------------------------------
//  Textures statiques
// ---------------------------------------------------------------------
// Serpentin du plancher chauffant (tracé orange semi-transparent)
function heatingFloorTexture() {
  const c = makeCanvas(1024, 768);
  const g = c.getContext('2d');
  g.clearRect(0, 0, 1024, 768);
  g.strokeStyle = '#ff8a2a';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const step = 48, m = 28;
  g.beginPath();
  let dir = 1;
  g.moveTo(m, m);
  for (let y = m; y < 768 - m; y += step) {
    g.lineTo(dir > 0 ? 1024 - m : m, y);
    if (y + step < 768 - m) g.lineTo(dir > 0 ? 1024 - m : m, y + step);
    dir *= -1;
  }
  g.stroke();
  const t = canvasTex(c);
  return t;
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

// ---------------------------------------------------------------------
//  Ce que les étudiants fabriquent vraiment ici, en 2050 : la salle n'est
//  plus organisée autour d'un cours magistral mais autour de trois projets
//  commandés par le campus lui-même. Chaque îlot porte un prototype réel.
// ---------------------------------------------------------------------
const PROJETS = [
  {
    id: 'capteur', nom: 'Capteur de canicule', court: 'CAPTEUR', css: '#f0a63e', color: 0xf0a63e,
    commande: 'Commandé par la direction du campus',
    but: 'Mesurer la chaleur ressentie dans chaque salle et prévenir avant la surchauffe.',
    semaine: 7, total: 12,
    etapes: [['Cahier des charges', 1], ['Prototype carte', 1], ['Boîtier imprimé', 1], ['Essais en salle', 0.55], ['Pose sur le campus', 0]],
    livrables: ['12 capteurs posés dans le bâtiment', 'Code source déposé au niveau -2', 'Notice de maintenance'],
    fait: 'Soudure de la carte et essais de la sonde'
  },
  {
    id: 'reseau', nom: 'Mini-réseau d\'énergie', court: 'RÉSEAU', css: '#22b378', color: 0x22b378,
    commande: 'Commandé par l\'abri de résilience (niveau -1)',
    but: 'Alimenter un local isolé avec un panneau, une batterie et une gestion automatique.',
    semaine: 7, total: 12,
    etapes: [['Dimensionnement', 1], ['Montage du banc', 1], ['Régulation', 0.7], ['Essais de coupure', 0.25], ['Dossier de sécurité', 0]],
    livrables: ['Banc de 400 W complet', 'Essai de coupure de 72 h', 'Schéma électrique validé'],
    fait: 'Réglage de la régulation de charge'
  },
  {
    id: 'robot', nom: 'Robot d\'inspection', court: 'ROBOT', css: '#2f9be0', color: 0x2f9be0,
    commande: 'Commandé par les services techniques',
    but: 'Parcourir les gaines et les sous-sols pour repérer les fuites avant la panne.',
    semaine: 7, total: 12,
    etapes: [['Châssis', 1], ['Motorisation', 1], ['Caméra et capteurs', 0.8], ['Navigation', 0.4], ['Essai au niveau -2', 0]],
    livrables: ['Robot roulant autonome', 'Détection de fuite démontrée', 'Rapport d\'essai au niveau -2'],
    fait: 'Réglage de la caméra et du suivi de paroi'
  }
];

// ---------------------------------------------------------------------
//  Écrans animés
// ---------------------------------------------------------------------
const QA = {
  q: 'Pourquoi le rendement augmente quand la source froide est plus fraîche ?',
  a: 'Le rendement idéal vaut 1 − Tf / Tc. Plus Tf baisse, plus on peut transformer de chaleur en travail. Voici un exemple chiffré avec nos températures de canicule…'
};

function bez(p0, p1, p2, t) {
  const u = 1 - t;
  return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]];
}

function drawMur(ctx, w, h, s) {
  const pr = s.projet;
  ctx.fillStyle = '#0a1422'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = pr.css; ctx.fillRect(0, 0, w, 44);
  txt(ctx, 'ATELIER DE PROJET · SEMAINE ' + pr.semaine + ' / ' + pr.total, 18, 30, 22, '#06101c', 700, FONT_T);
  txt(ctx, '11 / 12 présents · 3 projets en cours', w - 18, 29, 16, '#06101c', 600, FONT_M, 'right');

  // --- colonne de gauche : les trois projets et leur avancement ---
  txt(ctx, 'LES TROIS PROJETS DE LA SALLE', 24, 78, 15, '#94a3b8', 700);
  PROJETS.forEach((p, i) => {
    const y = 100 + i * 72;
    const act = p.id === pr.id;
    ctx.fillStyle = act ? 'rgba(255,255,255,0.07)' : 'rgba(148,163,184,0.04)';
    ctx.fillRect(18, y, 440, 62);
    if (act) { ctx.fillStyle = p.css; ctx.fillRect(18, y, 5, 62); }
    txt(ctx, p.nom, 34, y + 26, 21, act ? '#f8fafc' : '#94a3b8', 700, FONT_T);
    // barre d'avancement
    const done = p.etapes.reduce((a, e) => a + e[1], 0) / p.etapes.length;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(34, y + 38, 330, 12);
    ctx.fillStyle = p.css; ctx.fillRect(34, y + 38, 330 * done, 12);
    txt(ctx, Math.round(done * 100) + ' %', 378, y + 49, 16, act ? p.css : '#64748b', 700, FONT_M);
  });

  // --- colonne du milieu : les étapes du projet en cours ---
  txt(ctx, 'OÙ EN EST : ' + pr.nom.toUpperCase(), 486, 78, 15, '#94a3b8', 700);
  pr.etapes.forEach((e, i) => {
    const y = 108 + i * 34;
    const full = e[1] >= 1;
    ctx.strokeStyle = full ? pr.css : '#475569'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(498, y - 5, 9, 0, Math.PI * 2); ctx.stroke();
    if (full) { ctx.fillStyle = pr.css; ctx.beginPath(); ctx.arc(498, y - 5, 5, 0, Math.PI * 2); ctx.fill(); }
    else if (e[1] > 0) { ctx.fillStyle = pr.css; ctx.beginPath(); ctx.arc(498, y - 5, 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * e[1]); ctx.lineTo(498, y - 5); ctx.fill(); }
    txt(ctx, e[0], 518, y, 18, full ? '#cbd5e1' : e[1] > 0 ? '#f8fafc' : '#64748b', 600);
  });
  txt(ctx, 'En ce moment sur l\'îlot : ' + pr.fait, 486, h - 46, 17, pr.css, 700);
  txt(ctx, pr.commande, 486, h - 20, 15, '#94a3b8', 500);

  // --- colonne de droite : livrables attendus ---
  txt(ctx, 'LIVRABLES ATTENDUS', 760, 78, 15, '#94a3b8', 700);
  pr.livrables.forEach((l, i) => {
    ctx.fillStyle = pr.css; ctx.fillRect(760, 98 + i * 54, 6, 38);
    const words = l.split(' ');
    let line = '', out = [];
    words.forEach(wd => { if ((line + wd).length > 24) { out.push(line); line = ''; } line += wd + ' '; });
    out.push(line);
    out.forEach((ln, k) => txt(ctx, ln, 776, 118 + i * 54 + k * 20, 17, '#e2e8f0', 600));
  });
  txt(ctx, 'Pas d\'examen écrit : on rend un objet qui marche', 760, h - 20, 15, '#fde68a', 600);
}

function drawAmbiance(ctx, w, h, s) {
  const hiver = s.k < 0.5;
  ctx.fillStyle = '#0a1422'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#22b378'; ctx.fillRect(0, 0, w, 38);
  txt(ctx, 'AMBIANCE DE LA SALLE', 14, 26, 20, '#06101c', 700, FONT_T);
  txt(ctx, 'EN DIRECT', w - 14, 25, 14, '#06101c', 700, FONT_M, 'right');
  // température intérieure
  txt(ctx, fmt(s.tInt, 1) + ' °C', 16, 98, 50, hiver ? '#fdba74' : '#7dd3fc', 700, FONT_T);
  txt(ctx, 'température intérieure', 18, 118, 13, '#94a3b8', 500);
  txt(ctx, 'Ext. ' + fmt(s.tExt, 0) + ' °C', w - 16, 76, 22, s.k > 0.5 ? '#f87171' : '#7dd3fc', 700, FONT_T, 'right');
  txt(ctx, 'Hum. ' + fmt(s.hum) + ' %', w - 16, 104, 18, '#cbd5e1', 600, FONT_M, 'right');
  // CO2
  const co2c = s.co2 < 800 ? '#22d38a' : s.co2 < 1000 ? '#f0a63e' : '#f87171';
  txt(ctx, 'CO2', 16, 152, 15, '#94a3b8', 600);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(60, 138, 300, 16);
  ctx.fillStyle = co2c; ctx.fillRect(60, 138, 300 * clamp01((s.co2 - 400) / 800), 16);
  txt(ctx, fmt(s.co2) + ' ppm', 372, 152, 17, co2c, 700, FONT_M);
  // bruit et lumière
  txt(ctx, 'Bruit', 16, 184, 15, '#94a3b8', 600);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(60, 170, 300, 16);
  ctx.fillStyle = s.noise < 55 ? '#22d38a' : '#f0a63e'; ctx.fillRect(60, 170, 300 * clamp01(s.noise / 90), 16);
  txt(ctx, fmt(s.noise) + ' dB(A)', 372, 184, 17, '#e2e8f0', 700, FONT_M);
  txt(ctx, 'Lumière', 16, 216, 15, '#94a3b8', 600);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(80, 202, 280, 16);
  ctx.fillStyle = '#facc15'; ctx.fillRect(80, 202, 280 * clamp01(s.lux / 800), 16);
  txt(ctx, fmt(s.lux) + ' lux', 372, 216, 17, '#e2e8f0', 700, FONT_M);
  // état du confort
  ctx.fillStyle = hiver ? 'rgba(251,146,60,0.22)' : 'rgba(56,189,248,0.22)';
  ctx.fillRect(10, 232, w - 20, 80);
  txt(ctx, hiver ? 'MODE HIVER' : 'MODE CANICULE', 20, 258, 20, hiver ? '#fdba74' : '#7dd3fc', 700, FONT_T);
  txt(ctx, hiver ? 'Plancher chauffant actif (chaleur du centre IA)' : 'Plafond rafraîchissant actif · brise-soleil fermés', 20, 282, 14, '#e2e8f0', 600);
  txt(ctx, 'Double-flux : récupération de chaleur ' + fmt(s.hrEff * 100) + ' %', 20, 302, 13, '#94a3b8', 500);
}

function drawAssistant(ctx, w, h, s) {
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#7c3aed'; ctx.fillRect(0, 0, w, 36);
  txt(ctx, 'ASSISTANT IA DU CAMPUS', 12, 25, 18, '#ffffff', 700, FONT_T);
  txt(ctx, 'Bonjour ! Posez votre question', w / 2, 80, 20, '#e2e8f0', 700, FONT_T, 'center');
  txt(ctx, 'à voix haute, je vous écoute.', w / 2, 106, 17, '#cbd5e1', 500, FONT_M, 'center');
  // onde sonore animée
  for (let i = 0; i < 28; i++) {
    const v = 0.15 + 0.85 * Math.abs(Math.sin(s.time * 3 + i * 0.5)) * Math.abs(Math.sin(s.time * 1.3 + i * 0.17));
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(18 + i * 13, 150 - v * 24, 8, v * 48);
  }
  txt(ctx, 'IA locale · aucune donnée sortante', w / 2, h - 12, 12, '#86efac', 600, FONT_M, 'center');
}

// ---------------------------------------------------------------------
//  Personnages (étudiants et enseignant)
// ---------------------------------------------------------------------
const skinTones = [0xf1c27d, 0xe2b48c, 0xc68642, 0x8d5524, 0xffdbac];
const hairCols = [0x27272a, 0x6b4a2b, 0xb8b8b8, 0x8b5a2b, 0xd4a017, 0x111111];
const matCache = {};
function cachedMat(color, rough = 0.75) {
  const k = color + '_' + rough;
  if (!matCache[k]) matCache[k] = stdMat(color, { roughness: rough, metalness: 0 });
  return matCache[k];
}

function makePerson(o) {
  const g = new THREE.Group();
  const hipY = o.seated ? 0.52 : 0.82;
  const upper = new THREE.Group();
  upper.position.y = hipY;
  g.add(upper);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.56, 0.2), cachedMat(o.shirt));
  torso.position.y = 0.28; torso.castShadow = true;
  upper.add(torso);
  if (o.blazer) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.385, 0.5, 0.225), cachedMat(o.blazer, 0.8));
    bl.position.y = 0.26; bl.castShadow = true;
    upper.add(bl);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.4, 0.23), cachedMat(o.shirt));
    sh.position.set(0, 0.3, 0.003);
    upper.add(sh);
  }
  if (o.lanyard) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.23), cachedMat(0x22b378));
    l.position.set(0, 0.36, 0);
    upper.add(l);
  }

  const headGrp = new THREE.Group();
  headGrp.position.y = 0.72;
  upper.add(headGrp);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), cachedMat(o.skin ?? skinTones[0], 0.65));
  head.castShadow = true;
  headGrp.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.138, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), cachedMat(o.hair ?? hairCols[0], 0.85));
  hair.position.set(0, 0.02, -0.01);
  headGrp.add(hair);
  if (o.longHair) {
    const lh = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.1), cachedMat(o.hair ?? hairCols[0], 0.85));
    lh.position.set(0, -0.08, -0.1);
    headGrp.add(lh);
  }
  if (o.glasses) {
    const gl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.02), cachedMat(0x111827));
    gl.position.set(0, 0.01, 0.125);
    headGrp.add(gl);
  }

  const mkArm = sx => {
    const piv = new THREE.Group();
    piv.position.set(sx * 0.24, 0.5, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.11), cachedMat(o.blazer ?? o.shirt));
    arm.position.y = -0.22; arm.castShadow = true;
    piv.add(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), cachedMat(o.skin ?? skinTones[0], 0.65));
    hand.position.y = -0.48;
    piv.add(hand);
    upper.add(piv);
    return piv;
  };
  const armL = mkArm(-1), armR = mkArm(1);

  let legL = null, legR = null;
  if (o.seated) {
    [-1, 1].forEach(sx => {
      const th = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.42), cachedMat(o.pants, 0.8));
      th.position.set(sx * 0.09, 0.53, 0.2); g.add(th);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), cachedMat(o.pants, 0.8));
      sh.position.set(sx * 0.09, 0.26, 0.41); g.add(sh);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.24), cachedMat(0x1f2937));
      shoe.position.set(sx * 0.09, 0.035, 0.47); g.add(shoe);
    });
  } else {
    const mkLeg = sx => {
      const piv = new THREE.Group();
      piv.position.set(sx * 0.09, 0.82, 0);
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.15), cachedMat(o.pants, 0.8));
      leg.position.y = -0.41; leg.castShadow = true;
      piv.add(leg);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.25), cachedMat(0x1f2937));
      shoe.position.set(0, -0.785, 0.04);
      piv.add(shoe);
      g.add(piv);
      return piv;
    };
    legL = mkLeg(-1); legR = mkLeg(1);
  }

  if (o.tablet) {
    const tab = box(0.2, 0.014, 0.28, 0x0f172a);
    tab.position.set(0, -0.5, 0.12);
    armR.add(tab);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false }));
    scr.rotation.x = -Math.PI / 2;
    scr.position.set(0, -0.492, 0.12);
    armR.add(scr);
  }
  return { group: g, upper, headGrp, armL, armR, legL, legR, o };
}

// ---------------------------------------------------------------------
//  Salle
// ---------------------------------------------------------------------
export const classeRoom = {
  id: 'classe',
  position: { x: 15.3, y: 0, z: -17.75 },
  hotspotPos: { x: 15.3, y: 13.8, z: -17.75 },
  kicker: "Bâtiment Eiffel · Bloc Nord-Est (Atelier de projet) · Scénario 2050",
  title: "Salle de projets — on y fabrique ce dont le campus a besoin",
  legend: [
    { color: "#2f9be0", label: "Projets & IA" },
    { color: "#f0a63e", label: "Prototypes" },
    { color: "#22b378", label: "Confort" },
    { color: "#ef6b3a", label: "Hiver : chauffage" },
    { color: "#22b8d9", label: "Canicule : rafraîchir" }
  ],
  camPos: { x: 15.3 + 10.8, y: 8.2, z: -17.75 + 12.8 },
  lookAt: { x: 15.3 + 0.4, y: 1.4, z: -17.75 - 0.4 },

  content: {
    "classe-mur": { tag: "ATELIER · SUIVI", accent: "#2f9be0", title: "Tableau de bord des projets", desc: "Le mur ne sert plus à projeter un cours : il montre où en sont les trois projets de la salle, ce qui se fait à l'instant sur chaque îlot et ce qu'il faudra rendre.", items: ["Avancement mis à jour par les étudiants eux-mêmes", "Étapes du projet en cours et livrables attendus", "Pas d'examen écrit : on rend un objet qui fonctionne"] },
    "classe-projets": { tag: "ATELIER · PROJETS", accent: "#f0a63e", title: "Trois projets commandés par le campus", desc: "Chaque îlot travaille sur une commande réelle venue du bâtiment : un capteur de canicule, un mini-réseau d'énergie pour l'abri, un robot d'inspection pour les sous-sols. Le prototype est posé sur la table, pas dans une diapositive.", items: ["Capteur de canicule : 12 capteurs à poser dans le bâtiment", "Mini-réseau : banc de 400 W pour l'abri du niveau -1", "Robot d'inspection : essai au centre de données (niveau -2)"] },
    "classe-fabrication": { tag: "ATELIER · FABRICATION", accent: "#f0a63e", title: "Coin fabrication", desc: "Une imprimante 3D, un établi et un bac de pièces dans la salle elle-même : on dessine le matin et on imprime l'après-midi, sans réserver un autre local.", items: ["Impression des boîtiers et des supports", "Outillage et soudure sur l'établi", "Pièces récupérées et réutilisées entre projets"] },
    "classe-tables": { tag: "ATELIER · MOBILIER", accent: "#22b378", title: "Îlots de projet", desc: "Trois îlots de tables sur roulettes, un par projet. Le plateau sert d'établi : le prototype y reste monté d'une séance à l'autre.", items: ["Un îlot par projet, quatre places chacun", "Le prototype reste sur la table entre les séances", "Les tables se reconfigurent en quelques minutes"] },
    "classe-eleves": { tag: "ATELIER · USAGERS", accent: "#2f9be0", title: "Étudiants en projet", desc: "Onze étudiants répartis en trois équipes. Ils ne suivent pas un cours : ils conçoivent, soudent, impriment et testent, avec l'IA locale comme outil et non comme réponse toute faite.", items: ["Trois équipes, trois commandes réelles", "Un objet à rendre en fin de semestre", "L'IA locale aide à calculer, pas à rendre le travail"] },
    "classe-prof": { tag: "ATELIER · ENCADREMENT", accent: "#2f9be0", title: "Enseignant-encadrant", desc: "Il n'a plus d'estrade : il passe d'un îlot à l'autre, regarde les prototypes, débloque une équipe puis la suivante. Sa tablette affiche le même tableau de bord que le mur.", items: ["Pas de poste fixe ni de cours magistral", "Suit l'équipe du projet affiché au mur", "Évalue le prototype, pas une copie"] },
    "classe-assistant": { tag: "SALLE DE CLASSE · IA", accent: "#a78bfa", title: "Assistant IA de classe", desc: "Totem vocal relié à l'IA du laboratoire : il répond aux questions rapides, oriente dans le bâtiment et peut résumer la séance.", items: ["Écoute et répond à voix haute", "Aucune donnée personnelle conservée", "Fonctionne sans abonnement externe"] },
    "classe-ambiance": { tag: "CONFORT · AMBIANCE", accent: "#22b378", title: "Display d'ambiance", desc: "Affiche température, humidité, CO2, bruit et lumière, ainsi que le mode de confort actif (hiver ou canicule).", items: ["Alerte si le CO2 dépasse 1 000 ppm", "Bruit affiché comme un feu tricolore", "Aide les étudiants à comprendre l'énergie"] },
    "classe-plafond": { tag: "CANICULE · RAFRAÎCHISSEMENT", accent: "#22b8d9", title: "Plafond rafraîchissant", desc: "Des panneaux parcourus d'eau fraîche abaissent la température ressentie sans courant d'air, grâce à la boucle froide du centre IA (géocooling).", items: ["Confort sans soufflerie bruyante", "Très faible consommation électrique", "Actif surtout pendant les canicules"] },
    "classe-brisesoleil": { tag: "CANICULE · PROTECTION SOLAIRE", accent: "#f0a63e", title: "Brise-soleil orientables", desc: "Lames extérieures pilotées automatiquement : fermées en canicule pour bloquer le soleil, ouvertes en hiver pour profiter de sa chaleur.", items: ["Évite la surchauffe avant de devoir refroidir", "Garde la lumière naturelle", "Pilotage selon la météo du jour"] },
    "classe-ventilation": { tag: "CONFORT · AIR", accent: "#38bdf8", title: "Ventilation double-flux", desc: "L'air neuf entre, l'air vicié sort, et un récupérateur transfère la chaleur de l'un à l'autre. Les capteurs de CO2 ajustent le débit.", items: ["Environ 85 % de chaleur récupérée", "Débit adapté au nombre d'occupants", "Air filtré et silencieux"] },
    "classe-plancher": { tag: "HIVER · CHAUFFAGE", accent: "#ef6b3a", title: "Plancher chauffant", desc: "Un réseau d'eau tiède chauffe la salle par le sol. L'eau vient de la chaleur récupérée sur le cluster du laboratoire IA.", items: ["Chaleur fatale réutilisée", "Chauffage doux et uniforme", "Aucun radiateur encombrant"] }
  },

  build(parent) {
    const T = THREE;
    const S = {
      time: 0, last: performance.now(), k: 0, mode: 'auto', pIdx: 0, projet: PROJETS[0],
      tInt: 21.5, tExt: 3, hum: 45, co2: 620, noise: 40, lux: 520, hrEff: 0.85, sun: 0.1
    };

    // =====================================================================
    //  STRUCTURE : sol, plancher chauffant, murs, fenêtres
    // =====================================================================
    const floor = new T.Mesh(
      new T.PlaneGeometry(16, 12),
      new T.MeshStandardMaterial({ map: woodTexture(), roughness: 0.6 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0.01;
    floor.receiveShadow = true;
    parent.add(floor);

    // serpentin du plancher chauffant (visible en hiver)
    const heatMat = new T.MeshBasicMaterial({ map: heatingFloorTexture(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const heatFloor = new T.Mesh(new T.PlaneGeometry(16, 12), heatMat);
    heatFloor.rotation.x = -Math.PI / 2;
    heatFloor.position.y = 0.022;
    parent.add(heatFloor);
    const heatLbl = new T.Group();
    heatLbl.position.set(5.2, 0, 3.8);
    parent.add(heatLbl);
    addLabelAbove(heatLbl, 'Plancher chauffant', 0.7);
    registerPickable(heatFloor, 'classe-plancher');

    const wallBack = box(16, 4.0, 0.16, 0xf8fafc, { roughness: 0.85 });
    wallBack.position.set(0, 2.0, -6.0);
    parent.add(wallBack);

    // mur de gauche percé de trois fenêtres (z = -3.6 ; 0 ; 3.6, largeur 2,4)
    const wallMatC = 0xf1f5f9;
    const wBase = box(0.16, 0.9, 12, wallMatC, { roughness: 0.85 }); wBase.position.set(-8, 0.45, 0);
    const wTop = box(0.16, 1.1, 12, wallMatC, { roughness: 0.85 }); wTop.position.set(-8, 3.45, 0);
    parent.add(wBase, wTop);
    [[-6, -4.8], [-2.4, -1.2], [1.2, 2.4], [4.8, 6]].forEach(r => {
      const p = box(0.16, 2.0, r[1] - r[0], wallMatC, { roughness: 0.85 });
      p.position.set(-8, 1.9, (r[0] + r[1]) / 2);
      parent.add(p);
    });
    const slatGroups = [];
    const slats = [];
    const brise = new T.Group();
    parent.add(brise);
    [-3.6, 0, 3.6].forEach(zc => {
      const gl = new T.Mesh(new T.BoxGeometry(0.04, 2.0, 2.4), glassMat);
      gl.position.set(-8, 1.9, zc);
      parent.add(gl);
      const frameMat = 0x475569;
      const fT = box(0.1, 0.06, 2.4, frameMat, { metalness: 0.5 }); fT.position.set(-7.98, 2.9, zc);
      const fB = box(0.1, 0.06, 2.4, frameMat, { metalness: 0.5 }); fB.position.set(-7.98, 0.9, zc);
      const fM = box(0.07, 2.0, 0.05, frameMat, { metalness: 0.5 }); fM.position.set(-7.98, 1.9, zc);
      parent.add(fT, fB, fM);
      // lames orientables du brise-soleil (à l'extérieur)
      for (let i = 0; i < 10; i++) {
        const sl = box(0.24, 0.03, 2.36, 0xcbd5e1, { roughness: 0.4, metalness: 0.5 });
        sl.position.set(-8.16, 0.98 + i * 0.2, zc);
        brise.add(sl);
        slats.push(sl);
      }
      const rail = box(0.04, 2.1, 0.05, 0x64748b, { metalness: 0.5 });
      rail.position.set(-8.3, 1.9, zc - 1.22);
      const rail2 = rail.clone(); rail2.position.z = zc + 1.22;
      brise.add(rail, rail2);
    });
    registerGroupPickable(brise, 'classe-brisesoleil');
    const briseLbl = new T.Group();
    briseLbl.position.set(-7.6, 0, 0);
    parent.add(briseLbl);
    addLabelAbove(briseLbl, 'Brise-soleil orientables', 3.7);

    // rayons de soleil dans la salle
    const beamMat = new T.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.1, depthWrite: false, toneMapped: false });
    const beams = [];
    [-3.6, 0, 3.6].forEach(zc => {
      const b = new T.Mesh(new T.BoxGeometry(3.6, 0.02, 2.3), beamMat);
      b.position.set(-6.3, 0.95, zc);
      b.rotation.z = -0.5;
      parent.add(b);
      beams.push(b);
    });

    const b1 = box(16, 0.12, 0.03, 0xe4dcc9); b1.position.set(0, 0.06, -5.91);
    parent.add(b1);

    // éclairage
    const roomLight = new T.PointLight(0xfff8eb, 0.85, 26);
    roomLight.position.set(0, 4.8, 0);
    parent.add(roomLight);
    const wallGlow = new T.PointLight(0x4fd1ff, 0.5, 9);
    wallGlow.position.set(-0.5, 2.2, -4.2);
    parent.add(wallGlow);

    // =====================================================================
    //  MUR INTERACTIF
    // =====================================================================
    const mur = new T.Group();
    mur.position.set(-0.5, 0, -5.9);
    const murFrame = box(6.5, 2.3, 0.1, 0x111827, { roughness: 0.4, metalness: 0.5 });
    murFrame.position.y = 2.15;
    mur.add(murFrame);
    const liveMur = makeLive(1024, 352);
    const murScr = screenPlane(6.3, 2.165, liveMur.tex);
    murScr.position.set(0, 2.15, 0.06);
    mur.add(murScr);
    const murLedMat = new T.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
    const murLed = new T.Mesh(new T.BoxGeometry(6.5, 0.03, 0.03), murLedMat);
    murLed.position.set(0, 0.97, 0.07);
    mur.add(murLed);
    registerGroupPickable(mur, 'classe-mur');
    parent.add(mur);
    addLabelAbove(mur, 'Mur interactif', 4.3);

    // =====================================================================
    //  ASSISTANT IA (totem vocal)
    // =====================================================================
    const assist = new T.Group();
    assist.position.set(4.0, 0, -5.0);
    const aPed = cyl(0.2, 0.26, 0.9, 0xf3f4f6, { roughness: 0.4 }, 24);
    aPed.position.y = 0.45;
    const aCore = new T.Mesh(new T.SphereGeometry(0.17, 20, 20), new T.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0x7c3aed, emissiveIntensity: 0.8, roughness: 0.3 }));
    aCore.position.y = 1.15;
    const aRing = new T.Mesh(new T.TorusGeometry(0.26, 0.015, 8, 36), new T.MeshBasicMaterial({ color: 0xc4b5fd, toneMapped: false }));
    aRing.position.y = 1.15; aRing.rotation.x = Math.PI / 2.4;
    const liveAssist = makeLive(384, 192);
    const aScr = screenPlane(1.1, 0.55, liveAssist.tex);
    aScr.position.set(0, 1.85, 0);
    assist.add(aPed, aCore, aRing, aScr);
    registerGroupPickable(assist, 'classe-assistant');
    parent.add(assist);
    addLabelAbove(assist, 'Assistant IA de classe', 2.7);
    contactShadow(parent, 4.0, -5.0, 0.5, 0.5);

    // =====================================================================
    //  DISPLAY D'AMBIANCE + CAPTEURS
    // =====================================================================
    const amb = new T.Group();
    amb.position.set(6.1, 0, -5.9);
    const aFrame = box(2.0, 1.3, 0.08, 0x111827, { metalness: 0.5 });
    aFrame.position.y = 1.95;
    const liveAmb = makeLive(512, 320);
    const aScreen = screenPlane(1.9, 1.19, liveAmb.tex);
    aScreen.position.set(0, 1.95, 0.05);
    amb.add(aFrame, aScreen);
    registerGroupPickable(amb, 'classe-ambiance');
    parent.add(amb);
    addLabelAbove(amb, 'Display d\'ambiance', 3.1);
    // capteurs CO2 / température sur le mur
    const sensorLedMats = [];
    [[-5.4, -5.92], [4.9, -5.92]].forEach((p, i) => {
      const sb = box(0.22, 0.14, 0.06, 0xffffff, { roughness: 0.4 });
      sb.position.set(p[0], 1.55, p[1]);
      const lm = new T.MeshBasicMaterial({ color: 0x22d38a, toneMapped: false });
      const led = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.01), lm);
      led.position.set(p[0] + 0.07, 1.55, p[1] + 0.035);
      parent.add(sb, led);
      registerPickable(sb, 'classe-ambiance');
      sensorLedMats.push(lm);
    });

    // =====================================================================
    //  VENTILATION DOUBLE-FLUX (gaines au-dessus du mur)
    // =====================================================================
    const vent = new T.Group();
    parent.add(vent);
    const hr = box(1.1, 0.7, 0.8, 0x94a3b8, { roughness: 0.4, metalness: 0.6 });
    hr.position.set(-7.0, 3.6, -5.5);
    vent.add(hr);
    const hrPlate = new T.Mesh(new T.PlaneGeometry(0.8, 0.22), new T.MeshBasicMaterial({ map: signTexture(['RÉCUP. CHALEUR', 'double-flux'], '#0f172a', '#e2e8f0', 256, 80), toneMapped: false }));
    hrPlate.position.set(-7.0, 3.6, -5.09);
    vent.add(hrPlate);
    const supply = cyl(0.13, 0.13, 14, 0xb9d9ee, { roughness: 0.4, metalness: 0.5 }, 18);
    supply.rotation.z = Math.PI / 2; supply.position.set(0.1, 3.75, -5.75);
    const extract = cyl(0.13, 0.13, 14, 0x9ca3af, { roughness: 0.4, metalness: 0.5 }, 18);
    extract.rotation.z = Math.PI / 2; extract.position.set(0.1, 3.5, -5.55);
    vent.add(supply, extract);
    // diffuseurs
    [-4, -1, 2, 5].forEach(x => {
      const d = box(0.55, 0.04, 0.32, 0xf8fafc, { roughness: 0.5 });
      d.position.set(x, 3.4, -5.55);
      vent.add(d);
    });
    registerGroupPickable(vent, 'classe-ventilation');
    const ventLbl = new T.Group();
    ventLbl.position.set(-7.0, 0, -5.5);
    parent.add(ventLbl);
    addLabelAbove(ventLbl, 'Ventilation double-flux', 4.5);
    // particules d'air neuf (bleu, vers la droite) et d'air extrait (gris-orangé, vers la gauche)
    const airParts = [];
    const freshMat = new T.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.85, toneMapped: false });
    const staleMat = new T.MeshBasicMaterial({ color: 0xe5a77a, transparent: true, opacity: 0.8, toneMapped: false });
    const pGeo = new T.SphereGeometry(0.05, 8, 8);
    for (let i = 0; i < 18; i++) {
      const f = new T.Mesh(pGeo, freshMat); f.userData = { kind: 'fresh', off: i / 18 }; parent.add(f); airParts.push(f);
      const e = new T.Mesh(pGeo, staleMat); e.userData = { kind: 'stale', off: i / 18 }; parent.add(e); airParts.push(e);
    }
    // air neuf qui tombe doucement des diffuseurs
    const dropMat = new T.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false });
    const drops = [];
    [-4, -1, 2, 5].forEach((x, xi) => {
      for (let i = 0; i < 5; i++) {
        const m = new T.Mesh(new T.SphereGeometry(0.035, 6, 6), dropMat.clone());
        m.userData = { x: x + (Math.random() - 0.5) * 0.4, z: -5.5 + Math.random() * 0.4, ph: Math.random() };
        parent.add(m); drops.push(m);
      }
    });

    // =====================================================================
    //  PLAFOND RAFRAÎCHISSANT
    // =====================================================================
    const coolPanels = new T.Group();
    parent.add(coolPanels);
    const coolMats = [];
    [-4.4, 0.0, 4.4].forEach((x, i) => {
      const m = stdMat(0xe5e7eb, { roughness: 0.5, metalness: 0.3, emissive: 0x38bdf8, emissiveIntensity: 0 });
      coolMats.push(m);
      [-1.4, 2.0, 5.2].forEach(zz => {
        const p = new T.Mesh(new T.BoxGeometry(3.4, 0.05, 0.4), m);
        p.position.set(x, 3.85, zz);
        coolPanels.add(p);
        [-1.5, 1.5].forEach(dx => {
          const cable = cyl(0.008, 0.008, 0.15, 0x9ca3af, {}, 6);
          cable.position.set(x + dx, 3.95, zz);
          coolPanels.add(cable);
        });
      });
    });
    // tuyau d'alimentation depuis la boucle froide
    const coolPipeMat = stdMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.15, roughness: 0.4, metalness: 0.4 });
    const coolPipe = cyl(0.04, 0.04, 15.4, 0x38bdf8, {}, 8);
    coolPipe.material = coolPipeMat;
    coolPipe.rotation.z = Math.PI / 2; coolPipe.position.set(0, 4.0, 5.9);
    coolPanels.add(coolPipe);
    registerGroupPickable(coolPanels, 'classe-plafond');
    const coolLbl = new T.Group();
    coolLbl.position.set(0.0, 0, 2.0);
    parent.add(coolLbl);
    addLabelAbove(coolLbl, 'Plafond rafraîchissant', 4.5);
    // gouttelettes d'air frais qui descendent en canicule
    const cold = [];
    const coldMat = new T.MeshBasicMaterial({ color: 0xaee6ff, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 36; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.04, 6, 6), coldMat.clone());
      const row = i % 2;
      m.userData = { x: -5.6 + Math.random() * 11.6, z: [-1.4, 2.0, 5.2][i % 3] + (Math.random() - 0.5) * 0.3, ph: Math.random() };
      parent.add(m); cold.push(m);
    }

    // =====================================================================
    //  TABLES MODULABLES (3 îlots de 2 tables) + ÉTUDIANTS
    // =====================================================================
    const islandsX = [-3.4, 0.2, 3.8];
    const islandZ = 0.6;
    const tablesGrp = new T.Group();
    parent.add(tablesGrp);
    const students = [];
    const studentsGrp = new T.Group();
    parent.add(studentsGrp);
    const chairCols = [0x2f9be0, 0x22b378, 0x2f9be0];
    const shirtCols = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xec4899, 0x0ea5e9, 0x64748b, 0xf97316, 0x14b8a6, 0xa855f7];
    let sIdx = 0;
    islandsX.forEach((cx, ii) => {
      // deux tables jointes, avec roulettes et clips jaunes
      [-0.39, 0.39].forEach(dz => {
        const top = box(1.4, 0.05, 0.75, 0xe8dcc4, { roughness: 0.55, metalness: 0.05 });
        top.position.set(cx, 0.745, islandZ + dz);
        tablesGrp.add(top);
        [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]].forEach(l => {
          const leg = box(0.05, 0.62, 0.05, 0x334155, { metalness: 0.5 });
          leg.position.set(cx + l[0], 0.4, islandZ + dz + l[1]);
          tablesGrp.add(leg);
          const wheel = cyl(0.04, 0.04, 0.04, 0x111827, {}, 10);
          wheel.rotation.z = Math.PI / 2;
          wheel.position.set(cx + l[0], 0.045, islandZ + dz + l[1]);
          tablesGrp.add(wheel);
        });
      });
      [-0.55, 0.55].forEach(dx => {
        const clip = box(0.12, 0.03, 0.1, 0xf5c542, { roughness: 0.6 });
        clip.position.set(cx + dx, 0.775, islandZ);
        tablesGrp.add(clip);
      });
      // tablette-support au centre (écran du groupe)
      const centerScr = new T.Mesh(new T.PlaneGeometry(0.4, 0.26), new T.MeshBasicMaterial({ color: 0x1e3a5f, toneMapped: false }));
      centerScr.rotation.x = -Math.PI / 2;
      centerScr.position.set(cx, 0.775, islandZ);
      tablesGrp.add(centerScr);
      contactShadow(parent, cx, islandZ, 1.3, 1.5);

      // places : deux au nord (face +z), deux au sud (face -z)
      const seats = [
        [cx - 0.35, islandZ - 0.97, 0], [cx + 0.35, islandZ - 0.97, 0],
        [cx - 0.35, islandZ + 0.97, Math.PI], [cx + 0.35, islandZ + 0.97, Math.PI]
      ];
      seats.forEach(sp => {
        if (ii === 2 && sp[0] > cx && sp[2] === Math.PI) return;   // une place libre
        const ch = chair(sp[0], sp[1], chairCols[ii], sp[2]);
        studentsGrp.add(ch);
        const st = makePerson({
          seated: true,
          shirt: shirtCols[sIdx % shirtCols.length],
          pants: [0x1f2937, 0x334155, 0x0f172a, 0x4b5563][sIdx % 4],
          skin: skinTones[sIdx % skinTones.length],
          hair: hairCols[sIdx % hairCols.length],
          longHair: sIdx % 3 === 0,
          glasses: sIdx % 5 === 1
        });
        st.group.position.set(sp[0], 0, sp[1] + (sp[2] === 0 ? 0.02 : -0.02));
        st.group.rotation.y = sp[2] === 0 ? 0 : Math.PI;
        st.idx = sIdx; st.ph = sIdx * 1.7; st.facing = sp[2];
        // ordinateur portable devant l'étudiant
        const lap = box(0.32, 0.015, 0.22, 0x9ca3af, { metalness: 0.6 });
        const lapScr = box(0.32, 0.2, 0.01, 0x111827);
        const dirSign = sp[2] === 0 ? 1 : -1;
        lap.position.set(sp[0], 0.78, islandZ + (sp[2] === 0 ? -0.5 : 0.5));
        lapScr.position.set(sp[0], 0.89, islandZ + (sp[2] === 0 ? -0.6 : 0.6));
        lapScr.rotation.x = sp[2] === 0 ? 0.35 : -0.35;
        tablesGrp.add(lap, lapScr);
        studentsGrp.add(st.group);
        students.push(st);
        sIdx++;
      });
    });
    registerGroupPickable(tablesGrp, 'classe-tables');
    registerGroupPickable(studentsGrp, 'classe-eleves');
    const tablesLbl = new T.Group();
    tablesLbl.position.set(0.2, 0, islandZ);
    parent.add(tablesLbl);
    addLabelAbove(tablesLbl, 'Îlots de projet', 1.55);

    // =====================================================================
    //  PROTOTYPES SUR LES ÎLOTS : ce qui est réellement fabriqué ici
    // =====================================================================
    const protoGrp = new T.Group();
    parent.add(protoGrp);
    const protoParts = { capteur: [], reseau: [], robot: [] };
    const TH = 0.775;                       // hauteur du plateau

    // îlot 1 — capteur de canicule : mât, boîtier blanc, mini-panneau solaire
    {
      const cx = islandsX[0], cz = islandZ;
      const base = cyl(0.17, 0.2, 0.03, 0x475569, { metalness: 0.5 }, 14); base.position.set(cx, TH + 0.015, cz);
      const mast = cyl(0.018, 0.018, 0.52, 0x94a3b8, { metalness: 0.6 }, 8); mast.position.set(cx, TH + 0.28, cz);
      const boxw = box(0.17, 0.2, 0.12, 0xf8fafc, { roughness: 0.5 }); boxw.position.set(cx, TH + 0.42, cz);
      [0.03, 0.08, 0.13].forEach(dy => {
        const fin = box(0.19, 0.012, 0.14, 0xe2e8f0, { roughness: 0.5 });
        fin.position.set(cx, TH + 0.33 + dy, cz); protoGrp.add(fin);
      });
      const pvm = box(0.2, 0.012, 0.12, 0x1e3a5f, { metalness: 0.6, roughness: 0.25 });
      pvm.position.set(cx + 0.2, TH + 0.14, cz - 0.04); pvm.rotation.z = -0.35;
      const pvl = cyl(0.01, 0.01, 0.16, 0x94a3b8, { metalness: 0.6 }, 6); pvl.position.set(cx + 0.2, TH + 0.08, cz - 0.04);
      const ledM = new T.MeshStandardMaterial({ color: 0xf0a63e, emissive: 0xf0a63e, emissiveIntensity: 1 });
      const led = new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.01), ledM);
      led.position.set(cx + 0.05, TH + 0.46, cz + 0.062);
      // carte électronique posée à côté
      const pcb = box(0.19, 0.01, 0.13, 0x14532d, { roughness: 0.6 }); pcb.position.set(cx - 0.26, TH + 0.01, cz + 0.12);
      protoGrp.add(base, mast, boxw, pvm, pvl, led, pcb);
      protoParts.capteur.push({ m: ledM, kind: 'led' });
    }
    // îlot 2 — mini-réseau d'énergie : panneau, batterie, régulateur, ampoule témoin
    {
      const cx = islandsX[1], cz = islandZ;
      const pv = box(0.46, 0.014, 0.3, 0x1e3a5f, { metalness: 0.6, roughness: 0.25 });
      pv.position.set(cx - 0.22, TH + 0.19, cz - 0.02); pv.rotation.z = 0.0; pv.rotation.x = -0.5;
      [[-0.2, -0.1], [-0.2, 0.08]].forEach(q => {
        const leg = cyl(0.012, 0.012, 0.22, 0x94a3b8, { metalness: 0.6 }, 6);
        leg.position.set(cx + q[0], TH + 0.11, cz + q[1]); protoGrp.add(leg);
      });
      const bat = box(0.26, 0.16, 0.18, 0x334155, { metalness: 0.4 }); bat.position.set(cx + 0.22, TH + 0.08, cz + 0.04);
      const batTop = box(0.27, 0.02, 0.19, 0x22b378, { roughness: 0.5 }); batTop.position.set(cx + 0.22, TH + 0.17, cz + 0.04);
      const reg = box(0.14, 0.1, 0.1, 0xe2e8f0, { roughness: 0.5 }); reg.position.set(cx + 0.02, TH + 0.05, cz + 0.2);
      const bulbM = new T.MeshStandardMaterial({ color: 0xfff1c9, emissive: 0xffd77a, emissiveIntensity: 1.2 });
      const bulb = new T.Mesh(new T.SphereGeometry(0.045, 12, 12), bulbM);
      bulb.position.set(cx + 0.44, TH + 0.14, cz - 0.16);
      const bulbStem = cyl(0.01, 0.01, 0.14, 0x64748b, { metalness: 0.6 }, 6); bulbStem.position.set(cx + 0.44, TH + 0.07, cz - 0.16);
      protoGrp.add(pv, bat, batTop, reg, bulb, bulbStem);
      protoParts.reseau.push({ m: bulbM, kind: 'bulb' });
    }
    // îlot 3 — robot d'inspection : châssis à roues, mât caméra
    {
      const cx = islandsX[2], cz = islandZ;
      const chassis = box(0.34, 0.09, 0.24, 0x2f9be0, { metalness: 0.4 }); chassis.position.set(cx, TH + 0.085, cz);
      const deck = box(0.3, 0.02, 0.2, 0x1e293b); deck.position.set(cx, TH + 0.14, cz);
      [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]].forEach(q => {
        const wh = cyl(0.055, 0.055, 0.04, 0x111827, { roughness: 0.8 }, 12);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(cx + q[0], TH + 0.055, cz + q[1]);
        protoGrp.add(wh);
      });
      const mast2 = cyl(0.012, 0.012, 0.16, 0x94a3b8, { metalness: 0.6 }, 6); mast2.position.set(cx - 0.1, TH + 0.23, cz);
      const camM = new T.MeshStandardMaterial({ color: 0x111827, emissive: 0x2f9be0, emissiveIntensity: 0.8 });
      const cam = new T.Mesh(new T.BoxGeometry(0.08, 0.06, 0.06), camM);
      cam.position.set(cx - 0.1, TH + 0.33, cz);
      const tele = box(0.1, 0.03, 0.02, 0x64748b, { metalness: 0.6 }); tele.position.set(cx - 0.1, TH + 0.33, cz + 0.04);
      // caisse à outils ouverte à côté
      const boite = box(0.22, 0.08, 0.16, 0xdc2626, { roughness: 0.6 }); boite.position.set(cx + 0.3, TH + 0.04, cz + 0.16);
      protoGrp.add(chassis, deck, mast2, cam, tele, boite);
      protoParts.robot.push({ m: camM, kind: 'cam' });
    }
    registerGroupPickable(protoGrp, 'classe-projets');

    // cartes de projet suspendues au-dessus de chaque îlot
    const projCards = [];
    PROJETS.forEach((pr, i) => {
      const cx = islandsX[i];
      const g = new T.Group();
      const mt = new T.MeshBasicMaterial({ map: signTexture([pr.nom, 'Semaine ' + pr.semaine + ' / ' + pr.total], pr.css, '#ffffff', 448, 150), toneMapped: false });
      const card = new T.Mesh(new T.PlaneGeometry(1.5, 0.5), mt);
      card.position.set(cx, 2.45, islandZ - 0.1);
      const wire = cyl(0.006, 0.006, 1.1, 0x94a3b8, { metalness: 0.5 }, 6);
      wire.position.set(cx, 3.1, islandZ - 0.1);
      g.add(card, wire);
      parent.add(g);
      registerGroupPickable(g, 'classe-projets');
      projCards.push({ g, card, mt, pr });
    });
    // (pas d'étiquette supplémentaire ici : les cartes suspendues disent déjà tout)

    // =====================================================================
    //  COIN FABRICATION : imprimante 3D, établi, bac de pièces
    // =====================================================================
    const fab = new T.Group();
    parent.add(fab);
    // imprimante 3D
    const prBody = box(0.95, 1.1, 0.85, 0x334155, { metalness: 0.45 }); prBody.position.set(-6.5, 0.55, 3.3);
    const prTop = box(1.0, 0.07, 0.9, 0x475569, { metalness: 0.5 }); prTop.position.set(-6.5, 1.13, 3.3);
    const prGlass = new T.Mesh(new T.BoxGeometry(0.8, 0.7, 0.04), glassMat); prGlass.position.set(-6.5, 0.62, 3.74);
    const prGlowM = new T.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false });
    const prGlow = new T.Mesh(new T.BoxGeometry(0.6, 0.03, 0.5), prGlowM); prGlow.position.set(-6.5, 0.4, 3.3);
    const prSpool = cyl(0.14, 0.14, 0.07, 0xf0a63e, { roughness: 0.6 }, 16);
    prSpool.rotation.z = Math.PI / 2; prSpool.position.set(-6.0, 1.28, 3.3);
    fab.add(prBody, prTop, prGlass, prGlow, prSpool);
    // établi
    const etTop = box(2.3, 0.07, 0.8, 0xc9b78f, { roughness: 0.7 }); etTop.position.set(-4.6, 0.84, 4.6);
    [[-1.05, -0.33], [1.05, -0.33], [-1.05, 0.33], [1.05, 0.33]].forEach(q => {
      const l = box(0.07, 0.82, 0.07, 0x334155, { metalness: 0.5 });
      l.position.set(-4.6 + q[0], 0.41, 4.6 + q[1]); fab.add(l);
    });
    const etDos = box(2.3, 0.75, 0.05, 0xcbd5e1, { roughness: 0.6 }); etDos.position.set(-4.6, 1.25, 4.98);
    [0, 1, 2, 3, 4, 5].forEach(i => {
      const tool = box(0.05, 0.22, 0.03, [0xdc2626, 0x2563eb, 0xf59e0b, 0x16a34a, 0x7c3aed, 0x334155][i], { roughness: 0.6 });
      tool.position.set(-5.5 + i * 0.36, 1.22, 4.93); fab.add(tool);
    });
    // pièces en cours sur l'établi
    const piece1 = box(0.2, 0.06, 0.14, 0xf0a63e, { roughness: 0.7 }); piece1.position.set(-5.2, 0.9, 4.5);
    const piece2 = box(0.14, 0.1, 0.1, 0xe2e8f0, { roughness: 0.6 }); piece2.position.set(-4.3, 0.92, 4.45);
    const fer = box(0.03, 0.03, 0.26, 0x7c3aed, { roughness: 0.5 }); fer.position.set(-3.9, 0.9, 4.7);
    fab.add(etTop, etDos, piece1, piece2, fer);
    // bac de pièces récupérées
    const bac = box(0.8, 0.45, 0.6, 0x475569, { roughness: 0.7 }); bac.position.set(-7.2, 0.23, 1.6);
    const rr3 = rng(73);
    for (let i = 0; i < 10; i++) {
      const c = [0xf0a63e, 0x22b378, 0x2f9be0, 0xdc2626, 0xa78bfa][i % 5];
      const pc = box(0.1, 0.08, 0.1, c, { roughness: 0.8 });
      pc.position.set(-7.2 + (rr3() - 0.5) * 0.55, 0.49, 1.6 + (rr3() - 0.5) * 0.4);
      pc.rotation.y = rr3() * 3; fab.add(pc);
    }
    fab.add(bac);
    registerGroupPickable(fab, 'classe-fabrication');
    const fabLbl = new T.Group(); fabLbl.position.set(-5.6, 0, 3.9); parent.add(fabLbl);
    addLabelAbove(fabLbl, 'Coin fabrication', 2.1);
    contactShadow(parent, -6.5, 3.3, 0.6, 0.55);
    contactShadow(parent, -4.6, 4.6, 1.2, 0.5);

    // =====================================================================
    //  ENSEIGNANT (se déplace entre les îlots)
    // =====================================================================
    const teacher = makePerson({ shirt: 0xf8fafc, blazer: 0x1e293b, pants: 0x111827, lanyard: true, tablet: true, skin: skinTones[1], hair: hairCols[2], glasses: true });
    teacher.group.position.set(-0.8, 0, -4.3);
    parent.add(teacher.group);
    registerGroupPickable(teacher.group, 'classe-prof');
    const teacherLbl = new T.Group();
    parent.add(teacherLbl);
    addLabelAbove(teacherLbl, 'Enseignant', 2.3);
    // étapes : position, orientation, pause, geste
    // l'encadrant va voir l'équipe du projet affiché au mur
    const stops = PROJETS.map((pr, i) => ({ x: islandsX[i] - 0.1, z: islandZ - 1.75, face: 0, wait: 6, pose: 'talk' }));
    let stopIdx = 0, waitLeft = 4, moving = false;

    // petite plante et poubelle de tri pour le réalisme
    const pot = cyl(0.26, 0.2, 0.36, 0xb5651d, { roughness: 0.8, metalness: 0 }, 16);
    pot.position.set(7.2, 0.18, 4.8);
    parent.add(pot);
    const leafMat = stdMat(0x2f9e5a, { roughness: 0.7, metalness: 0 });
    [[-0.05, 0.75, 0, 0.34], [0.18, 0.62, 0.12, 0.24], [-0.16, 0.58, -0.14, 0.22], [0.05, 0.9, -0.1, 0.2]].forEach(l => {
      const leaf = new T.Mesh(new T.SphereGeometry(l[3], 10, 10), leafMat);
      leaf.position.set(7.2 + l[0], l[1], 4.8 + l[2]);
      leaf.scale.set(1, 1.5, 1);
      parent.add(leaf);
    });

    // =====================================================================
    //  ANIMATION
    // =====================================================================
    const lives = [
      { live: liveMur, draw: drawMur },
      { live: liveAmb, draw: drawAmbiance },
      { live: liveAssist, draw: drawAssistant }
    ];
    let liveIdx = 0, liveTimer = 0;
    const cSky = new T.Color(0x38bdf8), cWarm = new T.Color(0xff8a2a), tmpC = new T.Color();

    function updateState(dt) {
      S.time += dt;
      const t = S.time;
      // quel projet est mis en avant
      let pi;
      if (S.mode === 'auto') pi = Math.floor(t / 22) % PROJETS.length;
      else pi = Math.max(0, PROJETS.findIndex(x => x.id === S.mode));
      S.pIdx = pi;
      S.projet = PROJETS[pi];
      // alternance automatique : 18 s d'hiver, 18 s de canicule
      const target = (Math.floor(t / 18) % 2 === 0) ? 0 : 1;
      S.k += (target - S.k) * Math.min(1, dt * 0.9);
      const k = S.k;
      S.tExt = lerp(3, 41, k);
      S.tInt = lerp(21.4, 24.6, k) + 0.15 * Math.sin(t * 0.7);
      S.hum = lerp(46, 40, k) + 1.5 * Math.sin(t * 0.5);
      S.co2 = 640 + 130 * Math.sin(t * 0.35) + 40 * Math.sin(t * 1.3) + 60 * k;
      S.noise = 42 + 7 * Math.abs(Math.sin(t * 0.9)) + 3 * Math.sin(t * 2.7);
      S.lux = 520 - 70 * smooth(k) + 25 * Math.sin(t * 0.4);
      S.hrEff = 0.86 - 0.04 * k;
    }

    function updateComfort() {
      const k = S.k;
      const cool = smooth(clamp01((k - 0.2) / 0.6));     // 0 = hiver, 1 = canicule
      // plancher chauffant visible en hiver
      heatMat.opacity = (1 - cool) * 0.55;
      // plafond rafraîchissant
      coolMats.forEach(m => { m.emissiveIntensity = 0.7 * cool; m.color.setRGB(lerp(0.9, 0.7, cool), lerp(0.91, 0.88, cool), lerp(0.92, 0.95, cool)); });
      coolPipeMat.emissiveIntensity = 0.1 + 0.5 * cool;
      // brise-soleil : ouverts en hiver, fermés en canicule
      const ang = lerp(0.1, 1.3, cool);
      slats.forEach(sl => { sl.rotation.z = ang; });
      // rayons de soleil (très atténués quand les lames sont fermées)
      beamMat.opacity = lerp(0.08, 0.2, k) * (1 - 0.9 * cool);
      beamMat.color.setRGB(1, lerp(0.92, 0.82, k), lerp(0.7, 0.45, k));
      // ambiance lumineuse
      murLedMat.color.copy(tmpC.copy(cWarm).lerp(cSky, cool));
      // capteurs
      sensorLedMats.forEach(lm => lm.color.setHex(S.co2 < 800 ? 0x22d38a : S.co2 < 1000 ? 0xf0a63e : 0xf87171));
      // assistant IA
      aCore.scale.setScalar(1 + 0.12 * Math.sin(S.time * 3));
      aCore.material.emissiveIntensity = 0.6 + 0.4 * Math.abs(Math.sin(S.time * 1.7));
      aRing.rotation.z += 0.02;
      aRing.rotation.y += 0.01;
      // air double-flux
      airParts.forEach(m => {
        const u = m.userData;
        const p = (S.time * 0.1 + u.off) % 1;
        if (u.kind === 'fresh') m.position.set(-6.4 + p * 13.2, 3.75 + Math.sin(p * 20) * 0.02, -5.75);
        else m.position.set(6.8 - p * 13.4, 3.5 + Math.sin(p * 20 + 1) * 0.02, -5.55);
      });
      drops.forEach(m => {
        const u = m.userData;
        const p = (S.time * 0.18 + u.ph) % 1;
        m.position.set(u.x, 3.35 - p * 1.6, u.z + p * 0.8);
        m.material.opacity = 0.5 * (1 - p);
      });
      cold.forEach(m => {
        const u = m.userData;
        const p = (S.time * 0.22 + u.ph) % 1;
        m.visible = cool > 0.05;
        m.position.set(u.x, 3.7 - p * 1.2, u.z);
        m.material.opacity = 0.55 * cool * (1 - p);
      });
    }

    function updateProjets() {
      const t = S.time;
      const act = S.projet.id;
      projCards.forEach((c, i) => {
        const on = c.pr.id === act;
        c.card.scale.setScalar(on ? 1.12 : 0.92);
        c.card.position.y = 2.45 + (on ? 0.07 * Math.sin(t * 1.6) : 0);
        c.mt.color.setScalar(on ? 1 : 0.55);
      });
      protoParts.capteur.forEach(o => { o.m.emissiveIntensity = act === 'capteur' ? 0.5 + 0.7 * (0.5 + 0.5 * Math.sin(t * 4)) : 0.18; });
      protoParts.reseau.forEach(o => { o.m.emissiveIntensity = act === 'reseau' ? 1.0 + 0.5 * Math.sin(t * 2.2) : 0.2; });
      protoParts.robot.forEach(o => { o.m.emissiveIntensity = act === 'robot' ? 0.6 + 0.5 * (0.5 + 0.5 * Math.sin(t * 5)) : 0.15; });
      prGlowM.color.setHex(0xffd9a0);
      prGlow.position.y = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(t * 0.7));
      prSpool.rotation.x += 0.004;
    }

    function updatePeople(dt) {
      const t = S.time;
      // étudiants : lisent, écrivent, lèvent la main
      students.forEach(st => {
        st.armL.rotation.x = -1.2 + 0.05 * Math.sin(t * 6 + st.ph);
        st.armR.rotation.x = -1.2 + 0.05 * Math.sin(t * 5.2 + st.ph + 1);
        // la tête regarde le mur de temps en temps (en lisant sur l'écran sinon)
        const toward = st.facing === 0 ? 0 : Math.PI;
        const look = Math.sin(t * 0.3 + st.ph) > 0.4;
        st.headGrp.rotation.y = look ? (st.facing === 0 ? 0.5 : 0.35) * Math.sin(t * 0.8 + st.ph) * 0.4 : 0;
        st.headGrp.rotation.x = look ? -0.05 : 0.18;
        // un étudiant lève la main toutes les ~14 s
        if (st.idx === 4) {
          const cyc = (t % 14);
          if (cyc > 9 && cyc < 12.5) st.armR.rotation.x = -2.9 + 0.1 * Math.sin(t * 4);
        }
        if (st.idx === 9) {
          const cyc = ((t + 6) % 17);
          if (cyc > 12 && cyc < 14.5) st.armL.rotation.x = -2.8 + 0.1 * Math.sin(t * 4);
        }
      });
      // enseignant : il rejoint l'îlot du projet affiché
      stopIdx = S.pIdx;
      const tg = teacher;
      const st = stops[stopIdx];
      const gp = tg.group.position;
      const dx = st.x - gp.x, dz = st.z - gp.z;
      const dist = Math.hypot(dx, dz);
      let targetFace = st.face;
      if (dist > 0.05 && (moving || waitLeft <= 0)) {
        moving = true;
        const sp = 0.7 * dt;
        gp.x += (dx / dist) * Math.min(sp, dist);
        gp.z += (dz / dist) * Math.min(sp, dist);
        targetFace = Math.atan2(dx, dz);
        const sw = Math.sin(t * 5.5);
        tg.legL.rotation.x = sw * 0.5; tg.legR.rotation.x = -sw * 0.5;
        tg.armL.rotation.x = -sw * 0.4;
        tg.armR.rotation.x = -1.0;
        tg.upper.position.y = 0.82 + Math.abs(sw) * 0.01;
      } else {
        moving = false;
        tg.legL.rotation.x *= 0.85; tg.legR.rotation.x *= 0.85;
        waitLeft -= dt;
        if (st.pose === 'point') {
          tg.armL.rotation.x = -1.9 + 0.08 * Math.sin(t * 1.5);
          tg.armR.rotation.x = -1.0;
        } else if (st.pose === 'talk') {
          tg.armL.rotation.x = -0.9 + 0.35 * Math.sin(t * 2.2);
          tg.armR.rotation.x = -1.0;
        } else {
          tg.armL.rotation.x = -0.15;
          tg.armR.rotation.x = -1.0;
        }
        tg.upper.position.y = 0.82;
        if (stopIdx !== S.pIdx) { stopIdx = S.pIdx; waitLeft = stops[stopIdx].wait; }
      }
      let d = targetFace - tg.group.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      tg.group.rotation.y += d * Math.min(1, dt * 4);
      teacherLbl.position.set(gp.x, 0, gp.z);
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
      if (!parent.visible) return;
      updateState(dt);
      updateComfort();
      updateProjets();
      updatePeople(dt);
      updateLives(dt);
    };
    // =====================================================================
    //  COMMANDE : quel projet est mis en avant
    // =====================================================================
    const panelP = document.createElement('div');
    panelP.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const labP = document.createElement('span');
    labP.textContent = 'Projet suivi :'; labP.style.marginRight = '4px';
    panelP.appendChild(labP);
    const btnsP = {};
    [['auto', 'Auto']].concat(PROJETS.map(x => [x.id, x.court.charAt(0) + x.court.slice(1).toLowerCase()])).forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refreshP(); });
      panelP.appendChild(el); btnsP[b[0]] = el;
    });
    function refreshP() {
      Object.keys(btnsP).forEach(k => {
        const on = S.mode === k;
        const pr = PROJETS.find(x => x.id === k);
        btnsP[k].style.background = on ? (pr ? pr.css : '#0f172a') : '#fff';
        btnsP[k].style.color = on ? '#fff' : '#51697d';
      });
    }
    refreshP();
    document.body.appendChild(panelP);
    const prevTick = this._tick;
    this._tick = () => {
      panelP.style.display = parent.visible ? 'flex' : 'none';
      prevTick();
    };

    lives.forEach(l => { l.draw(l.live.ctx, l.live.w, l.live.h, S); l.live.tex.needsUpdate = true; });
  },

  update() {
    if (this._tick) this._tick();
  }
};
