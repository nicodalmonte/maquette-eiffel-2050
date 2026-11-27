import { pickables, labelsToToggle, isObjectVisible } from './helpers.js';
import { buildExterior } from './exterior.js';
import { labRoom } from './room-lab.js';
import { diagonaleRoom } from './room-diagonale.js';
import { sousSolRoom } from './room-sous-sol.js';
import { dataCenterRoom } from './room-datacenter.js';
import { rechercheRoom } from './room-recherche.js';
import { livingLabRoom } from './room-livinglab.js';

// Liste de toutes les salles du projet
const rooms = [labRoom, diagonaleRoom, sousSolRoom, rechercheRoom, dataCenterRoom, livingLabRoom];

// Fusion automatique des fiches descriptives de chaque salle
const content = {};
rooms.forEach(r => Object.assign(content, r.content));

// ============ INTERFACE DOM ============
const stage = document.getElementById('stage');
const topbarKicker = document.getElementById('topbar-kicker');
const topbarTitle = document.getElementById('topbar-title');
const backCampusBtn = document.getElementById('back-campus-btn');
const resetCamBtn = document.getElementById('reset-cam-btn');
const detailPanel = document.getElementById('detail-panel');
const instructionsText = document.getElementById('instructions-text');

// La barre supérieure peut grandir (titre long, écran étroit, polices chargées
// en différé). On mesure sa hauteur réelle et on la publie en variable CSS :
// le panneau de description se place toujours en dessous, jamais caché par elle.
const topbarEl = document.querySelector('.topbar');
function syncTopbarHeight() {
  document.documentElement.style.setProperty('--topbar-h', topbarEl.offsetHeight + 'px');
}
syncTopbarHeight();
window.addEventListener('resize', syncTopbarHeight);
window.addEventListener('load', syncTopbarHeight);
if (window.ResizeObserver) new ResizeObserver(syncTopbarHeight).observe(topbarEl);

// ============ SCÈNE, CAMÉRA & LUMIÈRES ============
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;
stage.insertBefore(renderer.domElement, stage.firstChild);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdbe5ec);
scene.fog = new THREE.Fog(0xdbe5ec, 110, 320);

const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 800);
const campusCamPos = new THREE.Vector3(48, 38, 74);
const campusLookAt = new THREE.Vector3(2, 4, 6);
camera.position.copy(campusCamPos);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.target.copy(campusLookAt);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI * 0.492;

scene.add(new THREE.AmbientLight(0xffffff, 0.68));
const sun = new THREE.DirectionalLight(0xfffcf2, 0.95);
sun.position.set(60, 85, 50);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -80; sun.shadow.camera.right = 80;
sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -80;
scene.add(sun);

// ============ CONSTRUCTION EXTÉRIEUR & SALLES ============
const { exteriorGroup, updateExterior } = buildExterior(scene);

const hotspotGeo = new THREE.SphereGeometry(1.15, 20, 20);
const hotspotMat = new THREE.MeshBasicMaterial({ color: 0x0284c7, depthTest: false });
const hotspots = [];
// Noms courts affichés au-dessus des cercles bleus (vue globale)
const HOTSPOT_NAMES = {
  lab: 'Laboratoire IA',
  diag: 'La Diagonale',
  sous_sol: 'Abri de résilience',
  recherche: 'Labo interdisciplinaire',
  datacenter: 'Centre de données (-2)',
  livinglab: 'Salle de cours'
};
const tagPos = new THREE.Vector3();
function updateHotspotTags() {
  hotspots.forEach(h => {
    const tag = h.userData.tag;
    if (isInside || !h.visible) { tag.style.display = 'none'; return; }
    tagPos.copy(h.position);
    tagPos.y += 1.15 * h.scale.y + 0.4;
    tagPos.project(camera);
    if (tagPos.z > 1) { tag.style.display = 'none'; return; }
    tag.style.display = 'block';
    tag.style.left = ((tagPos.x + 1) / 2 * window.innerWidth) + 'px';
    tag.style.top = ((1 - tagPos.y) / 2 * window.innerHeight) + 'px';
  });
}

