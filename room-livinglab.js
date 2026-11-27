// =====================================================================
//  HYBRID LIVING LAB — DOUBLE CURSUS CentraleSupélec × AgroParisTech
//  Bâtiment Eiffel · Scénario 2050
//
//  Variante de salle d'enseignement : ici le campus lui-même devient le
//  support du cours. Des tours de culture verticale, un banc de
//  prototypage et de bio-matériaux, un mur pédagogique et trois
//  étudiants du double cursus occupent le même plateau.
//
//  Repère local (x vers la droite, z vers la caméra) :
//   - Mur de gauche (x = -7)   : façade vitrée panoramique sur le jardin.
//   - Mur du fond (z = -7,5)   : mur pédagogique, manifeste + trois modules.
//   - Côté gauche de la salle  : les six tours aéroponiques.
//   - Centre                   : les deux bancs de travail.
//
//  Portage d'une maquette autonome écrite en Three.js : les commandes de
//  déplacement à la première personne ont été retirées, la salle se
//  visite comme les autres (orbite + clic pour inspecter).
// =====================================================================
import {
  contactShadow,
  registerPickable,
  registerGroupPickable,
  addLabelAbove
} from './helpers.js';

// ---------------------------------------------------------------------
//  Dimensions de la salle, en mètres
// ---------------------------------------------------------------------
const SALLE_L = 14;      // largeur (x)
const SALLE_P = 15;      // profondeur (z)
const SALLE_H = 4.2;     // hauteur

// ---------------------------------------------------------------------
//  Utilitaires
// ---------------------------------------------------------------------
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
function mat(color, o = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: o.roughness ?? 0.6,
    metalness: o.metalness ?? 0.1,
    transparent: o.opacity !== undefined && o.opacity < 1,
    opacity: o.opacity ?? 1
  });
}
function bloc(w, h, d, color, o = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, o));
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, color, o = {}, seg = 16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, o));
  m.castShadow = true;
  return m;
}

// ---------------------------------------------------------------------
//  Textures dessinées : affiches du mur pédagogique, livres, écrans
// ---------------------------------------------------------------------
// Bandeau d'en-tête des affiches. On écrit les deux écoles en toutes
// lettres plutôt que de redessiner leurs logos.
function enTeteEcoles(ctx, centreX, y, echelle = 1) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#635e70';
  ctx.font = `700 ${Math.round(40 * echelle)}px Inter, "Space Grotesk", sans-serif`;
  ctx.fillText('CentraleSupélec', centreX - 150 * echelle, y);
  ctx.fillStyle = '#64748b';
  ctx.font = `300 ${Math.round(42 * echelle)}px Inter, sans-serif`;
  ctx.fillText('×', centreX, y);
  ctx.fillStyle = '#009e60';
  ctx.font = `700 ${Math.round(40 * echelle)}px Inter, "Space Grotesk", sans-serif`;
  ctx.fillText('AgroParisTech', centreX + 150 * echelle, y);
  ctx.fillStyle = '#94a3b8';
  ctx.font = `500 ${Math.round(22 * echelle)}px Inter, sans-serif`;
  ctx.fillText('Double cursus · promotion 2050', centreX, y + 36 * echelle);
  ctx.restore();
}

function afficheTexture({ tag, titre, sousTitre, points, accent, fond = '#f8fafc', heros = false }) {
  const c = makeCanvas(1024, heros ? 820 : 1280);
  const ctx = c.getContext('2d');

  ctx.fillStyle = fond;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, c.width, 26);

  // trame technique discrète
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
  ctx.lineWidth = 2;
  for (let x = 60; x < c.width; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, c.height); ctx.stroke(); }
  for (let y = 60; y < c.height; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(c.width, y); ctx.stroke(); }

  let y = 155;
  ctx.textAlign = 'left';
  if (heros) {
    ctx.fillStyle = '#eef2f6';
    ctx.fillRect(48, 42, c.width - 96, 142);
    enTeteEcoles(ctx, c.width / 2, 118, 1.0);
    y = 245;
  } else {
    ctx.fillStyle = '#64748b';
    ctx.font = '600 25px Inter, sans-serif';
    ctx.fillText('CENTRALESUPÉLEC  ×  AGROPARISTECH  |  2050', 64, 90);
  }

  ctx.fillStyle = accent;
  ctx.font = '700 28px Inter, sans-serif';
  ctx.fillText(tag.toUpperCase(), 64, y);
  y += 74;

  // titre, avec retour à la ligne automatique
  ctx.fillStyle = '#0f172a';
  ctx.font = heros ? '700 52px Inter, sans-serif' : '700 60px Inter, sans-serif';
  const mots = titre.split(' ');
  let ligne = '';
  const largeurMax = c.width - 128;
  const interligne = heros ? 62 : 72;
  for (let n = 0; n < mots.length; n++) {
    const essai = ligne + mots[n] + ' ';
    if (ctx.measureText(essai).width > largeurMax && n > 0) {
      ctx.fillText(ligne, 64, y);
      ligne = mots[n] + ' ';
      y += interligne;
    } else {
      ligne = essai;
    }
  }
  ctx.fillText(ligne, 64, y);
  y += 54;

  ctx.fillStyle = accent;
  ctx.font = '500 30px Inter, sans-serif';
  ctx.fillText(sousTitre, 64, y);
  y += 56;

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(64, y); ctx.lineTo(c.width - 64, y); ctx.stroke();
  y += 54;

  ctx.font = '400 32px Inter, sans-serif';
  points.forEach(p => {
    ctx.fillStyle = accent;
    ctx.beginPath(); ctx.arc(82, y - 10, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillText(p, 112, y);
    y += 66;
  });

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 22px Inter, sans-serif';
  ctx.fillText('Cliquer sur ce panneau pour lire le programme', 64, c.height - 46);
  return canvasTex(c);
}

