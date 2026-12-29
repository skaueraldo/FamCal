import * as THREE from "three";
import { buildWorld, LM, UVU, groundHeight, bridgeHeight, resolveCircle, pushOut, minimapBase, colliders, ceilings, blockCenter, roadCenter, N, WORLD, HALF, tickSignals, roadRoute } from "./world.js";
import { makeHuman, makeRobed, randomCivilian, Car, Ped, Traffic, Brawler, Guard, Trail, chaseInput, CAR_COLORS, lerpAngle, wrapAngle, separateCars, separateFromCar, nearCarBody, wearCap as putCap } from "./actors.js";
import { ITEMS, CAST, buildEnding } from "./story.js";
import { createCinema, restoreFov } from "./cinema.js";
import { sit, makeKirk } from "./sets.js";
import * as audio from "./audio.js";
import * as ui from "./ui.js";
import { h } from "./ui.js";

const SKINS = [
  { id: "light", color: 0xe6c0a0 },
  { id: "tan", color: 0xc9966e },
  { id: "brown", color: 0x8d5f3e },
  { id: "black", color: 0x2a1810 },
];
const HAIR_COLORS = [
  { id: "black", color: 0x14110e },
  { id: "brown", color: 0x4a3420 },
  { id: "blond", color: 0xc4a15a },
  { id: "red", color: 0x8a3a22 },
  { id: "gray", color: 0x9a948c },
];
const BUILDS = ["slim", "average", "broad"];
const HAIR_STYLES = ["short", "parted", "long", "bald"];
const LOOK = { skin: "light", build: "average", hair: "short", hairColor: "brown" };
let menuTab = "missions";
const blackSkin = () => LOOK.skin === "black";

const canvas = document.getElementById("game");
const capture = new URLSearchParams(location.search).has("capture");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: capture });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = !capture;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 1800);
window.addEventListener("resize", () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

buildWorld(scene);
{
  const spot = scene.userData.gopClerkSpot;
  if (spot) {
    const clerk = makeHuman({ coat: 0x1c3a6e, pants: 0x24262c, skin: 0xe6c0a0, hat: true, cap: true, hatColor: 0xc41e3a, hair: 0x4a3420, shirt: 0xf4f1ea, tieColor: 0x9c1c1c });
    clerk.root.position.set(spot.x, 0, spot.z);
    clerk.root.rotation.y = Math.PI;
    scene.add(clerk.root);
    scene.userData.gopClerk = clerk;
  }
}
{
  const coats = [0xc23b6e, 0x3a6ec2, 0xe0c14a, 0x6a3ec2, 0xf4f1ea, 0x1c8a6e, 0xd06030, 0x20242c];
  scene.userData.clubDancers = (scene.userData.clubDance || []).map((spot, i) => {
    const person = makeHuman({
      coat: coats[i % coats.length],
      pants: i % 2 ? 0x1a1c22 : 0x2a2430,
      skin: [0xc89f7d, 0x8d5a3c, 0xe6c0a0, 0x6a442c][i % 4],
      hat: false,
      skirt: i % 3 === 0,
      hair: 0x2a1f16,
    });
    person.root.position.set(spot.x, spot.y, spot.z);
    person.root.userData.baseY = spot.y;
    person.root.userData.face = i * 0.7;
    scene.add(person.root);
    return person;
  });
  const door = scene.userData.bouncerSpot;
  if (door) {
    const bouncer = makeHuman({ coat: 0x141418, pants: 0x101014, skin: 0x8d5a3c, hat: false, hair: 0x111111, build: "broad" });
    bouncer.root.position.set(door.x, door.y, door.z);
    bouncer.root.rotation.y = Math.PI;
    scene.add(bouncer.root);
  }
  const clerkSpot = scene.userData.gunClerkSpot;
  if (clerkSpot) {
    const clerk = makeHuman({ coat: 0x3c2e22, pants: 0x242018, skin: 0xc89f7d, hat: false, hair: 0x4a3420, outfit: "jacket" });
    clerk.root.position.set(clerkSpot.x, clerkSpot.y, clerkSpot.z);
    clerk.root.rotation.y = Math.PI;
    scene.add(clerk.root);
  }
}
buildCampus();
ui.init(document.getElementById("ui"));
ui.setCash(0);
const mapBase = minimapBase();
const mm = ui.minimapCtx();

const rand = (() => {
  let s = 77;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
})();

// ---------- state ----------
class State {
  constructor() {
    this.cover = 60;
    this.flags = new Set();
    this.items = [];
    this.exposed = false;
  }
  add(d) {
    if (d < 0 && blackSkin()) d = Math.min(-1, Math.round(d * 1.7));
    const before = this.cover;
    this.cover = Math.max(0, Math.min(100, this.cover + d));
    const diff = this.cover - before;
    if (diff) {
      ui.toast(`Cover ${diff > 0 ? "+" : ""}${diff}`, diff > 0 ? "up" : "down");
      audio.sfx(diff > 0 ? "up" : "down");
    }
    ui.setCover(this.cover);
    audio.setIntensity(this.cover <= 25 ? 1 : 0);
    if (this.cover <= 0) this.exposed = true;
  }
  give(id) {
    if (this.items.includes(id)) return;
    this.items.push(id);
    this.flags.add(`${id}Item`);
    ui.toast(`Noted: ${ITEMS[id].name}`, "item");
    audio.sfx("item");
    ui.setEvidence(this.items.length);
  }
  set(f) { this.flags.add(f); }
  has(f) { return this.flags.has(f); }
  reset() {
    this.cover = 60;
    this.flags = new Set();
    this.items = [];
    this.exposed = false;
    ui.setCover(this.cover);
    ui.setEvidence(0);
  }
}
let S = new State();
ui.setCover(S.cover);

// ---------- player ----------
const player = {
  model: makeHuman({ coat: 0x4f4334, pants: 0x2c2a26, hat: false, hair: 0x4a3420, hairStyle: "short", skin: 0xe6c0a0, outfit: "jacket" }),
  pos: new THREE.Vector3(LM.spawn.x, 0, LM.spawn.z),
  heading: Math.PI,
  jump: 0,
  vy: 0,
  car: null,
  health: 100,
  punchCool: 0,
};
scene.add(player.model.root);
player.model.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
let combo = 0, comboT = 0, missionKills = 0;
const PUNCH_STYLES = ["jab", "cross", "hook"];
const WEAPONS = [
  { name: "Fists", dmg: [18, 26, 38], reach: 2.15, kick: 30 },
  { name: "Bat", dmg: [28, 40, 54], reach: 2.65, kick: 36 },
  { name: "Knife", dmg: [24, 36, 50], reach: 1.85, kick: 22 },
  { name: "Flag pole", dmg: [22, 34, 46], reach: 2.75, kick: 28 },
  { name: "Pistol", dmg: [48, 48, 48], reach: 26, kick: 8, gun: "pistol", price: 160, spread: 0.45 },
  { name: "Shotgun", dmg: [78, 78, 78], reach: 9, kick: 10, gun: "shotgun", price: 280, spread: 1.35 },
];
const COVER = 80;
let cash = 0;
let clubPaid = false;
const owned = new Set([0, 1, 2, 3]);
let weapon = 0;
let wheelOpen = false;
const gunMesh = new THREE.Group();
{
  const steel = new THREE.MeshLambertMaterial({ color: 0x1a1c20 });
  const gripM = new THREE.MeshLambertMaterial({ color: 0x6a4328 });
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.36), steel);
  barrel.position.set(0, 0, 0.14);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.05), gripM);
  grip.position.set(0, -0.08, -0.02);
  gunMesh.add(barrel, grip);
  gunMesh.position.set(0.32, 1.05, 0.32);
  gunMesh.visible = false;
  player.model.root.add(gunMesh);
}
const shots = [];
function weaponChoice(i) {
  const w = WEAPONS[i];
  if (owned.has(i)) return { name: w.name, locked: false };
  return { name: `${w.name}  $${w.price}`, locked: true };
}
function addCash(n) {
  cash = Math.max(0, cash + n);
  ui.setCash(cash);
}
function equipWeapon(i) {
  const n = Number(i);
  if (!Number.isFinite(n)) return;
  const idx = Math.max(0, Math.min(WEAPONS.length - 1, Math.round(n)));
  const w = WEAPONS[idx];
  if (w.price && !owned.has(idx)) {
    ui.toast(`The ${w.name.toLowerCase()} is $${w.price} at the gun shop.`);
    return;
  }
  weapon = idx;
  ui.weaponLabel(w.name);
  gunMesh.visible = !!w.gun;
  gunMesh.scale.set(1, 1, w.gun === "shotgun" ? 1.55 : 1);
  ui.weaponWheel(null);
  wheelOpen = false;
}
function showWheel() {
  wheelOpen = true;
  if (document.pointerLockElement) document.exitPointerLock();
  ui.weaponWheel(WEAPONS.map((_, i) => weaponChoice(i)), weapon, equipWeapon);
}
function noteKill() {
  missionKills++;
  ui.killFlash(missionKills);
}
function runOver(actor, car) {
  if (!actor || actor.state === "dead" || actor.hitCd > 0) return;
  const sp = Math.abs(car.speed);
  if (sp < 4) return;
  if (!nearCarBody(actor.pos.x, actor.pos.z, 0.45, car)) return;
  const s = Math.sign(car.speed) || 1;
  const res = actor.hurt(Math.round(sp * 4.2), Math.sin(car.heading) * s, Math.cos(car.heading) * s);
  actor.hitCd = 0.85;
  if (res === "dead") noteKill();
  if (sp > 8) { audio.sfx("crash"); camShake = Math.min(0.4, sp / 55); }
}
function playerLook() {
  const skin = SKINS.find((s) => s.id === LOOK.skin) || SKINS[0];
  const hair = HAIR_COLORS.find((s) => s.id === LOOK.hairColor) || HAIR_COLORS[1];
  LOOK.skin = skin.id;
  LOOK.hairColor = hair.id;
  return {
    coat: 0x4f4334, pants: 0x2c2a26, hat: false, outfit: "jacket", hatColor: 0x3a2e22,
    skin: skin.color, hair: hair.color, build: LOOK.build, hairStyle: LOOK.hair,
  };
}
let wearRobe = false;
function dressPlayer() {
  const prev = player.model;
  const pos = prev.root.position.clone();
  const rot = prev.root.rotation.y;
  const vis = prev.root.visible;
  scene.remove(prev.root);
  prev.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  player.model = makeHuman({ ...playerLook(), robe: wearRobe });
  player.model.root.position.copy(pos);
  player.model.root.rotation.y = rot;
  player.model.root.visible = vis;
  player.model.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(player.model.root);
}
function setRobe(on) {
  if (wearRobe === on) return;
  wearRobe = on;
  dressPlayer();
}
function setCap(on) {
  const head = player.model.head;
  if (!head) return;
  const cap = head.getObjectByName("cap");
  if (on) putCap(player.model);
  else if (cap) head.remove(cap);
}

const portraitCanvas = document.createElement("canvas");
portraitCanvas.width = 320;
portraitCanvas.height = 480;
const portraitScene = new THREE.Scene();
portraitScene.background = new THREE.Color(0x14161c);
const portraitCam = new THREE.PerspectiveCamera(36, 320 / 480, 0.05, 24);
portraitCam.position.set(0.55, 1.08, 4.2);
portraitCam.lookAt(0, 1.02, 0);
portraitScene.add(new THREE.AmbientLight(0xfff6ea, 1.55));
const portraitKey = new THREE.DirectionalLight(0xfff1dc, 2.4);
portraitKey.position.set(1.6, 3.2, 2.4);
portraitScene.add(portraitKey);
const portraitFill = new THREE.DirectionalLight(0x9eb4c8, 0.55);
portraitFill.position.set(-2, 1.4, -1);
portraitScene.add(portraitFill);
let portraitRenderer = null;
let portraitModel = null;
function mountPortrait() {
  const slot = document.getElementById("portrait-slot");
  if (!slot) return;
  slot.replaceChildren(portraitCanvas);
  if (!portraitRenderer) {
    portraitRenderer = new THREE.WebGLRenderer({ canvas: portraitCanvas, antialias: true });
    portraitRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    portraitRenderer.setSize(320, 480, false);
    portraitRenderer.outputColorSpace = THREE.SRGBColorSpace;
    portraitRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    portraitRenderer.toneMappingExposure = 1.2;
  }
  if (portraitModel) {
    portraitScene.remove(portraitModel.root);
    portraitModel.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
  }
  portraitModel = makeHuman(playerLook());
  portraitScene.add(portraitModel.root);
  renderPortrait(0);
}
function renderPortrait(dt) {
  if (!portraitRenderer || !portraitModel || menuTab !== "look") return;
  if (!portraitCanvas.isConnected) return;
  portraitModel.root.rotation.y = 0.28 + Math.sin(gameTime * 0.55) * 0.7;
  portraitModel.animate(dt, 0.35);
  portraitRenderer.render(portraitScene, portraitCam);
}
dressPlayer();

// ---------- vehicles & npcs ----------
const cars = [];
const traffic = [];
const peds = [];
const myCar = new Car(scene, 0x2c3a2a, LM.spawnCar.x, LM.spawnCar.z, -Math.PI / 2, "sedan");
cars.push(myCar);
const cityType = () => { const n = rand(); return n < 0.58 ? "sedan" : n < 0.78 ? "pickup" : n < 0.92 ? "van" : "sedan"; };
const SUPER_COLORS = [0xc8102e, 0xf4f4f4, 0xe2b00a, 0x14171c, 0x1d4e89, 0xc5ccd4];
for (let k = 0; k < 192; k++) {
  const i = k % N, j = Math.floor(k / N) % N;
  const fast = k % 5 === 0;
  const car = new Car(scene, fast ? SUPER_COLORS[k % SUPER_COLORS.length] : CAR_COLORS[k % CAR_COLORS.length], 0, 0, 0, fast ? "supercar" : cityType());
  cars.push(car);
  traffic.push(new Traffic(car, i, j, rand));
}
for (let k = 0; k < 32; k++) {
  const b = blockCenter(Math.floor(rand() * N), Math.floor(rand() * N));
  const side = rand() < 0.5 ? 1 : -1;
  const color = CAR_COLORS[(k + 3) % CAR_COLORS.length];
  if (rand() < 0.5) {
    const heading = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    cars.push(new Car(scene, color, b.x + (rand() - 0.5) * 36, b.z + side * 36.1, heading, cityType()));
  } else {
    const heading = side > 0 ? 0 : Math.PI;
    cars.push(new Car(scene, color, b.x + side * 36.1, b.z + (rand() - 0.5) * 36, heading, cityType()));
  }
}
const superSpots = [
  [HALF - 30, -HALF + 18, Math.PI / 2, 0xc8102e],
  [-HALF + 24, HALF - 40, 0, 0xf4f4f4],
  [roadCenter(2) + 6.6, roadCenter(4) + 18, Math.PI, 0xe2b00a],
  [roadCenter(6) - 6.6, roadCenter(3) - 16, 0, 0x14171c],
  [roadCenter(5) + 6.6, roadCenter(7) - 14, Math.PI, 0x1d4e89],
  [roadCenter(1) - 6.6, roadCenter(2) + 20, 0, 0xc5ccd4],
];
for (const [x, z, heading, color] of superSpots) cars.push(new Car(scene, color, x, z, heading, "supercar"));
cars.push(new Car(scene, 0x3e6a34, 16, HALF + 90, 0, "tractor"));
cars.push(new Car(scene, 0xc4a24a, HALF + 140, 8, Math.PI / 2, "tractor"));
for (let k = 0; k < 448; k++) peds.push(new Ped(scene, k % N, Math.floor(k / N) % N, rand));
const fleeing = [];

// portal
const portal = new THREE.Group();
const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.25, 12, 48), new THREE.MeshBasicMaterial({ color: 0xe2b65c }));
const disc = new THREE.Mesh(new THREE.CircleGeometry(3, 40), new THREE.MeshBasicMaterial({ color: 0x7fb8c9, transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
portal.add(ring, disc);
portal.position.set(LM.portal.x, 3.6, LM.portal.z);
scene.add(portal);

// ---------- fire ----------
function makeFire(x, z, withCross = true) {
  const g = new THREE.Group();
  if (withCross) {
    const wood = new THREE.MeshLambertMaterial({ color: 0x2a1408 });
    const v = new THREE.Mesh(new THREE.BoxGeometry(0.5, 8, 0.5), wood);
    v.position.y = 4;
    const hz = new THREE.Mesh(new THREE.BoxGeometry(4, 0.5, 0.5), wood);
    hz.position.y = 6;
    g.add(v, hz);
  }
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a, transparent: true, opacity: 0.9 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const spots = withCross ? [[0, 8.4], [-1.9, 6.4], [1.9, 6.4], [0, 6.4], [0, 4]] : [[0, 0.6]];
  g.userData.flames = [];
  for (const [fx, fy] of spots) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 8), flameMat);
    f.position.set(fx, fy, 0.3);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.8, 8), coreMat);
    c.position.set(fx, fy - 0.2, 0.35);
    g.add(f, c);
    g.userData.flames.push(f, c);
  }
  const light = new THREE.PointLight(0xff7a2a, 120, 60, 1.6);
  light.position.set(0, 6, 2);
  g.add(light);
  g.userData.light = light;
  g.position.set(x, 0, z);
  scene.add(g);
  fires.push(g);
  return g;
}
const fires = [];
function removeFire(g) {
  scene.remove(g);
  fires.splice(fires.indexOf(g), 1);
}