rooms.forEach(room => {
  const masterGroup = new THREE.Group();
  masterGroup.position.set(room.position.x, room.position.y, room.position.z);
  masterGroup.visible = false;
  scene.add(masterGroup);

  room.build(masterGroup);
  room._group = masterGroup;

  const hs = new THREE.Mesh(hotspotGeo, hotspotMat.clone());
  hs.position.set(room.hotspotPos.x, room.hotspotPos.y, room.hotspotPos.z);
  hs.userData = { room };
  scene.add(hs);
  hotspots.push(hs);

  // Étiquette HTML avec le nom de la salle, affichée au-dessus du cercle bleu
  const tag = document.createElement('div');
  tag.textContent = HOTSPOT_NAMES[room.id] || room.title;
  tag.style.cssText = 'position:fixed;left:0;top:0;z-index:20;pointer-events:none;display:none;' +
    'transform:translate(-50%,-100%);white-space:nowrap;font:600 12px "IBM Plex Mono",monospace;' +
    'background:rgba(255,255,255,.95);color:#0f172a;border:1px solid #0284c7;border-radius:999px;' +
    'padding:4px 10px;box-shadow:0 2px 8px rgba(0,0,0,.15)';
  document.body.appendChild(tag);
  hs.userData.tag = tag;
});

// ============ NAVIGATION & ANIMATION CAMÉRA ============
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
let isInside = false;
let currentRoom = null;
let animating = false;
let animStart = 0;
const animDuration = 1050;
const fromPos = new THREE.Vector3(), toPos = new THREE.Vector3();
const fromTarget = new THREE.Vector3(), toTarget = new THREE.Vector3();

function animateTo(pos, target, onDone) {
  fromPos.copy(camera.position); toPos.copy(pos);
  fromTarget.copy(controls.target); toTarget.copy(target);
  animStart = performance.now(); animating = true; controls.enabled = false;
  animateStep(onDone);
}

function animateStep(onDone) {
  const now = performance.now();
  let p = Math.min((now - animStart) / animDuration, 1);
  p = p < 0.5 ? 2 * p * p : -1 + (4 - 2 * p) * p;
  camera.position.lerpVectors(fromPos, toPos, p);
  controls.target.lerpVectors(fromTarget, toTarget, p);
  if (p < 1) requestAnimationFrame(() => animateStep(onDone));
  else { animating = false; controls.enabled = true; if (onDone) onDone(); }
}

function enterRoom(room) {
  isInside = true;
  currentRoom = room;
  hotspots.forEach(h => h.visible = false);
  labelsToToggle.forEach(label => label.visible = true);

  exteriorGroup.visible = false;
  rooms.forEach(r => { r._group.visible = (r === room); });

  topbarKicker.textContent = room.kicker;
  topbarTitle.textContent = room.title;
  syncTopbarHeight();
  backCampusBtn.classList.remove('cache');
  detailPanel.style.display = 'flex';
  detailPanel.innerHTML = INVITE;
  instructionsText.textContent = "Glissez pour tourner · molette pour zoomer · cliquez un élément pour sa fiche, ailleurs pour la refermer";

  animateTo(
    new THREE.Vector3(room.camPos.x, room.camPos.y, room.camPos.z),
    new THREE.Vector3(room.lookAt.x, room.lookAt.y, room.lookAt.z)
  );
}

function leaveRoom() {
  isInside = false;
  currentRoom = null;
  hotspots.forEach(h => h.visible = true);
  labelsToToggle.forEach(label => label.visible = false);

  exteriorGroup.visible = true;
  rooms.forEach(r => { r._group.visible = false; });

  topbarKicker.textContent = "CentraleSupélec · Campus Paris-Saclay";
  topbarTitle.textContent = "Bâtiment Gustave Eiffel — Vue générale";
  syncTopbarHeight();
  backCampusBtn.classList.add('cache');
  detailPanel.style.display = 'none';
  instructionsText.textContent = "Cliquez sur un point bleu pour entrer dans un espace · Glissez pour orbiter";
  setSelected(null);
  animateTo(campusCamPos, campusLookAt);
}

