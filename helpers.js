export const pickables = [];
export const labelsToToggle = [];

export function registerPickable(mesh, itemId) {
  mesh.userData.itemId = itemId;
  pickables.push(mesh);
}

export function registerGroupPickable(group, itemId) {
  group.traverse(child => {
    if (child.isMesh) registerPickable(child, itemId);
  });
}

export function isObjectVisible(obj) {
  let curr = obj;
  while (curr) {
    if (!curr.visible) return false;
    curr = curr.parent;
  }
  return true;
}

export function box(w, h, d, color, opts = {}) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.6,
    metalness: opts.metalness ?? 0.1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    map: opts.map ?? null
  });
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function facadeLetteringTexture(title, bg = '#3f434a', fg = '#f8fafc', fontSize = 46) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = fg;
  ctx.font = `700 ${fontSize}px "Space Grotesk", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);
  return new THREE.CanvasTexture(c);
}

export function posterBoardTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 160);
  const colors = ['#ef4444', '#3b82f6', '#f59e0b', '#10b981', '#8b5cf6', '#ec4899', '#0ea5e9', '#1e293b'];
  let idx = 0;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = colors[idx++ % colors.length];
      ctx.fillRect(14 + col * 58, 16 + row * 68, 48, 56);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(20 + col * 58, 24 + row * 68, 36, 8);
    }
  }
  return new THREE.CanvasTexture(c);
}

export function aluminumCladdingTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, '#dfe6ed');
  grad.addColorStop(0.5, '#f1f5f9');
  grad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = 'rgba(71, 85, 105, 0.24)';
    ctx.fillRect(x, 0, 1.5, 256);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(x + 1.5, 0, 1, 256);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  return tex;
}

export function windowBandTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 128);
  for (let x = 0; x < 512; x += 16) {
    ctx.fillStyle = (x % 32 === 0) ? '#3b4859' : '#2d3748';
    ctx.fillRect(x + 2, 4, 12, 120);
    ctx.fillStyle = 'rgba(203, 213, 225, 0.15)';
    ctx.fillRect(x + 3, 6, 4, 116);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(x, 0, 2, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 1);
  return tex;
}

export function darkLouverCladdingTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) {
    ctx.fillStyle = 'rgba(15, 17, 21, 0.55)';
    ctx.fillRect(0, y, 256, 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fillRect(0, y + 2, 256, 1);
  }
  ctx.fillStyle = '#475569';
  [[24, 36], [136, 36], [64, 108], [176, 108], [24, 180], [136, 180]].forEach(w => {
    ctx.fillRect(w[0], w[1], 56, 22);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(w[0] + 2, w[1] + 2, 52, 4);
    ctx.fillStyle = '#475569';
  });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

export function eiffelTotemTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3f3f46';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 44px "IBM Plex Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Gustave EIFFEL', 256, 66);
  return new THREE.CanvasTexture(c);
}

export function busDisplayTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#f59e0b';
  ctx.font = '700 34px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('91.06 · GARE MASSY-PALAISEAU', 256, 50);
  return new THREE.CanvasTexture(c);
}

export function busShelterPosterTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 384);
  ctx.fillStyle = '#00a3e0';
  ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 24px "Space Grotesk", sans-serif';
  ctx.fillText('Arrêt EIFFEL', 20, 36);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(20, 76, 80, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 18px "IBM Plex Mono", monospace';
  ctx.fillText('91.06', 32, 98);
  ctx.fillStyle = '#cbd5e1';
  for (let y = 130; y < 340; y += 26) {
    ctx.fillRect(20, y, 216, 14);
  }
  return new THREE.CanvasTexture(c);
}

export function concreteWallTexture(labelText = 'CENTRE DE LANGUES') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a8aba8';
  ctx.fillRect(0, 0, 1024, 512);

  for (let x = 0; x < 1024; x += 128) {
    ctx.fillStyle = (x / 128) % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(x, 0, 128, 512);
    ctx.fillStyle = 'rgba(60, 64, 62, 0.35)';
    ctx.fillRect(x, 0, 2, 512);
    for (let y = 64; y < 512; y += 128) {
      ctx.fillStyle = 'rgba(45, 48, 46, 0.45)';
      ctx.beginPath(); ctx.arc(x + 28, y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 100, y, 4.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  for (let y = 0; y < 512; y += 256) {
    ctx.fillStyle = 'rgba(60, 64, 62, 0.32)';
    ctx.fillRect(0, y, 1024, 2);
  }

  ctx.fillStyle = '#2e3230';
  ctx.font = '700 36px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(labelText, 512, 275);

  return new THREE.CanvasTexture(c);
}

export function cafeteriaMenuTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#22b378';
  ctx.fillRect(24, 24, 210, 26);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 16px "IBM Plex Mono", monospace';
  ctx.fillText('CAFÉTÉRIA · BAS-CARBONE', 32, 42);

  for (let col = 0; col < 2; col++) {
    for (let row = 0; row < 5; row++) {
      ctx.fillStyle = row === 0 ? '#f0a63e' : '#94a3b8';
      ctx.fillRect(24 + col * 240, 68 + row * 32, 160, 12);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(194 + col * 240, 68 + row * 32, 38, 12);
    }
  }
  return new THREE.CanvasTexture(c);
}

export function makeLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.roundRect ? ctx.roundRect(16, 24, 480, 80, 18) : ctx.fillRect(16, 24, 480, 80);
  ctx.fill();
  ctx.font = '600 34px "IBM Plex Sans", sans-serif';
  ctx.fillStyle = '#1c2b3a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 3);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(2.8, 0.7, 1);
  sprite.visible = false;
  labelsToToggle.push(sprite);
  return sprite;
}

export function addLabelAbove(group, text, y) {
  const label = makeLabel(text);
  label.position.set(0, y, 0);
  group.add(label);
}

export function contactShadow(parent, x, z, rx, rz) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, 'rgba(20,20,30,0.32)');
  grad.addColorStop(1, 'rgba(20,20,30,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(rx * 2, rz * 2), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, 0.015, z);
  parent.add(mesh);
}

export function woodTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#d8b98a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 60; i++) {
    ctx.strokeStyle = `rgba(150,110,60,${0.06 + Math.random() * 0.08})`;
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    const y = Math.random() * 512;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(160, y + (Math.random() * 20 - 10), 340, y + (Math.random() * 20 - 10), 512, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  return tex;
}

export function screenTexture(kind) {
  const c = document.createElement('canvas');
  c.width = 480; c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f1a2b';
  ctx.fillRect(0, 0, 480, 320);
  if (kind === 'chat') {
    ctx.fillStyle = '#2f9be0'; ctx.fillRect(24, 24, 260, 44);
    ctx.fillStyle = '#8b5cf6'; ctx.fillRect(190, 90, 266, 44);
    ctx.fillStyle = '#2f9be0'; ctx.fillRect(24, 156, 300, 44);
  } else if (kind === 'dashboard') {
    const bars = [
      [40, 0.7, '#f0a63e'], [110, 0.4, '#2f9be0'], [180, 0.85, '#22b378'],
      [250, 0.55, '#f0a63e'], [320, 0.3, '#2f9be0'], [390, 0.65, '#22b378']
    ];
    bars.forEach(b => {
      const h = b[1] * 260;
      ctx.fillStyle = b[2];
      ctx.fillRect(b[0], 300 - h, 44, h);
    });
  }
  return new THREE.CanvasTexture(c);
}

export function chair(x, z, color, facing = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = facing;
  const seat = box(0.38, 0.05, 0.38, color, { roughness: 0.7 });
  seat.position.y = 0.45;
  g.add(seat);
  const back = box(0.38, 0.44, 0.05, color, { roughness: 0.7 });
  back.position.set(0, 0.68, -0.17);
  g.add(back);
  [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(l => {
    const leg = box(0.035, 0.45, 0.035, color, { roughness: 0.7 });
    leg.position.set(l[0], 0.225, l[1]);
    g.add(leg);
  });
  return g;
}

export function makePedestrian(shirtColor, pantsColor = 0x1e293b, hasBackpack = true) {
  const grp = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });

  const legL = box(0.14, 0.82, 0.15, pantsColor, { roughness: 0.8 });
  legL.position.set(-0.09, 0.41, 0);
  const legR = box(0.14, 0.82, 0.15, pantsColor, { roughness: 0.8 });
  legR.position.set(0.09, 0.41, 0);

  const torso = box(0.36, 0.56, 0.2, shirtColor, { roughness: 0.7 });
  torso.position.set(0, 1.10, 0);
  const armL = box(0.1, 0.50, 0.11, shirtColor, { roughness: 0.7 });
  armL.position.set(-0.24, 1.08, 0);
  const armR = box(0.1, 0.50, 0.11, shirtColor, { roughness: 0.7 });
  armR.position.set(0.24, 1.08, 0);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), skinMat);
  head.position.set(0, 1.54, 0);
  head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairMat);
  hair.position.set(0, 1.56, -0.01);

  grp.add(legL, legR, torso, armL, armR, head, hair);

  if (hasBackpack) {
    const pack = box(0.26, 0.38, 0.14, 0x334155, { roughness: 0.75 });
    pack.position.set(0, 1.14, -0.16);
    grp.add(pack);
  }
  return grp;
}

export function makeBicycle(frameColor = 0x0284c7) {
  const grp = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 });
  const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, metalness: 0.4, roughness: 0.35 });

  [-0.52, 0.52].forEach(wz => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 8, 22), tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.35, wz);
    tire.castShadow = true;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.014, 6, 20), rimMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(0, 0.35, wz);
    grp.add(tire, rim);
  });

  const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), frameMat);
  topTube.rotation.x = Math.PI / 2;
  topTube.position.set(0, 0.72, 0.02);

  const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.64, 8), frameMat);
  downTube.rotation.x = 0.82;
  downTube.position.set(0, 0.54, 0.12);

  const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.56, 8), frameMat);
  seatTube.rotation.x = -0.25;
  seatTube.position.set(0, 0.62, -0.18);

  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 8), frameMat);
  fork.rotation.x = -0.28;
  fork.position.set(0, 0.64, 0.38);

  const saddle = box(0.13, 0.05, 0.24, 0x18181b, { roughness: 0.6 });
  saddle.position.set(0, 0.90, -0.25);
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.52, 8), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.94, 0.30);

  grp.add(topTube, downTube, seatTube, fork, saddle, handlebar);
  return grp;
}