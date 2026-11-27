// =====================================================================
//  LABORATOIRE DE RECHERCHE INTERDISCIPLINAIRE — SCÉNARIO 2050
//  Bâtiment Eiffel · CentraleSupélec
//
//  L'idée : en 2050 un laboratoire n'est plus une suite de pièces fermées,
//  une par discipline. C'est un grand plateau ouvert où quatre pôles
//  entourent une table commune. Les équipes s'y retrouvent autour d'un
//  même projet, et l'IA locale du campus fait circuler leurs données.
//
//  Quatre pôles (repère local, x vers la droite, z vers la caméra) :
//   - ÉNERGIE & CLIMAT (fond gauche) : bancs d'essai batteries, modèle
//     climatique du plateau de Saclay.
//   - SANTÉ & VIVANT (fond droite) : paillasses, poste de sécurité
//     microbiologique, bioréacteur.
//   - IA & DONNÉES (devant gauche) : postes de calcul reliés au centre
//     de données du niveau -2.
//   - MATÉRIAUX & FABRICATION (devant droite) : impression 3D métal,
//     bras robotisé, banc d'essai mécanique.
//
//  Au centre, le PLATEAU COMMUN : une grande table de données où les
//  quatre pôles se rejoignent. Le bouton en bas à gauche choisit le
//  projet croisé en cours : on voit alors quels pôles travaillent
//  ensemble, les flux de données s'allument et les équipes se déplacent.
// =====================================================================
import {
  box,
  concreteWallTexture,
  woodTexture,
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
//  Les quatre pôles et les projets qui les font travailler ensemble
// ---------------------------------------------------------------------
const POLES = [
  { id: 'energie', name: 'Énergie & climat', short: 'ÉNERGIE', color: 0xf0a63e, css: '#f0a63e',
    x0: -14.4, x1: -5.0, z0: -9.4, z1: -4.0, cx: -9.7, cz: -6.7, meetX: -2.0, meetZ: -2.3 },
  { id: 'sante', name: 'Santé & vivant', short: 'SANTÉ', color: 0xe11d48, css: '#e11d48',
    x0: 5.0, x1: 14.4, z0: -9.4, z1: -4.0, cx: 9.7, cz: -6.7, meetX: 2.0, meetZ: -2.3 },
  { id: 'ia', name: 'IA & données', short: 'IA', color: 0xa78bfa, css: '#a78bfa',
    x0: -14.4, x1: -5.0, z0: 4.0, z1: 9.4, cx: -9.7, cz: 6.7, meetX: -2.0, meetZ: 2.9 },
  { id: 'materiaux', name: 'Matériaux & fabrication', short: 'MATÉRIAUX', color: 0x0ea5e9, css: '#0ea5e9',
    x0: 5.0, x1: 14.4, z0: 4.0, z1: 9.4, cx: 9.7, cz: 6.7, meetX: 2.0, meetZ: 2.9 }
];
const PROJETS = [
  { key: 'batterie', nom: 'Batterie biosourcée', poles: ['energie', 'materiaux', 'ia'],
    resume: 'Un stockage d\'électricité fabriqué à partir de matière végétale, dessiné par l\'IA et testé au banc.',
    etapes: ['Matériaux : synthèse des électrodes', 'Énergie : cycles de charge au banc', 'IA : choix des formulations'],
    chiffres: [['Formulations testées', '1 840'], ['Cycles au banc', '6 200'], ['Durée du projet', '3 ans']] },
  { key: 'capteur', nom: 'Capteur implantable', poles: ['sante', 'materiaux', 'ia'],
    resume: 'Un capteur minuscule et biocompatible qui suit un patient sans fil, entraîné sur des données qui ne sortent pas du campus.',
    etapes: ['Santé : biocompatibilité et essais', 'Matériaux : boîtier imprimé', 'IA : lecture du signal'],
    chiffres: [['Volume du capteur', '0,4 cm³'], ['Autonomie visée', '5 ans'], ['Partenaires hospitaliers', '4']] },
  { key: 'jumeau', nom: 'Jumeau climatique du campus', poles: ['energie', 'sante', 'ia'],
    resume: 'Une copie vivante du campus qui relie la chaleur, l\'eau et la santé des occupants pour préparer les canicules.',
    etapes: ['Énergie : chaleur et géocooling', 'Santé : effets de la chaleur', 'IA : simulation en continu'],
    chiffres: [['Capteurs reliés', '2 400'], ['Scénarios simulés', '150 / jour'], ['Horizon', '2050'] ] }
];
const poleById = id => POLES.find(p => p.id === id);

function floorTexture() {
  const PPM = 46, W = 30 * PPM, H = 20 * PPM;        // x : -15..15 ; z : -10..10
  const c = makeCanvas(W, H);
  const g = c.getContext('2d');
  const X = x => (x + 15) * PPM, Y = z => (z + 10) * PPM;
  g.fillStyle = '#e6e3dc'; g.fillRect(0, 0, W, H);
  const r = rng(29);
  for (let i = 0; i < 5000; i++) {
    g.fillStyle = `rgba(90,80,70,${0.01 + r() * 0.025})`;
    g.fillRect(r() * W, r() * H, 3 + r() * 11, 3 + r() * 11);
  }
  g.strokeStyle = 'rgba(120,120,120,0.16)'; g.lineWidth = 2;
  for (let x = -15; x <= 15; x += 1.5) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), H); g.stroke(); }
  for (let z = -10; z <= 10; z += 1.5) { g.beginPath(); g.moveTo(0, Y(z)); g.lineTo(W, Y(z)); g.stroke(); }
  // chemins colorés : chaque pôle rejoint le plateau commun
  POLES.forEach(p => {
    g.strokeStyle = p.css + 'aa'; g.lineWidth = 26;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(X(p.cx), Y(p.cz));
    g.lineTo(X(p.meetX * 1.7), Y(p.meetZ * 1.7));
    g.lineTo(X(p.meetX * 0.75), Y(p.meetZ * 0.75));
    g.stroke();
  });
  g.lineCap = 'butt';
  // zones des pôles
  POLES.forEach(p => {
    g.fillStyle = p.css + '26';
    g.fillRect(X(p.x0), Y(p.z0), X(p.x1) - X(p.x0), Y(p.z1) - Y(p.z0));
    g.strokeStyle = p.css + 'dd'; g.lineWidth = 5;
    g.strokeRect(X(p.x0), Y(p.z0), X(p.x1) - X(p.x0), Y(p.z1) - Y(p.z0));
    txt(g, p.name.toUpperCase(), (X(p.x0) + X(p.x1)) / 2, Y(p.z1) - 14, 26, p.css, 700, FONT_T, 'center');
  });
  // plateau commun
  g.beginPath(); g.arc(X(0), Y(0.2), 4.6 * PPM, 0, Math.PI * 2);
  g.fillStyle = 'rgba(248,250,252,0.85)'; g.fill();
  g.strokeStyle = '#b08d2f'; g.lineWidth = 6; g.stroke();
  txt(g, 'PLATEAU COMMUN', X(0), Y(4.2), 34, '#8a6d22', 700, FONT_T, 'center');
  txt(g, 'les quatre pôles se retrouvent ici', X(0), Y(4.9), 19, '#a98f45', 600, FONT_M, 'center');
  return canvasTex(c);
}