backCampusBtn.addEventListener('click', leaveRoom);
resetCamBtn.addEventListener('click', () => {
  if (!isInside || !currentRoom) animateTo(campusCamPos, campusLookAt);
  else animateTo(
    new THREE.Vector3(currentRoom.camPos.x, currentRoom.camPos.y, currentRoom.camPos.z),
    new THREE.Vector3(currentRoom.lookAt.x, currentRoom.lookAt.y, currentRoom.lookAt.z)
  );
});

// ============ INTERACTIONS & INSPECTION ============
let selectedMesh = null;
let downPos = null;

function setSelected(mesh) {
  if (selectedMesh && selectedMesh.material && selectedMesh.material.emissiveIntensity !== undefined) {
    selectedMesh.material.emissiveIntensity = selectedMesh.userData.baseEmissive ?? selectedMesh.material.emissiveIntensity;
  }
  selectedMesh = mesh;
  if (mesh && mesh.material && mesh.material.emissiveIntensity !== undefined) {
    if (mesh.userData.baseEmissive === undefined) mesh.userData.baseEmissive = mesh.material.emissiveIntensity;
    mesh.material.emissiveIntensity = Math.min(1.2, (mesh.userData.baseEmissive || 0.3) + 0.4);
  }
}

const INVITE = '<div class="detail-body"><p class="placeholder">Cliquez sur un élément de la pièce pour inspecter sa configuration.</p></div>';

// Referme la fiche : on revient à l'invite et l'élément cesse d'être surligné.
function clearDetail() {
  setSelected(null);
  detailPanel.innerHTML = INVITE;
}

function showDetail(id) {
  const d = content[id];
  if (!d) return;
  detailPanel.innerHTML = `<button class="detail-close" type="button" aria-label="Fermer la fiche" title="Fermer">&times;</button>` +
    `<div class="detail-body"><div class="tag" style="color:${d.accent}">${d.tag}</div><h3>${d.title}</h3><p class="desc">${d.desc}</p>` +
    `<ul style="--accent:${d.accent}">${d.items.map(i => `<li style="--accent:${d.accent}">${i}</li>`).join('')}</ul></div>`;
}

// La croix de fermeture est recréée à chaque fiche : on écoute le panneau.
detailPanel.addEventListener('click', (e) => {
  if (e.target.closest('.detail-close')) clearDetail();
});

// Échap referme la fiche ouverte (sans quitter la salle).
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && isInside && selectedMesh) clearDetail();
});

renderer.domElement.addEventListener('pointerdown', (e) => { downPos = { x: e.clientX, y: e.clientY }; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downPos) return;
  const dx = e.clientX - downPos.x, dy = e.clientY - downPos.y;
  if (Math.sqrt(dx * dx + dy * dy) > 6) { downPos = null; return; }
  downPos = null;

  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);

  if (!isInside) {
    const hits = raycaster.intersectObjects(hotspots);
    if (hits.length > 0) enterRoom(hits[0].object.userData.room);
    return;
  }

  const hits = raycaster.intersectObjects(pickables, false).filter(h => isObjectVisible(h.object));
  if (hits.length === 0) { clearDetail(); return; }   // clic dans le vide : on referme

  const mesh = hits[0].object;
  const id = mesh.userData.itemId;
  // Deuxième clic sur le même élément : on referme aussi.
  if (selectedMesh && selectedMesh.userData.itemId === id) { clearDetail(); return; }
  setSelected(mesh);
  showDetail(id);
});

renderer.domElement.addEventListener('mousemove', (e) => {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  if (!isInside) {
    renderer.domElement.style.cursor = raycaster.intersectObjects(hotspots).length > 0 ? 'pointer' : 'grab';
  } else {
    const visibleHits = raycaster.intersectObjects(pickables, false).filter(h => isObjectVisible(h.object));
    renderer.domElement.style.cursor = visibleHits.length > 0 ? 'pointer' : 'grab';
  }
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ============ BOUCLE DE RENDU ============
let t = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.04;

  if (!isInside) {
    hotspots.forEach(h => h.scale.setScalar(1 + Math.sin(t) * 0.14));
  }

  updateExterior(isInside);
  rooms.forEach(r => r.update(t));

  controls.update();
  updateHotspotTags();
  renderer.render(scene, camera);
}
animate();