// ---------- input ----------
const keys = new Set();
let camYaw = Math.PI, camPitch = 0.28, lastMouse = 0;
let paused = true;
let started = false;
let ended = false;
const pressed = new Set();
let mapOpen = false;
let mapZoom = 1;

window.addEventListener("keydown", (e) => {
  if (e.code === "Tab" || e.code === "Space") e.preventDefault();
  if (cinema.active && (e.code === "Space" || e.code === "Enter") && !e.repeat) cinema.skip();
  if (e.code === "KeyY") toggleSound();
  if (e.code === "KeyM" && !e.repeat) toggleMap();
  if (mapOpen && (e.code === "Minus" || e.code === "NumpadSubtract" || e.code === "Equal" || e.code === "NumpadAdd")) {
    const zoomIn = e.code === "Equal" || e.code === "NumpadAdd";
    mapZoom = Math.max(0.35, Math.min(9, mapZoom * (zoomIn ? 1.18 : 1 / 1.18)));
    e.preventDefault();
  }
  if (!keys.has(e.code)) pressed.add(e.code);
  keys.add(e.code);
  if (!cinema.active && !paused && e.code === "KeyQ" && !e.repeat) {
    if (wheelOpen) { ui.weaponWheel(null); wheelOpen = false; }
    else showWheel();
  }
  if (!cinema.active && !paused) {
    const byCode = {
      Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Digit5: 4, Digit6: 5,
      Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3, Numpad5: 4, Numpad6: 5,
    };
    const pick = e.code in byCode ? byCode[e.code] : "123456".indexOf(e.key);
    if (pick >= 0) equipWeapon(pick);
  }
  audio.unlock();
});
window.addEventListener("pointerdown", () => audio.unlock());
window.addEventListener("keyup", (e) => {
  keys.delete(e.code);
});
window.addEventListener("wheel", (e) => {
  if (!mapOpen) return;
  e.preventDefault();
  mapZoom = Math.max(0.35, Math.min(9, mapZoom * (e.deltaY > 0 ? 0.88 : 1.14)));
}, { passive: false });
window.addEventListener("blur", () => keys.clear());
document.addEventListener("mousemove", (e) => {
  if (document.pointerLockElement === canvas || (e.buttons & 2)) {
    camYaw -= e.movementX * 0.0032;
    camPitch = Math.max(-0.25, Math.min(1.1, camPitch + e.movementY * 0.0028));
    lastMouse = performance.now();
  }
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
window.addEventListener("pointerup", () => cinema.mouseUp());
canvas.addEventListener("mousedown", (e) => {
  if (cinema.active) return cinema.skip();
  if (paused) return;
  if (document.pointerLockElement !== canvas) lockPointer();
  else if (e.button === 0) pressed.add("Punch");
  else if (e.button === 2) pressed.add("Kick");
});
function lockPointer() {
  try { canvas.requestPointerLock()?.catch?.(() => {}); } catch {}
}
document.addEventListener("pointerlockchange", () => {
  if (document.pointerLockElement !== canvas && started && !paused && !ended && !cinema.active && !wheelOpen) pause();
});

let pauseMenu = false;
function toggleSound() {
  audio.unlock();
  const m = audio.toggleMute();
  ui.toast(m ? "Sound off" : "Sound on");
  if (pauseMenu) pause();
}
function soundControl() {
  const on = !audio.isMuted();
  return h("button", { class: "sound-toggle " + (on ? "on" : "off"), onclick: toggleSound },
    h("span", { class: "led" }),
    h("span", {}, on ? "Sound on" : "Sound off"),
    h("span", { class: "key" }, "Y"));
}

// ---------- cutscenes ----------
let endingNow = false;
const cinema = createCinema({
  scene, camera, ui, audio, keys, player,
  get S() { return S; },
  wearRobe: () => {
    S.set("hasRobe");
    setRobe(true);
  },
  wearCap: () => putCap(player.model),
  setRobe,
  onThen: (id) => setStage(id),
  onExposed: () => finish(true),
  markEnding: () => { endingNow = true; },
  onFinish: () => {
    if (S.has("stormThrown") || S.has("stormSpared") || S.has("stormLeft") || S.has("stormLost")) finishStorm();
    else if (S.has("kirkSaved") || S.has("kirkLost")) finishKirk(S.has("kirkSaved"));
    else if (S.has("voteWon") || S.has("voteLost")) finishVote(S.has("voteWon"));
    else finish(false);
  },
  onEnd: () => {
    restoreFov(camera);
    player.model.root.visible = !player.car;
    camYaw = player.car ? player.car.heading : player.heading;
    camPitch = 0.28;
    if (!ended && !endingNow) {
      paused = false;
      lockPointer();
    }
  },
});
ui.onChoiceHold((i) => cinema.mouseDown(i));

function openDialogue(id) {
  paused = true;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock();
  ui.prompt(null);
  ui.progress(null);
  ui.speed(null);
  audio.engine(null);
  if (player.car) player.car.speed = 0;
  cinema.play(id);
}

// ---------- markers ----------
const markerGeo = new THREE.CylinderGeometry(1, 1, 40, 24, 1, true);
function makeMarker(pos, radius, color = 0xe2b65c) {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(markerGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  beam.scale.set(radius * 0.5, 1, radius * 0.5);
  beam.position.y = 20;
  const ringM = new THREE.Mesh(new THREE.RingGeometry(radius * 0.85, radius, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }));
  ringM.position.y = 0.3;
  g.add(beam, ringM);
  g.position.set(pos.x, 0, pos.z);
  scene.add(g);
  return g;
}

// ---------- stages ----------
let stage = null;
const KLAN_IDS = new Set(["recruit", "mountain", "meeting", "ledger", "warn", "police", "ride", "fight", "escape", "leaks"]);
let klanWanted = false;
let klanHunters = [];
let klanLookouts = [];
let klanReinforce = 0;
function clearKlanHunt() {
  klanHunters.forEach((f) => scene.remove(f.model.root));
  klanHunters = [];
  klanLookouts = [];
  klanWanted = false;
  klanReinforce = 0;
  ui.setWanted(0);
}
function klanBody() {
  return player.car ? player.car.pos : player.pos;
}
function spawnKlansman(x, z) {
  const spot = new THREE.Vector3(x, 0, z);
  resolveCircle(spot, 0.45);
  const foe = new Brawler(scene, spot.x, spot.z, Math.random() < 0.22 ? 0x8a1f18 : 0xe9e4d8, klanHunters.length % 5, { gun: true, hp: 90 });
  klanHunters.push(foe);
}
function startKlanHunt() {
  if (klanWanted) return;
  klanWanted = true;
  ui.bark("Klansman", "He's black!");
  ui.setWanted(5);
  ui.toast("Wanted. You cannot continue this mission.");
  ui.setObjective(["They saw your face.", "Your wanted level is too high. You cannot continue this mission.", "They will chase you and shoot."]);
  const here = klanBody();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const dist = 14 + (i % 4) * 3.2;
    spawnKlansman(here.x + Math.sin(a) * dist, here.z + Math.cos(a) * dist);
  }
}
function lookoutSees(pos, heading) {
  const here = klanBody();
  const dx = here.x - pos.x, dz = here.z - pos.z;
  const d = Math.hypot(dx, dz);
  if (d > 22) return false;
  if (d < 16) return true;
  if (Math.abs(wrapAngle(Math.atan2(dx, dz) - heading)) > 1.05) return false;
  return !shotBlocked(pos.x, pos.z, here.x, here.z);
}
function hunterShoot(foe) {
  if (foe.cool > 0 || foe.down) return;
  const here = klanBody();
  const dx = here.x - foe.pos.x, dz = here.z - foe.pos.z;
  const d = Math.hypot(dx, dz);
  if (d > 26 || d < 2.2) return;
  if (shotBlocked(foe.pos.x, foe.pos.z, here.x, here.z)) return;
  foe.cool = 0.85 + Math.random() * 0.4;
  foe.model.punchT = 0.12;
  audio.sfx("shot");
  const origin = foe.pos.clone().setY(foe.pos.y + 1.2);
  const end = new THREE.Vector3(here.x, here.y + 1.1, here.z);
  const geo = new THREE.BufferGeometry().setFromPoints([origin, end]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe7a0 }));
  line.userData.life = 0.07;
  scene.add(line);
  shots.push(line);
  player.health = Math.max(0, player.health - 12);
  ui.setHealth(player.health);
  camShake = 0.2;
}
function updateKlanHunt(dt) {
  if (!stage || !KLAN_IDS.has(stage.id) || !blackSkin() || S.has("hasRobe") || wearRobe || !S.has("noRobe")) return;
  if (!klanWanted) {
    for (const m of klanLookouts) {
      if (lookoutSees(m.root.position, m.root.rotation.y)) {
        startKlanHunt();
        break;
      }
    }
  }
  if (!klanWanted) return;
  const here = klanBody();
  for (const foe of klanHunters) {
    if (foe.down) continue;
    foe.update(dt, here, () => {});
    hunterShoot(foe);
  }
  for (let a = 0; a < klanHunters.length; a++) {
    const A = klanHunters[a];
    if (A.down) continue;
    for (let b = a + 1; b < klanHunters.length; b++) {
      const B = klanHunters[b];
      if (B.down) continue;
      const dx = B.pos.x - A.pos.x, dz = B.pos.z - A.pos.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist < 1.2) {
        const push = (1.2 - dist) / 2;
        A.pos.x -= (dx / dist) * push;
        A.pos.z -= (dz / dist) * push;
        B.pos.x += (dx / dist) * push;
        B.pos.z += (dz / dist) * push;
      }
    }
  }
  klanReinforce -= dt;
  const alive = klanHunters.filter((f) => !f.down);
  const near = alive.filter((f) => Math.hypot(f.pos.x - here.x, f.pos.z - here.z) < 48).length;
  if (klanReinforce <= 0 && near < 8 && alive.length < 18) {
    klanReinforce = 2.6;
    const ang = Math.random() * Math.PI * 2;
    const dist = 18 + Math.random() * 8;
    spawnKlansman(here.x + Math.sin(ang) * dist, here.z + Math.cos(ang) * dist);
    spawnKlansman(here.x - Math.sin(ang) * (dist + 3), here.z - Math.cos(ang) * dist);
  }
  if (player.health <= 0) {
    player.health = 40;
    ui.setHealth(40);
    ui.toast("They keep shooting. You are still wanted.");
  }
}
function setStage(id) {
  if (!(klanWanted && KLAN_IDS.has(id))) clearKlanHunt();
  if (stage) {
    stage.markers.forEach((m) => scene.remove(m.mesh));
    stage.cleanup?.();
  }
  ui.setTimer(null);
  ui.detect(null);
  ui.setHealth(null);
  const vote = id === "plaza" || id === "inside";
  const kirk = id === "debate";
  const storm = id === "gop" || id === "stormdrive" || id === "stormrush" || id === "bidenfight";
  setRobe(!vote && !kirk && !storm && id !== "free" && S.has("hasRobe"));
  stage = stages[id]();
  stage.id = id;
  stage.markers = (stage.markers || []).map((m) => ({ ...m, mesh: makeMarker(m.pos, m.r, m.color), inside: dist2(m.pos) < m.r * m.r }));
  const missionName = id === "escape" || id === "fight" ? stage.title : id === "free" ? stage.title : vote ? "Save the World" : kirk ? "Save Kirk" : storm ? "Storm the capitol" : "Get into the KKK";
  ui.setMission(missionName, stage.objective);
  const musicFor = {
    recruit: "klan", mountain: "fire", meeting: "klan", ledger: "bureau", warn: "bureau", police: "bureau",
    ride: "chase", fight: "fight", escape: "chase", leaks: "bureau", free: "road", inside: "chamber",
    tokirk: "road", debate: "kirk", plaza: "suffrage", gop: "charge", stormdrive: "road", stormrush: "charge", bidenfight: "boss",
  };
  audio.music(musicFor[id] || "road");
  ui.setHealth(player.health);
  ui.weaponLabel(WEAPONS[weapon].name);
  audio.sfx("item");
}
const dist2 = (p) => {
  const q = player.car ? player.car.pos : player.pos;
  return (q.x - p.x) ** 2 + (q.z - p.z) ** 2;
};

function teleport(x, z, heading = 0) {
  if (player.car) exitCar(true);
  player.pos.set(x, 0, z);
  player.heading = heading;
  camYaw = heading;
}

function voteSign() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 180;
  const x = c.getContext("2d");
  x.fillStyle = "#f4efe2";
  x.fillRect(0, 0, 512, 180);
  x.strokeStyle = "#6a1a2a";
  x.lineWidth = 12;
  x.strokeRect(8, 8, 496, 164);
  x.fillStyle = "#6a1a2a";
  x.font = "bold 46px Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText("VOTES FOR WOMEN", 256, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.46), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  mesh.position.set(0.02, 1.22, 0.28);
  return mesh;
}
function rallyCrowd() {
  const c = LM.congress;
  const dresses = [0x6a2c3a, 0x2c4a6a, 0x7a6a3a, 0x3a5a4a, 0x5a3a4a, 0x4a3a2a, 0x6a3a2a, 0x243044];
  const skins = [0xe6c0a0, 0xc89f7d, 0xd9b08c, 0x8d5f3e, 0x6e4a30, 0x5c3a24];
  const women = [];
  const gap = 2.55;
  let i = 0;
  for (let z = c.z - 60; z <= c.z - 24; z += gap) {
    for (let x = c.x - 20; x <= c.x + 12; x += gap) {
      if (Math.abs(x - c.x) < 3 && z > c.z - 32) continue;
      const jx = ((i * 17) % 7) * 0.11 - 0.33;
      const jz = ((i * 13) % 5) * 0.13 - 0.26;
      const m = makeHuman({
        skirt: true,
        hat: i % 6 === 0,
        hatColor: 0x2a2a2a,
        hairStyle: i % 3 === 0 ? "rolls" : "short",
        coat: dresses[i % dresses.length],
        skin: skins[i % skins.length],
        hair: i % 2 ? 0x3a2a1a : 0x6a5a48,
      });
      const px = x + jx;
      const pz = z + jz;
      m.root.position.set(px, 0, pz);
      m.root.rotation.y = Math.atan2(c.x - px, (c.z - 16) - pz);
      if (i % 3 === 0) m.body.add(voteSign());
      scene.add(m.root);
      women.push(m);
      i++;
    }
  }
  return women;
}

function utahSky(on) {
  const u = scene.userData;
  if (!u.hemi || !u.moon || !u.moonDisk) return;
  if (on) {
    if (u.skyBack) return;
    u.skyBack = {
      background: scene.background,
      fog: scene.fog,
      moonVis: u.moonDisk.visible,
      moonI: u.moon.intensity,
      hemiI: u.hemi.intensity,
      hemiSky: u.hemi.color.getHex(),
      hemiGround: u.hemi.groundColor.getHex(),
    };
    scene.background = new THREE.Color(0x8ed4f7);
    scene.fog = new THREE.Fog(0xd7eef8, 80, 280);
    u.moonDisk.visible = false;
    u.moon.intensity = 0;
    u.hemi.intensity = 1.2;
    u.hemi.color.setHex(0xd4eeff);
    u.hemi.groundColor.setHex(0x7e9658);
  } else if (u.skyBack) {
    const b = u.skyBack;
    scene.background = b.background;
    scene.fog = b.fog;
    u.moonDisk.visible = b.moonVis;
    u.moon.intensity = b.moonI;
    u.hemi.intensity = b.hemiI;
    u.hemi.color.setHex(b.hemiSky);
    u.hemi.groundColor.setHex(b.hemiGround);
    u.skyBack = null;
  }
}