function couvertureLivreTexture(titre, couleur) {
  const c = makeCanvas(512, 680);
  const ctx = c.getContext('2d');
  ctx.fillStyle = couleur;
  ctx.fillRect(0, 0, 512, 680);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, 54, 680);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 38px Inter, sans-serif';
  let y = 180;
  titre.split(' ').forEach(m => { ctx.fillText(m, 84, y); y += 48; });
  ctx.font = '500 20px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText('CS × AgroParisTech · 2050', 84, 590);
  return canvasTex(c);
}

// Écran de télémétrie des tours, redessiné en direct
function dessineTelemetrie(ctx, w, h, s) {
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#10b981';
  ctx.font = '700 18px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('TÉLÉMÉTRIE DU LIVING LAB · TOUR N° 01', 24, 38);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 24; x < 480; x += 8) {
    const y = 170 + Math.sin(x * 0.035 + s.time * 1.1) * 48 * Math.sin(x / 260);
    if (x === 24) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.fillStyle = '#94a3b8';
  ctx.font = '14px monospace';
  ctx.fillText('EAU : -92 %   |   LED PAR : ' + (372 + Math.round(10 * Math.sin(s.time))) + ' µmol   |   T : 21,4 °C', 24, 285);
  return ctx;
}

// ---------------------------------------------------------------------
//  Salle
// ---------------------------------------------------------------------
export const livingLabRoom = {
  id: 'livinglab',
  position: { x: 0, y: 0, z: 30 },
  hotspotPos: { x: 15.3, y: 13.8, z: -17.75 },   // reprend l'emplacement de l'ancienne salle de cours
  kicker: "Bâtiment Eiffel · Salle de cours (Living Lab) · Scénario 2050",
  title: "Salle de cours — Living Lab du double cursus CS × AgroParisTech",
  legend: [
    { color: "#16a34a", label: "Tours aéroponiques" },
    { color: "#0d9488", label: "Banc & bio-matériaux" },
    { color: "#d97706", label: "Mur pédagogique" },
    { color: "#2f9be0", label: "Étudiants du double cursus" },
    { color: "#64748b", label: "Façade vitrée & jardin" }
  ],
  camPos: { x: 0 + 8.6, y: 6.8, z: 30 + 11.6 },
  lookAt: { x: 0 - 1.8, y: 1.1, z: 30 - 2.6 },

  content: {
    "living-tours": {
      tag: "LIVING LAB · AÉROPONIE & CAPTEURS",
      accent: "#16a34a",
      title: "Tours de culture verticale connectées",
      desc: "Ces colonnes fonctionnent en circuit fermé par aéroponie basse consommation, ce qui divise fortement la consommation d'eau par rapport à une culture en pleine terre. Les élèves-ingénieurs y conçoivent des réseaux de micro-capteurs — humidité racinaire, spectre des LED, flux de nutriments — pilotés par des algorithmes sobres.",
      items: ["Aéroponie en circuit fermé, environ 92 % d'eau en moins", "Capteurs et algorithmes développés côté CentraleSupélec", "Physiologie végétale et conduite de culture côté AgroParisTech", "Récolte destinée à la restauration du campus"]
    },
    "living-banc": {
      tag: "LIVING LAB · PROTOTYPAGE",
      accent: "#0d9488",
      title: "Banc de prototypage et de bio-ingénierie",
      desc: "Le poste de travail central, où se croisent microscopes optiques, cartes électroniques ouvertes, échantillons végétaux et bio-matériaux. Les binômes analysent la croissance cellulaire des plantes et fabriquent des matériaux biosourcés destinés à l'écoconception sur le campus.",
      items: ["Travail en binôme, un élève de chaque école", "Microscopie et relevés de données sur le même plan de travail", "Mycélium et fibres végétales transformés sur place", "Ouvrages de référence laissés à disposition sur la table"]
    },
    "living-biomateriaux": {
      tag: "LIVING LAB · ÉCOSYSTÈMES FERMÉS",
      accent: "#0d9488",
      title: "Prototypes de bio-matériaux et écosystèmes fermés",
      desc: "Le second banc accueille des écosystèmes miniatures sous cloche de verre : on y observe sur plusieurs semaines ce qu'un cycle fermé peut produire et supporter, avant de passer à l'échelle du bâtiment.",
      items: ["Cloches d'observation suivies sur plusieurs semaines", "Isolants biodégradables issus du mycélium", "Remplacement des polymères pétrosourcés du campus"]
    },
    "living-manifeste": {
      tag: "MANIFESTE PÉDAGOGIQUE · CS × APT",
      accent: "#009e60",
      title: "Double cursus CentraleSupélec × AgroParisTech",
      desc: "« En 2050, le campus n'est plus seulement le lieu où les étudiants apprennent : le campus lui-même devient ce dont ils apprennent. » Face à la raréfaction des ressources, la formation fusionne les sciences de l'ingénieur et du numérique avec les sciences du vivant et de l'environnement.",
      items: ["Ingénierie, données et capteurs sobres (CentraleSupélec)", "Agronomie, agroécologie et sciences du vivant (AgroParisTech)", "Un parcours entièrement interdisciplinaire", "Projets réels avec chercheurs, agriculteurs et collectivités"]
    },
    "living-agro": {
      tag: "MODULE 01 · TRONC COMMUN",
      accent: "#16a34a",
      title: "Agroécologie et systèmes alimentaires",
      desc: "Comprendre les limites planétaires et concevoir des systèmes agricoles qui tiennent face au dérèglement climatique. Les étudiants modélisent les flux d'azote, de carbone et d'eau à l'échelle du plateau de Saclay.",
      items: ["Cycles eau, carbone et azote", "Fermes verticales et agriculture urbaine", "Projets menés avec des agriculteurs du plateau"]
    },
    "living-bio": {
      tag: "MODULE 02 · INGÉNIERIE & VIVANT",
      accent: "#0d9488",
      title: "Bio-inspiration et matériaux vivants",
      desc: "S'inspirer des structures biologiques pour remplacer les plastiques et les composites énergivores par des solutions régénératives. Travaux pratiques sur la bio-fabrication, les capteurs biodégradables et l'architecture circulaire.",
      items: ["Matériaux biosourcés et biodégradables", "Robotique souple inspirée du vivant", "Écoconception et économie circulaire"]
    },
    "living-climat": {
      tag: "MODULE 03 · CS × APT",
      accent: "#d97706",
      title: "Climat, énergie et sobriété numérique",
      desc: "Analyser le lien entre l'eau, l'énergie et l'alimentation. Comment dimensionner des infrastructures énergétiques sobres tout en préservant la biodiversité ? Le campus Eiffel sert de terrain d'expérimentation grandeur nature.",
      items: ["Nexus eau – énergie – alimentation", "Capteurs connectés à basse consommation", "Micro-réseaux solaires et récupération d'eau de pluie"]
    },
    "living-jardin": {
      tag: "LIVING LAB · FAÇADE",
      accent: "#64748b",
      title: "Façade vitrée sur le jardin du campus",
      desc: "Le plateau ouvre en grand sur le campus reboisé : la salle et le dehors font partie du même terrain d'étude. Les relevés pris dans le jardin remontent sur les mêmes écrans que ceux des tours.",
      items: ["Vitrage toute hauteur entre les poteaux de béton", "Le jardin sert de parcelle témoin en plein sol", "Comparaison directe entre culture hors-sol et pleine terre"]
    },
    "living-beatriz": {
      tag: "ÉTUDIANTE · 2e ANNÉE",
      accent: "#2f9be0",
      title: "Beatriz — pilotage des tours aéroponiques",
      desc: "Spécialisation capteurs connectés (CentraleSupélec) et physiologie végétale (AgroParisTech). Elle règle en direct les capteurs d'humidité racinaire et le spectre lumineux des colonnes, tablette de télémétrie en main.",
      items: ["Projet du semestre : optimisation énergétique de la production", "Algorithme prédictif embarqué sur microcontrôleur sobre", "Tablette reliée au réseau de capteurs du bâtiment"]
    },
    "living-manel": {
      tag: "ÉTUDIANT-CHERCHEUR",
      accent: "#2f9be0",
      title: "Manel — analyse et bio-fabrication",
      desc: "Spécialisation génie des procédés (CentraleSupélec) et biotechnologies (AgroParisTech). Il étudie au microscope la structure cellulaire des fibres végétales et du mycélium pour concevoir des isolants thermiques biodégradables.",
      items: ["Projet du semestre : remplacer les polymères pétrosourcés", "Biomatériaux cultivés localement", "Poste central : microscope et modélisation numérique"]
    },
    "living-marina": {
      tag: "AMBASSADRICE · 3e ANNÉE",
      accent: "#2f9be0",
      title: "Marina — coordination et systèmes alimentaires",
      desc: "Parcours ingénierie des systèmes complexes (CentraleSupélec) et agroécologie (AgroParisTech). Elle présente l'architecture du double cursus et coordonne les projets avec les acteurs du plateau de Saclay.",
      items: ["Modélisation des flux eau – énergie – alimentation", "Objectif affiché : 80 % d'autonomie alimentaire du campus", "« Comprendre le vivant pour concevoir des technologies soutenables »"]
    }
  },

  build(parent) {
    const T = THREE;
    const S = { time: 0, last: performance.now() };
    const plantesAnimees = [];
    const etudiantsAnimes = [];

    // =================================================================
    //  1. ÉCLAIRAGE
    // =================================================================
    const hemi = new T.HemisphereLight(0xffffff, 0xcbd5e1, 0.42);
    hemi.position.set(0, SALLE_H, 0);
    parent.add(hemi);
    [[-4.5, 3.6, -3], [2.5, 3.6, 1.5], [4.5, 3.6, -5]].forEach(q => {
      const l = new T.PointLight(0xfff8ec, 0.5, 20);
      l.position.set(q[0], q[1], q[2]);
      parent.add(l);
    });
    // lumière verte diffusée par les rampes LED des tours
    const lumiereCulture = new T.PointLight(0xd1fae5, 0.75, 12);
    lumiereCulture.position.set(-4.8, 2.5, -1.8);
    parent.add(lumiereCulture);

    // =================================================================
    //  2. ARCHITECTURE : sol, plafond, mur du fond, façade vitrée
    // =================================================================
    const sol = new T.Mesh(new T.PlaneGeometry(SALLE_L, SALLE_P), mat(0xd6d9de, { roughness: 0.42, metalness: 0.08 }));
    sol.rotation.x = -Math.PI / 2;
    sol.receiveShadow = true;
    parent.add(sol);

    const trame = new T.GridHelper(SALLE_L, 7, 0xb8bec7, 0xc5cbd3);
    trame.position.y = 0.004;
    parent.add(trame);

    // Pas de plafond plein : on garde seulement les poutres apparentes,
    // comme dans les autres salles de la maquette, pour voir l'intérieur.
    // poutres apparentes, arrêtées avant le bord pour ne pas barrer la vue
    for (let z = -6; z <= 2; z += 4) {
      const poutre = bloc(SALLE_L, 0.16, 0.15, 0x8b95a3, { roughness: 0.6, metalness: 0.3 });
      poutre.position.set(0, SALLE_H - 0.1, z);
      parent.add(poutre);
    }

    const murFond = bloc(SALLE_L, SALLE_H, 0.3, 0xf8fafc, { roughness: 0.78 });
    murFond.position.set(0, SALLE_H / 2, -SALLE_P / 2);
    parent.add(murFond);

    // Façade vitrée panoramique, côté gauche
    const betonMat = mat(0xcbd5e1, { roughness: 0.7 });
    const vitrage = new T.MeshPhysicalMaterial({
      color: 0xe0f2fe, transparent: true, opacity: 0.2, roughness: 0.1, metalness: 0.1, depthWrite: false
    });
    const allege = bloc(0.35, 0.85, SALLE_P, 0xcbd5e1, { roughness: 0.7 });
    allege.position.set(-SALLE_L / 2, 0.425, 0);
    const linteau = bloc(0.35, 0.5, SALLE_P, 0xcbd5e1, { roughness: 0.7 });
    linteau.position.set(-SALLE_L / 2, SALLE_H - 0.25, 0);
    parent.add(allege, linteau);

    const facade = new T.Group();
    for (let z = -SALLE_P / 2; z <= SALLE_P / 2; z += 4) {
      const poteau = bloc(0.42, SALLE_H, 0.35, 0xcbd5e1, { roughness: 0.7 });
      poteau.position.set(-SALLE_L / 2, SALLE_H / 2, z);
      facade.add(poteau);
      if (z < SALLE_P / 2) {
        const meneau = bloc(0.1, SALLE_H - 1.35, 0.08, 0x1e293b, { roughness: 0.4, metalness: 0.6 });
        meneau.position.set(-SALLE_L / 2, 2.35, z + 2);
        facade.add(meneau);
      }
    }
    const verre = new T.Mesh(new T.PlaneGeometry(SALLE_P, SALLE_H - 1.35), vitrage);
    verre.rotation.y = Math.PI / 2;
    verre.position.set(-SALLE_L / 2 + 0.05, 2.35, 0);
    facade.add(verre);
    parent.add(facade);
    registerGroupPickable(facade, 'living-jardin');
    const jardinLbl = new T.Group();
    jardinLbl.position.set(-4.6, 0, 5.6);
    parent.add(jardinLbl);
    addLabelAbove(jardinLbl, 'Façade vitrée · jardin', 3.1);

    // tapis acoustique central
    const tapis = bloc(5.6, 0.015, 9.2, 0x64748b, { roughness: 0.92 });
    tapis.position.set(0.6, 0.009, 0.5);
    tapis.receiveShadow = true;
    parent.add(tapis);

    // =================================================================
    //  3. JARDIN EXTÉRIEUR, vu depuis la façade vitrée
    // =================================================================
    const pelouse = new T.Mesh(new T.PlaneGeometry(52, 52), mat(0x6f9a52, { roughness: 0.9 }));
    pelouse.rotation.x = -Math.PI / 2;
    pelouse.position.set(-42, -0.22, 0);
    parent.add(pelouse);

    const troncMat = mat(0x5c4033, { roughness: 0.9 });
    const feuillages = [mat(0x15803d, { roughness: 0.75 }), mat(0x16a34a, { roughness: 0.75 }), mat(0x3f6212, { roughness: 0.75 })];
    [[-13, -6], [-15, -1], [-12.5, 4], [-16, 8], [-20, -4], [-19, 2], [-21, 7], [-14, -10]].forEach(([x, z], i) => {
      const arbre = new T.Group();
      const tronc = new T.Mesh(new T.CylinderGeometry(0.18, 0.28, 2.6, 8), troncMat);
      tronc.position.y = 1.1;
      const houppier1 = new T.Mesh(new T.DodecahedronGeometry(1.65, 1), feuillages[i % 3]);
      houppier1.position.y = 3.1;
      const houppier2 = new T.Mesh(new T.DodecahedronGeometry(1.2, 1), feuillages[(i + 1) % 3]);
      houppier2.position.set(0.7, 2.6, 0.5);
      arbre.add(tronc, houppier1, houppier2);
      arbre.position.set(x, -0.2, z);
      parent.add(arbre);
    });

    const auvent = bloc(4, 0.25, 7, 0xeab308, { roughness: 0.4, metalness: 0.3 });
    auvent.position.set(-26, 3.2, -2);
    parent.add(auvent);

    // =================================================================
    //  4. TOURS DE CULTURE VERTICALE (aéroponie)
    // =================================================================
    const toursGrp = new T.Group();
    parent.add(toursGrp);
    const blancMat = mat(0xf8fafc, { roughness: 0.35, metalness: 0.1 });
    const socleMat = mat(0x1e293b, { roughness: 0.5, metalness: 0.4 });
    const ledMat = new T.MeshBasicMaterial({ color: 0xecfdf5, toneMapped: false });
    const feuilleMats = [mat(0x16a34a, { roughness: 0.6 }), mat(0x22c55e, { roughness: 0.55 }), mat(0x15803d, { roughness: 0.65 })];

    [[-5.6, -4.2], [-4.0, -4.2], [-5.6, -1.8], [-4.0, -1.8], [-5.6, 0.6], [-4.0, 0.6]].forEach(([x, z], index) => {
      const tour = new T.Group();
      tour.position.set(x, 0, z);

      const cuve = new T.Mesh(new T.CylinderGeometry(0.48, 0.52, 0.46, 24), blancMat);
      cuve.position.y = 0.23; cuve.castShadow = true; cuve.receiveShadow = true;
      const collerette = new T.Mesh(new T.CylinderGeometry(0.50, 0.50, 0.06, 24), socleMat);
      collerette.position.y = 0.46;
      const colonne = new T.Mesh(new T.CylinderGeometry(0.22, 0.24, 2.75, 20), blancMat);
      colonne.position.y = 1.82; colonne.castShadow = true;
      const chapeau = new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.08, 24), socleMat);
      chapeau.position.y = 3.22;
      tour.add(cuve, collerette, colonne, chapeau);

      // rampes LED verticales
      for (let b = 0; b < 3; b++) {
        const a = (b * Math.PI * 2) / 3 + 0.4;
        const lx = Math.cos(a) * 0.42, lz = Math.sin(a) * 0.42;
        const rampe = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 2.72, 8), ledMat);
        rampe.position.set(lx, 1.84, lz);
        const tige = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 2.76, 8), socleMat);
        tige.position.set(lx * 1.06, 1.84, lz * 1.06);
        tour.add(rampe, tige);
      }

      // godets de culture et feuillages, sur sept niveaux
      for (let n = 0; n < 7; n++) {
        const py = 0.75 + n * 0.33;
        for (let p = 0; p < 4; p++) {
          const pa = (p * Math.PI * 2) / 4 + n * 0.65;
          const godet = new T.Mesh(new T.CylinderGeometry(0.045, 0.035, 0.09, 10), blancMat);
          godet.position.set(Math.cos(pa) * 0.24, py, Math.sin(pa) * 0.24);
          godet.rotation.z = -Math.cos(pa) * 0.6;
          godet.rotation.x = Math.sin(pa) * 0.6;
          tour.add(godet);

          const touffe = new T.Group();
          touffe.position.set(Math.cos(pa) * 0.31, py + 0.03, Math.sin(pa) * 0.31);
          for (let f = 0; f < 3; f++) {
            const feuille = new T.Mesh(
              new T.DodecahedronGeometry(0.085 + f * 0.015, 1),
              feuilleMats[(n + p + f) % feuilleMats.length]
            );
            feuille.scale.set(1.2, 0.75, 1.0);
            feuille.position.set((f - 1) * 0.035, (f % 2 ? 0.02 : -0.02), ((f + n) % 3 - 1) * 0.03);
            touffe.add(feuille);
          }
          tour.add(touffe);
          plantesAnimees.push({ mesh: touffe, phase: n + p + index });
        }
      }

      // boîtier de capteurs et voyant d'état
      const capteur = bloc(0.12, 0.16, 0.06, 0x0f172a, { roughness: 0.3 });
      capteur.position.set(0.24, 1.35, 0.12);
      const voyant = new T.Mesh(new T.SphereGeometry(0.015, 8, 8), new T.MeshBasicMaterial({ color: 0x10b981, toneMapped: false }));
      voyant.position.set(0.27, 1.39, 0.14);
      tour.add(capteur, voyant);

      const zoneClic = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 3.2, 12), new T.MeshBasicMaterial({ visible: false }));
      zoneClic.position.y = 1.6;
      tour.add(zoneClic);
      registerPickable(zoneClic, 'living-tours');

      toursGrp.add(tour);
      contactShadow(parent, x, z, 0.55, 0.55);
    });
    const toursLbl = new T.Group();
    toursLbl.position.set(-4.8, 0, 2.8);
    parent.add(toursLbl);
    addLabelAbove(toursLbl, 'Tours aéroponiques connectées', 3.9);

    // =================================================================
    //  5. BANCS DE TRAVAIL
    // =================================================================
    const boisMat = mat(0xc89d6c, { roughness: 0.55 });
    const piedMat = mat(0x1e293b, { roughness: 0.4, metalness: 0.6 });
    const aluMat = mat(0x334155, { roughness: 0.35, metalness: 0.7 });

    function creerTable(x, z, largeur, profondeur) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      const plateau = new T.Mesh(new T.BoxGeometry(largeur, 0.07, profondeur), boisMat);
      plateau.position.y = 0.86; plateau.castShadow = true; plateau.receiveShadow = true;
      g.add(plateau);
      [[-largeur / 2 + 0.12, -profondeur / 2 + 0.12], [largeur / 2 - 0.12, -profondeur / 2 + 0.12],
       [-largeur / 2 + 0.12, profondeur / 2 - 0.12], [largeur / 2 - 0.12, profondeur / 2 - 0.12]].forEach(([lx, lz]) => {
        const pied = new T.Mesh(new T.BoxGeometry(0.06, 0.84, 0.06), piedMat);
        pied.position.set(lx, 0.42, lz);
        g.add(pied);
      });
      [-0.7, 0.7].forEach(sx => {
        const assise = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.04, 16), boisMat);
        assise.position.set(sx, 0.58, profondeur / 2 + 0.38);
        const fut = new T.Mesh(new T.CylinderGeometry(0.03, 0.16, 0.56, 12), mat(0x475569, { roughness: 0.6 }));
        fut.position.set(sx, 0.28, profondeur / 2 + 0.38);
        g.add(assise, fut);
      });
      parent.add(g);
      contactShadow(parent, x, z, largeur / 2, profondeur / 2 + 0.3);
      return g;
    }

    // écran de télémétrie partagé par les deux portables
    const liveEcran = (() => {
      const canvas = makeCanvas(512, 320);
      return { canvas, ctx: canvas.getContext('2d'), tex: canvasTex(canvas), w: 512, h: 320 };
    })();

    function creerPortable(px, py, pz, rot) {
      const pc = new T.Group();
      pc.position.set(px, py, pz);
      pc.rotation.y = rot;
      const base = new T.Mesh(new T.BoxGeometry(0.36, 0.015, 0.25), aluMat);
      pc.add(base);
      const ecranPivot = new T.Group();
      ecranPivot.position.set(0, 0.01, -0.12);
      ecranPivot.rotation.x = -0.28;
      const capot = new T.Mesh(new T.BoxGeometry(0.36, 0.24, 0.01), aluMat);
      capot.position.y = 0.12;
      const dalle = new T.Mesh(new T.PlaneGeometry(0.33, 0.21), new T.MeshBasicMaterial({ map: liveEcran.tex, toneMapped: false }));
      dalle.position.set(0, 0.12, 0.006);
      ecranPivot.add(capot, dalle);
      pc.add(ecranPivot);
      return pc;
    }

    const banc1 = creerTable(0.9, 1.2, 3.2, 1.35);
    banc1.add(creerPortable(-0.75, 0.90, 0.15, 0.25));
    banc1.add(creerPortable(0.85, 0.90, -0.1, -0.45));

    // microscope
    const microscope = new T.Group();
    microscope.position.set(0.05, 0.90, 0.05);
    const mBase = new T.Mesh(new T.BoxGeometry(0.18, 0.03, 0.22), aluMat);
    const mBras = new T.Mesh(new T.BoxGeometry(0.04, 0.28, 0.04), mat(0xf8fafc));
    mBras.position.set(0, 0.14, -0.06);
    const mTube = new T.Mesh(new T.CylinderGeometry(0.022, 0.025, 0.18, 12), aluMat);
    mTube.position.set(0, 0.24, 0.01); mTube.rotation.x = 0.35;
    microscope.add(mBase, mBras, mTube);
    banc1.add(microscope);

    // ouvrages de référence
    [
      { titre: 'Systèmes alimentaires', couleur: '#475569', y: 0.915 },
      { titre: 'Bio-inspiration', couleur: '#0f766e', y: 0.955 },
      { titre: 'Agroécologie 2050', couleur: '#15803d', y: 0.995 }
    ].forEach((b, i) => {
      const livre = new T.Mesh(new T.BoxGeometry(0.28, 0.036, 0.36),
        new T.MeshStandardMaterial({ map: couvertureLivreTexture(b.titre, b.couleur), roughness: 0.6 }));
      livre.position.set(-1.25, b.y, -0.22);
      livre.rotation.y = 0.15 - i * 0.08;
      livre.castShadow = true;
      banc1.add(livre);
    });

    function plantePot(parentG, px, pz) {
      const pot = new T.Mesh(new T.CylinderGeometry(0.11, 0.08, 0.16, 16), mat(0xe2e8f0, { roughness: 0.4 }));
      pot.position.set(px, 0.98, pz);
      const touffe = new T.Mesh(new T.DodecahedronGeometry(0.14, 1), mat(0x16a34a, { roughness: 0.6 }));
      touffe.position.set(px, 1.12, pz);
      parentG.add(pot, touffe);
    }
    plantePot(banc1, 0.42, 0.25);
    plantePot(banc1, -0.35, -0.32);

    const clicBanc1 = new T.Mesh(new T.BoxGeometry(3.3, 0.9, 1.5), new T.MeshBasicMaterial({ visible: false }));
    clicBanc1.position.y = 1.05;
    banc1.add(clicBanc1);
    registerPickable(clicBanc1, 'living-banc');
    const bancLbl = new T.Group();
    bancLbl.position.set(3.6, 0, 0.9);
    parent.add(bancLbl);
    addLabelAbove(bancLbl, 'Banc de prototypage', 1.6);

    // second banc : écosystèmes sous cloche
    const banc2 = creerTable(0.9, -2.2, 3.0, 1.25);
    plantePot(banc2, -0.9, 0.1);
    plantePot(banc2, 0.95, -0.15);
    const cloche = new T.Mesh(new T.BoxGeometry(0.85, 0.36, 0.55),
      new T.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false }));
    cloche.position.set(0, 1.08, 0);
    const gazon = new T.Mesh(new T.BoxGeometry(0.80, 0.04, 0.50), mat(0x22c55e));
    gazon.position.set(0, 0.92, 0);
    banc2.add(cloche, gazon);
    const clicBanc2 = new T.Mesh(new T.BoxGeometry(3.1, 0.9, 1.4), new T.MeshBasicMaterial({ visible: false }));
    clicBanc2.position.y = 1.05;
    banc2.add(clicBanc2);
    registerPickable(clicBanc2, 'living-biomateriaux');

    // =================================================================
    //  6. MUR PÉDAGOGIQUE : manifeste + trois modules
    // =================================================================
    const cadreMat = mat(0x1e293b, { roughness: 0.4 });
    function panneau({ x, y, z, largeur, hauteur, texture, id }) {
      const g = new T.Group();
      g.position.set(x, y, z);
      const cadre = new T.Mesh(new T.BoxGeometry(largeur + 0.06, hauteur + 0.06, 0.04), cadreMat);
      cadre.castShadow = true;
      const affiche = new T.Mesh(new T.PlaneGeometry(largeur, hauteur),
        new T.MeshStandardMaterial({ map: texture, roughness: 0.45 }));
      affiche.position.z = 0.023;
      g.add(cadre, affiche);
      parent.add(g);
      registerGroupPickable(g, id);
      return g;
    }

    panneau({
      x: -1.5, y: 2.25, z: -SALLE_P / 2 + 0.18, largeur: 2.75, hauteur: 2.15,
      id: 'living-manifeste',
      texture: afficheTexture({
        tag: 'Double diplôme · vision 2050',
        titre: 'Hybrid Living Lab — double cursus 2050',
        sousTitre: 'Concevoir des technologies compatibles avec le vivant',
        points: [
          'Ingénierie, données et capteurs sobres (CentraleSupélec)',
          'Agronomie et sciences du vivant (AgroParisTech)',
          'Le campus devient ce dont les étudiants apprennent'
        ],
        accent: '#009e60',
        heros: true
      })
    });

    [
      {
        x: 1.9, id: 'living-agro', accent: '#16a34a',
        tag: 'Module hybride · 01', titre: 'Agroécologie & systèmes alimentaires',
        sousTitre: 'Alimentation locale et résilience',
        points: ['Cycles eau, carbone et azote', 'Fermes verticales et agriculture urbaine', 'Projets réels avec les agriculteurs']
      },
      {
        x: 3.9, id: 'living-bio', accent: '#0d9488',
        tag: 'Module hybride · 02', titre: 'Bio-inspiration & matériaux',
        sousTitre: 'Biotechnologies et bio-fabrication',
        points: ['Matériaux biosourcés et biodégradables', 'Robotique souple inspirée du vivant', 'Écoconception et économie circulaire']
      },
      {
        x: 5.9, id: 'living-climat', accent: '#d97706',
        tag: 'Module hybride · 03', titre: 'Climat, énergie & sobriété',
        sousTitre: 'Décarbonation et technologies sobres',
        points: ['Nexus eau – énergie – alimentation', 'Capteurs connectés basse consommation', 'Micro-réseaux solaires sur le campus']
      }
    ].forEach(p => {
      panneau({
        x: p.x, y: 2.15, z: -SALLE_P / 2 + 0.18, largeur: 1.65, hauteur: 2.3,
        id: p.id,
        texture: afficheTexture({ tag: p.tag, titre: p.titre, sousTitre: p.sousTitre, points: p.points, accent: p.accent })
      });
    });
    const murLbl = new T.Group();
    murLbl.position.set(2.2, 0, -SALLE_P / 2 + 0.6);
    parent.add(murLbl);
    addLabelAbove(murLbl, 'Mur du double cursus', 3.8);

    // =================================================================
    //  7. LES TROIS ÉTUDIANTS DU DOUBLE CURSUS
    // =================================================================
    function creerEtudiant({ x, z, rot, peau, cheveux, haut, bas, blouse, pose, id, label }) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rot;

      const peauMat = mat(peau, { roughness: 0.65 });
      const cheveuxMat = mat(cheveux, { roughness: 0.85 });
      const hautMat = mat(haut, { roughness: 0.7 });
      const basMat = mat(bas, { roughness: 0.8 });
      const chaussureMat = mat(0x1e293b, { roughness: 0.6 });
      const blouseMat = mat(0xf8fafc, { roughness: 0.55 });

      [-0.10, 0.10].forEach(lx => {
        const chaussure = new T.Mesh(new T.BoxGeometry(0.10, 0.07, 0.22), chaussureMat);
        chaussure.position.set(lx, 0.035, 0.04);
        chaussure.castShadow = true;
        const jambe = new T.Mesh(new T.CylinderGeometry(0.068, 0.055, 0.82, 12), basMat);
        jambe.position.set(lx, 0.48, 0);
        jambe.castShadow = true;
        g.add(chaussure, jambe);
      });

      const buste = new T.Group();
      buste.position.y = 0.90;
      const torse = new T.Mesh(new T.CylinderGeometry(0.17, 0.15, 0.54, 16), hautMat);
      torse.scale.set(1.15, 1.0, 0.72);
      torse.position.y = 0.27;
      torse.castShadow = true;
      buste.add(torse);
      if (blouse) {
        const pan = new T.Mesh(new T.CylinderGeometry(0.185, 0.195, 0.76, 16, 1, false, Math.PI * 0.65, Math.PI * 1.7), blouseMat);
        pan.scale.set(1.15, 1.0, 0.76);
        pan.position.y = 0.16;
        pan.castShadow = true;
        buste.add(pan);
      }

      const tete = new T.Group();
      tete.position.set(0, 0.60, 0);
      const cou = new T.Mesh(new T.CylinderGeometry(0.052, 0.058, 0.10, 12), peauMat);
      cou.position.y = 0.02;
      const crane = new T.Mesh(new T.SphereGeometry(0.115, 18, 18), peauMat);
      crane.scale.set(0.92, 1.08, 0.96);
      crane.position.y = 0.14;
      crane.castShadow = true;
      const calotte = new T.Mesh(new T.SphereGeometry(0.122, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.58), cheveuxMat);
      calotte.scale.set(0.94, 1.08, 1.0);
      calotte.position.set(0, 0.15, -0.01);
      tete.add(cou, crane, calotte);
      if (pose === 'tablette' || pose === 'presentation') {
        const chignon = new T.Mesh(new T.SphereGeometry(0.055, 12, 12), cheveuxMat);
        chignon.position.set(0, 0.16, -0.12);
        tete.add(chignon);
      }
      buste.add(tete);

      const manche = blouse ? blouseMat : hautMat;
      function creerBras() {
        const b = new T.Group();
        const avantBras = new T.Mesh(new T.CylinderGeometry(0.048, 0.042, 0.44, 10), manche);
        avantBras.position.y = -0.20;
        avantBras.castShadow = true;
        const main = new T.Mesh(new T.SphereGeometry(0.042, 10, 10), peauMat);
        main.position.y = -0.43;
        b.add(avantBras, main);
        return b;
      }
      const brasG = new T.Group(); brasG.position.set(-0.22, 0.50, 0); brasG.add(creerBras());
      const brasD = new T.Group(); brasD.position.set(0.22, 0.50, 0); brasD.add(creerBras());

      if (pose === 'tablette') {
        brasG.rotation.set(-0.75, 0, 0.25);
        brasD.rotation.set(-0.75, 0, -0.25);
        const tablette = new T.Mesh(new T.BoxGeometry(0.24, 0.015, 0.17), mat(0x0f172a, { roughness: 0.3 }));
        tablette.position.set(0, 0.24, 0.34);
        tablette.rotation.x = 0.55;
        const dalle = new T.Mesh(new T.PlaneGeometry(0.21, 0.14), new T.MeshBasicMaterial({ color: 0x34d399, toneMapped: false }));
        dalle.position.set(0, 0.248, 0.344);
        dalle.rotation.x = -Math.PI / 2 + 0.55;
        buste.add(tablette, dalle);
      } else if (pose === 'microscope') {
        buste.rotation.x = 0.14;
        tete.rotation.x = 0.18;
        brasG.rotation.set(-0.65, 0, 0.15);
        brasD.rotation.set(-0.55, 0, -0.2);
      } else if (pose === 'presentation') {
        brasG.rotation.set(-0.15, 0, 0.12);
        brasD.rotation.set(-0.95, -0.25, -0.35);
      }
      buste.add(brasG, brasD);
      g.add(buste);

      const zoneClic = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 1.8, 12), new T.MeshBasicMaterial({ visible: false }));
      zoneClic.position.y = 0.9;
      g.add(zoneClic);
      registerPickable(zoneClic, id);

      parent.add(g);
      contactShadow(parent, x, z, 0.3, 0.3);
      etudiantsAnimes.push({ buste, tete, brasD, pose, phase: etudiantsAnimes.length * 2.1 });

      const lbl = new T.Group();
      lbl.position.set(x, 0, z);
      parent.add(lbl);
      addLabelAbove(lbl, label, 2.15);
      return g;
    }

    // Beatriz : près des tours, tablette de télémétrie en main
    creerEtudiant({
      x: -2.9, z: -1.4, rot: -1.25, peau: 0xf1c27d, cheveux: 0x3b2314,
      haut: 0x059669, bas: 0x1e293b, blouse: true, pose: 'tablette',
      id: 'living-beatriz', label: 'Beatriz'
    });
    // Manel : au banc central, penché sur le microscope
    creerEtudiant({
      x: 0.65, z: 2.15, rot: Math.PI, peau: 0xd99b66, cheveux: 0x1c1917,
      haut: 0x334155, bas: 0x475569, blouse: true, pose: 'microscope',
      id: 'living-manel', label: 'Manel'
    });
    // Marina : devant le mur du double cursus, en train de présenter
    creerEtudiant({
      x: 4.3, z: -5.0, rot: -0.55, peau: 0x8d5524, cheveux: 0x0f172a,
      haut: 0x782b3a, bas: 0x1e293b, blouse: false, pose: 'presentation',
      id: 'living-marina', label: 'Marina'
    });

    // =================================================================
    //  8. ANIMATION
    // =================================================================
    let ecranTimer = 0;
    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      if (!parent.visible) return;
      S.time += dt;
      const t = S.time;

      // les feuillages respirent dans le flux d'air des tours
      for (let i = 0; i < plantesAnimees.length; i++) {
        const p = plantesAnimees[i];
        p.mesh.rotation.z = Math.sin(t * 1.4 + p.phase) * 0.04;
      }

      // respiration et regard des étudiants
      for (let i = 0; i < etudiantsAnimes.length; i++) {
        const e = etudiantsAnimes[i];
        const u = t * 1.8 + e.phase;
        e.buste.position.y = 0.90 + Math.sin(u) * 0.008;
        e.tete.rotation.y = Math.sin(u * 0.6) * 0.12;
        if (e.pose === 'presentation') e.brasD.rotation.x = -0.95 + Math.sin(u * 1.2) * 0.08;
      }

      // écran de télémétrie des portables
      ecranTimer += dt;
      if (ecranTimer > 0.1) {
        ecranTimer = 0;
        dessineTelemetrie(liveEcran.ctx, liveEcran.w, liveEcran.h, S);
        liveEcran.tex.needsUpdate = true;
      }
    };
    dessineTelemetrie(liveEcran.ctx, liveEcran.w, liveEcran.h, S);
    liveEcran.tex.needsUpdate = true;
  },

  update() {
    if (this._tick) this._tick();
  }
};
