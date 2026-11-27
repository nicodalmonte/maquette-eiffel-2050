import {
  box,
  aluminumCladdingTexture,
  windowBandTexture,
  darkLouverCladdingTexture,
  eiffelTotemTexture,
  busDisplayTexture,
  busShelterPosterTexture,
  makePedestrian,
  makeBicycle
} from './helpers.js';

export function buildExterior(scene) {
  const exteriorGroup = new THREE.Group();
  scene.add(exteriorGroup);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(460, 460),
    new THREE.MeshStandardMaterial({ color: 0x8ea975, roughness: 0.92 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  exteriorGroup.add(ground);

  const ROAD_X = 41;
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 260),
    new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 })
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(ROAD_X, 0.02, 0);
  road.receiveShadow = true;
  exteriorGroup.add(road);

  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let rz = -110; rz <= 110; rz += 8) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 3.6), dashMat);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(ROAD_X, 0.028, rz);
    exteriorGroup.add(dash);
  }

  const pedestrianPlaza = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 22),
    new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.82 })
  );
  pedestrianPlaza.rotation.x = -Math.PI / 2;
  pedestrianPlaza.position.set(-4, 0.015, 39);
  pedestrianPlaza.receiveShadow = true;
  exteriorGroup.add(pedestrianPlaza);

  const eastSidewalk = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 86),
    new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.82 })
  );
  eastSidewalk.rotation.x = -Math.PI / 2;
  eastSidewalk.position.set(31.5, 0.014, 7);
  eastSidewalk.receiveShadow = true;
  exteriorGroup.add(eastSidewalk);

  for (let sx = -10; sx <= 33; sx += 3.2) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 7.5), new THREE.MeshBasicMaterial({ color: 0xf1f5f9 }));
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(sx, 0.025, 42);
    exteriorGroup.add(stripe);
  }

  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.4 });
  for (let bz = 29.8; bz <= 50; bz += 3.2) {
    const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.85, 8), bollardMat);
    bollard.position.set(35.2, 0.425, bz);
    bollard.castShadow = true;
    exteriorGroup.add(bollard);
  }

  const frontLawn = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 13),
    new THREE.MeshStandardMaterial({ color: 0x76985e, roughness: 0.9 })
  );
  frontLawn.rotation.x = -Math.PI / 2;
  frontLawn.position.set(-22, 0.022, 43);
  exteriorGroup.add(frontLawn);

  [-32, -14].forEach(px => {
    const path = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 14), new THREE.MeshBasicMaterial({ color: 0xe7e5e4 }));
    path.rotation.x = -Math.PI / 2;
    path.position.set(px, 0.026, 43);
    exteriorGroup.add(path);
  });

  // Bois et allées arrière
  const rearWoodGround = new THREE.Mesh(
    new THREE.PlaneGeometry(46, 38),
    new THREE.MeshStandardMaterial({ color: 0x73945b, roughness: 0.94 })
  );
  rearWoodGround.rotation.x = -Math.PI / 2;
  rearWoodGround.position.set(-34, 0.012, -39);
  rearWoodGround.receiveShadow = true;
  exteriorGroup.add(rearWoodGround);

  const pathStoneMat = new THREE.MeshStandardMaterial({ color: 0xd6d3cd, roughness: 0.84 });
  const rearExitPlaza = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), pathStoneMat);
  rearExitPlaza.rotation.x = -Math.PI / 2;
  rearExitPlaza.position.set(-24.5, 0.018, -36.5);
  rearExitPlaza.receiveShadow = true;

  const rearCornerWalk = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 16), pathStoneMat);
  rearCornerWalk.rotation.x = -Math.PI / 2;
  rearCornerWalk.position.set(-31.75, 0.018, -28);
  rearCornerWalk.receiveShadow = true;

  const woodPath1 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 22), pathStoneMat);
  woodPath1.rotation.x = -Math.PI / 2;
  woodPath1.rotation.z = 0.42;
  woodPath1.position.set(-28.5, 0.017, -48);
  woodPath1.receiveShadow = true;

  const woodPath2 = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 24), pathStoneMat);
  woodPath2.rotation.x = -Math.PI / 2;
  woodPath2.rotation.z = -1.05;
  woodPath2.position.set(-42, 0.017, -40);
  woodPath2.receiveShadow = true;

  exteriorGroup.add(rearExitPlaza, rearCornerWalk, woodPath1, woodPath2);

  function makeTree(x, z, scale = 1, variant = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, z);
    grp.scale.setScalar(scale);

    const trunkH = variant === 2 ? 2.8 : 2.2;
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.25, trunkH, 8),
      new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 })
    );
    trunk.position.y = trunkH / 2;
    trunk.castShadow = true;
    grp.add(trunk);

    if (variant === 2) {
      const pineMat1 = new THREE.MeshStandardMaterial({ color: 0x365e32, roughness: 0.85 });
      const pineMat2 = new THREE.MeshStandardMaterial({ color: 0x45733e, roughness: 0.85 });
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.5, 10), pineMat1);
      c1.position.y = 3.1; c1.castShadow = true;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.1, 10), pineMat2);
      c2.position.y = 4.3; c2.castShadow = true;
      grp.add(c1, c2);
    } else {
      const cMain = variant === 1 ? 0x3f6e34 : 0x4b7a3d;
      const cSub = variant === 1 ? 0x528444 : 0x5c8d4c;
      const leaves1 = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 10), new THREE.MeshStandardMaterial({ color: cMain, roughness: 0.85 }));
      leaves1.position.y = 2.95;
      leaves1.castShadow = true;
      const leaves2 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 8, 8), new THREE.MeshStandardMaterial({ color: cSub, roughness: 0.85 }));
      leaves2.position.set(0.35, 3.65, -0.2);
      grp.add(leaves1, leaves2);
    }
    exteriorGroup.add(grp);
  }

  [
    [-38, 39, 1.0, 0], [-36, 46, 0.95, 1], [-26, 40, 1.1, 0], [-22, 46, 1.05, 1], [-18, 39, 0.95, 0],
    [-9, 41, 1.05, 0], [-6, 47, 1.0, 1], [1, 46, 0.9, 0],
    [33.5, 22, 0.9, 0], [33.5, 12, 0.95, 1], [33.5, 2, 0.9, 0], [33.5, -8, 0.95, 1], [33.5, -18, 0.9, 0], [33.5, -28, 0.9, 1],
    [14, -42, 1.2, 0], [2, -40, 1.05, 1],
    [-12, -37, 1.15, 1], [-14, -44, 1.25, 0], [-11, -51, 1.1, 2], [-18, -53, 1.3, 1],
    [-22, -45, 1.05, 0], [-23, -55, 1.2, 0], [-31, -55, 1.35, 2], [-36, -50, 1.15, 1],
    [-37, -42, 1.1, 0], [-41, -48, 1.25, 1], [-45, -54, 1.3, 2], [-48, -45, 1.2, 0],
    [-52, -39, 1.15, 1], [-47, -34, 1.25, 0], [-40, -33, 1.1, 2], [-37, -26, 1.2, 1],
    [-44, -27, 1.3, 0], [-51, -29, 1.15, 2], [-36, -19, 1.1, 0], [-44, -18, 1.25, 1],
    [-51, -20, 1.2, 0], [-44, -10, 1.15, 1], [-44, 15, 1.15, 0]
  ].forEach(p => makeTree(p[0], p[1], p[2], p[3] ?? 0));

  const shrubMat = new THREE.MeshStandardMaterial({ color: 0x3f7a38, roughness: 0.9 });
  [[-16, -38.5], [-34.5, -34], [-35.5, -45], [-26, -51], [-45, -37], [-39, -22]].forEach(sp => {
    const shrubGrp = new THREE.Group();
    shrubGrp.position.set(sp[0], 0, sp[1]);
    [[-0.35, 0.35, 0], [0.25, 0.42, 0.2], [0.1, 0.3, -0.3]].forEach(b => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(b[1], 8, 8), shrubMat);
      s.position.set(b[0], b[1] * 0.75, b[2]);
      s.castShadow = true;
      shrubGrp.add(s);
    });
    exteriorGroup.add(shrubGrp);
  });

  [
    { x: -35.5, z: -37.2, rot: 0.52 },
    { x: -24.5, z: -47.0, rot: -1.15 }
  ].forEach(bp => {
    const benchGrp = new THREE.Group();
    benchGrp.position.set(bp.x, 0, bp.z);
    benchGrp.rotation.y = bp.rot;
    const seat = box(1.8, 0.07, 0.46, 0xb45309, { roughness: 0.65 });
    seat.position.y = 0.45;
    const back = box(1.8, 0.42, 0.06, 0xb45309, { roughness: 0.65 });
    back.position.set(0, 0.72, -0.2);
    back.rotation.x = -0.15;
    [-0.75, 0.75].forEach(lx => {
      const leg = box(0.08, 0.45, 0.42, 0x1e293b, { metalness: 0.6 });
      leg.position.set(lx, 0.225, 0);
      benchGrp.add(leg);
    });
    benchGrp.add(seat, back);
    exteriorGroup.add(benchGrp);
  });

  // Enveloppe extérieure des 4 blocs
  const BW = 58, BD = 64;
  const H_RDC = 5.2;
  const H_UPPER = 7.6;
  const BH = H_RDC + H_UPPER;

  const buildingGroup = new THREE.Group();
  exteriorGroup.add(buildingGroup);

  const spineGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe4f2, transparent: true, opacity: 0.62, metalness: 0.15, roughness: 0.15
  });
  const spineNS = new THREE.Mesh(new THREE.BoxGeometry(3.2, BH - 0.6, BD - 1), spineGlassMat);
  spineNS.position.set(0, (BH - 0.6) / 2, 0);
  const spineEW = new THREE.Mesh(new THREE.BoxGeometry(BW - 1, BH - 0.8, 3.0), spineGlassMat);
  spineEW.position.set(0, (BH - 0.8) / 2, -2);
  buildingGroup.add(spineNS, spineEW);

  // BLOC 1 (AVANT-DROITE)
  const b1W = 27.4, b1D = 32.5;
  const b1X = 1.6 + b1W / 2;
  const b1Z = -0.5 + b1D / 2;
  const OVERHANG = 2.2;

  const block1 = new THREE.Group();
  block1.position.set(b1X, 0, b1Z);
  buildingGroup.add(block1);

  const rdc1W = b1W - OVERHANG;
  const rdc1D = b1D - OVERHANG;
  const glassRdcMat = new THREE.MeshPhysicalMaterial({
    color: 0xa7c7c5, transparent: true, opacity: 0.54, metalness: 0.15, roughness: 0.12
  });
  const rdc1 = new THREE.Mesh(new THREE.BoxGeometry(rdc1W, H_RDC, rdc1D), glassRdcMat);
  rdc1.position.set(-OVERHANG / 2, H_RDC / 2, -OVERHANG / 2);
  block1.add(rdc1);

  const mullionMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.3 });
  for (let mx = -b1W / 2; mx <= b1W / 2 - OVERHANG; mx += 1.2) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, H_RDC, 0.1), mullionMat);
    m.position.set(mx, H_RDC / 2, b1D / 2 - OVERHANG);
    block1.add(m);
  }
  for (let mz = -b1D / 2; mz <= b1D / 2 - OVERHANG; mz += 1.2) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, H_RDC, 0.08), mullionMat);
    m.position.set(b1W / 2 - OVERHANG, H_RDC / 2, mz);
    block1.add(m);
  }

  [-11, -5.5, 0, 5.5, 11.5].forEach(px => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, H_RDC, 12), mullionMat);
    col.position.set(px, H_RDC / 2, b1D / 2 - 0.7);
    col.castShadow = true;
    block1.add(col);
  });
  [-13, -6.5, 0, 6.5, 13].forEach(pz => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, H_RDC, 12), mullionMat);
    col.position.set(b1W / 2 - 0.7, H_RDC / 2, pz);
    col.castShadow = true;
    block1.add(col);
  });

  [-3.0, 2.2].forEach(dx => {
    const vestibule = box(2.2, 2.6, 1.4, 0x334155, { metalness: 0.5, roughness: 0.3 });
    vestibule.position.set(dx, 1.3, b1D / 2 - OVERHANG + 0.4);
    block1.add(vestibule);
  });

  const totemSign = box(5.0, 1.3, 0.35, 0x3f3f46, { map: eiffelTotemTexture(), roughness: 0.4 });
  totemSign.position.set(5.5, 0.65, b1D / 2 + 1.6);
  block1.add(totemSign);

  const aluTex = aluminumCladdingTexture();
  const winTex = windowBandTexture();
  const bandBot = box(b1W, 2.3, b1D, 0xf1f5f9, { map: aluTex, metalness: 0.52, roughness: 0.32 });
  bandBot.position.set(0, H_RDC + 1.15, 0);
  const win1 = box(b1W - 0.3, 1.4, b1D - 0.3, 0x475569, { map: winTex, metalness: 0.4, roughness: 0.25 });
  win1.position.set(0, H_RDC + 3.0, 0);
  const bandMid = box(b1W, 1.1, b1D, 0xf1f5f9, { map: aluTex, metalness: 0.52, roughness: 0.32 });
  bandMid.position.set(0, H_RDC + 4.25, 0);
  const win2 = box(b1W - 0.3, 1.4, b1D - 0.3, 0x475569, { map: winTex, metalness: 0.4, roughness: 0.25 });
  win2.position.set(0, H_RDC + 5.5, 0);
  const bandTop = box(b1W, 1.4, b1D, 0xf1f5f9, { map: aluTex, metalness: 0.52, roughness: 0.32 });
  bandTop.position.set(0, H_RDC + 6.9, 0);
  block1.add(bandBot, win1, bandMid, win2, bandTop);

  const skylightFrame = box(13.5, 1.3, 19.5, 0xcbd5e1, { metalness: 0.45, roughness: 0.35 });
  skylightFrame.position.set(-0.5, BH + 0.65, -0.5);
  const skylightGlass = new THREE.Mesh(
    new THREE.BoxGeometry(12.6, 0.2, 18.6),
    new THREE.MeshPhysicalMaterial({ color: 0x93c5fd, metalness: 0.35, roughness: 0.15, transparent: true, opacity: 0.85 })
  );
  skylightGlass.position.set(-0.5, BH + 1.32, -0.5);
  block1.add(skylightFrame, skylightGlass);

  // BLOC 2 (AVANT-GAUCHE)
  const b2W = 27.4, b2D = 32.5;
  const b2X = -1.6 - b2W / 2;
  const b2Z = -0.5 + b2D / 2;
  const darkTex = darkLouverCladdingTexture();

  const block2 = new THREE.Group();
  block2.position.set(b2X, 0, b2Z);
  buildingGroup.add(block2);

  [-9.2, 0, 9.2].forEach(fx => {
    const finger = box(6.8, 10.6, 8.2, 0x262930, { map: darkTex, roughness: 0.65, metalness: 0.25 });
    finger.position.set(fx, 5.3, b2D / 2 - 4.1);
    block2.add(finger);
  });
  [-4.6, 4.6].forEach(gx => {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 9.8, 6.4), spineGlassMat);
    slot.position.set(gx, 4.9, b2D / 2 - 4.4);
    block2.add(slot);
  });

  const b2RearBody = box(b2W, 10.2, b2D - 8.2, 0xdbe2ea, { roughness: 0.6, metalness: 0.2 });
  b2RearBody.position.set(0, 5.1, -4.1);
  block2.add(b2RearBody);

  [-9.2, -3.1, 3.1, 9.2].forEach(sx => {
    const shed = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.85, b2D - 9.4),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, metalness: 0.3, roughness: 0.2, transparent: true, opacity: 0.82 })
    );
    shed.position.set(sx, 10.6, -4.1);
    block2.add(shed);
  });

  // BLOC 3 (ARRIÈRE-GAUCHE)
  const b3W = 27.4, b3D = 28.5;
  const b3X = -1.6 - b3W / 2;
  const b3Z = -3.5 - b3D / 2;
  const b3H = 12.2;

  const block3 = new THREE.Group();
  block3.position.set(b3X, 0, b3Z);
  buildingGroup.add(block3);

  const wingThick = 8.7;
  const b3North = box(b3W, b3H, wingThick, 0x22252c, { map: darkTex, roughness: 0.65 });
  b3North.position.set(0, b3H / 2, -b3D / 2 + wingThick / 2);
  const b3South = box(b3W, b3H, wingThick, 0x22252c, { map: darkTex, roughness: 0.65 });
  b3South.position.set(0, b3H / 2, b3D / 2 - wingThick / 2);
  const b3West = box(wingThick, b3H, b3D - wingThick * 2, 0x22252c, { map: darkTex, roughness: 0.65 });
  b3West.position.set(-b3W / 2 + wingThick / 2, b3H / 2, 0);
  const b3East = box(wingThick, b3H, b3D - wingThick * 2, 0x22252c, { map: darkTex, roughness: 0.65 });
  b3East.position.set(b3W / 2 - wingThick / 2, b3H / 2, 0);
  block3.add(b3North, b3South, b3West, b3East);

  const patioFloor = new THREE.Mesh(new THREE.PlaneGeometry(10, 11), spineGlassMat);
  patioFloor.rotation.x = -Math.PI / 2;
  patioFloor.position.set(0, 4.2, 0);
  block3.add(patioFloor);

  const rearExitGrp = new THREE.Group();
  rearExitGrp.position.set(-5.5, 0, -b3D / 2);
  block3.add(rearExitGrp);

  const rearHallGlow = box(4.4, 3.1, 0.35, 0xfef3c7, { emissive: 0xfde68a, emissiveIntensity: 0.45, roughness: 0.3 });
  rearHallGlow.position.set(0, 1.55, -0.05);
  const rearExitVestibule = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.9, 1.1),
    new THREE.MeshPhysicalMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.58, metalness: 0.2, roughness: 0.12 })
  );
  rearExitVestibule.position.set(0, 1.45, -0.55);

  [-2.05, -0.7, 0.7, 2.05].forEach(mx => {
    const frame = box(0.1, 2.9, 1.15, 0x1e293b, { metalness: 0.6 });
    frame.position.set(mx, 1.45, -0.55);
    rearExitGrp.add(frame);
  });

  const rearCanopy = box(5.2, 0.16, 2.1, 0x334155, { metalness: 0.55, roughness: 0.35 });
  rearCanopy.position.set(0, 3.12, -1.0);
  rearExitGrp.add(rearHallGlow, rearExitVestibule, rearCanopy);

  // BLOC 4 (ARRIÈRE-DROITE)
  const b4W = 27.4, b4D = 28.5;
  const b4X = 1.6 + b4W / 2;
  const b4Z = -3.5 - b4D / 2;
  const b4H = 11.4;

  const block4 = new THREE.Group();
  block4.position.set(b4X, 0, b4Z);
  buildingGroup.add(block4);

  const b4Main = box(b4W, b4H, b4D, 0xd8e0e8, { map: aluTex, metalness: 0.4, roughness: 0.45 });
  b4Main.position.set(0, b4H / 2, 0);
  block4.add(b4Main);

  const solarMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.65, roughness: 0.22 });
  [-9.2, -3.1, 3.1, 9.2].forEach((sx, idx) => {
    const shed = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.75, b4D - 3),
      new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, metalness: 0.3, roughness: 0.2, transparent: true, opacity: 0.8 })
    );
    shed.position.set(sx, b4H + 0.38, 0);
    block4.add(shed);

    for (let pz = -10; pz <= 10; pz += 4) {
      const pv = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.6), solarMat);
      pv.position.set(sx + 2.6 * (idx < 3 ? 1 : -1), b4H + 0.32, pz);
      pv.rotation.x = 0.25;
      pv.castShadow = true;
      block4.add(pv);
    }
  });

  // Mobilier extérieur
  const rackMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
  const bikeColors = [0x0284c7, 0xe11d48, 0x16a34a, 0xd97706, 0x334155, 0x7c3aed, 0x0ea5e9, 0x475569];

  const bikeParkGrp = new THREE.Group();
  bikeParkGrp.position.set(3.2, 0, 33.8);
  exteriorGroup.add(bikeParkGrp);

  for (let i = 0; i < 8; i++) {
    const rx = i * 1.1;
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), rackMat);
    post1.position.set(rx, 0.39, -0.35);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), rackMat);
    post2.position.set(rx, 0.39, 0.35);
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), rackMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(rx, 0.78, 0);
    bikeParkGrp.add(post1, post2, topBar);

    const bike = makeBicycle(bikeColors[i % bikeColors.length]);
    bike.position.set(rx + 0.16, 0, (i % 2 === 0 ? 0.08 : -0.06));
    bike.rotation.y = (i % 2 === 0 ? 0.05 : -0.06);
    bikeParkGrp.add(bike);
  }

  const rearBikeParkGrp = new THREE.Group();
  rearBikeParkGrp.position.set(-30.0, 0, -34.2);
  exteriorGroup.add(rearBikeParkGrp);

  for (let i = 0; i < 6; i++) {
    const rx = i * 1.1;
    const post1 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), rackMat);
    post1.position.set(rx, 0.39, -0.35);
    const post2 = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), rackMat);
    post2.position.set(rx, 0.39, 0.35);
    const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), rackMat);
    topBar.rotation.x = Math.PI / 2;
    topBar.position.set(rx, 0.78, 0);
    rearBikeParkGrp.add(post1, post2, topBar);

    if (i < 5) {
      const bike = makeBicycle(bikeColors[(i + 2) % bikeColors.length]);
      bike.position.set(rx + 0.16, 0, (i % 2 === 0 ? -0.06 : 0.08));
      bike.rotation.y = Math.PI + (i % 2 === 0 ? 0.05 : -0.05);
      rearBikeParkGrp.add(bike);
    }
  }

  const trailBike = makeBicycle(0x16a34a);
  trailBike.position.set(-27.2, 0, -43.5);
  trailBike.rotation.y = 2.6;
  exteriorGroup.add(trailBike);

  // Arrêt de bus Eiffel
  const busStopGrp = new THREE.Group();
  busStopGrp.position.set(34.4, 0, 27.5);
  exteriorGroup.add(busStopGrp);

  const shelterFrameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
  const shelterGlassMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe8f3, transparent: true, opacity: 0.42, roughness: 0.1 });

  [[-0.6, -1.65], [-0.6, 1.65], [0.55, -1.65], [0.55, 1.65]].forEach(p => {
    const post = box(0.08, 2.45, 0.08, 0x1e293b, { metalness: 0.6 });
    post.position.set(p[0], 1.225, p[1]);
    busStopGrp.add(post);
  });
  const shelterRoof = box(1.55, 0.12, 3.6, 0x1e293b, { metalness: 0.5 });
  shelterRoof.position.set(0.05, 2.48, 0);
  busStopGrp.add(shelterRoof);

  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.15, 3.25), shelterGlassMat);
  backGlass.position.set(-0.6, 1.22, 0);
  const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.15, 0.05), shelterGlassMat);
  sideGlass.position.set(-0.02, 1.22, 1.65);
  const posterBox = box(0.14, 1.85, 1.15, 0x1e293b, { map: busShelterPosterTexture(), roughness: 0.3 });
  posterBox.position.set(0.02, 1.15, -1.65);
  busStopGrp.add(backGlass, sideGlass, posterBox);

  const bench = box(0.42, 0.06, 2.4, 0xd97706, { roughness: 0.6 });
  bench.position.set(-0.32, 0.48, 0.25);
  [-0.7, 1.2].forEach(bz => {
    const bLeg = box(0.36, 0.48, 0.06, 0x334155);
    bLeg.position.set(-0.32, 0.24, bz);
    busStopGrp.add(bLeg);
  });
  busStopGrp.add(bench);

  const stopPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), shelterFrameMat);
  stopPole.position.set(0.95, 1.4, -2.1);
  const stopSign = box(0.08, 0.55, 0.42, 0x00a3e0, { roughness: 0.3 });
  stopSign.position.set(0.95, 2.55, -2.1);
  busStopGrp.add(stopPole, stopSign);

  // Bus 91.06
  const busGroup = new THREE.Group();
  busGroup.position.set(38.6, 0, 12);
  exteriorGroup.add(busGroup);

  const busBodyWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.15 });
  const busBlueLivery = new THREE.MeshStandardMaterial({ color: 0x00a3e0, roughness: 0.35, metalness: 0.2 });
  const busWinMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.6 });

  const busLower = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 11.6), busBlueLivery);
  busLower.position.set(0, 0.85, 0);
  busLower.castShadow = true;
  const busUpper = new THREE.Mesh(new THREE.BoxGeometry(2.48, 1.65, 11.55), busBodyWhite);
  busUpper.position.set(0, 2.15, 0);
  busUpper.castShadow = true;
  busGroup.add(busLower, busUpper);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(2.52, 1.05, 10.2), busWinMat);
  sideWindows.position.set(0, 2.12, -0.2);
  const frontWindshield = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 0.1), busWinMat);
  frontWindshield.position.set(0, 1.95, 5.76);
  const destDisplay = box(2.1, 0.32, 0.12, 0x0f172a, { map: busDisplayTexture(), roughness: 0.3 });
  destDisplay.position.set(0, 2.75, 5.76);
  busGroup.add(sideWindows, frontWindshield, destDisplay);

  [-2.6, 2.4].forEach(az => {
    const roofPod = box(1.6, 0.26, 2.2, 0xe2e8f0, { roughness: 0.5 });
    roofPod.position.set(0, 3.10, az);
    busGroup.add(roofPod);
  });

  [-0.9, 0.9].forEach(hx => {
    const headLight = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    headLight.position.set(hx, 0.72, 5.8);
    const tailLight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    tailLight.position.set(hx, 0.85, -5.8);
    busGroup.add(headLight, tailLight);
  });

  const busTireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
  const busHubMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.3 });
  [[-1.18, 3.5], [1.18, 3.5], [-1.18, -3.4], [1.18, -3.4]].forEach(wp => {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 16), busTireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wp[0], 0.48, wp[1]);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.34, 12), busHubMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wp[0], 0.48, wp[1]);
    busGroup.add(wheel, hub);
  });

  // Piétons extérieurs
  const pedestriansData = [
    { x: 13.0, z: 32.8, rot: 0.2,  shirt: 0x2f9be0, pants: 0x1e293b, pack: true },
    { x: 13.7, z: 33.2, rot: -0.6, shirt: 0xf0a63e, pants: 0x334155, pack: true },
    { x: 17.8, z: 32.5, rot: 3.0,  shirt: 0x22b378, pants: 0x1e293b, pack: true },
    { x: 6.2,  z: 35.1, rot: 3.1,  shirt: 0x8b5cf6, pants: 0x1e293b, pack: true },
    { x: 9.8,  z: 35.4, rot: 1.8,  shirt: 0xe11d48, pants: 0x334155, pack: false },
    { x: 33.8, z: 27.2, rot: 1.5,  shirt: 0x0284c7, pants: 0x1e293b, pack: true },
    { x: 33.9, z: 28.3, rot: 1.7,  shirt: 0xd97706, pants: 0x334155, pack: true },
    { x: 34.6, z: 26.5, rot: 1.3,  shirt: 0x475569, pants: 0x0f172a, pack: false },
    { x: 24.5, z: 39.5, rot: -1.4, shirt: 0x22b378, pants: 0x1e293b, pack: true },
    { x: 25.2, z: 40.3, rot: -1.6, shirt: 0xf8fafc, pants: 0x334155, pack: true },
    { x: 15.0, z: 41.2, rot: 1.5,  shirt: 0x8b5cf6, pants: 0x1e293b, pack: true },
    { x: 8.5,  z: 40.0, rot: -1.5, shirt: 0x0284c7, pants: 0x1e293b, pack: true },
    { x: 7.8,  z: 40.7, rot: -1.3, shirt: 0xf43f5e, pants: 0x334155, pack: false },
    { x: -1.5, z: 38.5, rot: 1.6,  shirt: 0xf0a63e, pants: 0x1e293b, pack: true },
    { x: -14.0,z: 36.2, rot: 0.1,  shirt: 0x2f9be0, pants: 0x334155, pack: true },
    { x: -13.2,z: 36.5, rot: -0.5, shirt: 0x22b378, pants: 0x1e293b, pack: true },
    { x: -20.3, z: -34.2, rot: 2.8,  shirt: 0x2f9be0, pants: 0x1e293b, pack: true },
    { x: -21.2, z: -34.6, rot: -2.4, shirt: 0xf0a63e, pants: 0x334155, pack: true },
    { x: -19.2, z: -36.5, rot: 0.3,  shirt: 0x22b378, pants: 0x1e293b, pack: true },
    { x: -25.4, z: -35.8, rot: 0.1,  shirt: 0x8b5cf6, pants: 0x1e293b, pack: true },
    { x: -28.8, z: -36.0, rot: -0.8, shirt: 0xe11d48, pants: 0x334155, pack: false },
    { x: -26.6, z: -43.2, rot: 2.5,  shirt: 0x16a34a, pants: 0x1e293b, pack: true },
    { x: -31.8, z: -31.5, rot: 3.1,  shirt: 0x0284c7, pants: 0x334155, pack: true },
    { x: -32.4, z: -30.6, rot: 2.9,  shirt: 0xf8fafc, pants: 0x1e293b, pack: true },
    { x: -34.2, z: -38.4, rot: 2.1,  shirt: 0xd97706, pants: 0x1e293b, pack: false },
    { x: -33.5, z: -39.1, rot: -1.1, shirt: 0x475569, pants: 0x0f172a, pack: true },
    { x: -29.8, z: -49.2, rot: 2.7,  shirt: 0x22b378, pants: 0x334155, pack: true },
    { x: -41.5, z: -41.2, rot: 1.9,  shirt: 0x8b5cf6, pants: 0x1e293b, pack: false }
  ];

  pedestriansData.forEach(p => {
    const person = makePedestrian(p.shirt, p.pants, p.pack);
    person.position.set(p.x, 0, p.z);
    person.rotation.y = p.rot;
    exteriorGroup.add(person);
  });

  // ===================================================================
  //  AMÉNAGEMENTS 2050
  //  Ce qui change autour du bâtiment entre aujourd'hui et 2050 :
  //  on roule moins, on plante davantage, on produit son électricité,
  //  on garde l'eau de pluie et on crée de l'ombre pour les canicules.
  // ===================================================================
  const futurGroup = new THREE.Group();
  exteriorGroup.add(futurGroup);
  const pvMat = new THREE.MeshStandardMaterial({ color: 0x1b2a46, metalness: 0.65, roughness: 0.22 });
  const pvFrameMat = new THREE.MeshStandardMaterial({ color: 0x8c96a3, metalness: 0.6, roughness: 0.35 });
  const greenRoofMat = new THREE.MeshStandardMaterial({ color: 0x6f9a52, roughness: 0.95 });
  const gravelMat = new THREE.MeshStandardMaterial({ color: 0xc9c3b6, roughness: 0.95 });

  // ---- 1. Grand parc à vélos sous pensiline solaire -------------------
  const velo = new THREE.Group();
  velo.position.set(-2.0, 0, 34.5);
  futurGroup.add(velo);
  const veloSol = new THREE.Mesh(new THREE.PlaneGeometry(26, 9), gravelMat);
  veloSol.rotation.x = -Math.PI / 2;
  veloSol.position.set(0, 0.03, 0);
  veloSol.receiveShadow = true;
  velo.add(veloSol);
  // charpente et panneaux de la pensiline
  for (let i = 0; i < 6; i++) {
    const px = -11 + i * 4.4;
    [-3.6, 3.6].forEach(pz => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.1, 10), pvFrameMat);
      post.position.set(px, 1.55, pz);
      post.castShadow = true;
      velo.add(post);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 7.6), pvFrameMat);
    beam.position.set(px, 3.12, 0);
    velo.add(beam);
  }
  const veloPoutre = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.18, 0.18), pvFrameMat);
  veloPoutre.position.set(0, 3.2, 0);
  velo.add(veloPoutre);
  for (let i = 0; i < 10; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 7.4), pvMat);
    panel.position.set(-10.4 + i * 2.35, 3.3, 0);
    panel.rotation.x = 0.1;
    panel.castShadow = true;
    velo.add(panel);
  }
  // rangées d'arceaux et vélos, dont des vélos cargo
  const rackMat2 = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
  const bikeCols2 = [0x0284c7, 0xe11d48, 0x16a34a, 0xd97706, 0x334155, 0x7c3aed, 0x0ea5e9, 0x475569, 0xf43f5e, 0x14b8a6];
  [-2.3, 2.3].forEach((rowZ, ri) => {
    for (let i = 0; i < 18; i++) {
      const rx = -10.6 + i * 1.25;
      [-0.34, 0.34].forEach(dz => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 8), rackMat2);
        post.position.set(rx, 0.39, rowZ + dz);
        velo.add(post);
      });
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), rackMat2);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(rx, 0.78, rowZ);
      velo.add(topBar);
      if ((i + ri) % 3 !== 2) {
        const bike = makeBicycle(bikeCols2[(i * 3 + ri) % bikeCols2.length]);
        bike.position.set(rx + 0.16, 0, rowZ + (i % 2 ? 0.07 : -0.05));
        bike.rotation.y = (ri ? 0 : Math.PI) + (i % 2 ? 0.05 : -0.05);
        velo.add(bike);
      }
    }
  });
  // bornes de recharge pour vélos et triporteurs
  for (let i = 0; i < 4; i++) {
    const bx = -9.0 + i * 6.0;
    const borne = box(0.26, 1.15, 0.22, 0x1e293b, { metalness: 0.5 });
    borne.position.set(bx, 0.58, 0);
    const bLed = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshBasicMaterial({ color: 0x22d38a, toneMapped: false }));
    bLed.position.set(bx, 0.98, 0.12);
    velo.add(borne, bLed);
  }
  // deux triporteurs de livraison du campus
  [[-6.4, 0], [5.6, 0]].forEach((q, i) => {
    const cargo = new THREE.Group();
    cargo.position.set(q[0], 0, q[1]);
    cargo.rotation.y = i ? 1.6 : -1.5;
    const caisse = box(0.75, 0.52, 0.62, i ? 0x16a34a : 0x0284c7, { roughness: 0.6 });
    caisse.position.set(-0.45, 0.52, 0);
    cargo.add(caisse);
    const velo2 = makeBicycle(i ? 0x14532d : 0x075985);
    cargo.add(velo2);
    velo.add(cargo);
  });
  const panneauTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 144;
    const g = c.getContext('2d');
    g.fillStyle = '#0f3d2e'; g.fillRect(0, 0, 512, 144);
    g.strokeStyle = '#a7f3d0'; g.lineWidth = 5; g.strokeRect(7, 7, 498, 130);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 38px "Space Grotesk", sans-serif';
    g.fillText('PARC À VÉLOS', 256, 48);
    g.font = '600 24px "IBM Plex Mono", monospace';
    g.fillStyle = '#a7f3d0';
    g.fillText('720 places · abri solaire', 256, 92);
    g.fillStyle = '#fde68a';
    g.font = '600 20px "IBM Plex Mono", monospace';
    g.fillText('recharge vélos et triporteurs', 256, 120);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  })();
  const veloPanneau = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.96), new THREE.MeshBasicMaterial({ map: panneauTex, toneMapped: false }));
  veloPanneau.position.set(-11.4, 2.2, 3.9);
  veloPanneau.rotation.y = 0.2;
  velo.add(veloPanneau);

  // ---- 2. Toitures végétalisées et terrasses cultivées ----------------
  // (les quatre blocs reçoivent un tapis de végétation et des bacs)
  [
    { x: b1X, z: b1Z, w: b1W, d: b1D },
    { x: b2X, z: b2Z, w: b2W, d: b2D },
    { x: b3X, z: b3Z, w: b3W, d: b3D },
    { x: b4X, z: b4Z, w: b4W, d: b4D }
  ].forEach((b, bi) => {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(b.w - 3, 0.22, b.d - 3), greenRoofMat);
    roof.position.set(b.x, 12.95, b.z);
    roof.receiveShadow = true;
    futurGroup.add(roof);
    // bandes de cultures en bacs
    for (let i = 0; i < 5; i++) {
      const bac = box(b.w - 6, 0.3, 1.0, 0x8a6a4a, { roughness: 0.9 });
      bac.position.set(b.x, 13.2, b.z - (b.d - 8) / 2 + i * ((b.d - 8) / 4));
      futurGroup.add(bac);
      const culture = box(b.w - 6.4, 0.22, 0.8, [0x4d7c2f, 0x6b9b37, 0x3f6b2a][(i + bi) % 3], { roughness: 0.95 });
      culture.position.set(b.x, 13.42, bac.position.z);
      futurGroup.add(culture);
    }
    // panneaux solaires en toiture, côté sud
    for (let i = 0; i < 4; i++) {
      const pan = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.07, 2.2), pvMat);
      pan.position.set(b.x - 7.5 + i * 5.2, 13.6, b.z + (b.d - 3) / 2 - 2.4);
      pan.rotation.x = -0.42;
      pan.castShadow = true;
      futurGroup.add(pan);
      const sup = box(4.8, 0.5, 0.08, 0x8c96a3, { metalness: 0.6 });
      sup.position.set(pan.position.x, 13.3, pan.position.z + 0.5);
      futurGroup.add(sup);
    }
  });

  // ---- 3. Potager du campus et petite serre ---------------------------
  const potager = new THREE.Group();
  potager.position.set(-40, 0, 60);
  futurGroup.add(potager);
  const potSol = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshStandardMaterial({ color: 0x7d8f5c, roughness: 0.95 }));
  potSol.rotation.x = -Math.PI / 2;
  potSol.position.y = 0.025;
  potager.add(potSol);
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const bx = -7 + c * 5.4, bz = -6 + r * 4.0;
      const bord = box(4.4, 0.42, 2.4, 0x8a6a4a, { roughness: 0.92 });
      bord.position.set(bx, 0.21, bz);
      bord.castShadow = true;
      const terre = box(4.1, 0.1, 2.1, 0x5b4636, { roughness: 1 });
      terre.position.set(bx, 0.45, bz);
      potager.add(bord, terre);
      for (let k = 0; k < 7; k++) {
        const plant = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 6), new THREE.MeshStandardMaterial({ color: [0x4d7c2f, 0x6b9b37, 0x7aa83f][(k + r) % 3], roughness: 0.95 }));
        plant.position.set(bx - 1.7 + k * 0.58, 0.62, bz + (k % 2 ? 0.45 : -0.45));
        plant.scale.y = 1.3;
        potager.add(plant);
      }
    }
  }
  // serre
  const serre = new THREE.Group();
  serre.position.set(7.6, 0, 0);
  const serreGlass = new THREE.MeshPhysicalMaterial({ color: 0xd8f0e4, transparent: true, opacity: 0.4, roughness: 0.1, metalness: 0.05 });
  const serreCorps = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.8, 9.0), serreGlass);
  serreCorps.position.y = 1.4;
  serre.add(serreCorps);
  const serreToit = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 9.0, 12, 1, false, 0, Math.PI), serreGlass);
  serreToit.rotation.z = Math.PI / 2;
  serreToit.rotation.y = Math.PI / 2;
  serreToit.position.y = 2.8;
  serre.add(serreToit);
  for (let i = 0; i < 5; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.045, 6, 18, Math.PI), pvFrameMat);
    arc.rotation.y = Math.PI / 2;
    arc.position.set(0, 2.8, -4.3 + i * 2.15);
    serre.add(arc);
  }
  potager.add(serre);

  // ---- 4. Noue et bassin de rétention d'eau de pluie ------------------
  const bassin = new THREE.Group();
  bassin.position.set(-44, 0, 42);
  futurGroup.add(bassin);
  const berge = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.3, 0.5, 26), new THREE.MeshStandardMaterial({ color: 0x8a9a6a, roughness: 0.95 }));
  berge.position.y = 0.1;
  bassin.add(berge);
  const eau = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 4.9, 0.3, 26), new THREE.MeshStandardMaterial({ color: 0x4f93b8, transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.2 }));
  eau.position.y = 0.26;
  bassin.add(eau);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2;
    const rr = 4.2 + (i % 5) * 0.22;
    const roseau = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.3 + (i % 4) * 0.25, 5), new THREE.MeshStandardMaterial({ color: [0x6b8f3a, 0x82a84a, 0x55752e][i % 3], roughness: 0.95 }));
    roseau.position.set(Math.cos(a) * rr, 0.75, Math.sin(a) * rr);
    bassin.add(roseau);
  }
  const passerelle = box(1.6, 0.12, 10, 0xb08968, { roughness: 0.8 });
  passerelle.position.set(0, 0.7, 0);
  bassin.add(passerelle);
  [-3.6, 0, 3.6].forEach(pz => {
    [-0.68, 0.68].forEach(px => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 8), new THREE.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.5 }));
      pil.position.set(px, 1.2, pz);
      bassin.add(pil);
      const rail = box(0.05, 0.05, 9, 0x8a6a4a, { roughness: 0.8 });
      rail.position.set(px, 1.65, 0);
      bassin.add(rail);
    });
  });

  // ---- 5. Îlots de fraîcheur : pergolas, bancs et brumisation ---------
  [[-6, 46], [12, 44], [-26, 42]].forEach((q, i) => {
    const perg = new THREE.Group();
    perg.position.set(q[0], 0, q[1]);
    perg.rotation.y = i * 0.4;
    [[-2.4, -1.4], [2.4, -1.4], [-2.4, 1.4], [2.4, 1.4]].forEach(pp => {
      const post = box(0.16, 2.9, 0.16, 0x9a7b55, { roughness: 0.85 });
      post.position.set(pp[0], 1.45, pp[1]);
      post.castShadow = true;
      perg.add(post);
    });
    for (let k = 0; k < 7; k++) {
      const lam = box(5.2, 0.1, 0.16, 0x9a7b55, { roughness: 0.85 });
      lam.position.set(0, 2.92, -1.4 + k * 0.47);
      perg.add(lam);
      const vigne = box(5.0, 0.16, 0.3, 0x4f7c33, { roughness: 0.95 });
      vigne.position.set(0, 3.02, -1.4 + k * 0.47);
      perg.add(vigne);
    }
    const banc = box(3.4, 0.09, 0.5, 0xb45309, { roughness: 0.7 });
    banc.position.set(0, 0.46, 0);
    perg.add(banc);
    [-1.4, 1.4].forEach(lx => {
      const pied = box(0.1, 0.46, 0.46, 0x1e293b, { metalness: 0.5 });
      pied.position.set(lx, 0.23, 0);
      perg.add(pied);
    });
    futurGroup.add(perg);
  });

  // ---- 6. Beaucoup plus d'arbres : le campus s'est reboisé ------------
  [
    [-44, 36, 1.3, 1], [-39, 30, 1.2, 0], [-33, 33, 1.35, 2], [-34, 37, 1.15, 1],
    [-22, 36.5, 1.25, 0], [-13, 43, 1.1, 2], [14, 36, 1.2, 1], [21, 37.2, 1.3, 0],
    [27, 40, 1.15, 2], [-18, -35.5, 1.25, 1], [27, 35, 1.2, 0], [24, 44, 1.3, 1],
    [18, 48, 1.15, 2], [6, 51, 1.25, 0], [-6, 52, 1.3, 1], [-18, 50, 1.2, 2],
    [-30, 49, 1.35, 0], [-50, 26, 1.2, 0],
    [-46, 14, 1.3, 1], [-44, 2, 1.25, 2], [-46, -10, 1.3, 0], [-42, 24, 1.15, 1],
    [36, 36, 1.2, 0], [40, 44, 1.3, 1], [30, 48, 1.15, 2],
    [34, -36, 1.3, 0], [38, -44, 1.25, 1], [28, -42, 1.2, 2], [22, -48, 1.35, 0],
    [14, -50, 1.2, 1], [6, -46, 1.3, 2], [-2, -52, 1.25, 0], [10, -38, 1.15, 1],
    [20, -38, 1.2, 2], [-1, -36.5, 1.1, 0], [-6, -38, 1.2, 1]
  ].forEach(p => makeTree(p[0], p[1], p[2], p[3]));

  // ---- 7. Navette autonome électrique du plateau ----------------------
  const navette = new THREE.Group();
  navette.position.set(35.6, 0, 10);
  futurGroup.add(navette);
  const navCorps = box(2.5, 2.1, 5.2, 0xf1f5f9, { roughness: 0.4, metalness: 0.2 });
  navCorps.position.y = 1.35;
  navCorps.castShadow = true;
  const navToit = box(2.45, 0.18, 5.0, 0x22b378, { roughness: 0.5 });
  navToit.position.y = 2.46;
  const navVitre = new THREE.MeshPhysicalMaterial({ color: 0xbfdfef, transparent: true, opacity: 0.55, roughness: 0.1 });
  [[0, 2.62], [0, -2.62]].forEach(q => {
    const v = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 0.05), navVitre);
    v.position.set(q[0], 1.6, q[1]);
    navette.add(v);
  });
  [[-1.28, 0], [1.28, 0]].forEach(q => {
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 4.2), navVitre);
    v.position.set(q[0], 1.6, q[1]);
    navette.add(v);
  });
  [[-1.0, 1.7], [1.0, 1.7], [-1.0, -1.7], [1.0, -1.7]].forEach(q => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14), new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }));
    w.rotation.z = Math.PI / 2;
    w.position.set(q[0], 0.36, q[1]);
    navette.add(w);
  });
  const navLidar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 10), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6 }));
  navLidar.position.set(0, 2.66, 1.6);
  const navBande = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.3), new THREE.MeshBasicMaterial({ map: busDisplayTexture(), toneMapped: false }));
  navBande.position.set(0, 2.1, 2.66);
  navette.add(navCorps, navToit, navLidar, navBande);

  // ---- 8. Totem d'information « Eiffel 2050 » -------------------------
  const totem = new THREE.Group();
  totem.position.set(8.5, 0, 42.5);
  futurGroup.add(totem);
  const totemCorps = box(0.3, 3.0, 1.5, 0x1e293b, { metalness: 0.5 });
  totemCorps.position.y = 1.5;
  totem.add(totemCorps);
  const totemTex = eiffelTotemTexture();
  [0.17, -0.17].forEach((dx, i) => {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.7), new THREE.MeshBasicMaterial({ map: totemTex, toneMapped: false }));
    face.position.set(dx, 1.55, 0);
    face.rotation.y = i ? -Math.PI / 2 : Math.PI / 2;
    totem.add(face);
  });

  // ---- 9. Ombrières rétractables sur les façades ----------------------
  //  Été et canicule : les lames sortent et font de l'ombre sur les vitrages.
  //  Hiver : elles se replient contre la façade pour laisser entrer le soleil.
  const ombrieres = [];
  const ombriereGroup = new THREE.Group();
  futurGroup.add(ombriereGroup);
  const lameMat = new THREE.MeshStandardMaterial({ color: 0xdfe4ea, metalness: 0.45, roughness: 0.4, side: THREE.DoubleSide });
  const brasMat = new THREE.MeshStandardMaterial({ color: 0x8c96a3, metalness: 0.65, roughness: 0.35 });

  // axis : 'x' (façade orientée ±z) ou 'z' (façade orientée ±x) ; sens = +1 / -1
  function rangeeOmbrieres(axis, sens, fixe, debut, fin, y) {
    const largeur = 2.5, profondeur = 2.1, pas = 2.75;
    const n = Math.max(2, Math.floor((fin - debut) / pas));
    const vrai = (fin - debut) / n;
    // rail horizontal le long de la façade
    const rail = new THREE.Mesh(
      axis === 'x' ? new THREE.BoxGeometry(fin - debut, 0.14, 0.14) : new THREE.BoxGeometry(0.14, 0.14, fin - debut),
      brasMat
    );
    if (axis === 'x') rail.position.set((debut + fin) / 2, y + 0.18, fixe + sens * 0.12);
    else rail.position.set(fixe + sens * 0.12, y + 0.18, (debut + fin) / 2);
    ombriereGroup.add(rail);
    // caisson : ce qui reste visible quand les lames sont rentrées
    const caisson = new THREE.Mesh(
      axis === 'x' ? new THREE.BoxGeometry(fin - debut, 0.3, 0.34) : new THREE.BoxGeometry(0.34, 0.3, fin - debut),
      brasMat
    );
    if (axis === 'x') caisson.position.set((debut + fin) / 2, y + 0.02, fixe + sens * 0.17);
    else caisson.position.set(fixe + sens * 0.17, y + 0.02, (debut + fin) / 2);
    ombriereGroup.add(caisson);

    for (let i = 0; i < n; i++) {
      const c = debut + vrai * (i + 0.5);
      const piv = new THREE.Group();
      if (axis === 'x') piv.position.set(c, y, fixe);
      else piv.position.set(fixe, y, c);
      const lame = new THREE.Mesh(
        axis === 'x' ? new THREE.BoxGeometry(largeur, 0.07, profondeur) : new THREE.BoxGeometry(profondeur, 0.07, largeur),
        lameMat
      );
      // la lame part du pivot et s'avance vers l'extérieur
      if (axis === 'x') lame.position.set(0, 0, sens * profondeur / 2);
      else lame.position.set(sens * profondeur / 2, 0, 0);
      lame.castShadow = true;
      piv.add(lame);
      // deux petits bras de support
      [-largeur / 2 + 0.2, largeur / 2 - 0.2].forEach(d => {
        const bras = new THREE.Mesh(
          axis === 'x' ? new THREE.BoxGeometry(0.06, 0.06, profondeur * 0.92) : new THREE.BoxGeometry(profondeur * 0.92, 0.06, 0.06),
          brasMat
        );
        if (axis === 'x') bras.position.set(d, -0.07, sens * profondeur / 2);
        else bras.position.set(sens * profondeur / 2, -0.07, d);
        piv.add(bras);
      });
      ombriereGroup.add(piv);
      ombrieres.push({ piv, axis, sens });
    }
  }

  // façades extérieures des quatre blocs, à deux hauteurs
  [5.9, 9.8].forEach(y => {
    // bloc 1 (avant-droite) : façade sud (+z) et façade est (+x)
    rangeeOmbrieres('x', +1, b1Z + b1D / 2, b1X - b1W / 2 + 1.5, b1X + b1W / 2 - 1.5, y);
    rangeeOmbrieres('z', +1, b1X + b1W / 2, b1Z - b1D / 2 + 1.5, b1Z + b1D / 2 - 1.5, y);
    // bloc 2 (avant-gauche) : façade sud (+z) et façade ouest (-x)
    rangeeOmbrieres('x', +1, b2Z + b2D / 2, b2X - b2W / 2 + 1.5, b2X + b2W / 2 - 1.5, y);
    rangeeOmbrieres('z', -1, b2X - b2W / 2, b2Z - b2D / 2 + 1.5, b2Z + b2D / 2 - 1.5, y);
    // bloc 3 (arrière-gauche) : façade nord (-z) et façade ouest (-x)
    rangeeOmbrieres('x', -1, b3Z - b3D / 2, b3X - b3W / 2 + 1.5, b3X + b3W / 2 - 1.5, y);
    rangeeOmbrieres('z', -1, b3X - b3W / 2, b3Z - b3D / 2 + 1.5, b3Z + b3D / 2 - 1.5, y);
    // bloc 4 (arrière-droite) : façade nord (-z) et façade est (+x)
    rangeeOmbrieres('x', -1, b4Z - b4D / 2, b4X - b4W / 2 + 1.5, b4X + b4W / 2 - 1.5, y);
    rangeeOmbrieres('z', +1, b4X + b4W / 2, b4Z - b4D / 2 + 1.5, b4Z + b4D / 2 - 1.5, y);
  });

  // ---- commande des ombrières (visible seulement en vue générale) -----
  const ombState = { mode: 'auto', k: 1, t: 0 };
  const ombPanel = document.createElement('div');
  ombPanel.style.cssText = 'position:fixed;left:18px;bottom:58px;z-index:30;display:none;gap:6px;align-items:center;' +
    'font-family:"IBM Plex Mono",monospace;font-size:12px;background:rgba(255,255,255,.94);border:1px solid #cfe0ee;' +
    'border-radius:999px;padding:6px 10px;box-shadow:0 2px 8px rgba(0,0,0,.08);color:#51697d';
  const ombLab = document.createElement('span');
  ombLab.textContent = 'Ombrières de façade :';
  ombLab.style.marginRight = '4px';
  ombPanel.appendChild(ombLab);
  const ombBtns = {};
  [['auto', 'Auto'], ['ete', 'Été (déployées)'], ['hiver', 'Hiver (repliées)']].forEach(b => {
    const el = document.createElement('button');
    el.textContent = b[1];
    el.style.cssText = 'font:inherit;border:1px solid #cfe0ee;border-radius:999px;padding:4px 10px;cursor:pointer;background:#fff;color:#51697d';
    el.addEventListener('click', () => { ombState.mode = b[0]; ombRefresh(); });
    ombPanel.appendChild(el);
    ombBtns[b[0]] = el;
  });
  function ombRefresh() {
    Object.keys(ombBtns).forEach(k => {
      const on = ombState.mode === k;
      ombBtns[k].style.background = on ? (k === 'ete' ? '#b45309' : k === 'hiver' ? '#0369a1' : '#0f172a') : '#fff';
      ombBtns[k].style.color = on ? '#fff' : '#51697d';
    });
  }
  ombRefresh();
  document.body.appendChild(ombPanel);

  function updateOmbrieres(isInside) {
    ombPanel.style.display = isInside ? 'none' : 'flex';
    if (isInside) return;
    ombState.t += 0.016;
    let cible;
    if (ombState.mode === 'auto') cible = (ombState.t % 24) < 13 ? 1 : 0;
    else cible = ombState.mode === 'ete' ? 1 : 0;
    ombState.k += (cible - ombState.k) * 0.035;
    const k = ombState.k;
    ombrieres.forEach((o, i) => {
      // petit décalage pour que les lames ne sortent pas toutes en même temps
      const kk = Math.max(0.04, Math.min(1, k * 1.3 - (i % 7) * 0.04));
      // la lame sort du caisson : son bord intérieur reste contre la façade
      if (o.axis === 'x') o.piv.scale.z = kk;
      else o.piv.scale.x = kk;
      o.piv.visible = kk > 0.06;
    });
  }

  // Animation du bus 91.06
  let busStopWait = 0;
  let busHasStopped = false;

  let navDir = 1;
  function updateExterior(isInside) {
    updateOmbrieres(isInside);
    if (isInside) return;
    // navette autonome : va-et-vient lent le long du trottoir est
    navette.position.z += 0.08 * navDir;
    if (navette.position.z > 24) { navDir = -1; navette.rotation.y = Math.PI; }
    if (navette.position.z < -22) { navDir = 1; navette.rotation.y = 0; }
    if (busStopWait > 0) {
      busStopWait--;
    } else {
      const distToStop = Math.abs(busGroup.position.z - 27.5);
      if (!busHasStopped && distToStop < 0.25) {
        busGroup.position.z = 27.5;
        busHasStopped = true;
        busStopWait = 150;
      } else {
        const speed = (!busHasStopped && distToStop < 14) ? Math.max(0.05, distToStop * 0.015) : 0.22;
        busGroup.position.z += speed;
        if (busGroup.position.z > 115) {
          busGroup.position.z = -115;
          busHasStopped = false;
        }
      }
    }
  }

  return { exteriorGroup, updateExterior };
}