function buildCampus() {
  const K = LM.kirk;
    const yard = new THREE.Group();
    const boxes = [];
    const box = (minX, maxX, minZ, maxZ) => {
      const b = { minX, maxX, minZ, maxZ };
      colliders.push(b);
      boxes.push(b);
    };
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(170, 150), new THREE.MeshLambertMaterial({ color: 0x6d9350 }));
    lawn.rotation.x = -Math.PI / 2;
    lawn.position.set(K.x, 0.012, K.z - 6);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(34, 42), new THREE.MeshLambertMaterial({ color: 0xd4cfc4 }));
    quad.rotation.x = -Math.PI / 2;
    quad.position.set(K.x, 0.03, K.z + 4);
    yard.add(lawn, quad);
    const concrete = new THREE.MeshLambertMaterial({ color: 0xc8c3b8 });
    for (let s = 0; s < 4; s++) {
      const h = 0.32 * (s + 1);
      const zc = K.z + 6.2 + s * 2.5;
      for (const side of [-1, 1]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(11, h, 2.35), concrete);
        step.position.set(K.x + side * 7.2, h / 2, zc);
        yard.add(step);
      }
    }
    const cloth = new THREE.MeshLambertMaterial({ color: 0xf7f4ee, side: THREE.DoubleSide });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.08, 6.6), cloth);
    roof.position.set(K.x, 3.05, K.z);
    yard.add(roof);
    const poleM = new THREE.MeshLambertMaterial({ color: 0xd0d0d0 });
    for (const [dx, dz] of [[-3.8, -2.9], [3.8, -2.9], [-3.8, 2.9], [3.8, 2.9]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.05, 6), poleM);
      pole.position.set(K.x + dx, 1.52, K.z + dz);
      yard.add(pole);
    }
    const banner = document.createElement("canvas");
    banner.width = 512;
    banner.height = 96;
    const bg = banner.getContext("2d");
    bg.fillStyle = "#f4f1ea";
    bg.fillRect(0, 0, 512, 96);
    bg.fillStyle = "#1a1a1a";
    bg.font = "bold 42px Georgia, serif";
    bg.textAlign = "center";
    bg.textBaseline = "middle";
    bg.fillText("PROVE ME WRONG", 256, 50);
    const bannerMap = new THREE.CanvasTexture(banner);
    bannerMap.colorSpace = THREE.SRGBColorSpace;
    const valance = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 0.7), new THREE.MeshLambertMaterial({ map: bannerMap, side: THREE.DoubleSide }));
    valance.position.set(K.x, 2.55, K.z + 3.25);
    yard.add(valance);
    const wood = new THREE.MeshLambertMaterial({ color: 0x6a5338 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.72), wood);
    table.position.set(K.x, 0.78, K.z + 0.85);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.7, 0.08), new THREE.MeshLambertMaterial({ color: 0xf4f1ea }));
    skirt.position.set(K.x, 0.4, K.z + 1.15);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.5), wood);
    chair.position.set(K.x, 0.48, K.z - 0.15);
    const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.06), wood);
    chairBack.position.set(K.x, 0.78, K.z - 0.38);
    yard.add(table, skirt, chair, chairBack);
    const brick = new THREE.MeshLambertMaterial({ color: 0x8d4e3a });
    const glassM = new THREE.MeshLambertMaterial({ color: 0x8eb4c8 });
    const trim = new THREE.MeshLambertMaterial({ color: 0xe7e2d8 });
    const block = (dx, dz, w, d, h, mat, name) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.position.set(K.x + dx, h / 2, K.z + dz);
      yard.add(mesh);
      box(K.x + dx - w / 2, K.x + dx + w / 2, K.z + dz - d / 2, K.z + dz + d / 2);
      for (let floor = 0; floor < Math.floor(h / 3.2); floor++) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 1.1, 0.12), glassM);
        win.position.set(K.x + dx, 1.8 + floor * 3.1, K.z + dz + d / 2 + 0.02);
        yard.add(win);
      }
      if (name) {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 96;
        const g = c.getContext("2d");
        g.font = "600 42px Georgia, serif";
        g.textAlign = "center";
        g.textBaseline = "middle";
        g.lineWidth = 8;
        g.strokeStyle = "rgba(0,0,0,0.75)";
        g.strokeText(name, 256, 48);
        g.fillStyle = "#f4efe4";
        g.fillText(name, 256, 48);
        const map = new THREE.CanvasTexture(c);
        map.colorSpace = THREE.SRGBColorSpace;
        const boardW = Math.min(11, Math.max(4.4, name.length * 0.42));
        const label = new THREE.Mesh(new THREE.PlaneGeometry(boardW, 1.05), new THREE.MeshLambertMaterial({ map, transparent: true }));
        label.position.set(K.x + dx, Math.min(h - 0.9, 4.6), K.z + dz + d / 2 + 0.18);
        yard.add(label);
      }
      return mesh;
    };
    const L = UVU.losee;
    block(L.dx, L.dz, L.w, L.d, L.h, brick, "Losee Center");
    {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 96;
      const g = c.getContext("2d");
      g.font = "600 42px Georgia, serif";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.lineWidth = 8;
      g.strokeStyle = "rgba(0,0,0,0.75)";
      g.strokeText("Utah Valley", 256, 48);
      g.fillStyle = "#f4efe4";
      g.fillText("Utah Valley", 256, 48);
      const map = new THREE.CanvasTexture(c);
      map.colorSpace = THREE.SRGBColorSpace;
      const board = new THREE.Mesh(new THREE.PlaneGeometry(8, 1.15), new THREE.MeshLambertMaterial({ map, transparent: true }));
      board.position.set(K.x + L.dx, L.h - 1.4, K.z + L.dz + L.d / 2 + 0.22);
      yard.add(board);
    }
    const lip = new THREE.Mesh(new THREE.BoxGeometry(L.w + 0.6, 0.45, L.d + 0.6), new THREE.MeshLambertMaterial({ color: 0x6e3b2e }));
    lip.position.set(K.x + L.dx, L.h + 0.15, K.z + L.dz);
    yard.add(lip);
    block(-18, -20, 16, 12, 9, trim, "Hall of Flags");
    const flags = new THREE.Mesh(new THREE.BoxGeometry(10, 6.5, 0.2), glassM);
    flags.position.set(K.x - 18, 4.2, K.z - 14);
    yard.add(flags);
    block(-34, 10, 18, 14, 10, brick, "Sorensen Center");
    block(8, -28, 14, 10, 8, brick, "");
    const trunk = new THREE.MeshLambertMaterial({ color: 0x5a4632 });
    const leaf = new THREE.MeshLambertMaterial({ color: 0x3f6a34 });
    for (const [dx, dz] of [[-24, 18], [-8, 24], [16, 20], [22, -8], [-26, -8], [6, -18]]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.4, 6), trunk);
      stem.position.set(K.x + dx, 1.2, K.z + dz);
      const top = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), leaf);
      top.position.set(K.x + dx, 2.8, K.z + dz);
      yard.add(stem, top);
    }
    for (const [dx, r, sy] of [[78, 34, 0.85], [108, 42, 0.7], [58, 28, 0.95], [130, 36, 0.6]]) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(r, r * 1.5, 6), new THREE.MeshLambertMaterial({ color: 0x9aa3ad }));
      peak.scale.y = sy;
      peak.position.set(K.x + dx, r * 1.5 * sy * 0.35, K.z - 30);
      const snow = new THREE.Mesh(new THREE.ConeGeometry(r * 0.32, r * 0.4, 5), new THREE.MeshLambertMaterial({ color: 0xf7f9fc }));
      snow.position.set(K.x + dx, r * 1.5 * sy * 0.72, K.z - 30);
      yard.add(peak, snow);
    }
    const rail = new THREE.MeshLambertMaterial({ color: 0xc5c8cc });
    const railAt = (x, z, w) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.18), rail);
      m.position.set(x, 0.55, z);
      yard.add(m);
      box(x - w / 2, x + w / 2, z - 0.2, z + 0.2);
    };
    railAt(K.x - 8, K.z + 22, 10);
    railAt(K.x + 8, K.z + 22, 12);
    const rope = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.05, 0.05), new THREE.MeshLambertMaterial({ color: 0xc4a15a }));
    rope.position.set(K.x - 1.2, 0.92, K.z + 4);
    yard.add(rope);
    const colors = [0x2c3a4a, 0x6a3a2a, 0x3a4a3a, 0x4a3a2a, 0x243044, 0x5a4030, 0x3a3a44, 0x6a3030, 0x243428];
    let n = 0;
    for (let s = 0; s < 4; s++) {
      const y = 0.32 * (s + 1);
      const z = 6.2 + s * 2.5;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 4; k++) {
          const m = makeHuman({
            coat: colors[n % colors.length],
            skin: n % 3 === 0 ? 0xc9966e : n % 3 === 1 ? 0xe6c0a0 : 0x8d5f3e,
            hat: n % 7 === 0,
            hatColor: 0x2a2a2a,
            hair: n % 2 ? 0x3a2a1a : 0x6a5a48,
            hairStyle: "short",
          });
          m.root.position.set(K.x + side * (3.6 + k * 2.1), y, K.z + z);
          m.root.rotation.y = Math.PI;
          yard.add(m.root);
          n++;
        }
      }
    }
    scene.add(yard);
    const kirk = makeKirk();
    kirk.root.position.set(K.x, 0, K.z);
    kirk.root.rotation.y = 0;
    sit(kirk);
    scene.add(kirk.root);
    scene.userData.seatedKirk = kirk;
}

let stormTruck = null;
let stormCrowd = [];
let stormRandy = null;
function clearStormCrowd() {
  for (const m of stormCrowd) scene.remove(m.root);
  if (stormRandy) scene.remove(stormRandy.root);
  stormCrowd = [];
  stormRandy = null;
  scene.userData.standingBiden = null;
}
function spawnStormCrowd() {
  clearStormCrowd();
  const c = LM.capitolHall;
  const place = (m, x, z, face) => {
    m.root.position.set(x, groundHeight(x, z), z);
    m.root.rotation.y = face;
    m.wp = 0;
    scene.add(m.root);
  };
  stormRandy = makeHuman({ coat: 0x9c1c1c, pants: 0xc2a36b, skin: 0xe6c0a0, hat: true, cap: true, hatColor: 0xc41e3a, hair: 0x4a3420, hairStyle: "short", shirt: 0xf7f7f5, build: "huge", outfit: "coat" });
  stormRandy.ox = 0;
  stormRandy.route = stormRoute(0, "stairs");
  place(stormRandy, c.x, c.z + 34, Math.PI);
  const kinds = ["stairs", "stairs", "stairs", "left", "left", "left", "left", "right", "right", "right", "right", "leftback", "leftback", "rightback", "rightback", "right"];
  const used = { left: 0, right: 0, leftback: 0, rightback: 0, stairs: 1 };
  for (let i = 0; i < 16; i++) {
    const m = makeHuman({
      coat: i % 2 ? 0x9c1c1c : 0x1c3a6e,
      pants: i % 3 ? 0x2a3344 : 0xc2a36b,
      skin: i % 4 === 0 ? 0xc9966e : 0xe6c0a0,
      hat: true, cap: true, hatColor: 0xc41e3a, hair: 0x3a2a1a, hairStyle: "short",
      build: i % 6 === 0 ? "broad" : "average", shirt: 0xf4f1ea,
      outfit: i % 3 === 0 ? "coat" : "jacket",
    });
    m.ox = (i % 8) - 3.5;
    m.route = stormRoute(used[kinds[i]]++, kinds[i]);
    place(m, c.x - 7 + (i % 8) * 2, c.z + 37 + Math.floor(i / 8) * 1.7, Math.PI);
    stormCrowd.push(m);
  }
  scene.userData.stormRally = [stormRandy, ...stormCrowd];
}
function stormRoute(n, kind) {
  const c = LM.capitolHall;
  const ox = (n - 1.5) * 1.4;
  const gate = { x: c.x + ox * 0.7, z: c.z + 26 };
  const steps = { x: c.x + ox * 0.35, z: c.z + 19.2 };
  const door = { x: c.x + ox * 0.2, z: c.z + 11.2 };
  if (kind === "stairs") return [gate, steps, door, { x: c.x + (n - 1) * 1.3, z: c.z + 5.4 }];
  const side = kind.startsWith("left") ? -1 : 1;
  const back = kind.endsWith("back");
  const col = n % 2;
  const row = Math.floor(n / 2);
  const spot = { x: c.x + side * (18 + col * 4), z: c.z + (back ? -4.4 + row * 1.6 : 4.2 + row * 2.2) };
  const gap = { x: c.x + side * 6.2, z: c.z + 3.8 };
  const into = { x: c.x + side * 12.4, z: c.z + 3.8 };
  if (!back) return [gate, steps, door, gap, into, spot];
  return [gate, steps, door, gap, into, { x: c.x + side * 13.7, z: c.z - 1.5 }, spot];
}
function marchPerson(m, dt, speed) {
  const ox = m.ox || 0;
  const pts = m.route || stormRoute(0, "stairs");
  const p = pts[Math.min(m.wp || 0, pts.length - 1)];
  const dx = p.x - m.root.position.x;
  const dz = p.z - m.root.position.z;
  const d = Math.hypot(dx, dz) || 1;
  if (d < 0.85) m.wp = Math.min(pts.length - 1, (m.wp || 0) + 1);
  else {
    m.root.position.x += (dx / d) * speed * dt;
    m.root.position.z += (dz / d) * speed * dt;
  }
  const x = m.root.position.x;
  const z = m.root.position.z;
  m.root.position.y = groundHeight(x, z) + bridgeHeight(x, z);
  m.root.rotation.y = Math.atan2(dx, dz);
  m.posed = true;
  const swing = Math.sin(gameTime * 9 + ox);
  m.armL.rotation.x = -0.9 + swing * 0.65;
  m.armR.rotation.x = -0.9 - swing * 0.65;
}
function clearStormTruck() {
  clearStormCrowd();
  if (!stormTruck) return;
  if (player.car === stormTruck) exitCar(true);
  scene.remove(stormTruck.mesh);
  const i = cars.indexOf(stormTruck);
  if (i >= 0) cars.splice(i, 1);
  stormTruck = null;
}


function capitolGuard(x, z, slot) {
  return new Brawler(scene, x, z, 0x1a2744, slot, {
    hp: 72,
    model: makeHuman({
      coat: 0x1a2744, pants: 0x1a1c22, skin: slot % 2 ? 0xc9966e : 0xe6c0a0,
      hat: true, cap: true, hatColor: 0x142033, hair: 0x2a2420, hairStyle: "short", shirt: 0xd8d4cc,
    }),
  });
}