// ---------------------------------------------------------------------
//  Écrans
// ---------------------------------------------------------------------
function frame(ctx, w, h, title, accent, status) {
  ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = accent; ctx.fillRect(0, 0, w, 38);
  txt(ctx, title, 13, 26, 19, '#06101c', 700, FONT_T);
  txt(ctx, status, w - 13, 25, 14, '#06101c', 700, FONT_M, 'right');
}

// Table centrale : le projet croisé en cours
function drawTable(ctx, w, h, s) {
  const pr = s.projet;
  ctx.fillStyle = '#0a1220'; ctx.fillRect(0, 0, w, h);
  // anneau des quatre pôles
  const cx = w * 0.27, cy = h * 0.52, R = h * 0.31;
  ctx.strokeStyle = 'rgba(148,163,184,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  const ang = { energie: -2.36, sante: -0.79, ia: 2.36, materiaux: 0.79 };
  POLES.forEach(p => {
    const on = pr.poles.includes(p.id);
    const a = ang[p.id];
    const px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R;
    if (on) {
      ctx.strokeStyle = p.css; ctx.lineWidth = 5 + 2 * Math.sin(s.time * 3 + a);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    }
    ctx.fillStyle = on ? p.css : '#273445';
    ctx.beginPath(); ctx.arc(px, py, on ? 20 : 13, 0, Math.PI * 2); ctx.fill();
    txt(ctx, p.short, px, py + (py < cy ? -30 : 42), 15, on ? p.css : '#475569', 700, FONT_M, 'center');
  });
  ctx.fillStyle = '#f5d98a';
  ctx.beginPath(); ctx.arc(cx, cy, 16, 0, Math.PI * 2); ctx.fill();
  txt(ctx, 'IA locale', cx, cy + 5, 12, '#1f2937', 700, FONT_M, 'center');
  // fiche du projet
  const lx = w * 0.52;
  txt(ctx, 'PROJET CROISÉ EN COURS', lx, 54, 16, '#94a3b8', 700);
  txt(ctx, pr.nom, lx, 92, 32, '#f8fafc', 700, FONT_T);
  const words = pr.resume.split(' ');
  let line = '', ly = 126;
  words.forEach(wd => {
    if ((line + wd).length > 46) { txt(ctx, line, lx, ly, 17, '#cbd5e1', 500); ly += 24; line = ''; }
    line += wd + ' ';
  });
  txt(ctx, line, lx, ly, 17, '#cbd5e1', 500);
  pr.etapes.forEach((e, i) => {
    const p = poleById(pr.poles[i]);
    ctx.fillStyle = p.css; ctx.fillRect(lx, ly + 20 + i * 30, 7, 20);
    txt(ctx, e, lx + 16, ly + 36 + i * 30, 17, '#e2e8f0', 600);
  });
  pr.chiffres.forEach((q, i) => {
    const x = lx + i * 160;
    txt(ctx, q[1], x, h - 34, 26, '#f5d98a', 700, FONT_T);
    txt(ctx, q[0], x, h - 14, 13, '#94a3b8', 500);
  });
  txt(ctx, 'Jumeau numérique · données hébergées au niveau -2', 24, h - 16, 14, '#64748b', 500);
}

// Mur des projets croisés
function drawMur(ctx, w, h, s) {
  frame(ctx, w, h, 'PROJETS CROISÉS DU PLATEAU', '#f5d98a', fmt(s.nProjets) + ' EN COURS');
  PROJETS.forEach((pr, i) => {
    const y = 66 + i * 78;
    const act = pr.key === s.projet.key;
    ctx.fillStyle = act ? 'rgba(245,217,138,0.12)' : 'rgba(148,163,184,0.06)';
    ctx.fillRect(12, y - 26, w - 24, 66);
    txt(ctx, pr.nom, 24, y, 22, act ? '#f8fafc' : '#94a3b8', 700, FONT_T);
    pr.poles.forEach((pid, k) => {
      const p = poleById(pid);
      ctx.fillStyle = act ? p.css : p.css + '66';
      ctx.fillRect(24 + k * 128, y + 12, 118, 20);
      txt(ctx, p.short, 83 + k * 128, y + 27, 13, '#0b1220', 700, FONT_M, 'center');
    });
    if (act) { ctx.fillStyle = '#f5d98a'; ctx.fillRect(12, y - 26, 5, 66); }
  });
  txt(ctx, 'Aucun de ces projets ne tient dans une seule discipline', 16, h - 14, 15, '#94a3b8', 600);
}

