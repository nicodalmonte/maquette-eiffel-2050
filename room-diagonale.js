import {
  box,
  facadeLetteringTexture,
  posterBoardTexture,
  concreteWallTexture,
  cafeteriaMenuTexture,
  chair,
  makePedestrian,
  registerPickable,
  registerGroupPickable,
  addLabelAbove
} from './helpers.js';

export const diagonaleRoom = {
  id: 'diag',
  position: { x: 15.3, y: 0, z: 14 },
  hotspotPos: { x: 15.3, y: 15.6, z: 16 },
  kicker: "Bâtiment Eiffel · Nef Centrale Bioclimatique · Scénario 2050",
  title: "La Diagonale Eiffel — îlots climatiques plutôt que chauffer la nef",
  legend: [
    { color: "#8b5cf6", label: "Matière, Langues & Soucoupe" },
    { color: "#2f9be0", label: "Couloir Diagonale & Travail" },
    { color: "#22b378", label: "Cafétéria & Restauration" },
    { color: "#f0a63e", label: "Espace Détente" },
    { color: "#0ea5e9", label: "Îlot de fraîcheur réversible" }
  ],
  camPos: { x: 15.3 - 4.5, y: 10.2, z: 14 + 23.0 },
  lookAt: { x: 15.3 - 4.0, y: 2.6, z: 14 - 2.0 },

  content: {
    "diagonale_corridor": {
      tag: "AXE CENTRAL · CIRCULATION BIOCLIMATIQUE",
      accent: "#2f9be0",
      title: "La Diagonale Eiffel (Couloir Principal)",
      desc: "Large allée traversante arrivant de l'entrée du bâtiment et passant entre la Cafétéria et le voile béton du Centre de Langues.",
      items: ["Axe de ventilation naturelle traversant", "Desserte fluide entre l'entrée et le cœur du forum", "Éclairage zénithal intégral par verrière ETFE"]
    },
    "pavillon_matiere": {
      tag: "PÔLE MATIÈRE · MEZZANINE CENTRALE",
      accent: "#8b5cf6",
      title: "Pavillon « Matière » & Terrasse Mezzanine",
      desc: "Grand volume blanc prolongé sur toute la façade du fond, surmonté d'une terrasse mezzanine sécurisée par des garde-corps vitrés et métalliques.",
      items: ["Mezzanine d'étude en libre accès avec garde-corps périphériques", "Panneaux d'affichage de la vie associative étudiante", "Laboratoires de matériaux et d'éco-conception"]
    },
    "centre_langues": {
      tag: "PÔLE LANGUES · INERTIE THERMIQUE",
      accent: "#8b5cf6",
      title: "Centre de Langues & Voile Béton Brut",
      desc: "Bloc massif en béton banché brut bordant le grand couloir de la Diagonale face à la Cafétéria, apportant une forte inertie thermique.",
      items: ["Stockage passif de fraîcheur nocturne", "Accès aux salles de langues et galeries Est"]
    },
    "cafeteria": {
      tag: "RESTAURATION DURABLE",
      accent: "#22b378",
      title: "Cafétéria & Comptoirs Crous",
      desc: "Implantée côté Est le long du couloir de la Diagonale, face au Centre de Langues, avec affichage de l'empreinte carbone des plats. L'option viande n'est servie que le lundi : c'est le levier le plus direct sur l'empreinte carbone des repas du campus.",
      items: ["Option viande le lundi uniquement, sur réservation", "Végétarien le reste de la semaine", "Circuits courts et zéro plastique à usage unique", "Récupération de chaleur sur les équipements froids"]
    },
    "saucer": {
      tag: "ARCHITECTURE & ACOUSTIQUE",
      accent: "#8b5cf6",
      title: "La Soucoupe Suspendue",
      desc: "Coupole nervurée translucide emblématique suspendue aux poutres treillis directement au-dessus du grand espace central de la nef.",
      items: ["Absorption et diffusion acoustique au cœur de l'atrium", "Tamise le rayonnement zénithal direct", "Éclairage basse consommation intégré"]
    },
    "etfe": {
      tag: "ENVELOPPE BIOCLIMATIQUE",
      accent: "#2f9be0",
      title: "Verrière Textile ETFE",
      desc: "Coussins membranaires translucides tendus entre les portiques blancs, maximisant l'apport de lumière naturelle tout en limitant l'effet de serre.",
      items: ["Éclairage naturel à 100 % en journée", "Contrôle solaire passif et légèreté structurelle"]
    },
    "ilot_fraicheur": {
      tag: "ÎLOT CLIMATIQUE · RÉVERSIBLE",
      accent: "#0ea5e9",
      title: "Îlot de fraîcheur réversible (hélice suspendue)",
      desc: "Chauffer en hiver, ou rafraîchir en été, un volume aussi immense que la nef, c'est l'inverse d'une démarche de sobriété. On ne traite donc que l'endroit où les gens se tiennent. Au sol il n'y a qu'une plateforme, des assises et une grille basse ; tout le mouvement d'air vient d'une grande hélice lente suspendue six mètres plus haut. L'été, le réseau froid souffle par la grille et l'hélice tire l'air vers le haut : il se crée un courant rafraîchissant. L'hiver, l'hélice s'inverse et fait redescendre l'air chaud accumulé sous la verrière ETFE.",
      items: ["Été : flux ascendant, air frais venu du réseau froid", "Hiver : hélice inversée, l'air chaud de l'ETFE redescend", "Une hélice de 4 m, lente et silencieuse, et rien au sol", "On traite les gens, pas les 11 mètres de hauteur"]
    },
    "paroi_vitree": {
      tag: "ÎLOT CLIMATIQUE · ENVELOPPE",
      accent: "#7dd3fc",
      title: "Paroi vitrée de l'îlot",
      desc: "Sans cloison, l'air frais de l'été ou l'air chaud de l'hiver se diluerait aussitôt dans les onze mètres de hauteur de la nef. Une simple paroi de verre de trois mètres referme le petit volume que l'on traite réellement : environ 35 m², contre plusieurs milliers pour la nef entière. Elle reste ouverte sur trois côtés pour ne pas couper les circulations.",
      items: ["35 m² traités au lieu de toute la nef", "Trois passages libres : travail, Diagonale, pavillon Matière", "Lisse basse en bois de feuillus, montants fins", "Ouverte en partie haute : l'hélice souffle dedans"]
    },
    "radiants": {
      tag: "ÎLOT CLIMATIQUE · HIVER",
      accent: "#ef6b3a",
      title: "Chauffages radiants & assises chauffantes",
      desc: "En hiver, le confort ne vient pas de l'air mais du rayonnement et du contact : quatre chauffages radiants visent les assises, et les sièges en bois de feuillus sont branchés sur le réseau chaud. On chauffe mieux par conduction que par convection d'air, et on évite de chauffer un volume qu'on ne ferme pas.",
      items: ["50 % d'énergie économisée à confort thermique équivalent", "Assises chauffées par conduction, pas par l'air", "Éteints dès que la saison change"]
    },
    "lounge": {
      tag: "ZONE 1 · DÉTENTE & ÉCHANGES",
      accent: "#f0a63e",
      title: "Espace Détente (Salons Fauteuils Cognac)",
      desc: "Fauteuils cubes et tables basses entièrement renouvelés en mobilier biosourcé : piètements et plateaux en béton de chanvre, assises en bois de feuillus, issus de gisements locaux situés à Milly-la-Forêt et Rambouillet.",
      items: ["Bilan carbone du renouvellement : -214 tCO2e", "Contre +600 tCO2e pour un renouvellement classique", "Béton de chanvre et bois de feuillus, gisements locaux", "Points de tri sélectif intégrés au mobilier"]
    },
    "work_zone": {
      tag: "ZONE 2 · TRAVAIL & COWORKING",
      accent: "#2f9be0",
      title: "Espace Travail (Longues Tables Hautes Noires)",
      desc: "Rangées parallèles de grandes tables hautes noires à rehausse centrale et tabourets, dédiées au travail de groupe et sur ordinateur.",
      items: ["Rehausse centrale pour écrans et prises intégrées", "Zonage au sol par dalles acoustiques gris ardoise"]
    },
    "dining_zone": {
      tag: "ZONE 3 · RESTAURATION",
      accent: "#22b378",
      title: "Espace Restauration (Tables Rondes Blanches)",
      desc: "Espace repas dédié situé directement devant la Cafétéria, équipé de tables rondes blanches à pied central et de chaises en bois clair.",
      items: ["Séparé des zones de travail et de détente", "Proximité immédiate avec les comptoirs de la Cafétéria"]
    }
  },


  build(parent) {
    const W = 34, D = 32, H = 11.4;

    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xcbd5e1, 0.72);
    hemiLight.position.set(0, H, 0);
    const cafeLight = new THREE.PointLight(0xffe4b5, 0.75, 18);
    cafeLight.position.set(11.5, 3.4, 6.5);
    const domeLight = new THREE.PointLight(0xfff8eb, 0.7, 22);
    domeLight.position.set(-1.2, 6.8, -1.2);
    parent.add(hemiLight, cafeLight, domeLight);

    // 1. Sol & zonage
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.04 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    parent.add(floor);

    const slateMat = new THREE.MeshStandardMaterial({ color: 0x4e5259, roughness: 0.78 });
    const loungeFloor = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 6.2), slateMat);
    loungeFloor.rotation.x = -Math.PI / 2;
    loungeFloor.position.set(-6.5, 0.012, -2.2);
    loungeFloor.receiveShadow = true;

    const workFloor = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 8.8), slateMat);
    workFloor.rotation.x = -Math.PI / 2;
    workFloor.position.set(-6.5, 0.012, 7.6);
    workFloor.receiveShadow = true;

    const diningFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 10.2),
      new THREE.MeshStandardMaterial({ color: 0xd8cbb8, roughness: 0.62 })
    );
    diningFloor.rotation.x = -Math.PI / 2;
    diningFloor.position.set(8.2, 0.012, 7.2);
    diningFloor.receiveShadow = true;

    const languesFloor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 5.8), slateMat);
    languesFloor.rotation.x = -Math.PI / 2;
    languesFloor.position.set(9.4, 0.012, -8.5);
    languesFloor.receiveShadow = true;

    parent.add(loungeFloor, workFloor, diningFloor, languesFloor);

    // 2. Couloir de la Diagonale Eiffel
    const diagCorridorGrp = new THREE.Group();
    const corridorBand = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 4.6),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35 })
    );
    corridorBand.rotation.x = -Math.PI / 2;
    corridorBand.rotation.z = -0.18;
    corridorBand.position.set(9.2, 0.014, -2.0);
    corridorBand.receiveShadow = true;
    diagCorridorGrp.add(corridorBand);

    const diagHit = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 4.6), new THREE.MeshBasicMaterial({ visible: false }));
    diagHit.rotation.x = -Math.PI / 2;
    diagHit.rotation.z = -0.18;
    diagHit.position.set(9.2, 0.05, -2.0);
    diagCorridorGrp.add(diagHit);
    registerPickable(diagHit, 'diagonale_corridor');

    const diagLabelAnchor = new THREE.Group();
    diagLabelAnchor.position.set(9.8, 0, -2.0);
    addLabelAbove(diagLabelAnchor, 'La Diagonale Eiffel (Couloir)', 2.4);
    parent.add(diagCorridorGrp, diagLabelAnchor);

    // 3. Verrière ETFE & charpente
    const etfeGrp = new THREE.Group();
    const beamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const etfeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf0f9ff, emissive: 0xe0f2fe, emissiveIntensity: 0.22,
      transparent: true, opacity: 0.72, roughness: 0.25, side: THREE.DoubleSide
    });

    for (let z = -14; z <= 14; z += 4.6) {
      const roofBeam = new THREE.Mesh(new THREE.BoxGeometry(W, 0.32, 0.30), beamMat);
      roofBeam.position.set(0, H - 0.2, z);
      etfeGrp.add(roofBeam);

      if (z < 13) {
        const cushion = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, W - 0.6, 12, 1, false, 0, Math.PI), etfeMat);
        cushion.rotation.z = Math.PI / 2;
        cushion.scale.set(0.28, 1, 1);
        cushion.position.set(0, H - 0.1, z + 2.3);
        etfeGrp.add(cushion);
      }
    }
    registerGroupPickable(etfeGrp, 'etfe');
    parent.add(etfeGrp);

    const whiteColMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.1 });
    [[-7.8, -5.6], [-7.8, 4.4], [5.4, -5.6], [5.4, 4.4]].forEach(pos => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, H - 0.2, 0.45), whiteColMat);
      col.position.set(pos[0], (H - 0.2) / 2, pos[1]);
      col.castShadow = true;
      col.receiveShadow = true;
      parent.add(col);
    });

    const trussMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.65, roughness: 0.35 });
    function buildTruss(x1, z1, x2, z2, y = 8.6) {
      const dx = x2 - x1, dz = z2 - z1;
      const len = Math.sqrt(dx * dx + dz * dz);
      const grp = new THREE.Group();
      grp.position.set((x1 + x2) / 2, y, (z1 + z2) / 2);
      grp.rotation.y = Math.atan2(dx, dz);

      const h = 0.68, w = 0.48;
      [[-w / 2, h / 2], [w / 2, h / 2], [-w / 2, -h / 2], [w / 2, -h / 2]].forEach(c => {
        const chord = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), trussMat);
        chord.position.set(c[0], c[1], 0);
        grp.add(chord);
      });
      for (let z = -len / 2 + 0.4; z <= len / 2 - 0.4; z += 0.85) {
        const diag1 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.82, 0.035), trussMat);
        diag1.position.set(-w / 2, 0, z);
        diag1.rotation.x = (Math.round(z) % 2 === 0) ? 0.55 : -0.55;
        const diag2 = diag1.clone();
        diag2.position.x = w / 2;
        grp.add(diag1, diag2);
      }
      for (let z = -len / 2 + 1.6; z <= len / 2 - 1.6; z += 3.0) {
        const spot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 10), trussMat);
        spot.position.set(0, -h / 2 - 0.16, z);
        spot.rotation.x = 0.55;
        grp.add(spot);
      }
      parent.add(grp);
    }

    buildTruss(-15, -5.6, 15, -5.6, 8.65);
    buildTruss(-15, 4.4, 15, 4.4, 8.65);
    buildTruss(-7.8, -14, -7.8, 14, 8.55);
    buildTruss(5.4, -14, 5.4, 14, 8.55);

    // 4. Pavillon Matière + barrières de mezzanine
    const matiereGrp = new THREE.Group();
    const matMain = box(20.4, 4.1, 8.2, 0xf8fafc, { roughness: 0.42 });
    matMain.position.set(-5.4, 2.05, -10.8);
    const matSlab = box(20.8, 0.32, 8.5, 0xd1d5db, { roughness: 0.45 });
    matSlab.position.set(-5.4, 4.22, -10.8);
    matiereGrp.add(matMain, matSlab);

    const railPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.3 });
    const railBarMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.25 });
    const railGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd, transparent: true, opacity: 0.36, roughness: 0.15, side: THREE.DoubleSide
    });

    function buildMezzanineRailing(x1, z1, x2, z2, yBase = 4.38) {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.sqrt(dx * dx + dz * dz);
      const railH = 1.05;

      const rGrp = new THREE.Group();
      rGrp.position.set((x1 + x2) / 2, yBase, (z1 + z2) / 2);
      rGrp.rotation.y = Math.atan2(-dz, dx);

      const topHandrail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.06, 0.065), railPostMat);
      topHandrail.position.y = railH;
      topHandrail.castShadow = true;

      const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(len, 0.045, 0.05), railPostMat);
      bottomRail.position.y = 0.08;

      [0.42, 0.74].forEach(ry => {
        const midBar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.03), railBarMat);
        midBar.position.y = ry;
        rGrp.add(midBar);
      });

      const glassPane = new THREE.Mesh(new THREE.BoxGeometry(len - 0.04, railH - 0.12, 0.02), railGlassMat);
      glassPane.position.y = railH / 2 + 0.02;

      const nbSteps = Math.max(2, Math.round(len / 1.2));
      for (let i = 0; i <= nbSteps; i++) {
        const px = -len / 2 + (len / nbSteps) * i;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, railH, 0.05), railPostMat);
        post.position.set(px, railH / 2, 0);
        post.castShadow = true;
        rGrp.add(post);
      }

      rGrp.add(topHandrail, bottomRail, glassPane);
      matiereGrp.add(rGrp);
    }

    buildMezzanineRailing(-15.72, -6.62, 4.92, -6.62);
    buildMezzanineRailing(4.92, -6.62, 4.92, -14.98);
    buildMezzanineRailing(-15.72, -14.98, -15.72, -6.62);
    buildMezzanineRailing(4.92, -14.98, -15.72, -14.98);

    [-12.6, -9.0, -5.4, -1.8, 1.8].forEach(tx => {
      const mTop = box(1.6, 0.05, 0.85, 0x1e293b);
      mTop.position.set(tx, 5.05, -8.4);
      const mLeg = box(0.1, 0.68, 0.6, 0x334155);
      mLeg.position.set(tx, 4.71, -8.4);
      matiereGrp.add(mTop, mLeg);
    });

    [-9.8, -3.4].forEach(ax => {
      const alcove = box(4.0, 2.8, 0.3, 0x9ca3af, { roughness: 0.5 });
      alcove.position.set(ax, 1.4, -6.66);
      matiereGrp.add(alcove);
    });
    const matSign = box(3.4, 0.64, 0.14, 0xf8fafc, { map: facadeLetteringTexture('MATIÈRE', '#f8fafc', '#334155', 44) });
    matSign.position.set(-6.6, 3.38, -6.66);
    matiereGrp.add(matSign);

    const postersFront1 = box(2.3, 1.25, 0.08, 0xffffff, { map: posterBoardTexture() });
    postersFront1.position.set(1.4, 2.0, -6.66);
    const postersFront2 = box(2.3, 1.25, 0.08, 0xffffff, { map: posterBoardTexture() });
    postersFront2.position.set(-13.6, 2.0, -6.66);
    const postersSide = box(0.08, 1.25, 1.9, 0xffffff, { map: posterBoardTexture() });
    postersSide.position.set(4.82, 2.0, -8.4);
    const fireExt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    fireExt.position.set(4.45, 0.55, -6.58);
    matiereGrp.add(postersFront1, postersFront2, postersSide, fireExt);

    [-11.2, -13.0].forEach(dz => {
      const door = box(0.1, 2.35, 1.25, 0x1f242d, { roughness: 0.4 });
      door.position.set(4.82, 1.175, dz);
      matiereGrp.add(door);
    });

    registerGroupPickable(matiereGrp, 'pavillon_matiere');
    const matLabelAnchor = new THREE.Group();
    matLabelAnchor.position.set(-5.4, 0, -9.2);
    addLabelAbove(matLabelAnchor, 'Pavillon Matière (Mezzanine)', 6.2);
    parent.add(matiereGrp, matLabelAnchor);

    // 5. La Soucoupe suspendue au-dessus du grand espace central
    const saucerGrp = new THREE.Group();
    saucerGrp.position.set(-1.2, 7.65, -1.2);

    [[-3.2, -2.4], [3.2, -2.4], [-3.2, 2.4], [3.2, 2.4]].forEach(cp => {
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6), trussMat);
      cable.position.set(cp[0], 1.45, cp[1]);
      saucerGrp.add(cable);
    });

    const domeGeo = new THREE.SphereGeometry(4.4, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.44);
    const domeMat = new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9, emissive: 0xffffff, emissiveIntensity: 0.18,
      transparent: true, opacity: 0.85, roughness: 0.22, metalness: 0.1, side: THREE.DoubleSide
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.scale.set(1.25, 0.58, 1.05);
    saucerGrp.add(dome);

    const ribMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.55, roughness: 0.35 });
    for (let r = 0; r < 16; r++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(4.42, 0.032, 6, 28, Math.PI * 0.88), ribMat);
      rib.scale.set(1.25, 0.58, 1.05);
      rib.rotation.y = (Math.PI / 16) * r;
      saucerGrp.add(rib);
    }
    const rimRing = new THREE.Mesh(new THREE.TorusGeometry(4.35, 0.07, 10, 48), ribMat);
    rimRing.rotation.x = Math.PI / 2;
    rimRing.scale.set(1.25, 1.05, 1);
    rimRing.position.y = 0.65;
    saucerGrp.add(rimRing);

    registerGroupPickable(saucerGrp, 'saucer');
    addLabelAbove(saucerGrp, 'La Soucoupe Suspendue', 2.8);
    parent.add(saucerGrp);

    // 6. Centre de Langues & Cafétéria
    const languesGrp = new THREE.Group();
    const concreteCore = box(4.2, H - 0.6, 7.6, 0xa8aba8, { map: concreteWallTexture('CENTRE DE LANGUES'), roughness: 0.85 });
    concreteCore.position.set(14.6, (H - 0.6) / 2, -9.6);
    languesGrp.add(concreteCore);

    const centreSideSign = box(0.08, 1.1, 4.6, 0xa8aba8, { map: facadeLetteringTexture('CENTRE DE LANGUES', '#a8aba8', '#2e3230', 34) });
    centreSideSign.position.set(12.46, 3.6, -9.6);
    languesGrp.add(centreSideSign);

    const elevDoor = box(0.1, 2.2, 1.2, 0x71717a, { metalness: 0.65, roughness: 0.3 });
    elevDoor.position.set(12.46, 1.1, -7.6);
    languesGrp.add(elevDoor);

    registerGroupPickable(languesGrp, 'centre_langues');
    const languesLabelAnchor = new THREE.Group();
    languesLabelAnchor.position.set(13.2, 0, -9.6);
    addLabelAbove(languesLabelAnchor, 'Centre de Langues', 5.2);
    parent.add(languesGrp, languesLabelAnchor);

    const cafeGrp = new THREE.Group();
    const cafeBack = box(0.4, 3.9, 11.4, 0xb47b44, { roughness: 0.65 });
    cafeBack.position.set(16.6, 1.95, 7.2);
    const cafeCounter = box(1.15, 1.05, 9.4, 0x1e293b, { roughness: 0.45 });
    cafeCounter.position.set(14.2, 0.525, 7.2);
    const cafeTop = box(1.25, 0.06, 9.6, 0xe2e8f0, { roughness: 0.3 });
    cafeTop.position.set(14.2, 1.08, 7.2);
    const menuBoard = box(0.1, 1.1, 3.4, 0x18181b, { map: cafeteriaMenuTexture(), roughness: 0.3 });
    menuBoard.position.set(16.35, 2.65, 7.2);
    const cafeSign = box(0.16, 0.95, 4.8, 0x1e293b, { map: facadeLetteringTexture('CAFÉTÉRIA · CROUS', '#1e293b', '#f8fafc', 36) });
    cafeSign.position.set(13.9, 4.15, 7.2);
    cafeGrp.add(cafeBack, cafeCounter, cafeTop, menuBoard, cafeSign);

    registerGroupPickable(cafeGrp, 'cafeteria');
    const cafeLabelAnchor = new THREE.Group();
    cafeLabelAnchor.position.set(14.5, 0, 7.2);
    addLabelAbove(cafeLabelAnchor, 'Cafétéria (Crous)', 3.6);
    parent.add(cafeGrp, cafeLabelAnchor);

    // 7. (les turbines suspendues ont été retirées : l'air de la nef est
    //    désormais déplacé uniquement par l'hélice de l'îlot de fraîcheur)

    // 8. Zone Détente
    const loungeGrp = new THREE.Group();
    // Mobilier biosourcé : assises en bois de feuillus (Rambouillet),
    // piètements et tables basses en béton de chanvre (Milly-la-Forêt).
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0xb98f63, roughness: 0.68 });
    const hempMat = new THREE.MeshStandardMaterial({ color: 0xd9d1bb, roughness: 0.92 });
    const blackBinMat = new THREE.MeshStandardMaterial({ color: 0x2f2a26, roughness: 0.5 });

    [{ x: -12.0, z: -2.2 }, { x: -1.4, z: -2.2 }].forEach(cl => {
      const cGrp = new THREE.Group();
      cGrp.position.set(cl.x, 0, cl.z);

      const coffeeTbl = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.36, 0.95), hempMat);
      coffeeTbl.position.y = 0.18; coffeeTbl.castShadow = true;
      cGrp.add(coffeeTbl);

      [
        [-1.02, -0.38, Math.PI / 2], [-1.02, 0.42, Math.PI / 2],
        [1.02, -0.38, -Math.PI / 2], [1.02, 0.42, -Math.PI / 2],
        [-0.38, -1.02, 0], [0.42, -1.02, 0],
        [-0.38, 1.02, Math.PI], [0.42, 1.02, Math.PI]
      ].forEach(fp => {
        const chairCube = new THREE.Group();
        chairCube.position.set(fp[0], 0, fp[1]);
        chairCube.rotation.y = fp[2];
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.40, 0.68), hempMat);
        seat.position.y = 0.20; seat.castShadow = true;
        const coussin = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.1, 0.66), leatherMat);
        coussin.position.y = 0.45; coussin.castShadow = true;
        chairCube.add(coussin);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.14), leatherMat);
        back.position.set(0, 0.52, -0.27); back.castShadow = true;
        chairCube.add(seat, back);
        cGrp.add(chairCube);
      });

      const bin = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.86, 0.92), blackBinMat);
      bin.position.set(-1.62, 0.43, 0.25); bin.castShadow = true;
      cGrp.add(bin);

      loungeGrp.add(cGrp);
    });

    registerGroupPickable(loungeGrp, 'lounge');
    const loungeLabelAnchor = new THREE.Group();
    loungeLabelAnchor.position.set(-12.0, 0, -2.2);
    addLabelAbove(loungeLabelAnchor, 'Mobilier biosourcé', 1.65);
    parent.add(loungeGrp, loungeLabelAnchor);

    // 9. Zone Travail
    const workGrp = new THREE.Group();
    const blackTableMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.42, metalness: 0.22 });

    [
      { x: -10.2, z: 4.8, w: 5.2 }, { x: -10.2, z: 7.4, w: 5.2 }, { x: -10.2, z: 10.0, w: 5.2 },
      { x: -3.2, z: 4.8, w: 5.2 }, { x: -3.2, z: 7.4, w: 5.2 }, { x: -3.2, z: 10.0, w: 5.2 }
    ].forEach(row => {
      const tGrp = new THREE.Group();
      tGrp.position.set(row.x, 0, row.z);

      const mainTop = new THREE.Mesh(new THREE.BoxGeometry(row.w, 0.06, 0.88), blackTableMat);
      mainTop.position.y = 0.96; mainTop.castShadow = true; mainTop.receiveShadow = true;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.84), blackTableMat);
      sideL.position.set(-row.w / 2 + 0.07, 0.48, 0); sideL.castShadow = true;
      const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.96, 0.84), blackTableMat);
      sideR.position.set(row.w / 2 - 0.07, 0.48, 0); sideR.castShadow = true;

      const riser = new THREE.Mesh(new THREE.BoxGeometry(row.w - 0.25, 0.045, 0.20), blackTableMat);
      riser.position.y = 1.18; riser.castShadow = true;
      [-row.w * 0.34, 0, row.w * 0.34].forEach(rx => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.22, 0.045), blackTableMat);
        post.position.set(rx, 1.07, 0);
        tGrp.add(post);
      });

      for (let s = -1.8; s <= 1.8; s += 1.2) {
        [-0.52, 0.52].forEach(sz => {
          const stool = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.26), blackTableMat);
          stool.position.set(s, 0.68, sz);
          const sLeg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.68, 0.20), blackTableMat);
          sLeg.position.set(s, 0.34, sz);
          tGrp.add(stool, sLeg);
        });
      }

      tGrp.add(mainTop, sideL, sideR, riser);
      workGrp.add(tGrp);
    });

    registerGroupPickable(workGrp, 'work_zone');
    const workLabelAnchor = new THREE.Group();
    workLabelAnchor.position.set(-6.7, 0, 7.4);
    addLabelAbove(workLabelAnchor, 'Espace Travail (Tables hautes)', 1.85);
    parent.add(workGrp, workLabelAnchor);

    // 10. Zone Restauration
    const diningGrp = new THREE.Group();
    const whiteTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32 });
    const lightWoodColor = 0xd9a76a;

    [5.2, 8.2, 11.2].forEach(dx => {
      [4.0, 7.2, 10.4].forEach(dz => {
        const rGrp = new THREE.Group();
        rGrp.position.set(dx, 0, dz);
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.70, 0.70, 0.04, 24), whiteTopMat);
        top.position.y = 0.74; top.castShadow = true; top.receiveShadow = true;
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.74, 10), whiteTopMat);
        ped.position.y = 0.37;
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.025, 16), whiteTopMat);
        base.position.y = 0.012;
        rGrp.add(top, ped, base);

        for (let a = 0; a < 4; a++) {
          const ang = (Math.PI / 2) * a + 0.35;
          rGrp.add(chair(Math.cos(ang) * 0.82, Math.sin(ang) * 0.82, lightWoodColor, -ang - Math.PI / 2));
        }
        diningGrp.add(rGrp);
      });
    });

    registerGroupPickable(diningGrp, 'dining_zone');
    const diningLabelAnchor = new THREE.Group();
    diningLabelAnchor.position.set(8.2, 0, 7.2);
    addLabelAbove(diningLabelAnchor, 'Espace Restauration', 1.75);
    parent.add(diningGrp, diningLabelAnchor);


    // =====================================================================
    //  12. ÎLOT DE FRAÎCHEUR RÉVERSIBLE
    //  Plutôt que de chauffer ou de rafraîchir les 11 m de hauteur de la
    //  nef, on traite seulement l'endroit où les gens se tiennent.
    //  Au sol, rien d'autre que du mobilier et une grille basse : l'air est
    //  déplacé par une grande hélice lente suspendue en hauteur.
    //   - été  : le réseau froid souffle par la grille, l'hélice tire l'air
    //            vers le haut et crée un courant rafraîchissant ;
    //   - hiver : l'hélice s'inverse et fait redescendre l'air chaud
    //            accumulé sous la verrière ETFE, vers les assises.
    //  Les assises sont en matériaux biosourcés et peuvent être branchées
    //  sur le réseau chaud : on chauffe mieux par conduction que par
    //  convection d'air.
    // =====================================================================
    const ILOT = { x: -6.8, z: -2.2 };
    const ilotGrp = new THREE.Group();
    ilotGrp.position.set(ILOT.x, 0, ILOT.z);
    parent.add(ilotGrp);

    const chanvreMat = new THREE.MeshStandardMaterial({ color: 0xd9d1bb, roughness: 0.92 });
    const feuilluMat = new THREE.MeshStandardMaterial({ color: 0xb98f63, roughness: 0.7 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x8e9aa8, roughness: 0.35, metalness: 0.65 });

    // plateforme de l'îlot (béton de chanvre)
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.14, 40), chanvreMat);
    socle.position.y = 0.07; socle.receiveShadow = true;
    ilotGrp.add(socle);
    const socleRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
    const socleRing = new THREE.Mesh(new THREE.TorusGeometry(2.56, 0.045, 8, 48), socleRingMat);
    socleRing.rotation.x = Math.PI / 2;
    socleRing.position.y = 0.15;
    ilotGrp.add(socleRing);

    // Arrivée des réseaux : une simple grille basse au ras de la plateforme.
    // Rien de visible au milieu de la nef, pas de machinerie au sol.
    const coldPipeMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0ea5e9, emissiveIntensity: 0.3, roughness: 0.4, metalness: 0.4 });
    const hotPipeMat = new THREE.MeshStandardMaterial({ color: 0xef6b3a, emissive: 0xef6b3a, emissiveIntensity: 0.12, roughness: 0.4, metalness: 0.4 });
    const grilleAnneau = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.055, 6, 40), metalMat);
    grilleAnneau.rotation.x = Math.PI / 2;
    grilleAnneau.position.y = 0.155;
    ilotGrp.add(grilleAnneau);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const lame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.06), metalMat);
      lame.position.set(Math.cos(a) * 1.15, 0.165, Math.sin(a) * 1.15);
      lame.rotation.y = -a;
      ilotGrp.add(lame);
    }
    // les deux réseaux du plateau arrivent sous la plateforme
    [[-1.0, coldPipeMat], [1.0, hotPipeMat]].forEach(q => {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 10), q[1]);
      tube.rotation.z = Math.PI / 2;
      tube.position.set(q[0] * 1.7, 0.08, q[0] > 0 ? 0.9 : -0.9);
      ilotGrp.add(tube);
    });

    // L'hélice : une grande pale lente, suspendue haut au-dessus de l'îlot.
    // C'est elle qui déplace l'air ; au sol il n'y a que du mobilier.
    const HELICE_Y = 4.8;        // bien au-dessus des têtes, sous la mezzanine
    const rotor = new THREE.Group();
    rotor.position.y = HELICE_Y;
    const paleMat = new THREE.MeshStandardMaterial({ color: 0xc89f6e, roughness: 0.6, metalness: 0.1 });   // pales en bois lamellé, comme le mobilier
    const moyeu = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.24, 20), metalMat);
    rotor.add(moyeu);
    for (let i = 0; i < 5; i++) {
      const bras = new THREE.Group();
      bras.rotation.y = (Math.PI * 2 / 5) * i;
      const pale = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.035, 0.3), paleMat);
      pale.position.set(1.22, 0, 0);
      pale.rotation.x = 0.22;              // léger pas, pour lire le sens de marche
      pale.castShadow = true;
      const attache = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.1), metalMat);
      attache.position.set(0.3, 0, 0);
      bras.add(pale, attache);
      rotor.add(bras);
    }
    ilotGrp.add(rotor);
    // suspension : une tige fine jusqu'à la charpente, rien de plus
    const tige = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.0, 10), metalMat);
    tige.position.y = HELICE_Y + 2.05;
    const platine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.07, 0.42), metalMat);
    platine.position.y = HELICE_Y + 4.1;
    ilotGrp.add(tige, platine);
    // fin liseré lumineux sous le moyeu : il donne le sens de marche
    const diffRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, toneMapped: false });
    const diffRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.03, 8, 30), diffRingMat);
    diffRing.rotation.x = Math.PI / 2;
    diffRing.position.y = HELICE_Y - 0.18;
    ilotGrp.add(diffRing);

    // assises biosourcées en couronne, branchables sur le réseau chaud
    const assises = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * 1.9, 0.14, Math.sin(a) * 1.9);
      g.rotation.y = -a + Math.PI / 2;
      // piètement en béton de chanvre
      const pied = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.34, 0.52), chanvreMat);
      pied.position.y = 0.17; pied.castShadow = true;
      // assise en bois de feuillus, chauffée par conduction en hiver
      const bm = new THREE.MeshStandardMaterial({ color: 0xb98f63, roughness: 0.65, emissive: 0xef6b3a, emissiveIntensity: 0 });
      const plateau = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.09, 0.6), bm);
      plateau.position.y = 0.385; plateau.castShadow = true;
      const dossier = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.42, 0.08), bm);
      dossier.position.set(0, 0.63, -0.26);
      // raccord au réseau chaud, visible sous l'assise
      const raccord = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 8), hotPipeMat);
      raccord.position.set(0.5, 0.15, 0.2);
      g.add(pied, plateau, dossier, raccord);
      ilotGrp.add(g);
      assises.push(bm);
    }

    // chauffages radiants : utiles seulement en hiver, éteints l'été
    const radiants = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const g = new THREE.Group();
      g.position.set(Math.cos(a) * 2.35, 0, Math.sin(a) * 2.35);
      g.rotation.y = -a;
      const mat2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.9, 10), metalMat);
      mat2.position.y = 1.45;
      const tete = new THREE.Group();
      tete.position.set(0, 2.85, 0);
      tete.rotation.z = 0.5;
      const capot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.9), metalMat);
      const rm = new THREE.MeshStandardMaterial({ color: 0x3f3a36, emissive: 0xff5a1f, emissiveIntensity: 0 });
      const barre = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.86), rm);
      barre.position.y = -0.09;
      tete.add(capot, barre);
      g.add(mat2, tete);
      ilotGrp.add(g);
      radiants.push(rm);
    }


    // ---- Paroi vitrée : on enferme le petit volume que l'on traite -------
    //  Sans cloison, l'air frais ou chaud se perd dans les 11 m de la nef.
    //  Une simple cloison de verre de 3 m, ouverte sur trois côtés, suffit
    //  à garder le confort à l'intérieur sans fermer le passage.
    const PAROI_R = 3.35, PAROI_H = 3.0;
    const verreMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6ecf5, transparent: true, opacity: 0.17, roughness: 0.06,
      metalness: 0.05, side: THREE.DoubleSide, depthWrite: false
    });
    const paroiGrp = new THREE.Group();
    ilotGrp.add(paroiGrp);
    // trois panneaux, donc trois passages : vers le travail, vers le couloir
    // de la Diagonale et vers le pavillon Matière
    const OUV = 0.36;                       // demi-largeur d'un passage, en radians
    [
      [OUV, Math.PI / 2 - OUV],
      [Math.PI / 2 + OUV, Math.PI - OUV],
      [Math.PI + OUV, Math.PI * 2 - OUV]
    ].forEach(arc => {
      const vitre = new THREE.Mesh(
        new THREE.CylinderGeometry(PAROI_R, PAROI_R, PAROI_H, 30, 1, true, arc[0], arc[1] - arc[0]),
        verreMat
      );
      vitre.position.y = PAROI_H / 2 + 0.1;
      paroiGrp.add(vitre);
      // lisse basse en bois, elle masque le pied de la vitre
      const lisse = new THREE.Mesh(
        new THREE.CylinderGeometry(PAROI_R + 0.02, PAROI_R + 0.02, 0.16, 30, 1, true, arc[0], arc[1] - arc[0]),
        feuilluMat
      );
      lisse.material.side = THREE.DoubleSide;
      lisse.position.y = 0.18;
      paroiGrp.add(lisse);
      // montants fins à chaque extrémité de panneau
      [arc[0], arc[1]].forEach(a => {
        const mont = new THREE.Mesh(new THREE.BoxGeometry(0.07, PAROI_H, 0.1), metalMat);
        mont.position.set(Math.sin(a) * PAROI_R, PAROI_H / 2 + 0.1, Math.cos(a) * PAROI_R);
        mont.rotation.y = a;
        paroiGrp.add(mont);
      });
    });
    // couronne haute : elle ceinture tout, passages compris
    const lisseHaute = new THREE.Mesh(new THREE.TorusGeometry(PAROI_R + 0.02, 0.055, 8, 48), metalMat);
    lisseHaute.rotation.x = Math.PI / 2;
    lisseHaute.position.y = PAROI_H + 0.1;
    paroiGrp.add(lisseHaute);
    registerGroupPickable(paroiGrp, 'paroi_vitree');

    // petit bandeau au-dessus du passage principal
    const bandeauTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = '#0f3f52'; g.fillRect(0, 0, 512, 96);
      g.strokeStyle = '#7dd3fc'; g.lineWidth = 4; g.strokeRect(6, 6, 500, 84);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = '700 30px "Space Grotesk", sans-serif';
      g.fillText('ESPACE TEMPÉRÉ', 256, 36);
      g.fillStyle = '#bae6fd'; g.font = '600 20px "IBM Plex Mono", monospace';
      g.fillText('35 m² traités · le reste de la nef, non', 256, 68);
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      return t;
    })();
    const bandeau = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.5),
      new THREE.MeshBasicMaterial({ map: bandeauTex, toneMapped: false }));
    bandeau.position.set(0, PAROI_H + 0.46, PAROI_R);
    paroiGrp.add(bandeau);

    // flux d'air : monte l'été, descend l'hiver
    const FLOW_BAS = 0.55, FLOW_HAUT = HELICE_Y - 0.45;
    const flowMat = new THREE.MeshBasicMaterial({ color: 0x8fdcff, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false });
    const flowParts = [];
    const flowGeo = new THREE.SphereGeometry(0.105, 8, 8);
    for (let i = 0; i < 30; i++) {
      const m = new THREE.Mesh(flowGeo, flowMat);
      m.userData = { ph: i / 30, ang: (i % 6) * 1.05, r: 0.75 + (i % 4) * 0.34 };
      ilotGrp.add(m);
      flowParts.push(m);
    }
    // nappe qui s'étale : en tête l'été, au niveau des assises l'hiver
    const skirtParts = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(flowGeo, flowMat.clone());
      m.userData = { ph: i / 18, ang: (i / 18) * Math.PI * 2 };
      ilotGrp.add(m);
      skirtParts.push(m);
    }

    const ilotLight = new THREE.PointLight(0x9ad4ff, 0.6, 9);
    ilotLight.position.set(0, 2.1, 0);
    ilotGrp.add(ilotLight);

    const heliceHit = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.7, 14), new THREE.MeshBasicMaterial({ visible: false }));
    heliceHit.position.y = HELICE_Y;
    ilotGrp.add(heliceHit);
    registerPickable(heliceHit, 'ilot_fraicheur');
    registerPickable(socle, 'ilot_fraicheur');
    const ilotLabel = new THREE.Group();
    ilotLabel.position.set(ILOT.x - 3.6, 0, ILOT.z + 2.4);
    parent.add(ilotLabel);
    addLabelAbove(ilotLabel, 'Îlot de fraîcheur réversible', 2.9);

    // les gens se regroupent autour de l'îlot : c'est le but
    [
      { a: 0.45, r: 2.78, shirt: 0x2f9be0, pants: 0x1e293b, pack: true },
      { a: 1.15, r: 2.62, shirt: 0xf0a63e, pants: 0x334155, pack: false },
      { a: 1.95, r: 2.85, shirt: 0x22b378, pants: 0x1e293b, pack: false },
      { a: 2.75, r: 2.68, shirt: 0xf8fafc, pants: 0x334155, pack: true },
      { a: 3.85, r: 2.9, shirt: 0x8b5cf6, pants: 0x1e293b, pack: false },
      { a: 4.65, r: 2.64, shirt: 0xe11d48, pants: 0x334155, pack: false },
      { a: 5.45, r: 2.82, shirt: 0x0ea5e9, pants: 0x1e293b, pack: true }
    ].forEach(p => {
      const ped = makePedestrian(p.shirt, p.pants, p.pack);
      ped.position.set(ILOT.x + Math.cos(p.a) * p.r, 0, ILOT.z + Math.sin(p.a) * p.r);
      ped.rotation.y = -p.a + Math.PI / 2 + Math.PI;
      parent.add(ped);
    });

    // =====================================================================
    //  13. CAFÉTÉRIA : l'option viande n'est servie que le lundi
    // =====================================================================
    const viandeTex = (() => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#14532d'; g.fillRect(0, 0, 512, 256);
      g.strokeStyle = '#86efac'; g.lineWidth = 6; g.strokeRect(10, 10, 492, 236);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffffff'; g.font = '700 42px "Space Grotesk", sans-serif';
      g.fillText('OPTION VIANDE', 256, 62);
      g.fillStyle = '#fde68a'; g.font = '700 58px "Space Grotesk", sans-serif';
      g.fillText('LE LUNDI', 256, 125);
      g.fillStyle = '#86efac'; g.font = '600 26px "IBM Plex Mono", monospace';
      g.fillText('seulement, et sur réservation', 256, 172);
      g.fillStyle = '#bbf7d0'; g.font = '600 24px "IBM Plex Mono", monospace';
      g.fillText('le reste de la semaine : végétarien', 256, 210);
      const t = new THREE.CanvasTexture(c);
      t.encoding = THREE.sRGBEncoding;
      return t;
    })();
    const viandePanneau = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: viandeTex, toneMapped: false }));
    viandePanneau.rotation.y = -Math.PI / 2;
    viandePanneau.position.set(16.28, 2.6, 4.0);
    parent.add(viandePanneau);
    registerPickable(viandePanneau, 'cafeteria');

    // =====================================================================
    //  14. COMMANDE DE SAISON + ANIMATION DE L'ÎLOT
    // =====================================================================
    const S = { time: 0, last: performance.now(), mode: 'auto', k: 1 };
    const lerp2 = (a, b, t) => a + (b - a) * t;
    const colEte = new THREE.Color(0x8fdcff), colHiver = new THREE.Color(0xffb27a);
    const ringEte = new THREE.Color(0x38bdf8), ringHiver = new THREE.Color(0xff7a3d);

    const panelS = document.createElement('div');
    panelS.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
      'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
      'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
    const labS = document.createElement('span');
    labS.textContent = 'Îlot de fraîcheur :'; labS.style.marginRight = '4px';
    panelS.appendChild(labS);
    const btnS = {};
    [['auto', 'Auto'], ['ete', 'Été (air frais)'], ['hiver', 'Hiver (air chaud)']].forEach(b => {
      const el = document.createElement('button');
      el.textContent = b[1];
      el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
      el.addEventListener('click', () => { S.mode = b[0]; refreshS(); });
      panelS.appendChild(el); btnS[b[0]] = el;
    });
    function refreshS() {
      Object.keys(btnS).forEach(k => {
        const on = S.mode === k;
        btnS[k].style.background = on ? (k === 'hiver' ? '#b45309' : k === 'ete' ? '#0369a1' : '#0f172a') : '#fff';
        btnS[k].style.color = on ? '#fff' : '#51697d';
      });
    }
    refreshS();
    document.body.appendChild(panelS);

    this._tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - S.last) / 1000);
      S.last = now;
      panelS.style.display = parent.visible ? 'flex' : 'none';
      if (!parent.visible) return;
      S.time += dt;
      const t = S.time;
      const cible = S.mode === 'auto' ? ((t % 44) < 22 ? 1 : 0) : (S.mode === 'ete' ? 1 : 0);
      S.k += (cible - S.k) * Math.min(1, dt * 0.9);
      const k = S.k;                       // 1 = été, 0 = hiver
      const sens = k * 2 - 1;              // l'hélice s'inverse en passant par zéro

      // rotor à axe vertical : il tourne dans un sens ou dans l'autre
      rotor.rotation.y += sens * (0.75 + 0.45 * Math.abs(sens)) * dt;   // hélice lente, grand diamètre

      // couleur générale du flux : bleu l'été, orangé l'hiver
      flowMat.color.copy(colHiver).lerp(colEte, k);
      socleRingMat.color.copy(ringHiver).lerp(ringEte, k);
      diffRingMat.color.copy(ringHiver).lerp(ringEte, k);
      ilotLight.color.copy(ringHiver).lerp(ringEte, k);
      ilotLight.intensity = 0.45 + 0.25 * Math.abs(Math.sin(t * 0.8));

      // flux le long de la colonne : il monte l'été, il descend l'hiver
      const Hcol = FLOW_HAUT - FLOW_BAS;
      flowParts.forEach(m => {
        const u = (t * 0.17 + m.userData.ph) % 1;
        const yMonte = FLOW_BAS + u * Hcol;
        const yDesc = FLOW_HAUT - u * Hcol;
        const y = lerp2(yDesc, yMonte, k);
        const ang = m.userData.ang + y * 0.42;
        m.position.set(Math.cos(ang) * m.userData.r, y, Math.sin(ang) * m.userData.r);
        const fade = Math.min(1, Math.sin(u * Math.PI) * 2.2);
        m.scale.setScalar(0.7 + 0.5 * fade);
      });
      flowMat.opacity = 0.72;

      // nappe qui s'étale : en tête l'été, sur les assises l'hiver
      const ySkirt = lerp2(1.15, HELICE_Y - 0.3, k);
      skirtParts.forEach(m => {
        const u = (t * 0.33 + m.userData.ph) % 1;
        const r = 0.85 + u * 2.6;
        m.position.set(Math.cos(m.userData.ang + u * 0.6) * r, ySkirt - (1 - k) * u * 0.45, Math.sin(m.userData.ang + u * 0.6) * r);
        m.material.color.copy(flowMat.color);
        m.material.opacity = 0.7 * (1 - u);
        m.scale.setScalar(0.8 + u * 0.8);
      });

      // chauffages radiants et assises chauffées : seulement l'hiver
      const h = 1 - k;
      radiants.forEach((rm, i) => { rm.emissiveIntensity = h * (0.75 + 0.25 * Math.sin(t * 1.6 + i)); });
      assises.forEach((bm, i) => { bm.emissiveIntensity = h * (0.3 + 0.08 * Math.sin(t * 0.9 + i)); });
      coldPipeMat.emissiveIntensity = 0.08 + 0.45 * k;
      hotPipeMat.emissiveIntensity = 0.08 + 0.45 * h;
    };

    // 11. Étudiants dans le forum
    [
      { x: 6.2,  z: -1.8, rot: 1.4,  shirt: 0x2f9be0, pants: 0x1e293b, pack: true },
      { x: 10.4, z: -2.2, rot: -1.6, shirt: 0xf8fafc, pants: 0x334155, pack: true },
      { x: 12.8, z: 5.8,  rot: 1.5,  shirt: 0x22b378, pants: 0x1e293b, pack: false },
      { x: 12.8, z: 8.6,  rot: 1.6,  shirt: 0xf0a63e, pants: 0x334155, pack: false }
    ].forEach(w => {
      const ped = makePedestrian(w.shirt, w.pants, w.pack);
      ped.position.set(w.x, 0, w.z);
      ped.rotation.y = w.rot;
      parent.add(ped);
    });
  },

  update() {
    if (this._tick) this._tick();
  }
};