const stages = {
  recruit: () => ({
    title: "The Recruiter",
    objective: ["Get in. Do not make them suspicious.", "Find Coy Barnett at the *Dixie Barber Shop*.", "The green Ford is your car. Press *E* to get in."],
    markers: [{ pos: LM.barber, r: 4, onEnter: () => openDialogue("k_recruit") }],
  }),

  mountain: () => {
    const crowd = [];
    const fire = makeFire(LM.cross.x, LM.cross.z);
    fire.rotation.y = -Math.PI / 2;
    for (let k = 0; k < 44; k++) {
      const row = Math.floor(k / 11), a = -0.9 + (k % 11) * 0.18;
      const rr = 14 + row * 3;
      const m = makeRobed(k === 5 ? 0x8a1f18 : 0xe2ddd0);
      m.root.position.set(LM.cross.x - Math.cos(a) * rr, 0, LM.cross.z + Math.sin(a) * rr);
      m.root.rotation.y = Math.atan2(LM.cross.x - m.root.position.x, LM.cross.z - m.root.position.z);
      scene.add(m.root);
      crowd.push(m);
    }
    klanLookouts = crowd;
    return {
      title: "Stone Mountain",
      objective: ["Drive east on the *county road*.", "Park at the end and get out.", "Walk the short path through the trees to the fire."],
      markers: [{
        pos: LM.cross,
        r: 9,
        onEnter: () => {
          if (player.car) {
            const now = performance.now();
            if (now - (stage.told || 0) > 4000) {
              stage.told = now;
              ui.toast("Get out. Walk the short path.");
            }
            return false;
          }
          openDialogue("k_mountain");
        },
      }],
      update: () => crowd.forEach((m, i) => { m.body.rotation.z = Math.sin(gameTime * 2.5 + i) * 0.03; }),
      cleanup: () => {
        if (klanLookouts === crowd) klanLookouts = [];
        crowd.forEach((m) => scene.remove(m.root));
        removeFire(fire);
      },
    };
  },

  meeting: () => ({
    title: "Tuesday",
    objective: ["Go to the meeting at *Klavern No. 1*."],
    markers: [{ pos: LM.klavern, r: 4, onEnter: () => openDialogue("k_klavern") }],
  }),

  ledger: () => {
    const c = blockCenter(5, 2);
    teleport(c.x - 20, c.z + 1.5, 0);
    const sec = new Car(scene, 0x15161a, LM.lotCar.x, LM.lotCar.z, Math.PI / 2);
    sec.kind = "locked";
    cars.push(sec);
    const guards = [
      new Guard(scene, [{ x: c.x - 30, z: c.z + 12 }, { x: c.x + 30, z: c.z + 12 }]),
      new Guard(scene, [{ x: c.x + 30, z: c.z + 32 }, { x: c.x - 30, z: c.z + 32 }]),
    ];
    let sus = 0, hold = 0, done = false;
    if (blackSkin()) guards.forEach((g) => { g.range = 18; g.half = 0.72; g.cone.scale.set(18 / 13, 1, 18 / 13); });
    return {
      title: "The Book",
      objective: ["The book is in *Dewey's car*. Stand at the door and hold *E* to copy it.", "Stay out of the light.", "Changed your mind? The *back door* takes you back inside."],
      markers: [
        { pos: { x: LM.lotCar.x - 2.6, z: LM.lotCar.z }, r: 2.2, quiet: true },
        { pos: { x: c.x - 20, z: c.z + 0.5 }, r: 1.8, onEnter: () => openDialogue("k_order") },
      ],
      guards,
      update(dt) {
        if (done) return;
        guards.forEach((g) => g.update(dt));
        const seen = !player.car && guards.some((g) => g.sees(player.pos));
        sus = seen ? sus + dt * (keys.has("ShiftLeft") ? 1.6 : 1.1) * (blackSkin() ? 1.8 : 1) : Math.max(0, sus - dt * 0.4);
        if (seen && Math.random() < dt * 3) audio.sfx("alarm");
        ui.detect(sus);
        const near = Math.hypot(player.pos.x - (LM.lotCar.x - 2.6), player.pos.z - LM.lotCar.z) < 2.4;
        if (near && keys.has("KeyE")) {
          hold += dt / 3;
          ui.progress(hold);
          ui.prompt("Copying names...");
        } else {
          ui.progress(near && hold > 0 ? hold : null);
          ui.prompt(near ? "Hold E to copy the names" : null);
        }
        if (sus >= 1) {
          done = true;
          openDialogue("k_caught");
        } else if (hold >= 1) {
          done = true;
          S.give("roster");
          S.add(-5);
          openDialogue("k_ledger_done");
        }
      },
      cleanup: () => {
        guards.forEach((g) => g.remove(scene));
        scene.remove(sec.mesh);
        cars.splice(cars.indexOf(sec), 1);
        ui.progress(null);
      },
    };
  },

  warn: () => {
    let t = 180;
    return {
      title: "Thursday Night",
      objective: ["The *Reid place* is at the end of the *south road*.", "Get there before the sun comes up."],
      markers: [{ pos: LM.farm, r: 12, onEnter: () => { if (t <= 0) { S.set("late"); S.add(-10); } openDialogue("k_warn"); } }],
      update(dt) {
        t -= dt;
        ui.setTimer(Math.max(0, t));
      },
    };
  },

  police: () => ({
    title: "Thursday Night",
    objective: ["There is a *payphone* on Peachtree."],
    markers: [{ pos: LM.phone, r: 3, onEnter: () => openDialogue("k_police") }],
  }),

  ride: () => {
    const c = blockCenter(5, 2);
    teleport(c.x - 10, c.z - 40, Math.PI / 2);
    const lead = new Car(scene, 0x15161a, c.x - 6, c.z - 43, Math.PI / 2);
    cars.push(lead);
    enterCar(lead);
    const trail = new Trail();
    for (let k = 40; k >= 0; k--) trail.push({ x: lead.pos.x - k, z: lead.pos.z }, Math.PI / 2);
    const convoy = [0, 1].map((k) => {
      const car = new Car(scene, k ? 0x2a2a2e : 0x1c1c20, lead.pos.x - 12 * (k + 1), lead.pos.z, Math.PI / 2);
      car.kind = "locked";
      const rider = makeRobed();
      rider.root.scale.setScalar(0.7);
      rider.root.position.set(0, 0.6, -0.6);
      car.mesh.add(rider.root);
      cars.push(car);
      return car;
    });
    return {
      title: "Friday",
      objective: ["Drive with the *KKCars* to the bonfire.", "Stay on the *south road*. They follow you."],
      markers: [{ pos: LM.farm, r: 14, onEnter: () => { if (player.car !== lead) return false; openDialogue("k_ride"); } }],
      update(dt) {
        const last = trail.pts[trail.pts.length - 1];
        if (last && Math.hypot(last.x - lead.pos.x, last.z - lead.pos.z) > 30) {
          trail.pts = [];
          const f = lead.forward();
          for (let k = 40; k >= 0; k--) trail.push({ x: lead.pos.x - f.x * k, z: lead.pos.z - f.z * k }, lead.heading);
          convoy.forEach((car, k) => { const p = trail.at(11 * (k + 1)); car.pos.set(p.x, 0, p.z); car.heading = lead.heading; });
        }
        trail.push(lead.pos, lead.heading);
        convoy.forEach((car, k) => {
          const p = trail.at(11 * (k + 1));
          if (!p) return;
          const dx = p.x - car.pos.x, dz = p.z - car.pos.z, d = Math.hypot(dx, dz);
          if (d > 0.05) car.heading = lerpAngle(car.heading, p.h ?? Math.atan2(dx, dz), dt * 1.15);
          car.speed = d / Math.max(dt, 1e-3);
          car.pos.set(p.x, 0, p.z);
          car.sync(dt);
        });
        const out = player.car !== lead;
        if (out !== this.out) {
          this.out = out;
          ui.setMission("Friday night", out ? ["Get back in. The *KKCars* are waiting."] : this.objective);
        }
      },
      cleanup: () => {
        convoy.forEach((car) => { scene.remove(car.mesh); cars.splice(cars.indexOf(car), 1); });
      },
    };
  },

  fight: () => {
    const fire = makeFire(LM.farmHouse.x - 14, LM.farmHouse.z - 12);
    const fx = LM.farmHouse.x, fz = LM.farmHouse.z;
    teleport(fx - 8, fz - 16, 0.35);
    player.health = 100;
    ui.setHealth(100);
    const foes = [[-12, -11], [-6, -8.5], [1, -12], [7, -8.5], [-1, -14]].map(([dx, dz], i) => new Brawler(scene, fx + dx, fz + dz, i === 4 ? 0x8a1f18 : 0xe9e4d8, i));
    const reid = makeHuman({ coat: 0x4a4a3a, pants: 0x3a3a30, skin: 0x5c3a24, hat: false, hair: 0x0c0a08 });
    reid.root.position.set(fx - 16, 0, fz - 9);
    reid.root.rotation.y = Math.PI;
    reid.posed = true;
    reid.armL.rotation.x = reid.armR.rotation.x = 0.4;
    scene.add(reid.root);
    let over = false;
    return {
      title: "Save the Black guy",
      objective: ["More of the *KKK* have *Thomas Reid*.", "Beat them. Press *F* or click.", "Then get him to the car."],
      markers: [],
      update(dt) {
        const s = Math.sin(gameTime * 3);
        reid.body.position.y = Math.abs(s) * 0.03;
        reid.armL.rotation.x = 0.35 + s * 0.08;
        reid.armR.rotation.x = 0.35 - s * 0.08;
        foes.forEach((f) => f.update(dt, player.pos, (dmg) => {
          player.health -= blackSkin() ? Math.ceil(dmg * 1.5) : dmg;
          ui.setHealth(player.health);
          audio.sfx("punch");
          camShake = 0.25;
        }));
        for (let a = 0; a < foes.length; a++) {
          for (let b = a + 1; b < foes.length; b++) {
            const dx = foes[b].pos.x - foes[a].pos.x, dz = foes[b].pos.z - foes[a].pos.z;
            const dist = Math.hypot(dx, dz) || 0.001;
            if (dist < 1.15) {
              const push = (1.15 - dist) / 2;
              foes[a].pos.x -= (dx / dist) * push;
              foes[a].pos.z -= (dz / dist) * push;
              foes[b].pos.x += (dx / dist) * push;
              foes[b].pos.z += (dz / dist) * push;
            }
          }
        }
        if (over) return;
        if (foes.every((f) => f.down)) {
          over = true;
          reid.root.visible = false;
          setTimeout(() => openDialogue("k_fight_won"), 900);
        } else if (player.health <= 0) {
          over = true;
          reid.root.visible = false;
          S.set("fightLost");
          openDialogue("k_fight_lost");
        }
      },
      foes,
      cleanup: () => {
        foes.forEach((f) => scene.remove(f.model.root));
        scene.remove(reid.root);
        removeFire(fire);
        ui.setHealth(null);
      },
    };
  },

  escape: () => {
    const withReid = S.has("saved") && !S.has("fightLost") && !S.has("reidDead");
    let car = player.car;
    if (!car) {
      car = cars.find((c) => c.kind !== "locked" && Math.hypot(c.pos.x - LM.farm.x, c.pos.z - LM.farm.z) < 90);
    }
    if (!car) {
      car = new Car(scene, 0x2c3a2a, LM.farm.x, LM.farm.z, Math.PI, "sedan");
      cars.push(car);
    }
    if (player.car && player.car !== car) exitCar(true);
    car.pos.set(LM.farm.x + 2, 0, LM.farm.z - 4);
    car.heading = Math.PI;
    car.speed = 0;
    if (player.car !== car) enterCar(car);
    else car.sync(0);
    player.health = 100;
    let passenger = null;
    if (withReid) {
      passenger = makeHuman({ coat: 0x4a4a3a, pants: 0x3a3a30, skin: 0x5c3a24, hat: false, hair: 0x0c0a08 });
      passenger.root.scale.setScalar(0.62);
      passenger.root.position.set(0.42, 0.42, 0.05);
      car.mesh.add(passenger.root);
    }
    const hunters = [10, 18].map((back, i) => {
      const hunter = new Car(scene, i ? 0x141416 : 0x0e0e10, car.pos.x, car.pos.z + back, Math.PI, "sedan");
      hunter.kind = "locked";
      const rider = makeRobed();
      rider.root.scale.setScalar(0.7);
      rider.root.position.set(0, 0.55, -0.15);
      hunter.mesh.add(rider.root);
      hunter.catchT = 0;
      cars.push(hunter);
      return hunter;
    });
    let done = false;
    let line = 0;
    let lineT = 0;
    const lines = withReid
      ? [
          "The KKCars are following you. Thomas Reid is in the car. Escape to the bridge.",
          "Stay on the south road. The bridge is ahead.",
          "We planted explosives under the bridge, drive over and we'll blow it up.",
        ]
      : [
          "The KKCars are following you. Escape to the bridge.",
          "Stay on the south road. The bridge is ahead.",
          "We planted explosives under the bridge, drive over and we'll blow it up.",
        ];
    const say = (text) => {
      ui.subtitle(CAST.jarvis, text, "voice");
      audio.say("jarvis", text);
      lineT = 5;
    };
    return {
      title: withReid ? "Escape with the Black Guy" : "Escape the KKK",
      objective: withReid
        ? ["*Thomas Reid* is in the car.", "The *KKCars* are behind you.", "Drive to the *bridge*."]
        : ["They know who you are.", "The *KKCars* are behind you.", "Drive to the *bridge*."],
      markers: [{
        pos: { x: LM.bridge.x, z: LM.bridge.z - 32 },
        r: 10,
        fast: true,
        onEnter: () => {
          if (done) return false;
          if (!player.car) {
            ui.toast("Get in the car.");
            return false;
          }
          done = true;
          ui.subtitle(null);
          hunters.forEach((hunter) => { hunter.mesh.visible = false; });
          stage.markers.forEach((m) => { if (m.mesh) m.mesh.visible = false; });
          openDialogue("k_blast");
        },
      }],
      hunters,
      update(dt) {
        lineT = Math.max(0, lineT - dt);
        if (lineT === 0 && line > 0) ui.subtitle(null);
        const z = (player.car ? player.car.pos : player.pos).z;
        const next = line === 0 ? 0 : line === 1 ? 760 : line === 2 ? 490 : -1;
        if (next >= 0 && (line === 0 || z < next)) {
          say(lines[line]);
          line += 1;
        }
        if (!player.car) return;
        const q = player.car.pos;
        const heading = player.car.heading;
        const fx = Math.sin(heading), fz = Math.cos(heading);
        const rx = Math.cos(heading), rz = -Math.sin(heading);
        hunters.forEach((hunter, i) => {
          const back = 9 + i * 7;
          const side = i === 0 ? -2.2 : 2.2;
          const goal = { x: q.x - fx * back + rx * side, z: q.z - fz * back + rz * side };
          const input = chaseInput(hunter, goal, dt);
          const d = Math.hypot(hunter.pos.x - q.x, hunter.pos.z - q.z);
          if (d < 8) {
            input.throttle = 0.35;
            input.brake = Math.min(1, (8 - d) / 4);
          }
          const impact = hunter.drive(dt, input, d < 24 ? 22 : 30);
          if (impact > 6) audio.sfx("crash");
          hunter.catchT = d < 6.5 ? hunter.catchT + dt : Math.max(0, hunter.catchT - dt * 0.6);
          if (hunters.length === 2) {
            const sep = separateCars(hunters[0], hunters[1]);
            if (sep) {
              const rear = (hunters[0].pos.x - hunters[1].pos.x) * fx + (hunters[0].pos.z - hunters[1].pos.z) * fz > 0 ? hunters[1] : hunters[0];
              rear.pos.x -= fx * (sep.overlap + 0.4);
              rear.pos.z -= fz * (sep.overlap + 0.4);
              rear.sync(0);
            }
          }
          if (hunter.catchT > 2.4) {
            hunter.catchT = 0;
            ui.toast("They are on you.", "down");
            S.add(-15);
            player.car.speed *= 0.4;
            const a = Math.random() * Math.PI * 2;
            hunter.pos.set(q.x - fx * 70 + Math.cos(a) * 8, 0, q.z - fz * 70 + Math.sin(a) * 8);
            if (S.exposed) finish(true);
          }
        });
      },
      cleanup: () => {
        ui.subtitle(null);
        if (passenger) car.mesh.remove(passenger.root);
        hunters.forEach((hunter) => {
          scene.remove(hunter.mesh);
          const i = cars.indexOf(hunter);
          if (i >= 0) cars.splice(i, 1);
        });
      },
    };
  },

  leaks: () => {
    const lines = [];
    const markers = [];
    const drop = (flag, pos, label, need, lockText, node, cost) => {
      if (S.has(flag)) return;
      const ok = need();
      lines.push(ok ? label : `${label} (not yet)`);
      markers.push({
        pos, r: 4, color: ok ? 0xe2b65c : 0x777777,
        onEnter: () => {
          if (!need()) { S.lockReason = lockText; return openDialogue("locked"); }
          S.set(flag);
          S.add(-cost);
          if (S.exposed) return finish(true);
          openDialogue(node);
        },
      });
    };
    drop("leakSuperman", LM.radio, "*Western Union*: send the passwords to the Superman show", () => S.items.includes("ritual"), "The radio people want the oath and the passwords. You do not have them.", "leak_superman", 10);
    drop("leakPearson", LM.paper, "*The paper*: give the names to Drew Pearson's man", () => S.items.includes("roster"), "He wants names. You never got the book.", "leak_pearson", 15);
    drop("leakDuke", LM.capitol, "*The Capitol*: take what you know to Dan Duke", () => S.items.includes("raid") || S.items.includes("witness"), "Duke needs something solid. The Friday plan, or what you saw.", "leak_duke", 20);
    markers.push({ pos: LM.portal, r: 5, color: 0x7fb8c9, onEnter: () => finish(false) });
    const leaksDone = ["leakSuperman", "leakPearson", "leakDuke"].filter((f) => S.has(f)).length;
    const hunters = [];
    for (let k = 0; k < leaksDone; k++) {
      const a = rand() * Math.PI * 2;
      const q = player.car ? player.car.pos : player.pos;
      const car = new Car(scene, 0x0e0e10, Math.max(-WORLD + 50, Math.min(WORLD - 50, q.x + Math.cos(a) * 220)), Math.max(-WORLD + 50, Math.min(WORLD - 50, q.z + Math.sin(a) * 220)));
      car.kind = "locked";
      const rider = makeRobed();
      rider.root.scale.setScalar(0.7);
      rider.root.position.set(0, 0.6, -0.6);
      car.mesh.add(rider.root);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a }));
      lamp.position.set(0, 1.85, -0.4);
      car.mesh.add(lamp);
      car.catchT = 0;
      cars.push(car);
      hunters.push(car);
    }
    return {
      title: "Get It Out",
      objective: [
        ...lines,
        "When you are done, Jarvis can pull you out at the *park* in the northwest.",
        leaksDone ? `*${leaksDone > 1 ? leaksDone + " cars are" : "A car is"} looking for you.* Do not let them trap you.` : "Every time you tell someone, they get closer.",
      ],
      markers,
      hunters,
      update(dt) {
        const q = player.car ? player.car.pos : player.pos;
        const heading = player.car ? player.car.heading : player.heading;
        const fx = Math.sin(heading), fz = Math.cos(heading);
        const rx = Math.cos(heading), rz = -Math.sin(heading);
        hunters.forEach((car, i) => {
          const side = (i - (hunters.length - 1) / 2) * 8;
          const goal = { x: q.x - fx * 22 + rx * side, z: q.z - fz * 22 + rz * side };
          const input = chaseInput(car, goal, dt);
          const d = Math.hypot(car.pos.x - q.x, car.pos.z - q.z);
          if (d < 18) {
            input.throttle = 0;
            input.brake = Math.min(1, (18 - d) / 5);
          }
          const impact = car.drive(dt, input, d < 30 ? 18 : 26);
          if (impact > 6) audio.sfx("crash");
          car.catchT = d < 7 ? car.catchT + dt : Math.max(0, car.catchT - dt * 0.5);
          if (car.catchT > 2.2) {
            car.catchT = 0;
            ui.toast("They ran you off the road.", "down");
            S.add(-20);
            if (player.car) player.car.speed = 0;
            const a = rand() * Math.PI * 2;
            car.pos.set(q.x + Math.cos(a) * 260, 0, q.z + Math.sin(a) * 260);
            car.pos.x = Math.max(-WORLD + 50, Math.min(WORLD - 50, car.pos.x));
            car.pos.z = Math.max(-WORLD + 50, Math.min(WORLD - 50, car.pos.z));
            if (S.exposed) finish(true);
          }
        });
      },
      cleanup: () => hunters.forEach((car) => { scene.remove(car.mesh); cars.splice(cars.indexOf(car), 1); }),
    };
  },

  free: () => ({
    title: "Atlanta, 1946",
    objective: ["Drive around. Press *Esc* for the menu."],
    markers: [],
  }),

  inside: () => {
    const ox = 1600, oz = 1600;
    const len = 36;
    const z0 = oz - len / 2, z1 = oz + len / 2;
    const hall = new THREE.Group();
    const wallM = new THREE.MeshLambertMaterial({ color: 0xe7e2d6 });
    const floorM = new THREE.MeshLambertMaterial({ color: 0x6a5344 });
    const doorM = new THREE.MeshLambertMaterial({ color: 0x3a2a1c });
    const trimM = new THREE.MeshLambertMaterial({ color: 0xcfc8ba });
    const rugM = new THREE.MeshLambertMaterial({ color: 0x6a1a2a });
    const floor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, len), floorM);
    floor.position.set(ox, 0.1, oz);
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, len), wallM);
    ceiling.position.set(ox, 3.5, oz);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, len - 3), rugM);
    rug.position.set(ox, 0.22, oz);
    hall.add(floor, ceiling, rug);
    const wall = (x, y, z, w, h, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM);
      m.position.set(x, y, z);
      hall.add(m);
    };
    wall(ox - 3.05, 1.7, oz, 0.3, 3.4, len);
    wall(ox + 3.05, 1.7, oz, 0.3, 3.4, len);
    wall(ox, 1.7, z0, 6.4, 3.4, 0.3);
    wall(ox, 1.7, z1, 6.4, 3.4, 0.3);
    const addDoor = (x, z, yaw) => {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = yaw;
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.35, 0.08), doorM);
      leaf.position.y = 1.22;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.1, 0.1), trimM);
      top.position.y = 2.45;
      const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.1), trimM);
      sideL.position.set(-0.58, 1.22, 0);
      const sideR = sideL.clone();
      sideR.position.x = 0.58;
      g.add(leaf, top, sideL, sideR);
      hall.add(g);
    };
    const spots = [-12, -4, 4, 12];
    for (const dz of spots) {
      addDoor(ox - 2.88, oz + dz, Math.PI / 2);
      addDoor(ox + 2.88, oz + dz, Math.PI / 2);
    }
    addDoor(ox, z0 + 0.22, 0);
    addDoor(ox, z1 - 0.22, 0);
    for (const dz of [-10, 0, 10]) {
      const lamp = new THREE.PointLight(0xfff1d4, 10, 12, 1.5);
      lamp.position.set(ox, 3.15, oz + dz);
      hall.add(lamp);
    }
    scene.add(hall);
    const boxes = [];
    const box = (minX, maxX, minZ, maxZ) => {
      const b = { minX, maxX, minZ, maxZ };
      colliders.push(b);
      boxes.push(b);
    };
    box(ox - 3.3, ox - 2.8, z0, z1);
    box(ox + 2.8, ox + 3.3, z0, z1);
    box(ox - 3.3, ox + 3.3, z0 - 0.3, z0 + 0.2);
    box(ox - 3.3, ox + 3.3, z1 - 0.2, z1 + 0.3);
    teleport(ox, z0 + 3.2, 0);
    let told = 0;
    const shut = () => {
      const now = performance.now();
      if (now - told > 1400) {
        told = now;
        ui.toast("This door will not open.");
      }
      return false;
    };
    const markers = [];
    for (const side of [-1, 1]) {
      for (const dz of spots) {
        markers.push({ pos: { x: ox + side * 2.15, z: oz + dz }, r: 1.05, onEnter: shut });
      }
    }
    markers.push({ pos: { x: ox, z: z1 - 1.7 }, r: 1.2, onEnter: () => openDialogue("vote_chamber") });
    let fit = false;
    return {
      title: "Save the World",
      objective: ["Find the room the bill is being passed in."],
      markers,
      update() {
        player.model.root.position.y = 0;
        if (fit) return;
        fit = true;
        for (const m of stage.markers) {
          const beam = m.mesh.children[0];
          beam.scale.y = 0.08;
          beam.position.y = 1.6;
        }
      },
      cleanup: () => {
        scene.remove(hall);
        for (const b of boxes) {
          const i = colliders.indexOf(b);
          if (i >= 0) colliders.splice(i, 1);
        }
      },
    };
  },

  tokirk: () => ({
    title: "Save Kirk",
    objective: ["Get in the green car. Press *E*.", "Take the *highway* south.", "It turns east. The university is at the end."],
    markers: [{
      pos: { x: LM.kirk.x, z: LM.kirk.z + 36 },
      r: 14,
      onEnter: () => {
        if (player.car) {
          ui.toast("Get out of the car.");
          return false;
        }
        openDialogue("kirk_arrived");
      },
    }],
  }),

  debate: () => {
    const K = LM.kirk;
    utahSky(true);
    const sun = new THREE.DirectionalLight(0xfff6df, 2.5);
    sun.position.set(K.x + 18, 88, K.z + 36);
    sun.target.position.set(K.x, 1, K.z);
    scene.add(sun, sun.target);
    const clouds = new THREE.Group();
    const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    for (let i = 0; i < 7; i++) {
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(5 + (i % 3) * 1.4, 8, 6), cloudM);
      cloud.scale.set(2.6, 0.42, 1.15);
      cloud.position.set(K.x + (i - 3) * 18, 28 + (i % 3) * 4, K.z + 8 - (i % 3) * 10);
      clouds.add(cloud);
    }
    scene.add(clouds);
    const inGate = !S.has("kirkIn");
    const atRope = S.has("kirkIn") && !S.has("kirkClose");
    const beside = S.has("kirkClose");
    const guards = [];
    const post = (x, z, range) => {
      const g = new Guard(scene, [{ x, z }, { x, z }], 0);
      g.range = range;
      g.cone.scale.set(range / 13, 1, range / 13);
      guards.push(g);
    };
    if (inGate) {
      post(K.x - 2.5, K.z + 21.2, 8.5);
      post(K.x + 2.5, K.z + 21.2, 8.5);
    } else if (atRope) post(K.x + 2.4, K.z + 4.3, 6.5);
    let told = 0;
    const blocked = () => {
      if (!guards.some((g) => g.sees(player.pos))) return false;
      const now = performance.now();
      if (now - told > 3500) {
        told = now;
        ui.toast("A guard can see you. Walk wide.");
      }
      return true;
    };
    const markers = inGate
      ? [
        { pos: { x: K.x, z: K.z + 23.4 }, r: 2.2, onEnter: () => openDialogue("kirk_gate") },
        { pos: { x: K.x - 14.6, z: K.z + 12.5 }, r: 2.1, onEnter: () => (blocked() ? false : openDialogue("kirk_snuck")) },
      ]
      : atRope
        ? [
          { pos: { x: K.x, z: K.z + 5.5 }, r: 2, onEnter: () => openDialogue("kirk_rope") },
          { pos: { x: K.x - 12, z: K.z + 2 }, r: 2.5, onEnter: () => (blocked() ? false : openDialogue("kirk_back")) },
        ]
        : [{ pos: { x: K.x + 0.8, z: K.z + 1.8 }, r: 2.2, onEnter: () => openDialogue("kirk_stand") }];
    return {
      title: "Save Kirk",
      objective: inGate
        ? ["Get into the debate.", "Tell them you are Kirk's bodyguard.", "Or sneak in on the *right side*."]
        : atRope
          ? ["Get to the tent.", "Talk your way past the rope.", "Or sneak around the back."]
          : ["Stand beside Kirk."],
      markers,
      guards,
      update(dt) {
        guards.forEach((g) => g.update(dt));
        ui.detect(!player.car && guards.some((g) => g.sees(player.pos)) ? 0.45 : 0);
        if (stage?.markers) {
          for (const m of stage.markers) {
            const beam = m.mesh?.children?.[0];
            if (beam && beam.scale.y > 0.2) {
              beam.scale.y = 0.035;
              beam.position.y = 1.1;
            }
          }
        }
      },
      cleanup: () => {
        utahSky(false);
        scene.remove(sun);
        scene.remove(sun.target);
        scene.remove(clouds);
        guards.forEach((g) => g.remove(scene));
        ui.detect(null);
      },
    };
  },

  plaza: () => {
    const women = rallyCrowd();
    const door = LM.congressDoor;
    const open = S.has("doorOpen");
    const gates = scene.userData.congressDoors;
    if (gates && open) {
      gates.left.rotation.y = -1.45;
      gates.right.rotation.y = 1.45;
    }
    const face = Math.PI;
    const spread = open ? 8.5 : 5;
    const guards = [
      new Guard(scene, [{ x: door.x - spread, z: door.z }, { x: door.x - spread, z: door.z }], face),
      new Guard(scene, [{ x: door.x + spread, z: door.z }, { x: door.x + spread, z: door.z }], face),
    ];
    guards.forEach((g) => {
      g.range = open ? 0 : 12;
      g.cone.visible = !open;
      if (!open) g.cone.scale.set(12 / 13, 1, 12 / 13);
    });
    let told = 0;
    return {
      title: "Save the World",
      objective: open
        ? ["Find the room the bill is being passed in.", "The front door is open. Walk through."]
        : [
          "Find a way in.",
          "Sneak in on the *right side* path.",
          "Or walk up to a guard. Talk your way in, or try to bribe him.",
        ],
      markers: open
        ? [{ pos: { x: door.x, z: door.z + 6 }, r: 1.7, onEnter: () => setStage("inside") }]
        : [
          {
            pos: door,
            r: 3.2,
            onEnter: () => openDialogue("vote_gate"),
          },
          {
            pos: LM.congressSide,
            r: 2.6,
            onEnter: () => {
              if (guards.some((g) => g.sees(player.pos))) {
                const now = performance.now();
                if (now - told > 3500) {
                  told = now;
                  ui.toast("A guard can see you. Walk wide.");
                }
                return false;
              }
              openDialogue("vote_snuck");
            },
          },
        ],
      guards,
      update(dt) {
        guards.forEach((g) => g.update(dt));
        const seen = !player.car && guards.some((g) => g.sees(player.pos));
        ui.detect(seen ? 0.45 : 0);
        women.forEach((m, i) => {
          const s = Math.sin(gameTime * 3.1 + i);
          m.body.position.y = Math.abs(Math.sin(gameTime * 2.4 + i)) * 0.045;
          m.armL.rotation.x = -2.15 + s * 0.22;
          m.armR.rotation.x = -2.15 - s * 0.22;
          m.armL.rotation.z = 0.25;
          m.armR.rotation.z = -0.25;
          if (m.head) m.head.rotation.x = -0.12 + s * 0.06;
        });
      },
      cleanup: () => {
        guards.forEach((g) => g.remove(scene));
        women.forEach((m) => scene.remove(m.root));
        ui.detect(null);
      },
    };
  },

  gop: () => ({
    title: "Storm the capitol",
    objective: ["Become a republican.", "Walk into the *Republican Store*.", "Talk to the clerk inside."],
    markers: [{
      pos: LM.gop,
      r: 3.2,
      onEnter: () => {
        if (player.car) {
          ui.toast("Get out of the car.");
          return false;
        }
        openDialogue("storm_shop");
      },
    }],
  }),

  stormdrive: () => {
    if (!stormRandy) spawnStormCrowd();
    let atCapitol = false;
    return {
      title: "Storm the capitol",
      objective: ["Get in the *old truck* out front.", "The marker is on the truck."],
      markers: [{
        pos: { x: LM.gopTruck.x, z: LM.gopTruck.z },
        r: 4,
        onEnter: () => {
          if (!atCapitol) return false;
          if (!stormTruck) return false;
          const nearTruck = Math.hypot(stormTruck.pos.x - LM.capitol.x, stormTruck.pos.z - LM.capitol.z) < 34;
          if (player.car && player.car !== stormTruck) {
            ui.toast("Get in the old truck.");
            return false;
          }
          if (!player.car && !nearTruck) {
            ui.toast("Bring the old truck.");
            return false;
          }
          if (player.car) {
            ui.toast("Get out of the truck.");
            return false;
          }
          openDialogue("storm_meet");
        },
      }],
      update() {
        if (atCapitol || player.car !== stormTruck) return;
        atCapitol = true;
        const m = stage.markers[0];
        scene.remove(m.mesh);
        m.pos = { x: LM.capitol.x, z: LM.capitol.z };
        m.r = 14;
        m.mesh = makeMarker(m.pos, m.r);
        m.inside = false;
        routeCache = null;
        ui.setObjective(["Drive the old truck to the *Capitol*.", "Get out and walk into the group."]);
      },
    };
  },

  stormrush: () => {
    const c = LM.capitolHall;
    if (!stormRandy) spawnStormCrowd();
    player.health = 100;
    ui.setHealth(100);
    const stairGuards = [
      capitolGuard(c.x - 1.2, c.z + 0.4, 0),
      capitolGuard(c.x + 1.3, c.z - 2.4, 1),
      capitolGuard(c.x, c.z - 5.2, 2),
    ];
    const roomGuards = [
      capitolGuard(c.x - 14, c.z - 12.8, 3),
      capitolGuard(c.x + 14, c.z - 12.8, 4),
      capitolGuard(c.x, c.z - 13.6, 5),
    ];
    const foes = [...stairGuards, ...roomGuards];
    const biden = makeHuman({ coat: 0x1a2744, pants: 0x1c2430, skin: 0xe6c0a0, hat: false, hair: 0xc8c8c8, hairStyle: "short", shirt: 0xf4f1ea, tieColor: 0x9c1c1c });
    biden.root.position.set(c.x - 6, LM.capitolUpper, c.z - 19.2);
    biden.root.rotation.y = 0;
    scene.add(biden.root);
    scene.userData.standingBiden = biden;
    const inside = [];
    const rooms = [
      { x: c.x - 22, z: c.z + 5.5 }, { x: c.x - 17, z: c.z + 7 }, { x: c.x - 20, z: c.z + 3.2 },
      { x: c.x - 23, z: c.z - 4.6 }, { x: c.x - 18, z: c.z - 3.4 },
      { x: c.x + 22, z: c.z + 5.5 }, { x: c.x + 17, z: c.z + 7 }, { x: c.x + 20, z: c.z + 3.2 },
      { x: c.x + 23, z: c.z - 4.6 }, { x: c.x + 18, z: c.z - 3.4 },
      { x: c.x - 4, z: c.z + 8 }, { x: c.x + 4, z: c.z + 7.2 },
    ];
    rooms.forEach((home, i) => {
      const red = i % 2 === 0;
      const m = makeHuman({
        coat: red ? 0x9c1c1c : 0x1a2744,
        pants: red ? 0x2a3344 : 0x1a1c22,
        skin: i % 3 === 0 ? 0xc9966e : 0xe6c0a0,
        hat: true, cap: true, hatColor: red ? 0xc41e3a : 0x142033,
        hair: 0x2a2420, hairStyle: "short",
        build: i % 5 === 0 ? "broad" : "average",
      });
      m.root.position.set(home.x, groundHeight(home.x, home.z), home.z);
      m.home = home;
      scene.add(m.root);
      inside.push(m);
    });
    let wait = 7;
    let said = false;
    let rushed = false;
    let indoors = false;
    return {
      title: "Storm the capitol",
      objective: ["Get ready.", "They run in a few seconds.", "Then stay with them."],
      markers: [{
        pos: { x: c.x - 4, z: c.z - 19 },
        r: 3.2,
        onEnter: () => {
          if (player.pos.y < 6) return false;
          openDialogue("storm_biden");
        },
      }],
      foes,
      update(dt) {
        foes.forEach((f) => f.update(dt, player.pos, (dmg) => {
          player.health -= dmg;
          player.prevHealth = player.health + dmg;
          ui.setHealth(player.health);
          audio.sfx("punch");
          camShake = 0.22;
        }));
        inside.forEach((m, i) => {
          const bob = Math.sin(gameTime * 3.4 + i);
          m.root.position.x = m.home.x + Math.sin(gameTime * 0.8 + i) * 0.8;
          m.root.position.z = m.home.z + Math.sin(gameTime * 1.1 + i) * 0.5;
          m.root.position.y = groundHeight(m.root.position.x, m.root.position.z);
          m.root.rotation.y = i % 2 ? 0.6 : Math.PI - 0.4;
          m.posed = true;
          m.armL.rotation.x = -1 + bob * 0.8;
          m.armR.rotation.x = -1 - bob * 0.8;
        });
        if (wait > 0) {
          wait -= dt;
          ui.setObjective(["Get ready.", `${Math.max(1, Math.ceil(wait))} seconds.`, "Then you all run."]);
        } else {
          if (!rushed) {
            rushed = true;
            ui.setObjective(["Run with them.", "Through the *gates*, up the *stairs*, through the *door*.", "Then find *Biden's room* on the second floor."]);
          }
          const pack = [stormRandy, ...stormCrowd].filter(Boolean);
          pack.forEach((m, i) => marchPerson(m, dt, i === 0 ? 6.4 : 5.6));
          if (!said && stormRandy && stormRandy.root.position.z < c.z + 20) {
            said = true;
            ui.bark("Randy (fat guy)", "Last one up's a democrat!");
          }
          const door = scene.userData.capitolDoor;
          if (door && stormRandy && stormRandy.root.position.z < c.z + 14) door.rotation.y += (-1.35 - door.rotation.y) * Math.min(1, dt * 3);
        }
        if (!indoors && player.pos.z < c.z + 11.5 && Math.abs(player.pos.x - c.x) < 26) {
          indoors = true;
          audio.music("riot");
        }
        if (player.health <= 0) {
          player.health = 100;
          player.prevHealth = 100;
          ui.setHealth(100);
          ui.toast("They knocked you down.");
        }
      },
      cleanup: () => {
        foes.forEach((f) => scene.remove(f.model.root));
        inside.forEach((m) => scene.remove(m.root));
        if (scene.userData.standingBiden === biden) scene.remove(biden.root);
        scene.userData.standingBiden = null;
      },
    };
  },

  bidenfight: () => {
    const c = LM.capitolHall;
    player.health = 100;
    ui.setHealth(100);
    if (scene.userData.standingBiden) scene.userData.standingBiden.root.visible = false;
    const boss = new Brawler(scene, c.x, c.z - 15.4, 0x1a2744, 0, {
      boss: true,
      hp: 240,
      model: makeHuman({ coat: 0x1a2744, pants: 0x1c2430, skin: 0xe6c0a0, hat: false, hair: 0xc8c8c8, hairStyle: "short", shirt: 0xf4f1ea, tieColor: 0x9c1c1c }),
    });
    let over = false;
    return {
      title: "Storm the capitol",
      objective: ["Beat *Biden*.", "Press *F* or click. *G* kicks."],
      markers: [],
      foes: [boss],
      update(dt) {
        if (over) return;
        boss.update(dt, player.pos, (dmg) => {
          player.health -= dmg;
          player.prevHealth = player.health + dmg;
          ui.setHealth(player.health);
          audio.sfx("punch");
          camShake = 0.28;
        });
        if (boss.state === "dead") {
          over = true;
          boss.model.root.visible = false;
          setTimeout(() => openDialogue("storm_spare"), 700);
        } else if (player.health <= 0) {
          over = true;
          boss.model.root.visible = false;
          openDialogue("storm_lost");
        }
      },
      cleanup: () => {
        scene.remove(boss.model.root);
      },
    };
  },
};