// Petit écran de pôle
function drawPole(ctx, w, h, s, pole) {
  const on = s.projet.poles.includes(pole.id);
  frame(ctx, w, h, pole.short, pole.css, on ? 'PROJET EN COURS' : 'DISPONIBLE');
  if (on) {
    txt(ctx, s.projet.nom, 12, 70, 19, '#f8fafc', 700, FONT_T);
    const idx = s.projet.poles.indexOf(pole.id);
    txt(ctx, s.projet.etapes[idx].split(':')[1] || '', 12, 96, 15, '#cbd5e1', 500);
    ctx.strokeStyle = pole.css; ctx.lineWidth = 3; ctx.beginPath();
    for (let x = 12; x < w - 12; x += 3) {
      const y = 150 + 26 * Math.sin((x + s.time * 48) / 26) * Math.sin(x / 70);
      if (x === 12) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    txt(ctx, 'Données partagées avec le plateau', 12, h - 12, 13, pole.css, 600);
  } else {
    txt(ctx, 'Banc libre', 12, 74, 19, '#94a3b8', 700, FONT_T);
    txt(ctx, 'Réservable par tous les pôles', 12, 100, 14, '#64748b', 500);
  }
}

// ---------------------------------------------------------------------
//  Chercheurs
// ---------------------------------------------------------------------
const SKINS = [0xf1c27d, 0xe2b48c, 0xc68642, 0x8d5524, 0xffdbac];
const HAIRS = [0x27272a, 0x6b4a2b, 0xb8b8b8, 0x8b5a2b, 0xd4a017];
function makePerson(o) {
  const T = THREE;
  const g = new T.Group();
  const upper = new T.Group();
  upper.position.y = 0.82;
  g.add(upper);
  const add = (w, h, d, col, x, y, z, pg) => {
    const m = new T.Mesh(boxG(w, h, d), stdMat(col, { roughness: 0.8, metalness: 0 }));
    m.position.set(x, y, z); m.castShadow = true; (pg || upper).add(m);
    return m;
  };
  add(0.36, 0.56, 0.2, o.shirt, 0, 0.28, 0);
  if (o.coat) {
    add(0.4, 0.62, 0.24, o.coat, 0, 0.25, 0);
    add(0.42, 0.42, 0.26, o.coat, 0, -0.08, 0);
  }
  if (o.badge) add(0.09, 0.12, 0.01, o.badge, 0.11, 0.3, 0.12);
  const head = new T.Group(); head.position.y = 0.72; upper.add(head);
  head.add(new T.Mesh(new T.SphereGeometry(0.13, 12, 10), stdMat(o.skin, { roughness: 0.65 })));
  const hair = new T.Mesh(new T.SphereGeometry(0.138, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), stdMat(o.hair, { roughness: 0.85 }));
  hair.position.y = 0.02; head.add(hair);
  if (o.longHair) add(0.26, 0.26, 0.1, o.hair, 0, -0.08, -0.1, head);
  if (o.glasses) {
    const gl = new T.Mesh(new T.BoxGeometry(0.2, 0.045, 0.01), stdMat(0x1f2937, { roughness: 0.3 }));
    gl.position.set(0, 0.02, 0.128); head.add(gl);
  }
  const mkArm = sx => {
    const piv = new T.Group();
    piv.position.set(sx * 0.24, 0.5, 0);
    add(0.1, 0.5, 0.11, o.coat || o.shirt, 0, -0.22, 0, piv);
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
export const rechercheRoom = {
  id: 'recherche',
  position: { x: 0, y: 0, z: 14 },
  hotspotPos: { x: 0, y: 17.2, z: 3 },
  kicker: "Bâtiment Eiffel · Plateau de recherche · Scénario 2050",
  title: "Laboratoire interdisciplinaire — quatre pôles, une table commune",
  legend: [
    { color: "#f0a63e", label: "Énergie & climat" },
    { color: "#e11d48", label: "Santé & vivant" },
    { color: "#a78bfa", label: "IA & données" },
    { color: "#0ea5e9", label: "Matériaux" },
    { color: "#f5d98a", label: "Plateau commun" }
  ],
  camPos: { x: 0 + 21.5, y: 16.0, z: 14 + 26.5 },
  lookAt: { x: 0 - 0.2, y: 0.6, z: 14 - 0.2 },

  content: {
    "rech-plateau": { tag: "PLATEAU COMMUN", accent: "#f5d98a", title: "La table commune", desc: "Le cœur du laboratoire : une grande table de données où les quatre pôles posent leurs résultats sur le même plan. Le jumeau numérique du projet en cours y est affiché pour tout le monde en même temps.", items: ["Aucun pôle n'est propriétaire de la table", "Réunion courte debout, tous les matins", "L'IA locale du campus tient les données à jour"] },
    "rech-flux": { tag: "PLATEAU COMMUN", accent: "#f5d98a", title: "Flux de données entre pôles", desc: "Les passerelles au plafond portent les données de chaque pôle vers la table. Elles ne s'allument que pour les pôles qui travaillent sur le projet en cours.", items: ["Les mesures partent directement des bancs", "Stockage au centre de données du niveau -2", "Rien ne sort du campus"] },
    "rech-energie": { tag: "ÉNERGIE & CLIMAT", accent: "#f0a63e", title: "Pôle énergie & climat", desc: "Bancs de cyclage des batteries, électrolyseur et modèle climatique du plateau de Saclay : ce pôle mesure comment le campus produit, stocke et perd son énergie.", items: ["Cyclage des cellules jour et nuit", "Hydrogène produit sur place pour les essais", "Modèle climatique relié au jumeau du campus"] },
    "rech-sante": { tag: "SANTÉ & VIVANT", accent: "#e11d48", title: "Pôle santé & vivant", desc: "Paillasses, poste de sécurité microbiologique et bioréacteur : la partie vivante du laboratoire, qui travaille avec les hôpitaux du plateau.", items: ["Poste de sécurité microbiologique", "Bioréacteur pour les matériaux vivants", "Données patients anonymisées, gardées sur le campus"] },
    "rech-ia": { tag: "IA & DONNÉES", accent: "#a78bfa", title: "Pôle IA & données", desc: "Les postes qui préparent les expériences et lisent les résultats. Le calcul lourd ne se fait pas ici : il descend au centre de données du niveau -2.", items: ["Modèles entraînés sur le cluster du campus", "Plans d'expérience proposés par l'IA", "Liaison directe avec le niveau -2"] },
    "rech-materiaux": { tag: "MATÉRIAUX & FABRICATION", accent: "#0ea5e9", title: "Pôle matériaux & fabrication", desc: "Impression 3D métal, bras robotisé et banc d'essai mécanique : on fabrique le soir ce que l'IA a dessiné le matin, et on le casse le lendemain pour savoir si ça tient.", items: ["Impression métal et polymère", "Bras robotisé partagé entre les pôles", "Essais de traction jusqu'à la rupture"] },
    "rech-mur": { tag: "PROJETS", accent: "#f5d98a", title: "Mur des projets croisés", desc: "La liste des projets en cours, avec les pôles qui y travaillent. Un projet n'entre sur ce mur que s'il concerne au moins deux disciplines.", items: ["Au moins deux pôles par projet", "Le projet en cours est mis en avant", "Mise à jour automatique depuis les bancs"] },
    "rech-chercheurs": { tag: "ÉQUIPE", accent: "#f5d98a", title: "Chercheurs et doctorants", desc: "Une quinzaine de personnes venues de disciplines différentes. Elles ne restent pas dans leur coin : quand un projet démarre, elles se retrouvent à la table commune.", items: ["Doctorants, chercheurs et élèves ingénieurs", "Bureaux non attribués", "Chaque projet mélange au moins deux pôles"] },
    "rech-liaison": { tag: "RÉSEAU", accent: "#a78bfa", title: "Liaison vers le centre de données", desc: "Colonne de fibres qui descend au niveau -2 : les mesures des bancs y sont stockées et les modèles y sont entraînés.", items: ["Les expériences écrivent directement au niveau -2", "Aucune donnée hébergée à l'extérieur", "Résultats consultables depuis la table commune"] }
  },

  build(parent) {
    const T = THREE;
    const S = { time: 0, last: performance.now(), mode: 'auto', pIdx: 0, projet: PROJETS[0], nProjets: 14, k: 1 };

    // ---------------- structure ----------------
    const floor = new T.Mesh(new T.PlaneGeometry(30, 20), new T.MeshStandardMaterial({ map: floorTexture(), roughness: 0.78 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true;
    parent.add(floor);

    const wallTex = concreteWallTexture('PLATEAU DE RECHERCHE INTERDISCIPLINAIRE');
    wallTex.wrapS = T.RepeatWrapping; wallTex.repeat.set(1.9, 1);
    const wallBack = box(30, 4.8, 0.2, 0xb9bfc6, { map: wallTex, roughness: 0.85 });
    wallBack.position.set(0, 2.4, -10.0);
    const wallLeft = box(0.2, 4.8, 20, 0xb9bfc6, { roughness: 0.85 });
    wallLeft.position.set(-15.0, 2.4, 0);
    parent.add(wallBack, wallLeft);
    // bandeau vitré : lumière du jour sur le plateau
    const bandMat = new T.MeshStandardMaterial({ color: 0xbfe3f5, emissive: 0xbfe3f5, emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.1 });
    [[0, -9.88, 30, 0], [-14.88, 0, 20, Math.PI / 2]].forEach(q => {
      const b = new T.Mesh(new T.BoxGeometry(q[2] - 1.2, 1.25, 0.06), bandMat);
      b.position.set(q[0], 3.5, q[1]); b.rotation.y = q[3];
      if (q[3]) b.position.set(-14.88, 3.5, 0);
      parent.add(b);
    });

    const struct = [];
    [[-4.4, -9.6], [4.4, -9.6], [-14.6, 1.5]].forEach(p => bbox(struct, 0.42, 4.8, 0.42, 0xa6adb5, p[0], 2.4, p[1]));
    bflush(struct, parent, null, { roughness: 0.8, metalness: 0.15 });

    // ---------------- éclairage ----------------
    const mainLights = [[0, 4.2, 0], [-9.7, 4.2, -6.7], [9.7, 4.2, -6.7], [-9.7, 4.2, 6.7], [9.7, 4.2, 6.7]].map(q => {
      const l = new T.PointLight(0xffffff, 0.55, 26);
      l.position.set(q[0], q[1], q[2]); parent.add(l);
      return l;
    });
    const stripMat = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.95 });
    [-11.5, -7.5, 7.5, 11.5].forEach(x => [-7.5, -4.6, 4.6, 7.5].forEach(z => {
      const st = new T.Mesh(new T.BoxGeometry(2.4, 0.05, 0.22), stripMat);
      st.position.set(x, 4.0, z); parent.add(st);
    }));

    // ---------------- plateau commun : table de données ----------------
    const plateau = new T.Group();
    parent.add(plateau);
    const liveTable = makeLive(1024, 420);
    const tableTop = box(5.6, 0.1, 3.0, 0x1b2430, { metalness: 0.4, roughness: 0.4 });
    tableTop.position.set(0, 0.78, 0.2);
    const tableScr = new T.Mesh(new T.PlaneGeometry(5.4, 2.84), new T.MeshBasicMaterial({ map: liveTable.tex, toneMapped: false }));
    tableScr.rotation.x = -Math.PI / 2; tableScr.position.set(0, 0.835, 0.2);
    plateau.add(tableTop, tableScr);
    [[-2.5, -1.2], [2.5, -1.2], [-2.5, 1.6], [2.5, 1.6]].forEach(q => {
      const lg = box(0.12, 0.74, 0.12, 0x4b5563, { metalness: 0.6 });
      lg.position.set(q[0], 0.37, q[1]); plateau.add(lg);
    });
    // tabourets autour de la table
    const stools = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const sx = Math.cos(a) * 3.9, sz = 0.2 + Math.sin(a) * 2.6;
      const st = new T.Group(); st.position.set(sx, 0, sz);
      const seat = new T.Mesh(new T.CylinderGeometry(0.21, 0.21, 0.07, 14), stdMat(0xf5d98a, { roughness: 0.6 }));
      seat.position.y = 0.62;
      const stem = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.6, 8), stdMat(0x374151, { metalness: 0.5 }));
      stem.position.y = 0.3;
      st.add(seat, stem); plateau.add(st); stools.push(st);
    }
    registerGroupPickable(plateau, 'rech-plateau');
    const platLbl = new T.Group(); platLbl.position.set(0, 0, 1.9); parent.add(platLbl);
    addLabelAbove(platLbl, 'Table commune · projet croisé', 2.1);
    contactShadow(parent, 0, 0.2, 3.1, 1.8);

    // anneau et passerelles au plafond
    const gantry = new T.Group();
    parent.add(gantry);
    const ring = new T.Mesh(new T.TorusGeometry(1.5, 0.07, 10, 36), stdMat(0xf5d98a, { emissive: 0xf5d98a, emissiveIntensity: 0.5, metalness: 0.5 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(0, 3.5, 0.2);
    gantry.add(ring);
    const beams = {};
    POLES.forEach(p => {
      const a = new T.Vector3(Math.sign(p.cx) * 1.2, 3.5, 0.2 + Math.sign(p.cz) * 0.9);
      const b = new T.Vector3(p.cx, 3.5, p.cz);
      const d = new T.Vector3().subVectors(b, a);
      const mt = stdMat(p.color, { emissive: p.color, emissiveIntensity: 0.3, metalness: 0.4 });
      const m = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, d.length(), 10), mt);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize());
      gantry.add(m);
      beams[p.id] = { mesh: m, mat: mt, a, b };
      // suspentes
      for (let u = 0.25; u < 1; u += 0.3) {
        const h = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 1.3, 6), stdMat(0x94a3b8, { metalness: 0.5 }));
        h.position.copy(a.clone().lerp(b, u)).add(new T.Vector3(0, 0.65, 0));
        gantry.add(h);
      }
    });
    registerGroupPickable(gantry, 'rech-flux');
    // particules de données
    const dataParts = [];
    POLES.forEach(p => {
      const mt = new T.MeshBasicMaterial({ color: p.color, toneMapped: false });
      for (let i = 0; i < 7; i++) {
        const m = new T.Mesh(new T.SphereGeometry(0.075, 8, 8), mt);
        m.userData = { pid: p.id, off: i / 7 };
        parent.add(m); dataParts.push(m);
      }
    });

    // ---------------- écrans de pôle + mur des projets ----------------
    const lives = [{ live: liveTable, draw: drawTable }];
    const poleScreens = {};
    POLES.forEach(p => {
      const lv = makeLive(420, 240);
      lives.push({ live: lv, draw: (c, w, h, s) => drawPole(c, w, h, s, p) });
      poleScreens[p.id] = lv;
    });
    const liveMur = makeLive(600, 330);
    lives.push({ live: liveMur, draw: drawMur });
    const murGrp = new T.Group();
    const murFr = box(5.0, 2.8, 0.1, 0x111827, { metalness: 0.5 }); murFr.position.set(0, 2.6, -9.86);
    const murScr = screenPlane(4.82, 2.65, liveMur.tex); murScr.position.set(0, 2.6, -9.8);
    murGrp.add(murFr, murScr);
    parent.add(murGrp);
    registerGroupPickable(murGrp, 'rech-mur');
    const murLbl = new T.Group(); murLbl.position.set(0, 0, -9.8); parent.add(murLbl);
    addLabelAbove(murLbl, 'Mur des projets croisés', 4.4);

    // ---------------- PÔLE ÉNERGIE & CLIMAT ----------------
    const enerGrp = new T.Group(); parent.add(enerGrp);
    const enerB = [];
    [[-13.3, -8.4], [-11.8, -8.4]].forEach(q => {
      bbox(enerB, 1.3, 1.9, 0.8, 0x2b3443, q[0], 0.95, q[1]);
      for (let k = 0; k < 6; k++) bbox(enerB, 1.2, 0.05, 0.84, 0x8a97a8, q[0], 0.35 + k * 0.28, q[1]);
    });
    bbox(enerB, 3.4, 0.06, 0.9, 0xe8dcc4, -8.4, 0.78, -8.3);
    [[-9.9, -8.3], [-6.9, -8.3]].forEach(q => bbox(enerB, 0.08, 0.76, 0.8, 0x64748b, q[0], 0.39, q[1]));
    bbox(enerB, 0.9, 0.5, 0.6, 0x475569, -9.2, 1.05, -8.3);
    bflush(enerB, enerGrp, 'rech-energie', { roughness: 0.55, metalness: 0.4 });
    const enerCells = [];
    for (let i = 0; i < 10; i++) {
      const m = new T.MeshStandardMaterial({ color: 0xf0a63e, emissive: 0xf0a63e, emissiveIntensity: 0.6 });
      const c = new T.Mesh(new T.BoxGeometry(1.0, 0.05, 0.03), m);
      c.position.set(i < 5 ? -13.3 : -11.8, 0.5 + (i % 5) * 0.28, -7.97);
      enerGrp.add(c); enerCells.push({ m, i });
    }
    // électrolyseur et réservoir d'hydrogène
    const h2 = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 2.0, 18), stdMat(0xd6dde6, { metalness: 0.5, roughness: 0.3 }));
    h2.position.set(-5.9, 1.0, -8.5);
    const h2Band = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.22, 18), stdMat(0x16a34a, { roughness: 0.5 }));
    h2Band.position.set(-5.9, 1.5, -8.5);
    const elec = box(0.8, 1.2, 0.6, 0x475569, { metalness: 0.5 }); elec.position.set(-5.9, 0.6, -7.1);
    enerGrp.add(h2, h2Band, elec);
    // module photovoltaïque incliné
    const pv = box(2.2, 0.06, 1.3, 0x1e3a5f, { metalness: 0.6, roughness: 0.25 });
    pv.position.set(-12.4, 1.1, -5.0); pv.rotation.x = -0.55;
    const pvLeg = box(0.08, 0.9, 0.08, 0x64748b, { metalness: 0.5 }); pvLeg.position.set(-12.4, 0.45, -4.7);
    enerGrp.add(pv, pvLeg);
    registerGroupPickable(enerGrp, 'rech-energie');
    const enerLbl = new T.Group(); enerLbl.position.set(-9.7, 0, -6.4); parent.add(enerLbl);
    addLabelAbove(enerLbl, 'Bancs d\'essai énergie', 2.5);

    // ---------------- PÔLE SANTÉ & VIVANT ----------------
    const santGrp = new T.Group(); parent.add(santGrp);
    const santB = [];
    bbox(santB, 4.2, 0.07, 0.9, 0xf1f5f9, 9.4, 0.9, -8.4);
    bbox(santB, 4.2, 0.85, 0.85, 0xdbe3ea, 9.4, 0.44, -8.4);
    bbox(santB, 4.2, 0.9, 0.35, 0xe8eef4, 9.4, 1.4, -8.75);
    // poste de sécurité microbiologique
    bbox(santB, 1.9, 0.9, 0.85, 0xcfd8e3, 13.0, 0.45, -8.3);
    bbox(santB, 1.9, 0.12, 0.85, 0xeef2f7, 13.0, 0.96, -8.3);
    bbox(santB, 1.9, 1.05, 0.1, 0xcfd8e3, 13.0, 1.6, -8.72);
    bbox(santB, 0.09, 1.05, 0.85, 0xcfd8e3, 12.1, 1.6, -8.3);
    bbox(santB, 0.09, 1.05, 0.85, 0xcfd8e3, 13.9, 1.6, -8.3);
    bbox(santB, 1.9, 0.14, 0.9, 0xcfd8e3, 13.0, 2.2, -8.3);
    // incubateur
    bbox(santB, 0.9, 1.7, 0.8, 0xe2e8f0, 6.3, 0.85, -5.6);
    bflush(santB, santGrp, 'rech-sante', { roughness: 0.5, metalness: 0.2 });
    const psmGlass = new T.Mesh(new T.BoxGeometry(1.8, 0.95, 0.05), glassMat);
    psmGlass.position.set(13.0, 1.62, -7.9);
    const psmLight = new T.Mesh(new T.BoxGeometry(1.7, 0.05, 0.6), new T.MeshBasicMaterial({ color: 0xffe9b8, toneMapped: false }));
    psmLight.position.set(13.0, 2.1, -8.3);
    santGrp.add(psmGlass, psmLight);
    // bioréacteur
    const bioShell = new T.Mesh(new T.CylinderGeometry(0.42, 0.42, 1.5, 20),
      new T.MeshStandardMaterial({ color: 0xbfe6d2, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false }));
    bioShell.position.set(6.6, 1.05, -7.6);
    const bioLiq = new T.Mesh(new T.CylinderGeometry(0.36, 0.36, 1.0, 20),
      new T.MeshStandardMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, emissive: 0x34d399, emissiveIntensity: 0.35 }));
    bioLiq.position.set(6.6, 0.85, -7.6);
    const bioBase = new T.Mesh(new T.CylinderGeometry(0.5, 0.5, 0.6, 20), stdMat(0x475569, { metalness: 0.5 }));
    bioBase.position.set(6.6, 0.3, -7.6);
    santGrp.add(bioShell, bioLiq, bioBase);
    const bioBub = [];
    const bioBubMat = new T.MeshBasicMaterial({ color: 0xd9fbe9, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
    for (let i = 0; i < 10; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.04, 6, 6), bioBubMat);
      m.userData.ph = i / 10; parent.add(m); bioBub.push(m);
    }
    // microscope
    const micBase = box(0.4, 0.1, 0.32, 0x1f2937, { metalness: 0.5 }); micBase.position.set(8.2, 0.98, -8.3);
    const micArm = box(0.1, 0.5, 0.12, 0x374151, { metalness: 0.5 }); micArm.position.set(8.2, 1.25, -8.42);
    const micTube = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.4, 10), stdMat(0x111827, { metalness: 0.6 }));
    micTube.position.set(8.2, 1.35, -8.2); micTube.rotation.x = 0.35;
    santGrp.add(micBase, micArm, micTube);
    registerGroupPickable(santGrp, 'rech-sante');
    const santLbl = new T.Group(); santLbl.position.set(9.7, 0, -6.4); parent.add(santLbl);
    addLabelAbove(santLbl, 'Paillasses & bioréacteur', 2.7);

    // ---------------- PÔLE IA & DONNÉES ----------------
    const iaGrp = new T.Group(); parent.add(iaGrp);
    const iaB = [];
    const iaDesks = [[-12.8, 5.4], [-12.8, 7.3], [-10.6, 6.4]];
    iaDesks.forEach(q => {
      bbox(iaB, 1.7, 0.05, 0.85, 0xe8dcc4, q[0], 0.76, q[1]);
      [-0.75, 0.75].forEach(dx => bbox(iaB, 0.06, 0.74, 0.8, 0x64748b, q[0] + dx, 0.38, q[1]));
      bbox(iaB, 0.9, 0.52, 0.04, 0x0b1220, q[0], 1.1, q[1] - 0.3);
      bbox(iaB, 0.1, 0.22, 0.12, 0x334155, q[0], 0.86, q[1] - 0.3);
      bbox(iaB, 0.5, 0.02, 0.17, 0x111827, q[0], 0.79, q[1] + 0.1);
    });
    bbox(iaB, 0.8, 1.9, 0.75, 0x20242c, -6.2, 0.95, 8.4);
    bflush(iaB, iaGrp, 'rech-ia', { roughness: 0.55, metalness: 0.3 });
    const iaScreens = [];
    iaDesks.forEach((q, i) => {
      const m = new T.MeshBasicMaterial({ color: 0x1e3a5f, toneMapped: false });
      const sc = new T.Mesh(new T.PlaneGeometry(0.84, 0.47), m);
      sc.position.set(q[0], 1.1, q[1] - 0.277);
      iaGrp.add(sc); iaScreens.push({ m, i });
    });
    const iaRackLeds = [];
    for (let i = 0; i < 9; i++) {
      const m = new T.MeshStandardMaterial({ color: 0xa78bfa, emissive: 0xa78bfa, emissiveIntensity: 0.8 });
      const led = new T.Mesh(new T.BoxGeometry(0.06, 0.04, 0.02), m);
      led.position.set(-6.45 + (i % 3) * 0.25, 0.45 + Math.floor(i / 3) * 0.4, 8.78);
      iaGrp.add(led); iaRackLeds.push({ m, ph: i * 1.1 });
    }
    registerGroupPickable(iaGrp, 'rech-ia');
    const iaLbl = new T.Group(); iaLbl.position.set(-11.6, 0, 6.4); parent.add(iaLbl);
    addLabelAbove(iaLbl, 'Postes IA & données', 2.3);

    // liaison vers le centre de données (niveau -2)
    const liaison = new T.Group();
    const liaCol = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 2.6, 14),
      stdMat(0x7c3aed, { emissive: 0x7c3aed, emissiveIntensity: 0.3, metalness: 0.4 }));
    liaCol.position.set(-6.2, 1.3, 9.3);
    const liaTray = box(0.3, 0.09, 1.1, 0x7c3aed, { emissive: 0x7c3aed, emissiveIntensity: 0.2, metalness: 0.4 });
    liaTray.position.set(-6.2, 2.5, 8.8);
    liaison.add(liaCol, liaTray);
    parent.add(liaison);
    registerGroupPickable(liaison, 'rech-liaison');
    const liaLbl = new T.Group(); liaLbl.position.set(-6.2, 0, 9.3); parent.add(liaLbl);
    addLabelAbove(liaLbl, '↓ Centre de données (niveau -2)', 3.1);
    const liaParts = [];
    const liaMat = new T.MeshBasicMaterial({ color: 0xc4b5fd, toneMapped: false });
    for (let i = 0; i < 7; i++) {
      const m = new T.Mesh(new T.SphereGeometry(0.055, 6, 6), liaMat);
      m.userData.off = i / 7; parent.add(m); liaParts.push(m);
    }

    // ---------------- PÔLE MATÉRIAUX & FABRICATION ----------------
    const matGrp = new T.Group(); parent.add(matGrp);
    const matB = [];
    // imprimante 3D métal
    bbox(matB, 1.8, 2.1, 1.5, 0x334155, 13.1, 1.05, 5.2);
    bbox(matB, 1.86, 0.1, 1.56, 0x475569, 13.1, 2.15, 5.2);
    // banc de traction
    bbox(matB, 1.4, 0.25, 0.9, 0x475569, 6.4, 0.12, 8.2);
    [-0.5, 0.5].forEach(dx => bbox(matB, 0.16, 2.5, 0.16, 0x64748b, 6.4 + dx, 1.3, 8.2));
    bbox(matB, 1.4, 0.22, 0.7, 0x64748b, 6.4, 2.5, 8.2);
    bbox(matB, 1.4, 0.2, 0.7, 0x94a3b8, 6.4, 1.5, 8.2);
    // étagère d'échantillons
    bbox(matB, 2.4, 0.06, 0.5, 0x9aa5b1, 13.4, 1.65, 8.6);
    bbox(matB, 2.4, 0.06, 0.5, 0x9aa5b1, 13.4, 1.15, 8.6);
    bbox(matB, 2.4, 0.06, 0.5, 0x9aa5b1, 13.4, 0.65, 8.6);
    [-1.15, 1.15].forEach(dx => bbox(matB, 0.07, 1.8, 0.5, 0x64748b, 13.4 + dx, 0.9, 8.6));
    const rr2 = rng(41);
    for (let i = 0; i < 14; i++) {
      const c = [0x0ea5e9, 0xf0a63e, 0xe11d48, 0xa78bfa, 0x94a3b8][i % 5];
      bbox(matB, 0.16, 0.2, 0.16, c, 12.4 + (i % 5) * 0.5, 0.78 + Math.floor(i / 5) * 0.5, 8.6 + (rr2() - 0.5) * 0.2);
    }
    // table de travail
    bbox(matB, 2.4, 0.06, 1.0, 0xe8dcc4, 9.6, 0.78, 5.3);
    [-1.05, 1.05].forEach(dx => bbox(matB, 0.07, 0.75, 0.9, 0x64748b, 9.6 + dx, 0.39, 5.3));
    bflush(matB, matGrp, 'rech-materiaux', { roughness: 0.5, metalness: 0.45 });
    const printGlass = new T.Mesh(new T.BoxGeometry(1.5, 1.2, 0.05), glassMat);
    printGlass.position.set(13.1, 1.35, 5.94);
    const printGlow = new T.Mesh(new T.BoxGeometry(1.2, 0.04, 1.0), new T.MeshBasicMaterial({ color: 0xffd9a0, toneMapped: false }));
    printGlow.position.set(13.1, 0.95, 5.2);
    matGrp.add(printGlass, printGlow);
    // bras robotisé partagé
    const robot = new T.Group(); robot.position.set(9.6, 0, 7.6);
    const rBase = new T.Mesh(new T.CylinderGeometry(0.33, 0.38, 0.35, 16), stdMat(0x0ea5e9, { metalness: 0.5 }));
    rBase.position.y = 0.17;
    const rTurn = new T.Group(); rTurn.position.y = 0.35;
    const rSeg1 = box(0.22, 1.15, 0.22, 0xe2e8f0, { metalness: 0.5 }); rSeg1.position.y = 0.57;
    const rJoint = new T.Group(); rJoint.position.y = 1.15;
    const rSeg2 = box(0.18, 0.95, 0.18, 0xe2e8f0, { metalness: 0.5 }); rSeg2.position.y = 0.47;
    const rTool = box(0.14, 0.26, 0.14, 0x1f2937, { metalness: 0.6 }); rTool.position.y = 1.0;
    rJoint.add(rSeg2, rTool); rTurn.add(rSeg1, rJoint); robot.add(rBase, rTurn);
    matGrp.add(robot);
    registerGroupPickable(matGrp, 'rech-materiaux');
    const matLbl = new T.Group(); matLbl.position.set(11.0, 0, 6.6); parent.add(matLbl);
    addLabelAbove(matLbl, 'Fabrication & essais', 2.9);

    // ---------------- écrans des pôles ----------------
    const poleScreenMeshes = {};
    const mkPoleScreen = (p, x, y, z, ry) => {
      const g = new T.Group();
      const fr = box(2.0, 1.2, 0.07, 0x111827, { metalness: 0.5 }); fr.position.set(x, y, z); fr.rotation.y = ry;
      const sc = screenPlane(1.9, 1.09, poleScreens[p.id].tex);
      sc.position.set(x + Math.sin(ry) * 0.05, y, z + Math.cos(ry) * 0.05); sc.rotation.y = ry;
      g.add(fr, sc);
      parent.add(g);
      registerGroupPickable(g, 'rech-' + p.id);
      poleScreenMeshes[p.id] = g;
    };
    mkPoleScreen(POLES[0], -9.7, 2.7, -9.86, 0);
    mkPoleScreen(POLES[1], 9.7, 2.7, -9.86, 0);
    mkPoleScreen(POLES[2], -14.84, 2.5, 6.7, Math.PI / 2);
    mkPoleScreen(POLES[3], 10.4, 2.5, 4.3, 0);
    [[10.4, 4.3]].forEach(q => {
      [-0.95, 0.95].forEach(dx => {
        const pst = box(0.08, 2.5, 0.08, 0x475569, { metalness: 0.5 });
        pst.position.set(q[0] + dx, 1.25, q[1]); parent.add(pst);
      });
    });

    // ---------------- chercheurs ----------------
    const folks = [];
    const mkFolk = (o, home, pid) => {
      const p = makePerson(o);
      p.x = home[0]; p.z = home[1]; p.face = home[2] ?? 0;
      p.home = [home[0], home[1], home[2] ?? 0];
      p.pid = pid;
      p.group.position.set(p.x, 0, p.z);
      p.group.rotation.y = p.face;
      parent.add(p.group);
      registerGroupPickable(p.group, 'rech-chercheurs');
      folks.push(p);
      return p;
    };
    // deux personnes par pôle : la première rejoint la table quand son pôle travaille
    mkFolk({ shirt: 0x1e3a5f, pants: 0x1f2937, coat: 0xf1f5f9, skin: SKINS[1], hair: HAIRS[0], badge: 0xf0a63e, glasses: true }, [-12.5, -7.3, 0], 'energie').lead = true;
    mkFolk({ shirt: 0xf0a63e, pants: 0x334155, skin: SKINS[3], hair: HAIRS[3], longHair: true }, [-6.6, -7.4, -1.2], 'energie');
    mkFolk({ shirt: 0xe11d48, pants: 0xe2e8f0, coat: 0xffffff, skin: SKINS[0], hair: HAIRS[1], longHair: true, badge: 0xe11d48 }, [9.4, -7.4, 0], 'sante').lead = true;
    mkFolk({ shirt: 0x14b8a6, pants: 0xe2e8f0, coat: 0xffffff, skin: SKINS[2], hair: HAIRS[0] }, [12.9, -7.3, 0], 'sante');
    mkFolk({ shirt: 0x7c3aed, pants: 0x1f2937, skin: SKINS[4], hair: HAIRS[2], glasses: true, badge: 0xa78bfa }, [-12.8, 6.2, Math.PI], 'ia').lead = true;
    mkFolk({ shirt: 0x6366f1, pants: 0x334155, skin: SKINS[1], hair: HAIRS[1], longHair: true }, [-10.6, 7.3, Math.PI], 'ia');
    mkFolk({ shirt: 0x0ea5e9, pants: 0x1f2937, skin: SKINS[2], hair: HAIRS[0], badge: 0x0ea5e9 }, [9.6, 6.4, Math.PI], 'materiaux').lead = true;
    mkFolk({ shirt: 0x0369a1, pants: 0x334155, skin: SKINS[0], hair: HAIRS[4], longHair: true }, [12.2, 6.9, 0], 'materiaux');
    // présents en permanence autour de la table
    mkFolk({ shirt: 0xf5d98a, pants: 0x1f2937, skin: SKINS[3], hair: HAIRS[0] }, [-2.9, 1.9, -0.9], null);
    mkFolk({ shirt: 0x64748b, pants: 0x111827, skin: SKINS[4], hair: HAIRS[1], longHair: true, glasses: true }, [3.0, 1.7, 0.9], null);
    mkFolk({ shirt: 0x334155, pants: 0x1f2937, skin: SKINS[0], hair: HAIRS[3] }, [0.4, 2.6, Math.PI], null);

    // ---------------- commande : quel projet croisé ----------------
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const lab = document.createElement('span');
    lab.textContent = 'Projet croisé :'; lab.style.marginRight = '4px';
    panel.appendChild(lab);
    const btns = {};
    [['auto', 'Auto'], ['batterie', 'Batterie'], ['capteur', 'Capteur'], ['jumeau', 'Jumeau climatique']].forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refresh(); });
      panel.appendChild(el); btns[b[0]] = el;
    });
    function refresh() {
      Object.keys(btns).forEach(k => {
        const on = S.mode === k;
        btns[k].style.background = on ? '#0f172a' : '#fff';
        btns[k].style.color = on ? '#fff' : '#51697d';
      });
    }
    refresh();
    document.body.appendChild(panel);

    // ---------------- animation ----------------
    const lives2 = lives;
    let liveIdx = 0, liveTimer = 0;

    function updateState(dt) {
      S.time += dt;
      let idx;
      if (S.mode === 'auto') idx = Math.floor(S.time / 26) % PROJETS.length;
      else idx = Math.max(0, PROJETS.findIndex(p => p.key === S.mode));
      if (idx !== S.pIdx) { S.pIdx = idx; S.k = 0; }
      S.projet = PROJETS[S.pIdx];
      S.k = Math.min(1, S.k + dt * 0.8);
    }

    function updateMachines(dt) {
      const t = S.time;
      const act = S.projet.poles;
      // passerelles et particules : seulement les pôles concernés
      POLES.forEach(p => {
        const on = act.includes(p.id);
        const b = beams[p.id];
        b.mat.emissiveIntensity = on ? 0.55 + 0.25 * Math.sin(t * 2.4) : 0.06;
        poleScreenMeshes[p.id].visible = true;
      });
      dataParts.forEach(m => {
        const on = act.includes(m.userData.pid);
        m.visible = on;
        if (!on) return;
        const b = beams[m.userData.pid];
        const u = 1 - ((t * 0.17 + m.userData.off) % 1);
        m.position.copy(b.b.clone().lerp(b.a, 1 - u));
      });
      ring.material.emissiveIntensity = 0.4 + 0.25 * Math.sin(t * 1.8);
      // bancs d'énergie
      enerCells.forEach(c => {
        const on = act.includes('energie');
        const v = on ? 0.45 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.2 + c.i)) : 0.12;
        c.m.emissiveIntensity = v;
      });
      // bioréacteur
      bioLiq.material.emissiveIntensity = act.includes('sante') ? 0.3 + 0.25 * Math.sin(t * 1.6) : 0.1;
      bioBub.forEach(m => {
        const p = (t * 0.4 + m.userData.ph) % 1;
        m.visible = act.includes('sante');
        m.position.set(6.6 + Math.sin(p * 8 + m.userData.ph * 6) * 0.17, 0.4 + p * 0.95, -7.6 + Math.cos(p * 7) * 0.15);
        m.material.opacity = 0.7 * (1 - p);
      });
      // postes IA
      iaScreens.forEach(s => {
        const on = act.includes('ia');
        s.m.color.setHex(on ? 0x2b5c8f : 0x16263a);
      });
      iaRackLeds.forEach(l => { l.m.emissiveIntensity = 0.25 + 0.7 * (0.5 + 0.5 * Math.sin(t * 5 + l.ph)); });
      liaParts.forEach(m => {
        const p = (t * 0.3 + m.userData.off) % 1;
        m.position.set(-6.2, 2.5 - p * 2.6, 9.3);
      });
      // fabrication
      const onMat = act.includes('materiaux');
      printGlow.material.color.setHex(onMat ? 0xffd9a0 : 0x3b3f46);
      printGlow.position.y = 0.72 + (onMat ? 0.45 * (0.5 + 0.5 * Math.sin(t * 0.8)) : 0.1);
      rTurn.rotation.y = onMat ? Math.sin(t * 0.55) * 1.1 : 0.4;
      rSeg1.rotation.x = 0;
      rJoint.rotation.x = onMat ? -0.5 + 0.45 * Math.sin(t * 0.8 + 1) : -0.3;
      rTool.rotation.x = onMat ? 0.3 * Math.sin(t * 1.4) : 0;
    }

    function moveTo(p, x, z, face, dt, speed) {
      const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      const g = p.group;
      if (d > 0.09) {
        p.moving = true;
        const step = Math.min(d, speed * dt);
        p.x += dx / d * step; p.z += dz / d * step;
        const tf = Math.atan2(dx, dz);
        let df = tf - p.face; df = Math.atan2(Math.sin(df), Math.cos(df));
        p.face += df * Math.min(1, dt * 6);
        g.position.set(p.x, 0, p.z); g.rotation.y = p.face;
        const sw = Math.sin(S.time * 6 + p.ph);
        p.legL.hip.rotation.x = sw * 0.5; p.legR.hip.rotation.x = -sw * 0.5;
        p.legL.knee.rotation.x = Math.max(0, -sw) * 0.45; p.legR.knee.rotation.x = Math.max(0, sw) * 0.45;
        p.armL.rotation.x = -sw * 0.42; p.armR.rotation.x = sw * 0.42;
      } else {
        p.moving = false;
        p.legL.hip.rotation.x = p.legR.hip.rotation.x = 0;
        p.legL.knee.rotation.x = p.legR.knee.rotation.x = 0;
        let df = face - p.face; df = Math.atan2(Math.sin(df), Math.cos(df));
        p.face += df * Math.min(1, dt * 4);
        g.rotation.y = p.face;
      }
    }

    function updateFolks(dt) {
      const t = S.time;
      const act = S.projet.poles;
      folks.forEach(p => {
        if (p.pid && p.lead && act.includes(p.pid)) {
          const pole = poleById(p.pid);
          const tf = Math.atan2(-pole.meetX, -pole.meetZ);
          moveTo(p, pole.meetX, pole.meetZ, tf, dt, 0.85);
        } else if (p.pid) {
          moveTo(p, p.home[0], p.home[1], p.home[2], dt, 0.75);
        }
        if (!p.moving) {
          const near = Math.abs(p.x) < 4.2 && Math.abs(p.z - 0.2) < 3.4;
          if (near) {
            p.armL.rotation.x = -0.75 + 0.25 * Math.sin(t * 1.3 + p.ph);
            p.armR.rotation.x = -0.7 + 0.3 * Math.sin(t * 1.7 + p.ph + 1);
            p.head.rotation.y = 0.35 * Math.sin(t * 0.45 + p.ph);
          } else {
            p.armL.rotation.x = -0.95 + 0.12 * Math.sin(t * 1.9 + p.ph);
            p.armR.rotation.x = -1.05 + 0.14 * Math.sin(t * 2.3 + p.ph);
            p.head.rotation.y = 0.2 * Math.sin(t * 0.6 + p.ph);
          }
        }
      });
    }

    function updateLives(dt) {
      liveTimer += dt;
      if (liveTimer < 0.07) return;
      liveTimer = 0;
      const l = lives2[liveIdx % lives2.length];
      liveIdx++;
      l.draw(l.live.ctx, l.live.w, l.live.h, S);
      l.live.tex.needsUpdate = true;
    }

    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      panel.style.display = parent.visible ? 'flex' : 'none';
      if (!parent.visible) return;
      updateState(dt);
      updateMachines(dt);
      updateFolks(dt);
      updateLives(dt);
    };
    lives2.forEach(l => { l.draw(l.live.ctx, l.live.w, l.live.h, S); l.live.tex.needsUpdate = true; });
  },

  update() {
    if (this._tick) this._tick();
  }
};