// ---------- cars ----------
let respawnCar = null;
function wreckCar(car) {
  if (car.wrecked) return;
  const mine = player.car === car;
  car.wrecked = true;
  car.kind = "wreck";
  car.speed = 0;
  car.mesh.rotation.z = Math.random() < 0.5 ? 1.05 : -1.05;
  car.mesh.position.y += 0.5;
  if (mine) {
    exitCar(true);
    car.wrecked = true;
    car.kind = "wreck";
    respawnCar = car;
    ui.toast("The car is totaled.");
  }
}
function respawnVehicle() {
  const car = respawnCar;
  if (!car) return;
  car.wrecked = false;
  car.hull = 100;
  car.speed = 0;
  car.slip = 0;
  car.kind = car === myCar ? "parked" : "free";
  car.mesh.rotation.z = 0;
  car.mesh.rotation.x = 0;
  car.mesh.position.y = bridgeHeight(car.pos.x, car.pos.z);
  respawnCar = null;
  ui.toast("The car is back.");
}
function offerRespawn() {
  if (!respawnCar || player.car) return false;
  const d = Math.hypot(respawnCar.pos.x - player.pos.x, respawnCar.pos.z - player.pos.z);
  if (d > 4.2) return false;
  ui.prompt("Press E to respawn vehicle");
  if (pressed.has("KeyE")) respawnVehicle();
  return true;
}

function enterCar(car) {
  if (car.wrecked || car.kind === "wreck") {
    ui.toast("That car is totaled.");
    return;
  }
  if (car.kind === "traffic") {
    const t = traffic.find((x) => x.car === car);
    if (t) t.active = false;
    const npc = randomCivilian();
    const left = new THREE.Vector3(Math.cos(car.heading), 0, -Math.sin(car.heading));
    npc.root.position.copy(car.pos).addScaledVector(left, 1.8);
    scene.add(npc.root);
    fleeing.push({ m: npc, t: 6, dir: Math.atan2(left.x, left.z) });
    ui.toast("You took the car");
  }
  car.kind = "player";
  player.car = car;
  player.model.root.visible = false;
}

function exitCar(silent = false) {
  const car = player.car;
  const left = new THREE.Vector3(Math.cos(car.heading), 0, -Math.sin(car.heading));
  player.pos.copy(car.pos).addScaledVector(left, 2.2);
  resolveCircle(player.pos, 0.35);
  player.heading = car.heading;
  car.kind = car === myCar ? "parked" : "free";
  car.speed = silent ? 0 : car.speed;
  player.car = null;
  player.model.root.visible = true;
  audio.engine(null);
}

function nearestCar(maxD) {
  let best = null, bd = maxD;
  for (const c of cars) {
    if (c.kind === "locked" || c.kind === "wreck" || c.wrecked) continue;
    const d = Math.hypot(c.pos.x - player.pos.x, c.pos.z - player.pos.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// ---------- update ----------
let camShake = 0;
const camTarget = new THREE.Vector3();

function shotBlocked(x0, z0, x1, z1) {
  for (let t = 0.25; t <= 0.75; t += 0.25) {
    const x = x0 + (x1 - x0) * t;
    const z = z0 + (z1 - z0) * t;
    for (const b of colliders) {
      if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) return true;
    }
  }
  return false;
}
function fireGun() {
  const wpn = WEAPONS[weapon];
  player.punchCool = wpn.gun === "shotgun" ? 0.55 : 0.28;
  player.model.punchT = 0.12;
  player.model.punchDur = 0.12;
  audio.sfx("shot");
  camShake = 0.08;
  const f = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
  const origin = player.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
  let hit = false;
  const consider = (actor) => {
    if (!actor || actor.state === "dead") return;
    const dx = actor.pos.x - player.pos.x, dz = actor.pos.z - player.pos.z;
    const along = dx * f.x + dz * f.z;
    const side = Math.abs(dx * f.z - dz * f.x);
    if (along < 0.8 || along > wpn.reach || side > wpn.spread) return;
    if (shotBlocked(player.pos.x, player.pos.z, actor.pos.x, actor.pos.z)) return;
    const res = actor.hurt(wpn.dmg[0], f.x, f.z);
    if (res === "dead") noteKill();
    hit = true;
  };
  for (const foe of stage?.foes || []) consider(foe);
  for (const p of peds) consider(p);
  const len = hit ? Math.min(wpn.reach, 14) : Math.min(wpn.reach, 12);
  const geo = new THREE.BufferGeometry().setFromPoints([
    origin,
    origin.clone().addScaledVector(f, len),
  ]);
  const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffe7a0 }));
  line.userData.life = 0.07;
  scene.add(line);
  shots.push(line);
  if (hit) {
    combo++;
    comboT = 1.2;
  }
}
function nearestPed(maxD) {
  let best = null, bd = maxD;
  for (const p of peds) {
    if (!p.model.root.visible || p.state === "dead" || p.robbed) continue;
    const d = Math.hypot(p.pos.x - player.pos.x, p.pos.z - player.pos.z);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
function onClubStair(pos) {
  const dx = pos.x - LM.diddy.x;
  const dz = pos.z - LM.diddy.z;
  return Math.abs(dx) < 1.7 && dz > -1.05 && dz < 4;
}
function nearClubDoor(pos) {
  const dx = pos.x - LM.diddy.x;
  const dz = pos.z - LM.diddy.z;
  return Math.abs(dx) < 3.2 && dz > -2.6 && dz < -0.5;
}
function offerClub() {
  if (player.car || clubPaid || !nearClubDoor(player.pos)) return false;
  ui.prompt(`Cover is $${COVER}. You have $${cash}. Press E`);
  if (!pressed.has("KeyE")) return true;
  if (cash < COVER) {
    ui.toast(`You need $${COVER}.`);
    ui.bark("Door", "Cover is eighty dollars.");
    return true;
  }
  addCash(-COVER);
  clubPaid = true;
  ui.toast("You're in.");
  audio.sfx("item");
  ui.prompt(null);
  return true;
}
function nextGun() {
  for (let i = 0; i < WEAPONS.length; i++) if (WEAPONS[i].price && !owned.has(i)) return i;
  return -1;
}
function offerGuns() {
  const spot = scene.userData.gunCounter;
  if (!spot || player.car) return false;
  if (Math.hypot(player.pos.x - spot.x, player.pos.z - spot.z) > 2.3) return false;
  const idx = nextGun();
  if (idx < 0) {
    ui.prompt(`You already have the guns. You have $${cash}.`);
    return true;
  }
  const w = WEAPONS[idx];
  ui.prompt(`${w.name} $${w.price}. You have $${cash}. Press E`);
  if (!pressed.has("KeyE")) return true;
  if (cash < w.price) {
    ui.toast(`You need $${w.price}.`);
    return true;
  }
  addCash(-w.price);
  owned.add(idx);
  equipWeapon(idx);
  ui.toast(`You bought the ${w.name.toLowerCase()}.`);
  audio.sfx("item");
  return true;
}
function offerRob() {
  if (player.car) return false;
  const ped = nearestPed(1.7);
  if (!ped) return false;
  ui.prompt("Press E to rob");
  if (!pressed.has("KeyE")) return true;
  const take = 40 + Math.floor(Math.random() * 51);
  ped.robbed = true;
  ped.flee = 8;
  const dx = ped.pos.x - player.pos.x, dz = ped.pos.z - player.pos.z;
  const d = Math.hypot(dx, dz) || 1;
  ped.vx = (dx / d) * 3.2;
  ped.vz = (dz / d) * 3.2;
  ped.stagger = 0.35;
  addCash(take);
  ui.toast(`You took $${take}.`);
  audio.sfx("item");
  return true;
}
function inGunShop(pos) {
  const g = LM.gun;
  return Math.abs(pos.x - g.x) < 6.2 && Math.abs(pos.z - g.z) < 5.6;
}
function inClub(pos) {
  const c = LM.diddy;
  return Math.abs(pos.x - c.x) < 8.3 && Math.abs(pos.z - c.z) < 7.4;
}
function spendingHere(pos) {
  return inGunShop(pos) || inClub(pos) || nearClubDoor(pos);
}
function nearestBody(reach) {
  let best = null;
  let bestD = reach;
  const take = (actor) => {
    if (!actor || actor.state === "dead" || !actor.pos) return;
    const d = Math.hypot(actor.pos.x - player.pos.x, actor.pos.z - player.pos.z);
    if (d < bestD) { bestD = d; best = actor; }
  };
  for (const foe of stage?.foes || []) take(foe);
  for (const p of peds) take(p);
  return best;
}
function aimAssist(reach) {
  const actor = nearestBody(reach);
  if (!actor) return false;
  player.heading = Math.atan2(actor.pos.x - player.pos.x, actor.pos.z - player.pos.z);
  return true;
}
function clubVolume(pos) {
  const d = Math.hypot(pos.x - LM.diddy.x, pos.z - LM.diddy.z);
  if (pos.y < -0.8 && d < 14) return 1;
  if (d > 42) return 0;
  const u = 1 - d / 42;
  return u * u * 0.42;
}
function updatePlayer(dt) {
  if (player.health < (player.prevHealth ?? player.health)) player.hurtCool = 4;
  player.prevHealth = player.health;
  if (player.hurtCool > 0) player.hurtCool -= dt;
  else if (started && player.health > 0 && player.health < 100) {
    player.health = Math.min(100, player.health + 11 * dt);
    player.prevHealth = player.health;
    ui.setHealth(player.health);
  }
  if (comboT > 0) {
    comboT -= dt;
    if (comboT <= 0) combo = 0;
  }
  if (player.car) {
    const car = player.car;
    const input = {
      throttle: keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0,
      brake: keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0,
      steer: (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) - (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0),
      handbrake: keys.has("Space"),
    };
    const impact = car.drive(dt, input, car.topSpeed);
    if (car.justSmashed) {
      car.justSmashed = false;
      ui.toast("The light pole is down.");
      audio.sfx("crash");
      camShake = 0.45;
    }
    if (car.hull <= 0) {
      wreckCar(car);
      return;
    }
    if (impact > 5) { audio.sfx("crash"); camShake = Math.min(0.5, impact / 40); }
    for (const o of cars) {
      if (o === car) continue;
      const sep = separateCars(car, o);
      if (!sep) continue;
      car.pos.x += sep.nx * sep.overlap;
      car.pos.z += sep.nz * sep.overlap;
      const vx = Math.sin(car.heading) * car.speed;
      const vz = Math.cos(car.heading) * car.speed;
      if (-(vx * sep.nx + vz * sep.nz) > 4) {
        audio.sfx("crash");
        camShake = 0.3;
        car.speed *= -0.3;
      }
      car.sync(0);
    }
    for (const p of peds) runOver(p, car);
    for (const foe of stage?.foes || []) runOver(foe, car);
    for (const foe of klanHunters) runOver(foe, car);
    if (pressed.has("KeyE") && Math.abs(car.speed) < 6 && stage?.id !== "ride") exitCar();
    if (pressed.has("KeyH")) audio.sfx("horn");
    audio.engine(car.speed / car.topSpeed);
    ui.speed(car.speed);
    ui.prompt(null);
    ui.showPurse(false);
    return;
  }
  ui.speed(null);
  const fwd = new THREE.Vector3(Math.sin(camYaw), 0, Math.cos(camYaw));
  const right = new THREE.Vector3(-Math.cos(camYaw), 0, Math.sin(camYaw));
  const mv = new THREE.Vector3();
  if (keys.has("KeyW") || keys.has("ArrowUp")) mv.add(fwd);
  if (keys.has("KeyS") || keys.has("ArrowDown")) mv.sub(fwd);
  if (keys.has("KeyD") || keys.has("ArrowRight")) mv.add(right);
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mv.sub(right);
  const moving = mv.lengthSq() > 0;
  const speed = moving ? (keys.has("ShiftLeft") || keys.has("ShiftRight") ? 7.5 : 4.2) : 0;
  if (moving) {
    mv.normalize();
    player.heading = lerpAngle(player.heading, Math.atan2(mv.x, mv.z), dt * 12);
    player.pos.addScaledVector(mv, speed * dt);
  }
  resolveCircle(player.pos, 0.35);
  pushOut(player.pos, 0.35);
  for (const c of cars) separateFromCar(player.pos, 0.35, c);
  if (pressed.has("Space") && player.jump <= 0.001) player.vy = 5.2;
  player.vy -= 15 * dt;
  player.jump = Math.max(0, player.jump + player.vy * dt);
  if (player.jump === 0) player.vy = 0;

  player.punchCool -= dt;
  const wantKick = pressed.has("KeyG") || pressed.has("Kick");
  const wantPunch = pressed.has("KeyF") || pressed.has("Punch");
  if (wantKick && player.punchCool <= 0 && !player.car) {
    aimAssist(2.6);
    player.model.kickDur = 0.48;
    player.model.kickT = 0.48;
    player.punchCool = 0.5;
    const f = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
    let hit = false;
    const boot = (actor) => {
      if (!actor || actor.state === "dead") return;
      const down = actor.state === "out" || (actor.fallen || 0) > 0.4;
      const dx = actor.pos.x - player.pos.x, dz = actor.pos.z - player.pos.z, d = Math.hypot(dx, dz);
      const reach = down ? 2.6 : 2.45;
      const facing = (dx * f.x + dz * f.z) / (d || 1);
      if (d < reach && facing > 0.2) {
        const res = actor.hurt(down ? WEAPONS[weapon].kick + 6 : WEAPONS[weapon].kick, f.x, f.z);
        if (res === "dead") noteKill();
        hit = true;
      }
    };
    for (const foe of stage?.foes || []) boot(foe);
    for (const p of peds) boot(p);
    if (hit) {
      combo++;
      comboT = 1.5;
      ui.comboFlash(combo, "kick");
      audio.sfx("kick");
      camShake = 0.16;
    }
  } else if (wantPunch && player.punchCool <= 0 && !player.car && WEAPONS[weapon].gun) {
    aimAssist(3.2);
    fireGun();
  } else if (wantPunch && player.punchCool <= 0 && !player.car) {
    aimAssist(WEAPONS[weapon].reach);
    const step = Math.min(combo, 2);
    const style = PUNCH_STYLES[step];
    player.model.punchStyle = style;
    player.model.punchDur = style === "hook" ? 0.34 : style === "cross" ? 0.26 : 0.2;
    player.model.punchT = player.model.punchDur;
    player.punchCool = 0.36;
    const f = new THREE.Vector3(Math.sin(player.heading), 0, Math.cos(player.heading));
    const wpn = WEAPONS[weapon];
    const dmg = wpn.dmg[step];
    let hit = false;
    const swing = (actor, reach) => {
      if (!actor || actor.state === "dead") return;
      const dx = actor.pos.x - player.pos.x, dz = actor.pos.z - player.pos.z, d = Math.hypot(dx, dz);
      if (d < reach && (dx * f.x + dz * f.z) / (d || 1) > 0.25) {
        const res = actor.hurt(dmg, f.x, f.z);
        if (res === "dead") noteKill();
        hit = true;
      }
    };
    for (const foe of stage?.foes || []) swing(foe, wpn.reach);
    for (const p of peds) swing(p, wpn.reach - 0.2);
    if (hit) {
      combo++;
      comboT = 1.5;
      ui.comboFlash(combo, style);
      audio.sfx("punch");
      camShake = 0.12;
    }
  }

  if (!player.car && !clubPaid && onClubStair(player.pos)) player.pos.z = LM.diddy.z - 1.28;
  player.pos.y = groundHeight(player.pos.x, player.pos.z) + bridgeHeight(player.pos.x, player.pos.z) + player.jump;
  player.model.root.position.copy(player.pos);
  player.model.root.rotation.y = player.heading;
  player.model.animate(dt, speed);
  ui.showPurse(spendingHere(player.pos));

  const near = stage?.id === "ledger" || stage?.id === "fight" ? null : nearestCar(3.4);
  if (near) {
    ui.prompt(near.kind === "traffic" ? "Press E to take this car" : "Press E to drive");
    if (pressed.has("KeyE")) enterCar(near);
  } else if (!offerRespawn() && stage?.id !== "ledger") {
    const used = offerClub() || offerGuns() || offerRob();
    if (!used) ui.prompt(null);
  }
}

function updateMarkers() {
  if (!stage) return;
  const inCar = !!player.car;
  for (const m of stage.markers) {
    const d2 = dist2(m.pos);
    const r = inCar ? m.r + 3 : m.r;
    m.mesh.children[0].material.opacity = Math.min(0.22, Math.max(0.03, (Math.sqrt(d2) - m.r) / 60));
    const inside = d2 < r * r;
    if (klanWanted && inside && m.onEnter) {
      if (!m.inside) ui.toast("Wanted. You cannot continue this mission.");
      m.inside = true;
      continue;
    }
    if (inside && !m.inside && m.onEnter && (!inCar || m.fast || Math.abs(player.car.speed) < 8)) {
      m.inside = true;
      const res = m.onEnter();
      if (res === false) m.inside = false;
      return;
    }
    if (!inside) m.inside = false;
  }
}

function updateCamera(dt) {
  const tgt = player.car ? player.car.pos : player.pos;
  const inCar = !!player.car;
  if (inCar && performance.now() - lastMouse > 1500 && Math.abs(player.car.speed) > 2) {
    const want = player.car.speed >= 0 ? player.car.heading : player.car.heading + Math.PI;
    camYaw = lerpAngle(camYaw, want, dt * 2.5);
  }
  const lift = inCar ? bridgeHeight(tgt.x, tgt.z) : tgt.y;
  camTarget.lerp(new THREE.Vector3(tgt.x, (inCar ? 1.6 : 1.55) + lift, tgt.z), Math.min(1, dt * 12));
  let dist = inCar ? 9 : 5;
  const dir = new THREE.Vector3(Math.sin(camYaw) * Math.cos(camPitch), -Math.sin(camPitch), Math.cos(camYaw) * Math.cos(camPitch));
  for (let k = 0; k < 6; k++) {
    const p = camTarget.clone().addScaledVector(dir, -dist);
    if (!colliders.some((b) => p.x > b.minX - 0.3 && p.x < b.maxX + 0.3 && p.z > b.minZ - 0.3 && p.z < b.maxZ + 0.3 && p.y < 60)) break;
    dist *= 0.7;
  }
  camera.position.copy(camTarget).addScaledVector(dir, -dist);
  const floorY = inCar ? 0 : groundHeight(tgt.x, tgt.z);
  camera.position.y = Math.max(floorY + (inCar ? 0.6 : 0.45), camera.position.y);
  for (const c of ceilings) {
    if (camera.position.x < c.minX || camera.position.x > c.maxX || camera.position.z < c.minZ || camera.position.z > c.maxZ) continue;
    if (c.onlyBelow != null && camera.position.y > c.onlyBelow) continue;
    if (camera.position.y > c.y - 0.4) camera.position.y = c.y - 0.4;
  }
  if (camShake > 0) {
    camera.position.x += (Math.random() - 0.5) * camShake;
    camera.position.y += (Math.random() - 0.5) * camShake;
    camShake = Math.max(0, camShake - dt * 1.5);
  }
  camera.lookAt(camTarget);
}

function toggleMap() {
  if (!started || ended || pauseMenu || cinema.active) return;
  mapOpen = !mapOpen;
  ui.showMap(mapOpen);
}

function fmtDist(m) {
  if (m >= 160) return `${(m / 1609.34).toFixed(1)} mi`;
  return `${Math.max(1, Math.round(m * 1.0936))} yd`;
}

let routeCache = null;
function currentRoute() {
  const marks = (stage?.markers || []).filter((m) => m.onEnter || m.quiet);
  if (!marks.length) return null;
  const q = player.car ? player.car.pos : player.pos;
  let wp = marks[0], bd = Infinity;
  for (const m of marks) {
    const d = (m.pos.x - q.x) ** 2 + (m.pos.z - q.z) ** 2;
    if (d < bd) { bd = d; wp = m; }
  }
  if (routeCache && routeCache.wp === wp && Math.hypot(routeCache.x - q.x, routeCache.z - q.z) < 12) return routeCache.route;
  const route = roadRoute(q.x, q.z, wp.pos.x, wp.pos.z);
  routeCache = { wp, x: q.x, z: q.z, route };
  return route;
}

let mmFrame = 0;
function paintNav(ctx, size, zoom, round) {
  const q = player.car ? player.car.pos : player.pos;
  const hd = player.car ? player.car.heading : player.heading;
  const worldSpan = WORLD * 2;
  const scale = (size / worldSpan) * zoom;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  if (round) ctx.arc(size / 2, size / 2, size / 2 - 0.5, 0, Math.PI * 2);
  else ctx.rect(0, 0, size, size);
  ctx.clip();
  ctx.fillStyle = "#101410";
  ctx.fillRect(0, 0, size, size);
  ctx.translate(size / 2, size / 2);
  ctx.scale(scale, scale);
  ctx.drawImage(mapBase.canvas, -WORLD, -WORLD, worldSpan, worldSpan);
  const route = currentRoute();
  if (route) {
    ctx.beginPath();
    route.points.forEach((p, i) => {
      if (i) ctx.lineTo(p.x, p.z); else ctx.moveTo(p.x, p.z);
    });
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(0,0,0,0.7)";
    ctx.lineWidth = 5 / scale;
    ctx.stroke();
    ctx.strokeStyle = "#f0c14a";
    ctx.lineWidth = 2.5 / scale;
    ctx.stroke();
  }
  for (const car of stage?.hunters || []) {
    ctx.fillStyle = "#ff3a2a";
    const s = 4 / scale;
    ctx.fillRect(car.pos.x - s, car.pos.z - s, s * 2, s * 2);
  }
  for (const g of stage?.guards || []) {
    ctx.fillStyle = "#ffb050";
    ctx.beginPath();
    ctx.arc(g.pos.x, g.pos.z, 3 / scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawPlaces(ctx, size, scale, round);
  const toScreen = (p) => [size / 2 + p.x * scale, size / 2 + p.z * scale];
  const lim = size / 2 - (round ? 14 : 22);
  for (const m of stage?.markers || []) {
    if (!m.onEnter && !m.quiet) continue;
    let [x, y] = toScreen(m.pos);
    const ox = x - size / 2, oy = y - size / 2, d = Math.hypot(ox, oy);
    const clamped = d > lim;
    if (clamped) { x = size / 2 + (ox / d) * lim; y = size / 2 + (oy / d) * lim; }
    const waypoint = route && routeCache?.wp === m;
    ctx.fillStyle = m.color === 0x777777 ? "#888" : m.color === 0x7fb8c9 ? "#7fb8c9" : "#e2b65c";
    ctx.beginPath();
    ctx.arc(x, y, waypoint ? 7 : clamped ? 4 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = waypoint ? "#fff" : "#000";
    ctx.lineWidth = waypoint ? 2 : 1;
    ctx.stroke();
    if (waypoint && route) {
      const label = fmtDist(route.meters);
      ctx.font = `${round ? 11 : 16}px Courier New, monospace`;
      ctx.textBaseline = "middle";
      const tw = ctx.measureText(label).width;
      let tx = x + (round ? 9 : 12);
      if (tx + tw > size - 6) tx = x - (round ? 9 : 12) - tw;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#000";
      ctx.strokeText(label, tx, y);
      ctx.fillStyle = "#f4efe4";
      ctx.fillText(label, tx, y);
    }
  }
  ctx.save();
  ctx.beginPath();
  if (round) ctx.arc(size / 2, size / 2, size / 2 - 0.5, 0, Math.PI * 2);
  else ctx.rect(0, 0, size, size);
  ctx.clip();
  const [ax, ay] = toScreen(q);
  ctx.translate(ax, ay);
  ctx.rotate(Math.PI - hd);
  ctx.fillStyle = "#fff";
  const arrow = round ? 1.15 : 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -9 * arrow);
  ctx.lineTo(6 * arrow, 7 * arrow);
  ctx.lineTo(0, 3 * arrow);
  ctx.lineTo(-6 * arrow, 7 * arrow);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

const MAP_PLACES = [
  ["Klavern", () => LM.klavern, "#f4f1ea"],
  ["Capitol", () => LM.capitol, "#e2c56a"],
  ["Congress", () => LM.congress, "#f4f1ea"],
  ["Barber", () => LM.barber, "#e07070"],
  ["Store", () => LM.gop, "#c23b3b"],
  ["Farm", () => LM.farm, "#8fbf6a"],
  ["Kirk", () => LM.kirk, "#7fb8c9"],
  ["Bridge", () => LM.cross, "#d9d4c8"],
  ["Bonfire", () => LM.mountain, "#e07030"],
  ["Phone", () => LM.phone, "#e2b65c"],
  ["Club", () => LM.diddy, "#e070ff"],
  ["Guns", () => LM.gun, "#e8c14a"],
];
function drawPlaces(ctx, size, scale, round) {
  ctx.save();
  ctx.beginPath();
  if (round) ctx.arc(size / 2, size / 2, size / 2 - 1, 0, Math.PI * 2);
  else ctx.rect(0, 0, size, size);
  ctx.clip();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.font = `${round ? 10 : 13}px Georgia, serif`;
  for (const [name, at, color] of MAP_PLACES) {
    const p = at();
    const x = size / 2 + p.x * scale;
    const y = size / 2 + p.z * scale;
    if (x < -12 || y < -12 || x > size + 12 || y > size + 12) continue;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.lineTo(x + 5.5, y);
    ctx.lineTo(x, y + 7);
    ctx.lineTo(x - 5.5, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1;
    ctx.stroke();
    if (round) continue;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#000";
    ctx.strokeText(name, x + 8, y);
    ctx.fillStyle = "#f4efe4";
    ctx.fillText(name, x + 8, y);
  }
  ctx.restore();
}

function drawMinimap() {
  if (mmFrame++ % 2 === 0) paintNav(mm, 200, 1, true);
  if (mapOpen) paintNav(ui.worldMapCtx(), 800, mapZoom, false);
}

function updateWorld(dt) {
  const q = player.car ? player.car.pos : player.pos;
  const obstacles = [q, ...cars.map((c) => c.pos)];
  traffic.forEach((t) => {
    if (cinema.active && Math.abs(t.car.pos.x - q.x) + Math.abs(t.car.pos.z - q.z) > 200) { t.car.mesh.visible = false; return; }
    t.car.mesh.visible = true;
    t.update(dt, obstacles);
    if (!t.car.mesh.visible || Math.abs(t.car.speed) < 4) return;
    for (const p of peds) if (p.model.root.visible) runOver(p, t.car);
  });
  for (let a = 0; a < traffic.length; a++) {
    const A = traffic[a];
    if (!A.car.mesh.visible) continue;
    for (let b = a + 1; b < traffic.length; b++) {
      const B = traffic[b];
      if (!B.car.mesh.visible) continue;
      const dx = A.car.pos.x - B.car.pos.x, dz = A.car.pos.z - B.car.pos.z;
      if (dx * dx + dz * dz > 30) continue;
      const sep = separateCars(A.car, B.car);
      if (!sep) continue;
      const f = B.car.forward();
      const rear = dx * f.x + dz * f.z > 0 ? B : A;
      rear.t -= sep.overlap + 0.8;
      rear.place();
      rear.car.heading = rear.tangent();
      rear.car.sync(0);
    }
  }
  for (const p of peds) {
    const far = Math.abs(p.pos.x - q.x) > 160 || Math.abs(p.pos.z - q.z) > 160;
    p.model.root.visible = !far;
    if (!far) p.update(dt, player.car ? null : player.pos);
  }
  for (let k = fleeing.length - 1; k >= 0; k--) {
    const f = fleeing[k];
    f.t -= dt;
    f.m.root.position.x += Math.sin(f.dir) * 4.5 * dt;
    f.m.root.position.z += Math.cos(f.dir) * 4.5 * dt;
    f.m.root.rotation.y = f.dir;
    f.m.animate(dt, 4.5);
    resolveCircle(f.m.root.position, 0.35);
    if (f.t <= 0) { scene.remove(f.m.root); fleeing.splice(k, 1); }
  }
  const tm = gameTime;
  for (const f of fires) {
    f.userData.flames.forEach((m, i) => m.scale.set(1 + Math.sin(tm * 13 + i) * 0.15, 1 + Math.sin(tm * 17 + i * 2) * 0.25, 1));
    f.userData.light.intensity = 110 + Math.sin(tm * 21) * 25 + Math.random() * 20;
  }
  tickSignals(gameTime);
  const here = player.car ? player.car.pos : player.pos;
  audio.partyHear(clubVolume(here));
  (scene.userData.clubLights || []).forEach((light, i) => {
    const wave = 0.45 + 0.55 * Math.sin(gameTime * 5.5 + i * 1.4);
    light.intensity = (light.userData.base || 8) * wave;
  });
  (scene.userData.clubBulbs || []).forEach((bulb, i) => {
    const s = 0.75 + 0.45 * Math.sin(gameTime * 6.2 + i);
    bulb.scale.setScalar(Math.max(0.4, s));
  });
  (scene.userData.clubDancers || []).forEach((dancer, i) => {
    const root = dancer.root;
    root.position.y = root.userData.baseY + Math.sin(gameTime * 6 + i) * 0.08;
    root.rotation.y = root.userData.face + Math.sin(gameTime * 2.2 + i) * 0.5;
    dancer.animate(dt, 0.35);
  });
  for (let i = shots.length - 1; i >= 0; i--) {
    shots[i].userData.life -= dt;
    if (shots[i].userData.life <= 0) {
      scene.remove(shots[i]);
      shots[i].geometry.dispose();
      shots.splice(i, 1);
    }
  }
  ring.rotation.z += dt * 0.8;
  disc.material.opacity = 0.25 + Math.sin(tm * 3) * 0.1;
  for (const s of scene.userData.riverFlow || []) {
    s.position.x += dt * 6;
    const limit = s.userData.flowLimit || 78;
    if (s.position.x > limit) s.position.x = -limit;
  }
  const pole = scene.userData.barberPole;
  if (pole) pole.material.map.offset.y = (tm * 0.4) % 1;
  const tower = scene.userData.towerLight;
  if (tower) tower.visible = Math.sin(tm * 3) > 0;
}

const clock = new THREE.Clock();
let gameTime = 0;

const filmScene = new THREE.Scene();
const filmCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const filmMat = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 } },
  depthTest: false,
  transparent: true,
  vertexShader: "varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.0,1.0); }",
  fragmentShader: `
    varying vec2 v;
    uniform float t;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){
      float g = hash(v * vec2(960.0, 540.0) + fract(t * 0.37) * 97.0);
      float edge = smoothstep(0.55, 1.25, length((v - 0.5) * vec2(1.2, 1.0)));
      gl_FragColor = vec4(0.0, 0.0, 0.0, edge * 0.28 + g * 0.03);
    }`,
});
filmScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), filmMat));

function render() {
  renderer.autoClear = true;
  renderer.render(scene, camera);
  renderer.autoClear = false;
  filmMat.uniforms.t.value = gameTime * 24;
  renderer.render(filmScene, filmCam);
  renderer.autoClear = true;
}
function frame() {
  requestAnimationFrame(frame);
  tick(Math.min(0.05, clock.getDelta()));
}
function tick(dt) {
  gameTime += dt;
  if (cinema.active) {
    renderer.shadowMap.autoUpdate = false;
    cinema.update(dt);
    pressed.clear();
    updateWorld(dt);
    hearCrowd();
    renderer.shadowMap.autoUpdate = true;
    render();
    return;
  }
  cinema.update(dt);
  if (!paused) {
    updatePlayer(dt);
    stage?.update?.(dt);
    updateKlanHunt(dt);
    if (!paused) updateMarkers();
    if (pressed.has("Tab")) showEvidence();
  }
  pressed.clear();
  ui.tickBark();
  updateWorld(paused ? 0 : dt);
  hearCrowd();
  updateCamera(dt);
  drawMinimap();
  render();
  if (menuTab === "look" && !started) renderPortrait(dt);
}

// ---------- screens ----------
function pickLook(key, id) {
  LOOK[key] = id;
  dressPlayer();
  startScreen();
}

function swatch(list, key) {
  return h("div", { class: "swatches" }, ...list.map((s) =>
    h("button", {
      class: "swatch" + (LOOK[key] === s.id ? " on" : ""),
      style: `background:#${s.color.toString(16).padStart(6, "0")}`,
      onclick: () => pickLook(key, s.id),
    })));
}

function chips(list, key) {
  return h("div", { class: "chips" }, ...list.map((id) =>
    h("button", { class: "chip" + (LOOK[key] === id ? " on" : ""), onclick: () => pickLook(key, id) }, id[0].toUpperCase() + id.slice(1))));
}

function startScreen() {
  audio.music("lobby");
  ui.hideHud(true);
  ui.overlay(
    h("div", { class: "team-poster", "aria-hidden": "true" },
      h("img", { src: "img/team-poster.jpg", alt: "" })),
    h("div", { class: "screen menu" },
      h("h1", {}, "Alter History"),
      h("div", { class: "tag" }, "Join the KKK, save Kirk, and change history"),
      h("div", { class: "tabs" },
        h("button", { class: "tab" + (menuTab === "missions" ? " on" : ""), onclick: () => { menuTab = "missions"; startScreen(); } }, "Missions"),
        h("button", { class: "tab" + (menuTab === "look" ? " on" : ""), onclick: () => { menuTab = "look"; startScreen(); } }, "Appearance")),
      menuTab === "look"
        ? h("div", { class: "look" },
          h("div", { class: "portrait", id: "portrait-slot" }),
          h("div", { class: "look-fields" },
            h("div", { class: "field-label" }, "Skin"),
            swatch(SKINS, "skin"),
            h("div", { class: "field-label" }, "Build"),
            chips(BUILDS, "build"),
            h("div", { class: "field-label" }, "Hair"),
            chips(HAIR_STYLES, "hair"),
            swatch(HAIR_COLORS, "hairColor")))
        : h("div", {},
          h("button", { class: "mission-row", id: "open-klan", onclick: missionScreen },
            h("span", { class: "m-name" }, "Get into the KKK"),
            h("span", { class: "m-place" }, "Atlanta, 1946")),
          h("button", { class: "mission-row", id: "open-vote", onclick: voteScreen },
            h("span", { class: "m-name" }, "Save the World"),
            h("span", { class: "m-place" }, "Washington, 1919")),
          h("button", { class: "mission-row", id: "open-kirk", onclick: kirkScreen },
            h("span", { class: "m-name" }, "Save Kirk"),
            h("span", { class: "m-place" }, "Orem, Utah. 2025")),
          h("button", { class: "mission-row", id: "open-storm", onclick: stormScreen },
            h("span", { class: "m-name" }, "Storm the capitol"),
            h("span", { class: "m-place" }, "The city")),
          h("a", { class: "mission-row", id: "open-demo", href: "demo.html" },
            h("span", { class: "m-name" }, "Realistic corner"),
            h("span", { class: "m-place" }, "A short walk")))
    ));
  if (menuTab === "look") mountPortrait();
}

function missionScreen() {
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: "eyebrow" }, "Atlanta, Georgia. 1946"),
      h("h2", {}, "Get into the KKK"),
      h("p", { class: "brief" }, "Your job is to get into the KKK. Do not make them suspicious. Save the people they want to burn. You are John Perkins. You sell insurance. People do not look at you twice."),
      h("div", { class: "note" }, "This story has racist violence in it. A cross is burned. You can stop them before the fire, or watch. Then you may have to drive away. No slurs. Some of it is real. Some people are made up."),
      blackSkin() ? h("div", { class: "note hard", id: "hard-note" }, "This mission is harder if you picked black skin. If you turn down the robe, the first one who sees your face will know.") : null,
      ui.controlsList(),
      h("button", { class: "btn primary", id: "start", onclick: begin }, "Begin")));
}

function voteScreen() {
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: "eyebrow" }, "Washington, D.C. 1919"),
      h("h2", {}, "Save the World"),
      h("p", { class: "brief" }, "You start outside Congress, away from the city. Women are shouting. They want the vote. A bill inside would let them vote. Find a way in. Then find the room the bill is being passed in. If the bill dies, women cannot vote, and you saved the world."),
      h("div", { class: "note" }, "You can sneak around the right side. You can talk your way in. You can try to bribe a guard. Then you have to convince the men inside."),
      ui.controlsList(),
      h("button", { class: "btn primary", id: "start-vote", onclick: beginVote }, "Begin")));
}

function begin() {
  S.reset();
  clearKlanHunt();
  clearStormTruck();
  setCap(false);
  started = true;
  missionKills = 0;
  combo = 0;
  comboT = 0;
  routeCache = null;
  if (blackSkin()) {
    S.cover = 40;
    ui.setCover(40);
  }
  ui.overlay();
  ui.hideHud(false);
  audio.unlock();
  audio.crowd(false);
  audio.music("klan");
  setRobe(false);
  lockPointer();
  openDialogue("intro");
}

function kirkScreen() {
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: "eyebrow" }, "Orem, Utah. September 10, 2025"),
      h("h2", {}, "Save Kirk"),
      h("p", { class: "brief" }, "You start in the city. Get in the green car and take the highway south. It turns east. Utah Valley University is at the end. Charlie Kirk is sitting under a white tent. A man is lying on the roof of the Losee Center. Get to Kirk's side. Then you choose."),
      h("div", { class: "note" }, "The highway is the only way past the wall. At the university you can tell the staff you are his bodyguard, or sneak past the barricade."),
      ui.controlsList(),
      h("button", { class: "btn primary", id: "start-kirk", onclick: beginKirk }, "Begin")));
}

function beginKirk() {
  S.reset();
  clearStormTruck();
  setCap(false);
  started = true;
  missionKills = 0;
  combo = 0;
  comboT = 0;
  routeCache = null;
  ui.overlay();
  ui.hideHud(false);
  audio.unlock();
  audio.crowd(false);
  audio.music("bureau");
  setRobe(false);
  if (player.car) exitCar(true);
  myCar.pos.set(LM.spawnCar.x, 0, LM.spawnCar.z);
  myCar.heading = -Math.PI / 2;
  myCar.speed = 0;
  myCar.sync(0);
  teleport(LM.spawn.x, LM.spawn.z, Math.PI);
  lockPointer();
  openDialogue("kirk_intro");
}

function stormScreen() {
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: "eyebrow" }, "The city"),
      h("h2", {}, "Storm the capitol"),
      h("p", { class: "brief" }, "You start in the city. First, become a republican. Walk into the Republican Store and talk to the clerk. Then take the old truck to the Capitol."),
      h("div", { class: "note" }, "A big man meets you outside. You get a few seconds. Then you all run through the gates, up the stairs, and through the door. Biden's room is on the second floor."),
      ui.controlsList(),
      h("button", { class: "btn primary", id: "start-storm", onclick: beginStorm }, "Begin")));
}

function beginStorm() {
  S.reset();
  started = true;
  missionKills = 0;
  combo = 0;
  comboT = 0;
  routeCache = null;
  ui.overlay();
  ui.hideHud(false);
  audio.unlock();
  audio.crowd(false);
  audio.music("bureau");
  setRobe(false);
  setCap(false);
  clearStormTruck();
  if (player.car) exitCar(true);
  stormTruck = new Car(scene, 0x6e3424, LM.gopTruck.x, LM.gopTruck.z, -Math.PI / 2, "pickup");
  stormTruck.kind = "parked";
  cars.push(stormTruck);
  myCar.pos.set(LM.spawnCar.x, 0, LM.spawnCar.z);
  myCar.heading = -Math.PI / 2;
  myCar.speed = 0;
  myCar.sync(0);
  teleport(LM.spawn.x, LM.spawn.z, Math.PI);
  lockPointer();
  openDialogue("storm_intro");
}

function beginVote() {
  S.reset();
  clearStormTruck();
  setCap(false);
  started = true;
  missionKills = 0;
  combo = 0;
  comboT = 0;
  routeCache = null;
  ui.overlay();
  ui.hideHud(false);
  audio.unlock();
  audio.music("suffrage");
  setRobe(false);
  teleport(LM.congressSpawn.x, LM.congressSpawn.z, 0);
  audio.crowd(true);
  lockPointer();
  openDialogue("vote_intro");
}

function hearCrowd() {
  if (!audio.crowdActive()) return;
  const node = cinema.node;
  const inside = stage?.id === "inside" || node === "vote_chamber" || node === "vote_why" || node === "vote_proof" || node === "vote_won" || node === "vote_lost" || player.model.root.position.y < -20;
  const p = cinema.active ? camera.position : (player.car ? player.car.pos : player.pos);
  audio.crowdHear(Math.hypot(p.x - LM.congress.x, p.z - (LM.congress.z - 36)), inside);
}

function backToMenu() {
  utahSky(false);
  clearStormTruck();
  setCap(false);
  ended = false;
  endingNow = false;
  pauseMenu = false;
  paused = true;
  started = false;
  audio.crowd(false);
  audio.engine(null);
  audio.setIntensity(0);
  ui.hideHud(true);
  startScreen();
}

function returnButton() {
  return h("button", { class: "btn return-corner", onclick: backToMenu }, "Return");
}

function pause() {
  if (mapOpen) { mapOpen = false; ui.showMap(false); }
  pauseMenu = true;
  paused = true;
  keys.clear();
  audio.engine(null);
  ui.overlay(
    h("div", { class: "screen" },
      h("h2", {}, "Paused"),
      soundControl(),
      ui.controlsList(),
      h("button", { class: "btn primary", onclick: resume }, "Resume"),
      respawnCar ? h("button", { class: "btn", id: "respawn-vehicle", onclick: () => { respawnVehicle(); resume(); } }, "respawn vehicle") : null,
      h("button", { class: "btn", id: "pause-return", onclick: backToMenu }, "Return"),
      h("button", { class: "btn", onclick: () => location.reload() }, "Start over")));
}

function resume() {
  pauseMenu = false;
  ui.overlay();
  paused = false;
  lockPointer();
}

function showEvidence() {
  pauseMenu = false;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
  ui.overlay(
    h("div", { class: "screen" },
      h("h2", {}, "What you have"),
      S.items.length
        ? h("div", { class: "evlist" }, S.items.map((id) => h("div", {}, h("b", {}, ITEMS[id].name), h("span", {}, ITEMS[id].desc))))
        : h("p", {}, "Nothing yet."),
      h("button", { class: "btn primary", onclick: resume }, "Back")));
}

function finish(exposed) {
  if (ended) return;
  ended = true;
  pauseMenu = false;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
  const end = buildEnding(S, exposed);
  audio.setIntensity(0);
  audio.engine(null);
  audio.sfx(end.drift === "major" ? "drift" : "ending");
  const label = { none: "History stayed the same.", minor: "History changed a little.", major: "History changed a lot." }[end.drift];
  const li = (t) => h("li", {}, ...ui.fmt(t));
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: `drift ${end.drift}` }, label),
      h("h2", {}, end.title),
      h("p", { style: "font-family:var(--serif);font-style:italic;font-size:19px" }, end.verdict),
      h("div", { class: "compare" },
        h("div", { class: "col yours" }, h("h3", {}, "What you did"), h("ul", {}, end.yours.map(li))),
        h("div", { class: "col history" }, h("h3", {}, "What really happened"), h("ul", {}, end.history.map(li)))),
      h("button", { class: "btn primary", onclick: () => location.reload() }, "Play again"),
      h("button", { class: "btn", onclick: freeRoam }, "Keep driving around")));
}

function finishVote(won) {
  if (ended) return;
  ended = true;
  pauseMenu = false;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
  audio.crowd(false);
  audio.setIntensity(0);
  audio.engine(null);
  audio.sfx(won ? "item" : "down");
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: `drift ${won ? "minor" : "major"}` }, won ? "You saved the world." : "The bill passed."),
      h("h2", {}, won ? "The bill is dead." : "Women can vote."),
      h("p", { style: "font-family:var(--serif);font-style:italic;font-size:19px" }, won
        ? "The judge tore the bill apart. The bill that would let women vote is dead. Women cannot vote. You saved the world."
        : "You gave up. They passed the bill. Women can vote. The world is not saved."),
      h("button", { class: "btn primary", onclick: () => location.reload() }, "Play again")));
}

function finishStorm() {
  if (ended) return;
  ended = true;
  pauseMenu = false;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
  audio.crowd(false);
  audio.setIntensity(0);
  audio.engine(null);
  const thrown = S.has("stormThrown");
  const spared = S.has("stormSpared");
  const left = S.has("stormLeft");
  audio.sfx(thrown || spared ? "item" : "down");
  const title = thrown ? "You threw Biden out the window." : spared ? "You spared Biden." : left ? "You left." : "Biden beat you.";
  const line = thrown
    ? "You took the steroids. You threw him out the window. He flew a long way."
    : spared
      ? "He asked you to spare him. You let him stay."
      : left
        ? "You left Biden and stopped the mission."
        : "You lost the fight. The mission is over.";
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: `drift ${thrown ? "major" : "none"}` }, thrown ? "History changed a lot." : "The mission is over."),
      h("h2", {}, title),
      h("p", { style: "font-family:var(--serif);font-style:italic;font-size:19px" }, line),
      h("button", { class: "btn primary", onclick: () => location.reload() }, "Play again")));
}

function finishKirk(saved) {
  if (ended) return;
  ended = true;
  pauseMenu = false;
  paused = true;
  if (document.pointerLockElement) document.exitPointerLock();
  audio.crowd(false);
  audio.setIntensity(0);
  audio.engine(null);
  audio.sfx(saved ? "item" : "down");
  ui.overlay(
    returnButton(),
    h("div", { class: "screen" },
      h("div", { class: `drift ${saved ? "major" : "none"}` }, saved ? "History changed a lot." : "History stayed the same."),
      h("h2", {}, saved ? "You saved Kirk." : "You let Kirk die."),
      h("p", { style: "font-family:var(--serif);font-style:italic;font-size:19px" }, saved
        ? "You dove and slammed him to the ground. The shot from the roof hit the chair. Kirk lived."
        : "You stood beside him and did not move. A shot came from the roof. Kirk was hit."),
      h("button", { class: "btn primary", onclick: () => location.reload() }, "Play again")));
}

function freeRoam() {
  ended = false;
  audio.music("road");
  ui.overlay();
  setStage("free");
  paused = false;
  lockPointer();
}

window.__ripple = {
  LM, S, player, setStage: (id) => setStage(id), teleport, get stage() { return stage; }, cars, peds, openDialogue, finish, enterCar, myCar, cinema, scene, camera, renderer,
  pause: () => pause(),
  get voice() { return audio.lastSpoken; },
  get missionKills() { return missionKills; },
  get mapOpen() { return mapOpen; },
  get mapZoom() { return mapZoom; },
  route: () => currentRoute(),
  get paused() { return paused; },
  set paused(v) { paused = v; },
  get cash() { return cash; },
  set cash(v) { cash = v; ui.setCash(cash); },
  get clubPaid() { return clubPaid; },
  set started(v) { started = v; },
  owned: () => [...owned],
  setLook: (patch) => { Object.assign(LOOK, patch); dressPlayer(); },
  get wanted() { return klanWanted; },
  get hunters() { return klanHunters.filter((f) => !f.down).length; },
  get bark() { return document.querySelector("#bark .line")?.textContent || ""; },
};

Object.assign(window.__ripple, {
  keys,
  press: (code) => pressed.add(code),
  step: (dt, n = 1) => { for (let k = 0; k < n; k++) { tick(dt); pressed.clear(); } },
  setCam: (yaw, pitch) => { camYaw = yaw; if (pitch != null) camPitch = pitch; },
});

startScreen();
scene.traverse((o) => { if (o.isMesh && o.geometry) o.geometry.computeBoundingSphere(); });
updateWorld(0);
renderer.render(scene, camera);
if (!new URLSearchParams(location.search).has("capture")) frame();
