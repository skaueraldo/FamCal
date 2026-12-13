import * as THREE from "three";

export const N = 8;
export const BLOCK = 70;
export const ROAD = 16;
export const PITCH = BLOCK + ROAD;
export const HALF = (N * PITCH) / 2;
export const WORLD = 1300;

export const blockCenter = (i, j) => ({ x: -HALF + PITCH / 2 + i * PITCH, z: -HALF + PITCH / 2 + j * PITCH });
export const roadCenter = (k) => -HALF + k * PITCH;

const special = {
  "2,1": "capitol",
  "3,4": "barber",
  "5,2": "klavern",
  "6,5": "radio",
  "1,5": "paper",
  "0,7": "park",
  "4,6": "park",
  "0,4": "forest",
  "7,1": "forest",
  "2,6": "forest",
};

function bc(i, j, dx = 0, dz = 0) {
  const c = blockCenter(i, j);
  return { x: c.x + dx, z: c.z + dz };
}

export const LM = {
  spawn: bc(3, 3, -4, 33),
  spawnCar: bc(3, 3, 8, 37.2),
  barber: bc(3, 4, -17, -36),
  klavern: bc(5, 2, 0, -37),
  lotCar: bc(5, 2, 14, 16),
  lotExit: bc(5, 2, -24, 37),
  capitol: bc(2, 1, 0, 38),
  radio: bc(6, 5, -37, 0),
  paper: bc(1, 5, 37, 0),
  phone: bc(4, 3, -36, -36),
  diddy: bc(4, 5, -17, -17),
  gun: bc(6, 4, 17, -17),
  portal: bc(0, 7, 0, 0),
  rally: { x: 860, z: 0 },
  cross: { x: 905, z: 0 },
  klanGate: { x: 850, z: 0 },
  mountain: { x: 1110, z: 0 },
  congress: { x: -1080, z: 800 },
  congressDoor: { x: -1080, z: 782 },
  congressSide: { x: -1056, z: 804 },
  kirk: { x: 1120, z: -1120 },
  congressSpawn: { x: -1080, z: 748 },
  farm: { x: 20, z: 960 },
  farmHouse: { x: 48, z: 985 },
  woods: { x: 110, z: 1040 },
  bridge: { x: 0, z: 420 },
  gop: bc(2, 3, 17, -17),
  gopTruck: bc(2, 3, 21, -40),
  storm: { x: 620, z: 1180, floor: 3.6 },
  capitolHall: bc(2, 1),
  capitolFloor: 1.15,
  capitolUpper: 8,
};

export const UVU = {
  losee: { dx: 32, dz: -46, w: 24, d: 16, h: 13 },
};

export const colliders = [];
export const carBlocks = [];
export const circles = [];
export const bars = [];
export const ceilings = [];

export function pushOut(pos, radius) {
  let hit = false;
  for (const b of bars) {
    if (pos.x > b.maxX + radius || pos.x < b.minX - radius || pos.z > b.maxZ + radius || pos.z < b.minZ - radius) continue;
    const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
    const dx = pos.x - cx;
    const dz = pos.z - cz;
    const d = Math.hypot(dx, dz);
    if (d >= radius && d > 1e-5) continue;
    if (d > 1e-4) {
      const k = (radius - d) / d;
      pos.x += dx * k;
      pos.z += dz * k;
    } else {
      const dl = pos.x - b.minX, dr = b.maxX - pos.x, dn = pos.z - b.minZ, ds = b.maxZ - pos.z;
      const m = Math.min(dl, dr, dn, ds);
      if (m === dl) pos.x = b.minX - radius;
      else if (m === dr) pos.x = b.maxX + radius;
      else if (m === dn) pos.z = b.minZ - radius;
      else pos.z = b.maxZ + radius;
    }
    hit = true;
  }
  return hit;
}

function onHighway(x, z, pad = 0) {
  const K = LM.kirk;
  const w = 11 + pad;
  const x0 = 258;
  const zTurn = -1000;
  if (Math.abs(x - x0) <= w && z <= -330 + pad && z >= zTurn - pad) return true;
  if (Math.abs(z - zTurn) <= w && x >= x0 - pad && x <= K.x + pad) return true;
  if (Math.abs(x - K.x) <= w && z <= zTurn + pad && z >= K.z + 28 - pad) return true;
  return false;
}

function campusClear(x, z) {
  const K = LM.kirk;
  return Math.abs(x - K.x) < 110 && z < K.z + 80 && z > K.z - 100;
}
const tracks = [];
const countryRoads = [
  [-772, 0, 856, 11],
  [200, -622, 9, 556],
  [175, 780, 330, 8],
  [566, 34, 7, 52],
  [714, -42, 7, 68],
  [-782, 28, 7, 44],
  [810, 52, 8, 88],
  [-125, 500, 230, 8],
  [-190, 545, 8, 90],
  [130, 530, 240, 8],
  [200, 575, 8, 90],
];
const plots = [];
const fields = [
  { x: 560, z: 175, w: 150, d: 95, kind: "cotton", step: 3.6 },
  { x: 730, z: -155, w: 150, d: 85, kind: "corn", step: 3.6 },
  { x: -770, z: 165, w: 150, d: 95, kind: "cotton", step: 3.6 },
  { x: 290, z: -650, w: 170, d: 120, kind: "corn", step: 3.8 },
  { x: -155, z: 740, w: 200, d: 320, kind: "corn", step: 5.2 },
  { x: 165, z: 760, w: 190, d: 280, kind: "cotton", step: 5.2 },
  { x: -180, z: 1100, w: 200, d: 140, kind: "corn", step: 4.2 },
  { x: 230, z: 1120, w: 180, d: 120, kind: "cotton", step: 4.2 },
  { x: -620, z: -900, w: 200, d: 150, kind: "corn", step: 4.4 },
  { x: 720, z: 500, w: 180, d: 140, kind: "cotton", step: 4.2 },
];
const clearings = [
  { x: 566, z: 70, r: 38 },
  { x: 714, z: -64, r: 36 },
  { x: -782, z: 60, r: 38 },
  { x: 290, z: -494, r: 34 },
  { x: 838, z: 142, r: 30 },
  { x: -250, z: 500, r: 34 },
  { x: 270, z: 530, r: 34 },
  { x: 48, z: 985, r: 58 },
];

function klanOpen(x, z) {
  if (Math.hypot(x - LM.cross.x, z - LM.cross.z) < 24) return true;
  if (x > 850 && x < LM.cross.x - 22 && Math.abs(z) < 1.7) return true;
  if (x > 790 && x < 848 && Math.abs(z) < 16) return true;
  return false;
}

function congressClear(x, z) {
  const c = LM.congress;
  return Math.abs(x - c.x) < 78 && Math.abs(z - (c.z - 16)) < 72;
}

function onFarmland(x, z) {
  for (const f of fields) {
    if (Math.abs(x - f.x) <= f.w / 2 + 6 && Math.abs(z - f.z) <= f.d / 2 + 6) return true;
  }
  for (const c of clearings) {
    if (Math.hypot(x - c.x, z - c.z) < c.r) return true;
  }
  return false;
}

export function onTrack(x, z) {
  if (Math.abs(x) <= HALF + 8 && Math.abs(z) <= HALF + 8) return true;
  if (Math.abs(z) < 7 && x > HALF && x < 848) return true;
  if (x > 800 && x < 848 && Math.abs(z) < 14) return true;
  if (Math.abs(x) < 7 && z > HALF && z < LM.farm.z + 12) return true;
  for (let i = 0; i < tracks.length; i++) {
    const t = tracks[i];
    if (x >= t.minX && x <= t.maxX && z >= t.minZ && z <= t.maxZ) return true;
  }
  if (onHighway(x, z, 0)) return true;
  return false;
}

function addBox(minX, maxX, minZ, maxZ) {
  colliders.push({ minX, maxX, minZ, maxZ });
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function signTex(text, fg, bg) {
  const tex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    let size = 58;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = `bold ${size}px Georgia, serif`;
    while (g.measureText(text).width > w - 36 && size > 26) {
      size -= 2;
      g.font = `bold ${size}px Georgia, serif`;
    }
    g.fillText(text, w / 2, h / 2);
  });
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(1, 1);
  return tex;
}

function fixedSign(scene, text, x, y, z, rotY, width) {
  const boardW = width || Math.min(12, Math.max(3.4, text.length * 0.38));
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(boardW, 1.05),
    new THREE.MeshLambertMaterial({ map: signTex(text, "#f6e7a8", "#1a120c"), side: THREE.DoubleSide }),
  );
  board.position.set(x, y, z);
  board.rotation.y = rotY;
  scene.add(board);
}

function addShopSign(scene, text, x, z, bw, bd, face, sign, y) {
  const boardW = Math.min(Math.max(text.length * 0.38, 3.4), face === "z" ? bw * 0.86 : bd * 0.86);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(boardW, 0.95), new THREE.MeshLambertMaterial({ map: signTex(text, "#f6e7a8", "#1a120c") }));
  if (face === "z") {
    board.position.set(x, y, z + sign * (bd / 2 + 0.06));
    board.rotation.y = sign > 0 ? 0 : Math.PI;
  } else {
    board.position.set(x + sign * (bw / 2 + 0.06), y, z);
    board.rotation.y = sign > 0 ? Math.PI / 2 : -Math.PI / 2;
  }
  scene.add(board);
}

function streetBlade(text) {
  const mat = new THREE.MeshLambertMaterial({ map: signTex(text, "#1a1a1a", "#f4efe2") });
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.34), mat);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.34), mat);
  b.rotation.y = Math.PI;
  g.add(a, b);
  return g;
}

function roadBoard(scene, text, x, z, rot) {
  const mat = new THREE.MeshLambertMaterial({ map: signTex(text, "#f4efe2", "#1c3a24") });
  const g = new THREE.Group();
  const a = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.15), mat);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.15), mat);
  b.rotation.y = Math.PI;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 6), new THREE.MeshLambertMaterial({ color: 0x4a4038 }));
  post.position.y = -1.15;
  a.position.y = b.position.y = 0.15;
  g.add(a, b, post);
  g.position.set(x, 2.3, z);
  g.rotation.y = rot;
  scene.add(g);
  circles.push({ x, z, r: 0.2 });
}

function paintUSFlag(g, x, y, w, h) {
  const stripe = h / 13;
  for (let i = 0; i < 13; i++) {
    g.fillStyle = i % 2 === 0 ? "#b22234" : "#ffffff";
    g.fillRect(x, y + i * stripe, w, stripe + 0.6);
  }
  const cw = w * 0.4;
  const ch = stripe * 7;
  g.fillStyle = "#3c3b6e";
  g.fillRect(x, y, cw, ch);
  g.fillStyle = "#ffffff";
  const star = (cx, cy, r) => {
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.38;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();
    g.fill();
  };
  const r = Math.min(cw, ch) / 28;
  for (let row = 0; row < 9; row++) {
    const count = row % 2 === 0 ? 6 : 5;
    const sy = y + ch * (row + 1) / 10;
    for (let col = 0; col < count; col++) {
      const sx = x + (count === 6 ? cw * (col + 1) / 7 : cw * (col + 1.5) / 7);
      star(sx, sy, r);
    }
  }
}

function usFlagTex() {
  return canvasTex(380, 200, (g, w, h) => paintUSFlag(g, 0, 0, w, h));
}

function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

function facadeTextures(seed) {
  const r = rng(seed);
  const lit = [];
  for (let i = 0; i < 16; i++) lit.push(r() < 0.38);
  const map = canvasTex(256, 224, (g, w, h) => {
    g.fillStyle = "#d8d0c4";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(0,0,0,0.06)";
    for (let y = 0; y < h; y += 7) g.fillRect(0, y, w, 1);
    for (let fy = 0; fy < 4; fy++)
      for (let fx = 0; fx < 4; fx++) {
        g.fillStyle = "#3b4048";
        g.fillRect(fx * 64 + 18, fy * 56 + 12, 28, 34);
        g.fillStyle = "#bfb6a6";
        g.fillRect(fx * 64 + 14, fy * 56 + 46, 36, 4);
      }
  });
  const emissive = canvasTex(256, 224, (g, w, h) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, w, h);
    for (let fy = 0; fy < 4; fy++)
      for (let fx = 0; fx < 4; fx++)
        if (lit[fy * 4 + fx]) {
          g.fillStyle = r() < 0.5 ? "#ffcf7a" : "#ffb85c";
          g.fillRect(fx * 64 + 18, fy * 56 + 12, 28, 34);
        }
  });
  return { map, emissive };
}

const batches = new Map();
function batched(geo, mat) {
  const key = geo.uuid + "|" + mat.uuid;
  let b = batches.get(key);
  if (!b) { b = { mat, geos: [] }; batches.set(key, b); }
  const m = new THREE.Mesh(geo, mat);
  b.geos.push(m);
  return m;
}
function mergeGeos(meshes) {
  meshes.forEach((m) => m.updateMatrix());
  const attrs = Object.keys(meshes[0].geometry.attributes);
  const out = {};
  for (const name of attrs) {
    const itemSize = meshes[0].geometry.attributes[name].itemSize;
    let len = 0;
    for (const m of meshes) len += m.geometry.attributes[name].count * itemSize;
    const arr = new Float32Array(len);
    let o = 0;
    for (const m of meshes) {
      const src = m.geometry.attributes[name];
      const tmp = src.array.slice();
      if (name === "position" || name === "normal") {
        const v = new THREE.Vector3();
        for (let i = 0; i < src.count; i++) {
          v.fromArray(tmp, i * 3);
          if (name === "position") v.applyMatrix4(m.matrix);
          else v.transformDirection(m.matrix);
          v.toArray(tmp, i * 3);
        }
      }
      arr.set(tmp, o);
      o += tmp.length;
    }
    out[name] = new THREE.BufferAttribute(arr, itemSize);
  }
  let idx = null;
  if (meshes[0].geometry.index) {
    let len = 0, base = 0;
    for (const m of meshes) len += m.geometry.index.count;
    const arr = new Uint32Array(len);
    let o = 0;
    for (const m of meshes) {
      const src = m.geometry.index.array;
      for (let i = 0; i < src.length; i++) arr[o++] = src[i] + base;
      base += m.geometry.attributes.position.count;
    }
    idx = new THREE.BufferAttribute(arr, 1);
  }
  const g = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(out)) g.setAttribute(k, v);
  if (idx) g.setIndex(idx);
  return g;
}
function flushBatches(scene) {
  for (const b of batches.values()) {
    const mesh = new THREE.Mesh(mergeGeos(b.geos), b.mat);
    mesh.receiveShadow = b.geos.some((m) => m.receiveShadow);
    scene.add(mesh);
  }
  batches.clear();
}

export function buildWorld(scene) {
  const r = rng(1946);

  scene.background = new THREE.Color(0x243656);
  scene.fog = new THREE.FogExp2(0x243656, 0.0022);
  const hemi = new THREE.HemisphereLight(0xb7c6e4, 0x3a4038, 1.65);
  scene.add(hemi);
  scene.userData.hemi = hemi;
  const moon = new THREE.DirectionalLight(0xd5def2, 1.15);
  moon.position.set(-300, 400, -200);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.camera.near = 10;
  moon.shadow.camera.far = 1200;
  moon.shadow.camera.left = moon.shadow.camera.bottom = -420;
  moon.shadow.camera.right = moon.shadow.camera.top = 420;
  moon.shadow.bias = -0.0006;
  moon.shadow.camera.position.set(-300, 400, -200);
  moon.shadow.camera.lookAt(0, 0, 0);
  moon.shadow.camera.updateMatrixWorld();
  const mt = moon.shadow.camera.matrixWorldInverse.clone();
  moon.shadow.camera.updateMatrixWorld = function () { this.matrixWorldInverse.copy(mt); };
  scene.add(moon);
  scene.userData.moon = moon;

  const moonDisk = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xe9e3cf, fog: false }));
  moonDisk.position.set(-700, 420, -900);
  moonDisk.lookAt(0, 0, 0);
  scene.add(moonDisk);
  scene.userData.moonDisk = moonDisk;

  const ground = batched(new THREE.PlaneGeometry(WORLD * 2.2, WORLD * 2.2), new THREE.MeshLambertMaterial({ color: 0x3d4e34 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;

  const asphalt = new THREE.MeshLambertMaterial({ color: 0x3c4148 });
  const city = batched(new THREE.PlaneGeometry(HALF * 2 + ROAD, HALF * 2 + ROAD), asphalt);
  city.rotation.x = -Math.PI / 2;
  city.position.y = 0.02;
  city.receiveShadow = true;

  const lineMat = new THREE.MeshBasicMaterial({ color: 0x9a8a5a });
  const lineGeo = new THREE.PlaneGeometry(0.25, HALF * 2);
  for (let k = 0; k <= N; k++) {
    const c = roadCenter(k);
    const a = batched(lineGeo, lineMat);
    a.rotation.x = -Math.PI / 2;
    a.position.set(c, 0.04, 0);
    const b = batched(lineGeo, lineMat);
    b.rotation.x = -Math.PI / 2;
    b.rotation.z = Math.PI / 2;
    b.position.set(0, 0.04, c);
  }

  const dirt = new THREE.MeshLambertMaterial({ color: 0x4a3c2c });
  const eastEnd = 848;
  const east = batched(new THREE.PlaneGeometry(eastEnd - HALF, 11), dirt);
  east.rotation.x = -Math.PI / 2;
  east.position.set((HALF + eastEnd) / 2, 0.03, 0);
  const parkPad = batched(new THREE.PlaneGeometry(70, 26), dirt);
  parkPad.rotation.x = -Math.PI / 2;
  parkPad.position.set(808, 0.032, 0);
  const south = batched(new THREE.PlaneGeometry(11, LM.farm.z - HALF + 10), dirt);
  south.rotation.x = -Math.PI / 2;
  south.position.set(0, 0.03, (HALF + LM.farm.z + 10) / 2);

  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x8d867c });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x4a403c });
  const tints = [0xc4a882, 0x9aafb0, 0xb7c4a1, 0xd4c4a8, 0xa67c62, 0xc17a62, 0x8e97a3, 0xa7b0b8];
  const facades = Array.from({ length: 6 }, (_, i) => facadeTextures(100 + i));

  const lampSpots = [];
  const shopNames = ["Dixie Diner", "Peach Drug", "Rose's Hats", "City Grill", "Auburn Bakery", "Five Points Soda", "Lucky Hardware", "The Lunch Room", "Marietta Cafe", "Star Shoe Repair", "Whitehall Market", "Edgewood Grill"];
  let shopN = 0;

  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const c = blockCenter(i, j);
      const kind = special[`${i},${j}`];
      const walk = batched(new THREE.BoxGeometry(BLOCK, 0.2, BLOCK), sidewalkMat);
      walk.position.set(c.x, 0.1, c.z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lampSpots.push({ x: c.x + sx * 33, z: c.z + sz * 33 });

      if (kind === "park" || kind === "forest") {
        const grass = batched(new THREE.BoxGeometry(BLOCK - 6, 0.25, BLOCK - 6), new THREE.MeshLambertMaterial({ color: kind === "forest" ? 0x1b2c18 : 0x23361f }));
        grass.position.set(c.x, 0.12, c.z);
        plantStand(c.x, c.z, kind === "forest" ? 64 : 42, 27, true, r);
        continue;
      }
      if (kind === "capitol") {
        buildCapitol(scene, c);
        continue;
      }

      const lots = [[-17, -17], [17, -17], [-17, 17], [17, 17]];
      lots.forEach(([lx, lz], li) => {
        if (kind === "klavern" && lz > 0) return;
        if (i === 2 && j === 3 && lx > 0 && lz < 0) {
          buildGopStore(scene, c.x + lx, c.z + lz);
          return;
        }
        if (i === 4 && j === 5 && lx < 0 && lz < 0) {
          buildClub(scene, c.x + lx, c.z + lz);
          return;
        }
        if (i === 6 && j === 4 && lx > 0 && lz < 0) {
          buildGunShop(scene, c.x + lx, c.z + lz);
          return;
        }
        let w = 30, d = 30;
        let hgt = 8 + r() * 16;
        const centerness = 1 - Math.hypot(c.x, c.z) / (HALF * 1.2);
        if (r() < 0.25 * centerness) hgt += 20 + r() * 30;
        if (kind === "barber" && lz < 0 && lx < 0) hgt = 7;
        if (kind === "klavern" && lx < 0) { w = 64; hgt = 11; }
        if (kind === "klavern" && lx > 0) return;
        if (kind === "radio" && lx < 0 && lz < 0) hgt = 14;
        const x = kind === "klavern" ? c.x : c.x + lx;
        const z = c.z + lz;
        let style = "block";
        const forced = (kind === "barber" && lz < 0 && lx < 0) || (kind === "klavern" && lx < 0) || (kind === "radio" && lx < 0 && lz < 0);
        if (!forced) {
          if (hgt > 24) style = "office";
          else if (centerness < 0.4 && r() < 0.6) style = "house";
          else if (r() < 0.16) style = "cafe";
          else if (r() < 0.55) style = "store";
          else style = r() < 0.45 ? "house" : "office";
        }
        if (i === 3 && j === 3 && lx > 0 && lz > 0) style = "cafe";
        if (style === "house") { w = 15 + r() * 6; d = 13 + r() * 4; hgt = 6 + r() * 2.2; }
        if (style === "cafe") { w = 18; d = 13; hgt = 6.5; }
        if (style === "store") { w = 20 + r() * 8; d = 15; hgt = 8 + r() * 3; }
        const palette = { house: [0xc4b49a, 0x9aafb0, 0xb7c4a1, 0xd2c3a4, 0xa67b62], store: [0xc17a62, 0x8e6a52, 0xb9a48a], cafe: [0xd2b48c, 0xc4a070], office: [0x8e97a3, 0xa7b0b8, 0x6f7c8a], block: tints };
        const tint = kind === "klavern" ? 0x5a4a3e : palette[style][Math.floor(r() * palette[style].length)];
        const f = facades[Math.floor(r() * facades.length)];
        const mk = (len) => {
          const map = f.map.clone();
          const em = f.emissive.clone();
          map.repeat.set(len / 16, hgt / 14);
          em.repeat.copy(map.repeat);
          map.needsUpdate = em.needsUpdate = true;
          const lit = kind === "klavern" ? 0x000000 : 0xffc070;
          return new THREE.MeshLambertMaterial({ color: tint, map, emissive: lit, emissiveMap: em, emissiveIntensity: 1 });
        };
        const mw = mk(w), md = mk(d);
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), [md, md, roofMat, roofMat, mw, mw]);
        b.position.set(x, hgt / 2 + 0.2, z);
        b.castShadow = true;
        b.receiveShadow = true;
        scene.add(b);
        addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
        if (style === "house") {
          const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 2.5, 4), new THREE.MeshLambertMaterial({ color: r() < 0.5 ? 0x6e4034 : 0x3e4c58 }));
          roof.rotation.y = Math.PI / 4;
          roof.position.set(x, hgt + 1.45, z);
          roof.castShadow = true;
          scene.add(roof);
        } else if (style === "office") {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.45, d + 0.5), new THREE.MeshLambertMaterial({ color: 0xc5ccd2 }));
          cap.position.set(x, hgt + 0.25, z);
          scene.add(cap);
        }
        if (style === "store" || style === "cafe") {
          const awnings = [0x7d3b3a, 0x2f5c4e, 0x3c5278, 0xb0893e];
          const face = Math.abs(lx) > Math.abs(lz) ? "x" : "z";
          const sign = face === "z" ? (lz < 0 ? -1 : 1) : (lx < 0 ? -1 : 1);
          const awn = new THREE.Mesh(new THREE.BoxGeometry(face === "z" ? w * 0.82 : 1.3, 0.12, face === "z" ? 1.3 : d * 0.82), new THREE.MeshLambertMaterial({ color: awnings[Math.floor(r() * awnings.length)] }));
          awn.position.set(x + (face === "x" ? sign * (w / 2 + 0.45) : 0), style === "cafe" ? 3.3 : 3.6, z + (face === "z" ? sign * (d / 2 + 0.45) : 0));
          scene.add(awn);
          const title = (i === 3 && j === 3 && lx > 0 && lz > 0) ? "Pearl's Coffee Shop"
            : shopNames[shopN++ % shopNames.length];
          addShopSign(scene, title, x, z, w, d, face, sign, style === "cafe" ? 4.25 : 4.7);
          if (style === "cafe") {
            const table = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.08, 8), new THREE.MeshLambertMaterial({ color: 0x6a5344 }));
            table.position.set(x + (face === "x" ? sign * (w / 2 + 1.3) : 1.2), 0.85, z + (face === "z" ? sign * (d / 2 + 1.3) : 1.2));
            scene.add(table);
          }
        }
        if (hgt > 30 && r() < 0.5) {
          const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 3, 8), new THREE.MeshLambertMaterial({ color: 0x4a3a2a }));
          tank.position.set(x + 6, hgt + 2, z - 5);
          scene.add(tank);
        }
        if (kind === "barber" && lz < 0 && lx < 0) buildBarber(scene, x, z);
        if (kind === "radio" && lx < 0 && lz < 0) {
          fixedSign(scene, "Western Union", x - w / 2 - 0.16, Math.min(8, hgt - 1.2), z, -Math.PI / 2, 8);
        }
        if (kind === "paper" && lx > 0 && lz < 0) {
          fixedSign(scene, "The Atlanta Daily Ledger", x + w / 2 + 0.16, Math.min(8, hgt - 1.2), z, Math.PI / 2, 11);
        }
        if (kind === "radio" && li === 0) buildRadioTower(scene, x, z, hgt);
      });

      if (kind === "klavern") buildKlavernLot(scene, c);
    }

  buildHighway(scene);
  addCountryTrees(r);
  for (let k = 0; k < 900; k++) {
    const x = (r() - 0.5) * WORLD * 2, z = (r() - 0.5) * WORLD * 2;
    if (Math.abs(x) < HALF + 30 && Math.abs(z) < HALF + 30) continue;
    if (onDrive(x, z)) continue;
    if (Math.hypot(x - LM.mountain.x, z - LM.mountain.z) < 200) continue;
    if (klanOpen(x, z) || congressClear(x, z) || campusClear(x, z) || stormClear(x, z)) continue;
    if (onFarmland(x, z)) continue;
    treeSpots.push({ x, z });
  }
  buildTrees(scene);
  buildLamps(scene, lampSpots);
  buildSignals(scene);
  buildCityDetails(scene);
  buildMountain(scene);
  buildKlanCamp(scene);
  buildCongress(scene);
  buildFarm(scene);
  buildPhone(scene);
  buildCountryside(scene);

  flushBatches(scene);
}

const treeSpots = [];

function onRoad(x, z) {
  const lx = ((x + HALF) % PITCH + PITCH) % PITCH;
  const lz = ((z + HALF) % PITCH + PITCH) % PITCH;
  return lx < ROAD / 2 + 1 || lx > PITCH - ROAD / 2 - 1 || lz < ROAD / 2 + 1 || lz > PITCH - ROAD / 2 - 1;
}

function onDrive(x, z, pad = 6) {
  if (Math.abs(x) <= HALF + ROAD && Math.abs(z) <= HALF + ROAD) {
    const lx = ((x + HALF) % PITCH + PITCH) % PITCH;
    const lz = ((z + HALF) % PITCH + PITCH) % PITCH;
    const near = (v) => v < ROAD / 2 + pad || v > PITCH - ROAD / 2 - pad;
    if (near(lx) || near(lz)) return true;
  }
  if (x > HALF - pad && x < 848 && Math.abs(z) < 5.5 + pad) return true;
  if (x > 796 && x < 848 && Math.abs(z) < 16) return true;
  if (z > HALF - pad && z < LM.farm.z + 30 && Math.abs(x) < 5.5 + pad) return true;
  if (x < -HALF + pad && x > -WORLD && Math.abs(z) < 5.5 + pad) return true;
  for (const [cx, cz, w, d] of countryRoads) {
    if (Math.abs(x - cx) <= w / 2 + pad && Math.abs(z - cz) <= d / 2 + pad) return true;
  }
  if (onHighway(x, z, pad) || campusClear(x, z)) return true;
  return false;
}

function plantStand(cx, cz, count, spread, big, r) {
  let n = 0, guard = 0;
  while (n < count && guard < count * 12) {
    guard++;
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * spread;
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    if (onRoad(x, z) || onDrive(x, z) || klanOpen(x, z) || congressClear(x, z)) continue;
    treeSpots.push({ x, z, big });
    n++;
  }
}

function addCountryTrees(r) {
  const edge = WORLD * 1.1 - 30;
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2;
    const x = Math.cos(a) * edge, z = Math.sin(a) * edge;
    if (onDrive(x, z) || klanOpen(x, z) || congressClear(x, z) || campusClear(x, z)) continue;
    treeSpots.push({ x, z });
  }
  for (const [gx, gz] of [[-980, 420], [240, -980], [-620, -980], [1080, 460], [-1100, -280]]) plantStand(gx, gz, 28, 36, false, r);
  plantKlanWoods(r);
  for (const [cx, cz] of [[-480, -640], [400, 820]]) {
    for (let i = 0; i < 7; i++) {
      for (let j = 0; j < 5; j++) {
        const x = cx + (i - 3) * 6.5, z = cz + (j - 2) * 6.5;
        if (!onDrive(x, z) && !klanOpen(x, z) && !congressClear(x, z)) treeSpots.push({ x, z });
      }
    }
  }
}

function buildTrees(scene) {
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.28, 0.42, 3.4, 6), new THREE.MeshLambertMaterial({ color: 0x6a5040 }), treeSpots.length);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2.6, 7.2, 7), new THREE.MeshLambertMaterial({ color: 0x3e6a3a, flatShading: true }), treeSpots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  treeSpots.forEach((t, i) => {
    const s = t.big ? 1.35 + ((i * 17) % 10) / 7 : 0.8 + ((i * 37) % 10) / 15;
    m.compose(new THREE.Vector3(t.x, 1.5 * s, t.z), q, new THREE.Vector3(s, s, s));
    trunk.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(t.x, 5.5 * s, t.z), q, new THREE.Vector3(s, s, s));
    crown.setMatrixAt(i, m);
    circles.push({ x: t.x, z: t.z, r: 0.5 * s });
  });
  scene.add(trunk, crown);
  scene.userData.trees = { trunk, crown, spots: treeSpots };
}

const signals = [];
let signalNS = null;
let signalEW = null;
let signalNSGo = true;

function buildSignals(scene) {
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x2c3036 });
  signalNS = new THREE.MeshBasicMaterial({ color: 0x3d9a4a });
  signalEW = new THREE.MeshBasicMaterial({ color: 0xc43a32 });
  for (let i = 0; i <= N; i++)
    for (let j = 0; j <= N; j++) {
      const x = roadCenter(i), z = roadCenter(j);
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 4.2, 6), poleMat);
      pole.position.y = 2.1;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.1), poleMat);
      arm.position.set(0, 4.05, 0.35);
      const ns = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), signalNS);
      ns.position.set(0, 4.05, 0.85);
      const ew = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), signalEW);
      ew.position.set(0, 3.65, 0.85);
      g.add(pole, arm, ns, ew);
      const out = ROAD / 2 + 2.6;
      g.position.set(x + out, 0, z + out);
      g.rotation.y = -Math.PI * 0.75;
      scene.add(g);
      circles.push({ x: x + out, z: z + out, r: 0.22 });
      signals.push({ x, z });
    }
}

export function tickSignals(time) {
  if (!signalNS) return;
  signalNSGo = Math.floor(time / 8) % 2 === 0;
  signalNS.color.set(signalNSGo ? 0x3d9a4a : 0xc43a32);
  signalEW.color.set(signalNSGo ? 0xc43a32 : 0x3d9a4a);
}

export function redLight(x, z, heading) {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const goingEW = Math.abs(fx) > Math.abs(fz);
  if (goingEW ? !signalNSGo : signalNSGo) return false;
  for (const s of signals) {
    const dx = s.x - x, dz = s.z - z;
    const ahead = dx * fx + dz * fz;
    const side = Math.abs(dx * fz - dz * fx);
    if (ahead > 1.5 && ahead < 16 && side < 8) return true;
  }
  return false;
}

function buildLamps(scene, spots) {
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.12, 5, 6), new THREE.MeshLambertMaterial({ color: 0x1b1d22 }), spots.length);
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd98a }), spots.length);
  const poolTex = canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, "rgba(255,210,140,0.55)");
    gr.addColorStop(1, "rgba(255,210,140,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });
  const pool = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(14, 14).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    spots.length,
  );
  const m = new THREE.Matrix4();
  const lampRecs = [];
  spots.forEach((s, i) => {
    m.makeTranslation(s.x, 2.7, s.z);
    pole.setMatrixAt(i, m);
    m.makeTranslation(s.x, 5.2, s.z);
    bulb.setMatrixAt(i, m);
    m.makeTranslation(s.x, 0.23, s.z);
    pool.setMatrixAt(i, m);
    const rec = { x: s.x, z: s.z, r: 0.28, lamp: i, down: false };
    circles.push(rec);
    lampRecs.push(rec);
  });
  scene.add(pole, bulb, pool);
  lampRecsLive = lampRecs;
  lampMeshes = { pole, bulb, pool };
  scene.userData.lamps = { pole, bulb, pool, spots, recs: lampRecs };
}

let lampRecsLive = null;
let lampMeshes = null;
const lampM = new THREE.Matrix4();
const lampQ = new THREE.Quaternion();
const lampP = new THREE.Vector3();
const lampDown = new THREE.Vector3(1, 1, 1);
const lampFlat = new THREE.Vector3(0.01, 0.01, 0.01);

export function strikeLamp(x, z, speed) {
  if (!lampRecsLive || !lampMeshes) return null;
  let best = null;
  let bestD = 1.35;
  for (const rec of lampRecsLive) {
    if (rec.down) continue;
    const d = Math.hypot(rec.x - x, rec.z - z);
    if (d < bestD) { best = rec; bestD = d; }
  }
  if (!best) return null;
  if (Math.abs(speed) < 11) return { bump: true };
  best.down = true;
  best.r = 0;
  const fall = new THREE.Euler(0, 0, Math.PI / 2.15);
  lampQ.setFromEuler(fall);
  lampP.set(best.x, 0.45, best.z);
  lampM.compose(lampP, lampQ, lampDown);
  lampMeshes.pole.setMatrixAt(best.lamp, lampM);
  lampP.set(best.x + 2.1, 0.35, best.z);
  lampM.compose(lampP, lampQ, lampDown);
  lampMeshes.bulb.setMatrixAt(best.lamp, lampM);
  lampM.compose(lampP, lampQ, lampFlat);
  lampMeshes.pool.setMatrixAt(best.lamp, lampM);
  lampMeshes.pole.instanceMatrix.needsUpdate = true;
  lampMeshes.bulb.instanceMatrix.needsUpdate = true;
  lampMeshes.pool.instanceMatrix.needsUpdate = true;
  return { smashed: true };
}

function clothTex(kind) {
  return canvasTex(256, 160, (g, w, h) => {
    g.fillStyle = kind === "sweater" ? "#1c3a6e" : kind === "shirt" ? "#f7f4ee" : "#b22234";
    g.fillRect(0, 0, w, h);
    paintUSFlag(g, 18, 16, 100, 52);
    g.fillStyle = kind === "shirt" ? "#9c1c1c" : "#f4f1ea";
    g.font = "bold 40px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("MAGA", w * 0.64, h * 0.68);
  });
}

function flankRow(scene, x, z, hostW, d, wings) {
  const wingW = 8;
  wings.forEach((wing, i) => {
    const side = i === 0 ? -1 : 1;
    const cx = x + side * (hostW / 2 + wingW / 2);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(wingW, wing.h, d),
      new THREE.MeshLambertMaterial({ color: wing.color }),
    );
    body.position.set(cx, wing.h / 2, z);
    scene.add(body);
    addBox(cx - wingW / 2, cx + wingW / 2, z - d / 2, z + d / 2);
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(wingW, 0.28, 0.18),
      new THREE.MeshLambertMaterial({ color: 0xd8c7a4 }),
    );
    band.position.set(cx, Math.min(wing.h - 0.45, 3.45), z - d / 2 - 0.08);
    scene.add(band);
    addShopSign(scene, wing.name, cx, z, wingW, d, "z", -1, Math.min(wing.h - 0.7, 4.7));
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 2.25, 0.1),
      new THREE.MeshLambertMaterial({ color: 0x241910 }),
    );
    door.position.set(cx + side * 1.5, 1.15, z - d / 2 - 0.06);
    scene.add(door);
  });
}

function buildClub(scene, x, z) {
  const w = 16, d = 14, h = 5.6;
  z -= 15 - d / 2;
  LM.diddy.x = x;
  LM.diddy.z = z;
  const wallM = new THREE.MeshLambertMaterial({ color: 0x2c2638 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x0c0b10 });
  const addWall = (ww, hh, dd, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), wallM);
    m.position.set(px, py, pz);
    scene.add(m);
  };
  const lobby = new THREE.Mesh(new THREE.BoxGeometry(w - 0.6, 0.08, 5.2), dark);
  lobby.position.set(x, 0.24, z - 3.6);
  scene.add(lobby);
  const pit = new THREE.Mesh(new THREE.BoxGeometry(w - 0.5, 0.12, 3.4), new THREE.MeshLambertMaterial({ color: 0x3a1848 }));
  pit.position.set(x, -3.6, z + 4.7);
  scene.add(pit);
  const run = 4.75, drop = 3.75;
  const rampLen = Math.hypot(run, drop);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.12, rampLen), new THREE.MeshLambertMaterial({ color: 0x2a2430 }));
  ramp.position.set(x, 0.2 - drop / 2, z + 1.18);
  ramp.rotation.x = Math.atan2(drop, run);
  scene.add(ramp);
  const slab = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.18, 3.5), new THREE.MeshLambertMaterial({ color: 0x121018 }));
  slab.position.set(x, -0.12, z + 4.6);
  scene.add(slab);
  addWall(w, h, 0.35, x, h / 2, z + d / 2);
  addWall(0.35, h, d, x - w / 2, h / 2, z);
  addWall(0.35, h, d, x + w / 2, h / 2, z);
  addWall((w - 2.6) / 2, h, 0.35, x - (w + 2.6) / 4, h / 2, z - d / 2);
  addWall((w - 2.6) / 2, h, 0.35, x + (w + 2.6) / 4, h / 2, z - d / 2);
  addWall(2.6, h - 2.7, 0.35, x, 2.7 + (h - 2.7) / 2, z - d / 2);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshLambertMaterial({ color: 0x1a1720 }));
  ceil.position.set(x, h, z);
  scene.add(ceil);
  ceilings.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, y: h - 0.3 });
  ceilings.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z + 2.7, maxZ: z + d / 2 - 0.2, y: -0.22, onlyBelow: 0.5 });
  addBox(x - w / 2 - 0.2, x + w / 2 + 0.2, z + d / 2 - 0.2, z + d / 2 + 0.2);
  addBox(x - w / 2 - 0.2, x - w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x + w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x - w / 2, x - 1.3, z - d / 2 - 0.2, z - d / 2 + 0.2);
  addBox(x + 1.3, x + w / 2, z - d / 2 - 0.2, z - d / 2 + 0.2);
  addBox(x - 1.95, x - 1.45, z - 1.15, z + 3.15);
  addBox(x + 1.45, x + 1.95, z - 1.15, z + 3.15);
  const hinge = new THREE.Group();
  hinge.position.set(x - 1.05, 0, z - d / 2 + 0.05);
  hinge.rotation.y = -1.15;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.5, 0.07), new THREE.MeshLambertMaterial({ color: 0x100e14 }));
  leaf.position.set(1.02, 1.3, 0);
  hinge.add(leaf);
  scene.add(hinge);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.12, 1.5), new THREE.MeshLambertMaterial({ color: 0xc23b8a }));
  awn.position.set(x, 3.05, z - d / 2 - 0.7);
  scene.add(awn);
  const neon = new THREE.Mesh(
    new THREE.PlaneGeometry(6.6, 1.15),
    new THREE.MeshBasicMaterial({ map: signTex("Diddy's Club", "#ff4fd8", "#140814") }),
  );
  neon.position.set(x, 3.85, z - d / 2 - 0.4);
  neon.rotation.y = Math.PI;
  scene.add(neon);
  const glowPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.4, 1.5),
    new THREE.MeshBasicMaterial({ color: 0xc060ff, transparent: true, opacity: 0.9 }),
  );
  glowPane.position.set(x + 4.6, 2.15, z - d / 2 - 0.4);
  glowPane.rotation.y = Math.PI;
  scene.add(glowPane);
  const grate = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.15),
    new THREE.MeshBasicMaterial({ color: 0xd070ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  );
  grate.rotation.x = -Math.PI / 2;
  grate.position.set(x + 1.2, 0.28, z - d / 2 - 1.7);
  scene.add(grate);
  const colors = [0xff3ec8, 0x3ecbff, 0xffc14a, 0x7a5cff];
  const lights = [];
  const bulbs = [];
  [[0, 4.8, -1.6, 0], [-3.5, 4.4, -1.7, 1], [3.2, 5.2, -1.5, 2], [0, 3.6, -1.4, 3]].forEach(([dx, dz, yy, i]) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: colors[i] }));
    bulb.position.set(x + dx, yy, z + dz);
    scene.add(bulb);
    bulbs.push(bulb);
    const light = new THREE.PointLight(colors[i], i === 0 ? 7 : 11, i === 0 ? 16 : 11, 1.6);
    light.position.copy(bulb.position);
    light.userData.base = light.intensity;
    scene.add(light);
    lights.push(light);
  });
  const spill = new THREE.PointLight(0xe070ff, 9, 20, 1.8);
  spill.position.set(x, 1.6, z - d / 2 - 0.4);
  spill.userData.base = 9;
  scene.add(spill);
  lights.push(spill);
  scene.userData.clubLights = lights;
  scene.userData.clubBulbs = bulbs;
  scene.userData.clubDance = [
    [-4.2, 4.5], [-1.5, 5.2], [1.5, 4.4], [4.1, 5.1],
    [-3.1, 3.7], [0.3, 3.9], [3.2, 3.6], [-0.2, 5.7],
  ].map(([dx, dz]) => ({ x: x + dx, z: z + dz, y: -3.55 }));
  scene.userData.bouncerSpot = { x: x + 2.5, z: z - 1.85, y: 0.2 };
  flankRow(scene, x, z, w, d, [
    { name: "Rex Radios", color: 0x5c4638, h: 8.6 },
    { name: "Corner Diner", color: 0x3e4a55, h: 7.8 },
  ]);
}

function buildGunShop(scene, x, z) {
  const w = 12, d = 10, h = 4.6;
  z -= 15 - d / 2;
  LM.gun.x = x;
  LM.gun.z = z;
  const wallM = new THREE.MeshLambertMaterial({ color: 0x6a5a48 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a623c });
  const addWall = (ww, hh, dd, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), wallM);
    m.position.set(px, py, pz);
    scene.add(m);
  };
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.08, d - 0.4), wood);
  floor.position.set(x, 0.16, z);
  scene.add(floor);
  addWall(w, h, 0.3, x, h / 2, z + d / 2);
  addWall(0.3, h, d, x - w / 2, h / 2, z);
  addWall(0.3, h, d, x + w / 2, h / 2, z);
  addWall((w - 2.4) / 2, h, 0.3, x - (w + 2.4) / 4, h / 2, z - d / 2);
  addWall((w - 2.4) / 2, h, 0.3, x + (w + 2.4) / 4, h / 2, z - d / 2);
  addWall(2.4, h - 2.6, 0.3, x, 2.6 + (h - 2.6) / 2, z - d / 2);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), new THREE.MeshLambertMaterial({ color: 0xc8b8a0 }));
  ceil.position.set(x, h, z);
  scene.add(ceil);
  ceilings.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, y: h - 0.25 });
  addBox(x - w / 2 - 0.2, x + w / 2 + 0.2, z + d / 2 - 0.2, z + d / 2 + 0.2);
  addBox(x - w / 2 - 0.2, x - w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x + w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x - w / 2, x - 1.2, z - d / 2 - 0.2, z - d / 2 + 0.2);
  addBox(x + 1.2, x + w / 2, z - d / 2 - 0.2, z - d / 2 + 0.2);
  const hinge = new THREE.Group();
  hinge.position.set(x - 0.95, 0, z - d / 2 + 0.05);
  hinge.rotation.y = -1.05;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.45, 0.07), new THREE.MeshLambertMaterial({ color: 0x3c2e22 }));
  leaf.position.set(0.92, 1.28, 0);
  hinge.add(leaf);
  scene.add(hinge);
  addShopSign(scene, "Gun Shop", x, z, w, d, "z", -1, 3.7);
  const gunFace = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 0.85),
    new THREE.MeshBasicMaterial({ map: signTex("Gun Shop", "#f6e7a8", "#1a120c") }),
  );
  gunFace.position.set(x, 3.7, z - d / 2 - 0.4);
  gunFace.rotation.y = Math.PI;
  scene.add(gunFace);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.05, 0.7), wood);
  counter.position.set(x, 0.62, z + 2.2);
  scene.add(counter);
  addBox(x - 2.1, x + 2.1, z + 1.85, z + 2.55);
  const gunMat = new THREE.MeshLambertMaterial({ color: 0x1a1c20 });
  const woodBit = new THREE.MeshLambertMaterial({ color: 0x6a4328 });
  [[-1.2, 0.55], [0.9, 0.85]].forEach(([dx, len]) => {
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, len), gunMat);
    barrel.position.set(x + dx, 1.2, z + 2.15);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.07), woodBit);
    grip.position.set(x + dx, 1.08, z + 2.15 - len * 0.35);
    scene.add(barrel, grip);
  });
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 0.7),
    new THREE.MeshLambertMaterial({ map: signTex("Pistol $160   Shotgun $280", "#f4efe2", "#3c2a18"), side: THREE.DoubleSide }),
  );
  tag.position.set(x, 1.7, z + 2.55);
  tag.rotation.y = Math.PI;
  scene.add(tag);
  const light = new THREE.PointLight(0xffe2b8, 12, 12, 1.6);
  light.position.set(x, 3.6, z);
  scene.add(light);
  scene.userData.gunCounter = { x, z: z + 1.2 };
  scene.userData.gunClerkSpot = { x, z: z + 2.9, y: 0.2 };
  flankRow(scene, x, z, w, d, [
    { name: "Pawn Shop", color: 0x6e5844, h: 7.2 },
    { name: "City Tailor", color: 0x4e463c, h: 6.6 },
  ]);
}

function buildGopStore(scene, x, z) {
  const w = 18, d = 14, h = 6.2;
  z -= 15 - d / 2;
  const red = new THREE.MeshLambertMaterial({ color: 0x9c1c1c });
  const white = new THREE.MeshLambertMaterial({ color: 0xf4f1ea });
  const wall = new THREE.MeshLambertMaterial({ color: 0xf7f4ee });
  const wood = new THREE.MeshLambertMaterial({ color: 0xc4a574 });
  const addWall = (ww, hh, dd, px, py, pz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(ww, hh, dd), wall);
    m.position.set(px, py, pz);
    scene.add(m);
  };
  const floor = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 0.08, d - 0.4), wood);
  floor.position.set(x, 0.08, z);
  scene.add(floor);
  addWall(w, h, 0.35, x, h / 2, z + d / 2);
  addWall(0.35, h, d, x - w / 2, h / 2, z);
  addWall(0.35, h, d, x + w / 2, h / 2, z);
  addWall((w - 2.8) / 2, h, 0.35, x - (w + 2.8) / 4, h / 2, z - d / 2);
  addWall((w - 2.8) / 2, h, 0.35, x + (w + 2.8) / 4, h / 2, z - d / 2);
  addWall(2.8, h - 2.75, 0.35, x, 2.75 + (h - 2.75) / 2, z - d / 2);
  const ceil = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), new THREE.MeshLambertMaterial({ color: 0xe7e2d6 }));
  ceil.position.set(x, h, z);
  scene.add(ceil);
  ceilings.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, y: h - 0.35 });
  addBox(x - w / 2 - 0.2, x + w / 2 + 0.2, z + d / 2 - 0.2, z + d / 2 + 0.2);
  addBox(x - w / 2 - 0.2, x - w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x + w / 2 - 0.2, x + w / 2 + 0.2, z - d / 2, z + d / 2);
  addBox(x - w / 2, x - 1.4, z - d / 2 - 0.2, z - d / 2 + 0.2);
  addBox(x + 1.4, x + w / 2, z - d / 2 - 0.2, z - d / 2 + 0.2);
  const trim = new THREE.MeshLambertMaterial({ color: 0x3c2e22 });
  const jamb = (px) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.75, 0.22), trim);
    m.position.set(px, 1.38, z - d / 2);
    scene.add(m);
  };
  jamb(x - 1.28);
  jamb(x + 1.28);
  const header = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.16, 0.22), trim);
  header.position.set(x, 2.72, z - d / 2);
  scene.add(header);
  const hinge = new THREE.Group();
  hinge.position.set(x - 1.12, 0, z - d / 2 + 0.04);
  hinge.rotation.y = -1.05;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.55, 0.07), white);
  leaf.position.set(1.1, 1.32, 0);
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 1.15), new THREE.MeshBasicMaterial({ color: 0xc5d8ea, transparent: true, opacity: 0.55 }));
  pane.position.set(1.1, 1.7, 0.04);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), new THREE.MeshLambertMaterial({ color: 0xc5a15a }));
  handle.position.set(1.95, 1.25, 0.06);
  hinge.add(leaf, pane, handle);
  scene.add(hinge);
  const awn = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.1, 1.35), red);
  awn.position.set(x, 3.15, z - d / 2 - 0.55);
  const awnEdge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.08, 0.12), white);
  awnEdge.position.set(x, 3.08, z - d / 2 - 1.16);
  scene.add(awn, awnEdge);
  addShopSign(scene, "Republican Store", x, z, w, d, "z", -1, 4.6);
  const flagMat = new THREE.MeshLambertMaterial({ map: usFlagTex(), side: THREE.DoubleSide });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 5.4, 8), new THREE.MeshLambertMaterial({ color: 0xd8dbe0 }));
  pole.position.set(x + 4.2, 2.7, z - d / 2 - 1.5);
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.37), flagMat);
  flag.position.set(x + 2.75, 4.55, z - d / 2 - 1.5);
  flag.rotation.y = Math.PI;
  scene.add(pole, flag);
  circles.push({ x: pole.position.x, z: pole.position.z, r: 0.25 });
  const indoor = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.16), flagMat);
  indoor.position.set(x - 4.2, 3.5, z + d / 2 - 0.28);
  indoor.rotation.y = Math.PI;
  scene.add(indoor);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.8), wood);
  counter.position.set(x, 0.55, z + 2.4);
  scene.add(counter);
  addBox(x - 1.7, x + 1.7, z + 2.0, z + 2.8);
  const kinds = [
    ["cap", "Caps"],
    ["sweater", "Sweaters"],
    ["shirt", "T-shirts"],
  ];
  kinds.forEach(([kind, label], i) => {
    const sx = x - 5 + i * 5;
    const sz = z - 1.2;
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 1.1), wood);
    stand.position.set(sx, 0.55, sz);
    scene.add(stand);
    addBox(sx - 1.2, sx + 1.2, sz - 0.55, sz + 0.55);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.08), new THREE.MeshLambertMaterial({ map: clothTex(kind) }));
    cloth.position.set(sx, 1.9, sz - 0.58);
    cloth.rotation.y = Math.PI;
    scene.add(cloth);
    const tag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.5, 0.32),
      new THREE.MeshLambertMaterial({ map: signTex(label, "#f4f1ea", "#9c1c1c"), side: THREE.DoubleSide }),
    );
    tag.position.set(sx, 1.05, sz - 0.64);
    tag.rotation.y = Math.PI;
    scene.add(tag);
  });
  const light = new THREE.PointLight(0xfff1d4, 16, 18, 1.5);
  light.position.set(x, 5.2, z);
  scene.add(light);
  LM.gop.x = x;
  LM.gop.z = z + 1.2;
  LM.gopTruck.x = x + 4;
  LM.gopTruck.z = z - d / 2 - 6;
  scene.userData.gopClerkSpot = { x, z: z + 2.9 };
  flankRow(scene, x, z, w, d, [
    { name: "News Stand", color: 0x5a4034, h: 7.8 },
    { name: "Hat Box", color: 0x3c4a44, h: 6.8 },
  ]);
}

function buildCapitol(scene, c) {
  const stone = new THREE.MeshLambertMaterial({ color: 0xcfc6b0 });
  const wallM = new THREE.MeshLambertMaterial({ color: 0xe4ded0 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x6a5344 });
  const trim = new THREE.MeshLambertMaterial({ color: 0x9c1c1c });
  const blueM = new THREE.MeshLambertMaterial({ color: 0x1c3a6e });
  const box = (w, h, d, mat, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  const wall = (x, y, z, w, h, d) => {
    box(w, h, d, wallM, x, y, z);
    addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  };
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 16, 10), stone);
    col.position.set(c.x - 9 + i * 3.6, 8.2, c.z + 19);
    scene.add(col);
  }
  box(22, 1.2, 8, stone, c.x, 16.4, c.z + 17);
  fixedSign(scene, "Georgia State Capitol", c.x, 12.4, c.z + 19.85, 0, 10);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 10, 20), stone);
  drum.position.set(c.x, 23, c.z - 4);
  scene.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xd9a93a, emissive: 0x3a2805, shininess: 80 }));
  dome.position.set(c.x, 28, c.z - 4);
  scene.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1, 6, 8), dome.material);
  spire.position.set(c.x, 39, c.z - 4);
  scene.add(spire);
  box(0.6, 3.4, 0.6, stone, c.x - 6.4, 1.7, c.z + 26);
  box(0.6, 3.4, 0.6, stone, c.x + 6.4, 1.7, c.z + 26);
  box(16, 1.1, 0.35, stone, c.x - 16, 0.55, c.z + 26);
  box(16, 1.1, 0.35, stone, c.x + 16, 0.55, c.z + 26);
  addBox(c.x - 24, c.x - 6.7, c.z + 25.8, c.z + 26.2);
  addBox(c.x + 6.7, c.x + 24, c.z + 25.8, c.z + 26.2);
  for (let i = 0; i < 6; i++) {
    const hgt = 0.22 + i * 0.16;
    box(12, hgt, 0.9, stone, c.x, hgt / 2, c.z + 18.2 - i * 0.9);
  }
  const shellH = 16;
  wall(c.x, shellH / 2, c.z - 24, 56, shellH, 0.5);
  wall(c.x + 28, shellH / 2, c.z - 6, 0.5, shellH, 36);
  const westX = c.x - 28;
  const westPiece = (z0, z1, y0, y1) => {
    const wz = (z0 + z1) / 2;
    const wd = Math.abs(z1 - z0);
    const wy = (y0 + y1) / 2;
    const wh = Math.abs(y1 - y0);
    box(0.5, wh, wd, wallM, westX, wy, wz);
    addBox(westX - 0.28, westX + 0.28, Math.min(z0, z1), Math.max(z0, z1));
  };
  westPiece(c.z + 12, c.z - 18, 0, shellH);
  westPiece(c.z - 20.5, c.z - 24, 0, shellH);
  westPiece(c.z - 20.5, c.z - 18, 0, 8.35);
  westPiece(c.z - 20.5, c.z - 18, 10.45, shellH);
  const frame = new THREE.MeshLambertMaterial({ color: 0x4a4038 });
  box(0.12, 2.2, 0.14, frame, westX + 0.32, 9.4, c.z - 18.05);
  box(0.12, 2.2, 0.14, frame, westX + 0.32, 9.4, c.z - 20.45);
  box(0.12, 0.14, 2.55, frame, westX + 0.32, 10.42, c.z - 19.25);
  box(0.12, 0.14, 2.55, frame, westX + 0.32, 8.38, c.z - 19.25);
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.25, 1.9),
    new THREE.MeshBasicMaterial({ color: 0xb7d4ea, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  );
  glass.position.set(westX + 0.36, 9.4, c.z - 19.25);
  glass.rotation.y = Math.PI / 2;
  scene.add(glass);
  wall(c.x - 15, shellH / 2, c.z + 12.3, 26, shellH, 0.5);
  wall(c.x + 15, shellH / 2, c.z + 12.3, 26, shellH, 0.5);
  const hinge = new THREE.Group();
  hinge.position.set(c.x - 1.8, 0, c.z + 12.15);
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.3, 0.16), wood);
  door.position.set(1.7, 2.75, 0);
  hinge.add(door);
  scene.add(hinge);
  scene.userData.capitolDoor = hinge;
  box(48, 0.12, 34, wood, c.x, 0.08, c.z - 6);
  const stairN = 22;
  const stairRun = 0.42;
  const stairRise = (LM.capitolUpper - LM.capitolFloor) / stairN;
  const zBottom = c.z + 1.2;
  const zTop = zBottom - stairN * stairRun;
  for (let i = 0; i < stairN; i++) {
    const top = LM.capitolFloor + (i + 1) * stairRise;
    const sz = zBottom - (i + 0.5) * stairRun;
    box(4.3, 0.12, stairRun + 0.02, stone, c.x, top - 0.06, sz);
    box(4.3, stairRise, 0.05, stone, c.x, top - stairRise / 2, sz + stairRun / 2 - 0.02);
  }
  const railLen = Math.hypot(stairN * stairRun, stairN * stairRise);
  const railTilt = Math.atan2(stairN * stairRise, stairN * stairRun);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, railLen), stone);
    rail.position.set(c.x + side * 2.28, (LM.capitolFloor + LM.capitolUpper) / 2 + 0.85, (zBottom + zTop) / 2);
    rail.rotation.x = railTilt;
    scene.add(rail);
  }
  addBox(c.x - 2.42, c.x - 2.12, zTop, zBottom);
  addBox(c.x + 2.12, c.x + 2.42, zTop, zBottom);
  const slabDepth = (c.z - 23.55) - zTop;
  box(55, 0.22, Math.abs(slabDepth), wood, c.x, 7.9, (zTop + c.z - 23.55) / 2);
  box(24.2, 1.15, 0.16, stone, c.x - 14.7, 8.55, zTop + 0.12);
  box(24.2, 1.15, 0.16, stone, c.x + 14.7, 8.55, zTop + 0.12);
  addBox(c.x - 27.2, c.x - 2.45, zTop - 0.02, zTop + 0.28);
  addBox(c.x + 2.45, c.x + 27.2, zTop - 0.02, zTop + 0.28);
  const ceilingM = new THREE.MeshLambertMaterial({ color: 0xd9d3c6 });
  box(56, 0.25, 36.6, ceilingM, c.x, 12.4, c.z - 5.9);
  ceilings.push({ minX: c.x - 28, maxX: c.x + 28, minZ: c.z - 24.2, maxZ: c.z + 12.4, y: 12.1 });
  ceilings.push({ minX: c.x - 27.6, maxX: c.x + 27.6, minZ: c.z - 23.7, maxZ: zTop + 0.15, y: 7.55, onlyBelow: 8 });
  wall(c.x - 10, 4.5, c.z + 9.2, 0.3, 7, 5.2);
  wall(c.x - 10, 4.5, c.z - 3.2, 0.3, 7, 7.2);
  wall(c.x + 10, 4.5, c.z + 9.2, 0.3, 7, 5.2);
  wall(c.x + 10, 4.5, c.z - 3.2, 0.3, 7, 7.2);
  wall(c.x - 18, 4.5, c.z - 7, 16, 7, 0.3);
  wall(c.x + 18, 4.5, c.z - 7, 16, 7, 0.3);
  wall(c.x - 21.1, 3.5, c.z - 1.5, 11.8, 7, 0.3);
  wall(c.x - 11.2, 3.5, c.z - 1.5, 2, 7, 0.3);
  wall(c.x + 21.1, 3.5, c.z - 1.5, 11.8, 7, 0.3);
  wall(c.x + 11.2, 3.5, c.z - 1.5, 2, 7, 0.3);
  const up = (x0, x1, z0, z1) => {
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    const w = Math.abs(x1 - x0);
    const d = Math.abs(z1 - z0);
    box(w, 4.1, d, wallM, x, 10.15, z);
    addBox(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1));
  };
  up(c.x - 27.2, c.x - 5.1, c.z - 10.15, c.z - 10.45);
  up(c.x + 5.1, c.x + 27.2, c.z - 10.15, c.z - 10.45);
  up(c.x - 5.15, c.x - 4.85, c.z - 10.4, c.z - 12.15);
  up(c.x - 5.15, c.x - 4.85, c.z - 13.55, c.z - 15.35);
  up(c.x + 4.85, c.x + 5.15, c.z - 10.4, c.z - 12.15);
  up(c.x + 4.85, c.x + 5.15, c.z - 13.55, c.z - 15.35);
  up(c.x - 27.2, c.x - 1.6, c.z - 15.35, c.z - 15.65);
  up(c.x + 1.6, c.x + 27.2, c.z - 15.35, c.z - 15.65);
  const rug = box(12, 0.05, 10, trim, c.x - 8, 8.05, c.z - 19.4);
  rug.position.y = 8.05;
  box(14, 3.4, 0.08, blueM, c.x, 10.1, c.z - 23.35);
  box(2.6, 0.85, 1.2, wood, c.x - 2.6, 8.5, c.z - 18.4);
  box(1.6, 0.08, 0.8, wood, c.x - 2.6, 8.95, c.z - 18.4);
  box(2.2, 0.9, 1.1, wood, c.x + 3.2, 8.5, c.z - 16);
  box(1.4, 0.08, 0.7, wood, c.x + 3.2, 8.95, c.z - 16);
  box(0.55, 0.9, 0.55, wood, c.x - 2.6, 8.5, c.z - 16.6);
  box(0.55, 0.9, 0.55, wood, c.x + 1.2, 8.5, c.z - 18.4);
  const flagTex = usFlagTex();
  const hang = (px, py, pz, yaw = 0) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.05), new THREE.MeshLambertMaterial({ map: flagTex, side: THREE.DoubleSide }));
    m.position.set(px, py, pz);
    m.rotation.y = yaw;
    scene.add(m);
  };
  hang(c.x - 6, 4.2, c.z + 8, 0.4);
  hang(c.x + 6, 4.2, c.z + 6, -0.3);
  hang(c.x - 20, 4.4, c.z + 6, Math.PI / 2);
  hang(c.x + 20, 4.4, c.z + 5, -Math.PI / 2);
  hang(c.x - 20, 4.4, c.z - 4.2, Math.PI / 2);
  hang(c.x + 20, 4.4, c.z - 4.2, -Math.PI / 2);
  hang(c.x, 10.2, c.z - 23.15, 0);
  hang(c.x - 6.2, 10.2, c.z - 18, Math.PI / 2);
  hang(c.x + 6.2, 10.2, c.z - 18, -Math.PI / 2);
  hang(c.x - 4, 10.2, c.z - 12, Math.PI);
  const bannerTex = canvasTex(256, 80, (g, w, h) => {
    g.fillStyle = "#9c1c1c";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#f4f1ea";
    g.font = "bold 40px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("MAGA", w / 2, h / 2);
  });
  for (const [px, py, pz] of [[c.x - 20, 3.4, c.z + 4], [c.x + 20, 3.4, c.z], [c.x + 4, 10.4, c.z - 18]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.55), new THREE.MeshLambertMaterial({ map: bannerTex, side: THREE.DoubleSide }));
    b.position.set(px, py, pz);
    scene.add(b);
  }
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.08, 20), blueM);
  seal.position.set(c.x, 8.08, c.z - 16.5);
  scene.add(seal);
  for (const [lx, lz, ly] of [[c.x, c.z + 4, 6], [c.x - 16, c.z + 2, 5], [c.x + 16, c.z + 2, 5], [c.x, c.z - 15, 11]]) {
    const lamp = new THREE.PointLight(0xfff1d4, 14, 16, 1.5);
    lamp.position.set(lx, ly, lz);
    scene.add(lamp);
  }
}

function buildBarber(scene, x, z) {
  const tex = canvasTex(32, 128, (g, w, h) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#c0392b";
    for (let y = -h; y < h * 2; y += 32) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y + 16);
      g.lineTo(w, y + 28);
      g.lineTo(0, y + 12);
      g.fill();
    }
  });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.2, 12), new THREE.MeshBasicMaterial({ map: tex }));
  pole.position.set(x + 4, 2.4, z - 15.6);
  circles.push({ x: x + 4, z: z - 15.6, r: 0.28 });
  pole.userData.spin = true;
  scene.add(pole);
  scene.userData.barberPole = pole;
  const wx = x - 1.2, wy = 1.7, wz = z - 15.02;
  const wood = new THREE.MeshLambertMaterial({ color: 0x3c2e22 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 1.05), new THREE.MeshBasicMaterial({ color: 0xf3d7a2 }));
  glass.position.set(wx, wy, wz);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.08), wood);
  top.position.set(wx, wy + 0.58, wz);
  const bot = top.clone();
  bot.position.y = wy - 0.58;
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.28, 0.08), wood);
  left.position.set(wx - 1.15, wy, wz);
  const right = left.clone();
  right.position.x = wx + 1.15;
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.05, 0.05), wood);
  mullion.position.set(wx, wy, wz + 0.02);
  scene.add(glass, top, bot, left, right, mullion);
  fixedSign(scene, "Dixie Barber Shop", x - 1.2, 4.4, z - 15.35, Math.PI, 8);
}

function buildRadioTower(scene, x, z, h) {
  const mat = new THREE.MeshLambertMaterial({ color: 0x55585e });
  const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.6, 30, 4, 1, true), mat);
  t.position.set(x, h + 15, z);
  scene.add(t);
  const light = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 }));
  light.position.set(x, h + 30.5, z);
  scene.add(light);
  scene.userData.towerLight = light;
}

function buildKlavernLot(scene, c) {
  const crate = new THREE.MeshLambertMaterial({ color: 0x5a4630 });
  const canvas = [0xc2b498, 0xa89878, 0x8d8a6e];
  const glowMat = new THREE.MeshBasicMaterial({ color: 0xffb15a });
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(58, 32), new THREE.MeshLambertMaterial({ color: 0x3e382f }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(c.x, 0.24, c.z + 16);
  scene.add(pad);

  const tent = (dx, dz, yaw, color) => {
    const g = new THREE.Group();
    const cloth = new THREE.MeshLambertMaterial({ color });
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.45, 3.1), cloth);
    side.position.set(-1.7, 0.75, 0);
    const sideR = side.clone();
    sideR.position.x = 1.7;
    const back = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.45, 0.08), cloth);
    back.position.set(0, 0.75, -1.5);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.35, 1.25, 4), cloth);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1, 0.82);
    roof.position.y = 2.05;
    const glow = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.05, 2.1), glowMat);
    glow.position.set(0, 0.6, -0.15);
    const light = new THREE.PointLight(0xffa24a, 10, 12, 2);
    light.position.set(0, 1.35, 0.2);
    g.add(side, sideR, back, roof, glow, light);
    g.position.set(c.x + dx, 0, c.z + dz);
    g.rotation.y = yaw;
    scene.add(g);
    addBox(c.x + dx - 1.7, c.x + dx + 1.7, c.z + dz - 1.55, c.z + dz + 1.55);
  };
  tent(-18, 12, 0.4, canvas[0]);
  tent(16, 11, -0.5, canvas[1]);
  tent(-22, 24, 0.15, canvas[2]);
  tent(20, 23, Math.PI - 0.2, canvas[0]);
  tent(-8, 27, 0.9, canvas[1]);

  for (const dx of [-26, -16, -6, 6, 16, 26]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), glowMat);
    win.position.set(c.x + dx, 4.4, c.z - 1.82);
    scene.add(win);
  }
  fixedSign(scene, "Klavern No. 1", c.x, 6.4, c.z - 1.6, 0, 8);
  const porch = new THREE.PointLight(0xffb060, 26, 18, 1.8);
  porch.position.set(c.x, 3.2, c.z + 1.5);
  scene.add(porch);

  const spots = [[-24, 16, 2.4, 1.6, 1.3], [24, 15, 2.2, 1.5, 1.5], [10, 26, 2.8, 1.4, 1.2]];
  for (const [dx, dz, w, d, h] of spots) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crate);
    b.position.set(c.x + dx, h / 2 + 0.24, c.z + dz);
    scene.add(b);
    addBox(c.x + dx - w / 2, c.x + dx + w / 2, c.z + dz - d / 2, c.z + dz + d / 2);
  }

  const wood = new THREE.MeshLambertMaterial({ color: 0x4a3b2c });
  const post = (x, z) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.15, 0.16), wood);
    p.position.set(x, 0.7, z);
    scene.add(p);
    circles.push({ x, z, r: 0.18 });
  };
  const x0 = c.x - 28, x1 = c.x + 28, z0 = c.z + 6, z1 = c.z + 31;
  for (let x = x0; x <= x1; x += 3.2) {
    if (Math.abs(x - c.x) < 3.2) continue;
    post(x, z0);
    post(x, z1);
  }
  for (let z = z0 + 3.2; z < z1; z += 3.2) {
    post(x0, z);
    post(x1, z);
  }
  const rail = (x, z, len, alongX) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(alongX ? len : 0.1, 0.1, alongX ? 0.1 : len), wood);
    m.position.set(x, 0.85, z);
    scene.add(m);
  };
  rail(c.x - 15.5, z0, 25, true);
  rail(c.x + 15.5, z0, 25, true);
  rail(c.x - 15.5, z1, 25, true);
  rail(c.x + 15.5, z1, 25, true);
  rail(x0, c.z + 18.5, 22, false);
  rail(x1, c.z + 18.5, 22, false);

  const lamp = new THREE.PointLight(0xffb060, 18, 24, 1.6);
  lamp.position.set(c.x, 5.5, c.z + 16);
  scene.add(lamp);
}

function plantKlanWoods(r) {
  const cx = LM.cross.x, cz = LM.cross.z;
  for (let i = 0; i < 560; i++) {
    const a = r() * Math.PI * 2;
    const d = 30 + Math.pow(r(), 0.62) * 105;
    const x = cx + Math.cos(a) * d;
    const z = cz + Math.sin(a) * d;
    if (klanOpen(x, z) || onDrive(x, z) || onFarmland(x, z)) continue;
    if (Math.hypot(x - LM.mountain.x, z - LM.mountain.z) < 168) continue;
    if (Math.abs(x) < HALF + 16 && Math.abs(z) < HALF + 16) continue;
    treeSpots.push({ x, z, big: r() < 0.42 });
  }
  for (let i = 0; i < 260; i++) {
    const x = 540 + r() * 340;
    const z = (r() < 0.5 ? -1 : 1) * (14 + r() * 78);
    if (klanOpen(x, z) || onDrive(x, z) || onFarmland(x, z)) continue;
    if (Math.hypot(x - LM.mountain.x, z - LM.mountain.z) < 168) continue;
    treeSpots.push({ x, z, big: r() < 0.28 });
  }
  for (let x = 856; x < cx - 26; x += 2.8) {
    for (const s of [-1, 1]) treeSpots.push({ x, z: s * 2.55, big: true });
  }
}

function buildKlanCamp(scene) {
  const wood = new THREE.MeshLambertMaterial({ color: 0x4a3a28 });
  const canvas = new THREE.MeshLambertMaterial({ color: 0xd9d3c2 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2a2118 });
  const crateMat = new THREE.MeshLambertMaterial({ color: 0x6a5340 });
  const cx = LM.cross.x, cz = LM.cross.z;
  const gateX = LM.klanGate.x;
  const rail = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1.15, d), wood);
    m.position.set(x, 0.58, z);
    scene.add(m);
    addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  };
  rail(gateX, -20.7, 2.4, 40);
  rail(gateX, 20.7, 2.4, 40);
  carBlocks.push({ minX: gateX - 1.6, maxX: gateX + 1.6, minZ: -2.2, maxZ: 2.2 });

  fixedSign(scene, "The camp", cx - 24, 3.2, cz, -Math.PI / 2, 5.5);
  const pad = new THREE.Mesh(new THREE.CircleGeometry(27, 28), new THREE.MeshLambertMaterial({ color: 0x3a3428 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(cx, 0.04, cz);
  scene.add(pad);
  const path = new THREE.Mesh(new THREE.PlaneGeometry(cx - 24 - gateX, 2.6), new THREE.MeshLambertMaterial({ color: 0x4a3c2c }));
  path.rotation.x = -Math.PI / 2;
  path.position.set((gateX + cx - 24) / 2, 0.046, 0);
  scene.add(path);

  const plat = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.45, 4.2), wood);
  plat.position.set(cx + 9, 0.28, cz);
  scene.add(plat);
  addBox(cx + 9 - 3.25, cx + 9 + 3.25, cz - 2.1, cz + 2.1);
  const lectern = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 0.45), dark);
  lectern.position.set(cx + 9, 1.05, cz);
  scene.add(lectern);

  const sx = cx + 1, sz = cz + 20;
  const shack = new THREE.Mesh(new THREE.BoxGeometry(8, 3.1, 5.5), dark);
  shack.position.set(sx, 1.55, sz);
  scene.add(shack);
  addBox(sx - 4, sx + 4, sz - 2.75, sz + 2.75);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.4, 1.7, 4), new THREE.MeshLambertMaterial({ color: 0x3a2a22 }));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(sx, 3.9, sz);
  scene.add(roof);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.1), new THREE.MeshLambertMaterial({ color: 0x1a120e }));
  door.position.set(sx, 1.15, sz - 2.78);
  scene.add(door);

  const tx = cx - 1, tz = cz - 18;
  const tent = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.7, 4), canvas);
  tent.rotation.y = Math.PI / 4;
  tent.position.set(tx, 1.35, tz);
  scene.add(tent);
  circles.push({ x: tx, z: tz, r: 2.1 });

  const torchMat = new THREE.MeshBasicMaterial({ color: 0xff9a3a });
  for (const [x, z] of [[gateX + 8, 2.3], [gateX + 8, -2.3], [cx - 16, 10], [cx - 16, -10], [cx + 4, 14], [cx + 4, -12], [cx + 14, 6], [cx + 14, -6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.7, 6), wood);
    pole.position.set(x, 0.85, z);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 6), torchMat);
    flame.position.set(x, 1.9, z);
    scene.add(pole, flame);
    circles.push({ x, z, r: 0.18 });
    const glow = new THREE.PointLight(0xff8a3a, 8, 9, 1.6);
    glow.position.set(x, 2, z);
    scene.add(glow);
  }
  const campLight = new THREE.PointLight(0xff8a3a, 36, 40, 1.4);
  campLight.position.set(cx, 5, cz);
  scene.add(campLight);

  for (const [dx, dz] of [[-2, 16], [-0.6, 16.5], [12, -8]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), crateMat);
    b.position.set(cx + dx, 0.35, cz + dz);
    scene.add(b);
    circles.push({ x: cx + dx, z: cz + dz, r: 0.42 });
  }
}

function buildCongress(scene) {
  const c = LM.congress;
  const stone = new THREE.MeshLambertMaterial({ color: 0xe7e2d6 });
  const trim = new THREE.MeshLambertMaterial({ color: 0xcfc8ba });
  const stepM = new THREE.MeshLambertMaterial({ color: 0xd9d4c8 });
  const w = 32, d = 18, h = 11;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stone);
  body.position.set(c.x, h / 2, c.z);
  scene.add(body);
  addBox(c.x - w / 2, c.x + w / 2, c.z - d / 2, c.z + d / 2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(5.2, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), trim);
  dome.position.set(c.x, h, c.z + 1);
  scene.add(dome);
  const ped = new THREE.Mesh(new THREE.ConeGeometry(7.2, 2.2, 4), trim);
  ped.rotation.y = Math.PI / 4;
  ped.scale.set(1, 1, 0.42);
  ped.position.set(c.x, h + 0.95, c.z - 4.2);
  scene.add(ped);
  const colZ = c.z - d / 2 - 1.15;
  for (let i = -6; i <= 6; i++) {
    if (Math.abs(i) <= 1) continue;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, h - 1.2, 8), stone);
    col.position.set(c.x + i * 2.2, (h - 1.2) / 2, colZ);
    scene.add(col);
    circles.push({ x: c.x + i * 2.2, z: colZ, r: 0.48 });
  }
  const doorZ = c.z - d / 2 - 0.12;
  const stepRise = 0.18, stepRun = 0.95, stepN = 4, stepTop = stepRise * stepN;
  const landingSouth = doorZ - 1.35;
  const stairSouth = landingSouth - stepN * stepRun;
  for (let i = 0; i < stepN; i++) {
    const top = (i + 1) * stepRise;
    const st = new THREE.Mesh(new THREE.BoxGeometry(5.2, top, stepRun + 0.04), stepM);
    st.position.set(c.x, top / 2, stairSouth + (i + 0.5) * stepRun);
    scene.add(st);
  }
  const landing = new THREE.Mesh(new THREE.BoxGeometry(5.2, stepTop, doorZ - landingSouth), stepM);
  landing.position.set(c.x, stepTop / 2, (landingSouth + doorZ) / 2);
  scene.add(landing);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(36, 32), new THREE.MeshLambertMaterial({ color: 0xb7b2a6 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(c.x, 0.03, c.z - 38);
  scene.add(plaza);
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(5, 46), new THREE.MeshLambertMaterial({ color: 0xc4bfb4 }));
  walk.rotation.x = -Math.PI / 2;
  walk.position.set(c.x + w / 2 + 8, 0.036, c.z - 6);
  scene.add(walk);
  const light = new THREE.PointLight(0xfff1d0, 36, 48, 1.3);
  light.position.set(c.x, 9, c.z - 24);
  scene.add(light);
  for (const s of [-1, 1]) {
    const flag = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), new THREE.MeshLambertMaterial({ color: 0x2a2a2a }));
    flag.position.set(c.x + s * 20, 3, c.z - d / 2 - 4);
    scene.add(flag);
    circles.push({ x: c.x + s * 20, z: c.z - d / 2 - 4, r: 0.2 });
  }
  const doorM = new THREE.MeshLambertMaterial({ color: 0x3a2a1c });
  const brass = new THREE.MeshLambertMaterial({ color: 0xb08a3e });
  const frontZ = c.z - d / 2 - 0.12;
  const jamb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.85, 0.28), trim);
  const jambL = jamb.clone();
  jambL.position.set(c.x - 1.62, 2.62, frontZ);
  const jambR = jamb.clone();
  jambR.position.set(c.x + 1.62, 2.62, frontZ);
  const doorTop = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.28, 0.28), trim);
  doorTop.position.set(c.x, 4.5, frontZ);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.14, 0.7), trim);
  sill.position.set(c.x, 0.8, frontZ - 0.2);
  const recess = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 3.35), new THREE.MeshLambertMaterial({ color: 0x14120e }));
  recess.position.set(c.x, 2.44, frontZ + 0.08);
  scene.add(jambL, jambR, doorTop, sill, recess);
  const hinges = {};
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(c.x + side * 1.48, 0.72, frontZ);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.35, 3.45, 0.1), doorM);
    leaf.position.set(-side * 0.68, 1.78, 0);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.08), brass);
    handle.position.set(-side * 1.18, 1.6, 0.08);
    hinge.add(leaf, handle);
    scene.add(hinge);
    hinges[side < 0 ? "left" : "right"] = hinge;
  }
  scene.userData.congressDoors = hinges;
  fixedSign(scene, "Congress", c.x, 5.35, frontZ - 0.2, Math.PI, 6);
  const wallM = new THREE.MeshLambertMaterial({ color: 0xc8c2b4 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2a2c30 });
  const x0 = c.x - 70, x1 = c.x + 70, z0 = c.z - 88, z1 = c.z + 36;
  const tall = 4.6;
  const wall = (x, z, w, d) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, tall, d), wallM);
    mesh.position.set(x, tall / 2, z);
    scene.add(mesh);
  };
  const gate = 9;
  wall((x0 + c.x - gate / 2) / 2, z0, c.x - gate / 2 - x0, 1.4);
  wall((x1 + c.x + gate / 2) / 2, z0, x1 - (c.x + gate / 2), 1.4);
  wall((x0 + x1) / 2, z1, x1 - x0, 1.4);
  wall(x0, (z0 + z1) / 2, 1.4, z1 - z0);
  wall(x1, (z0 + z1) / 2, 1.4, z1 - z0);
  const span = gate - 0.5;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(gate + 2.4, 0.7, 1.7), wallM);
  lintel.position.set(c.x, tall + 0.2, z0);
  scene.add(lintel);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(span, 0.28, 0.22), iron);
  rail.position.set(c.x, tall - 0.35, z0);
  scene.add(rail);
  const mid = new THREE.Mesh(new THREE.BoxGeometry(span, 0.16, 0.2), iron);
  mid.position.set(c.x, tall * 0.46, z0);
  scene.add(mid);
  for (let k = -4; k <= 4; k++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, tall - 0.55, 0.18), iron);
    bar.position.set(c.x + k * (span / 8.2), (tall - 0.55) / 2, z0);
    scene.add(bar);
  }
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.15, tall + 1.3, 1.45), wallM);
    post.position.set(c.x + side * (gate / 2 + 0.35), (tall + 1.3) / 2, z0);
    scene.add(post);
  }
  addBox(x0 - 0.8, x1 + 0.8, z0 - 0.9, z0 + 0.9);
  addBox(x0 - 0.8, x1 + 0.8, z1 - 0.9, z1 + 0.9);
  addBox(x0 - 0.9, x0 + 0.9, z0, z1);
  addBox(x1 - 0.9, x1 + 0.9, z0, z1);
  const hill = new THREE.MeshLambertMaterial({ color: 0x5c6358, flatShading: true });
  const ring = [
    [0, 210, 58, 0.62],
    [-58, 96, 40, 0.9],
    [58, 96, 40, 0.9],
    [-168, 4, 54, 0.7],
    [168, 4, 54, 0.7],
    [-145, -175, 46, 0.55],
    [145, -175, 46, 0.55],
    [0, -205, 60, 0.58],
  ];
  for (const [dx, dz, r, sy] of ring) {
    const peak = new THREE.Mesh(new THREE.SphereGeometry(r, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), hill);
    peak.scale.set(1, sy, 0.86);
    peak.position.set(c.x + dx, 0, c.z + dz);
    scene.add(peak);
    circles.push({ x: c.x + dx, z: c.z + dz, r: r * 0.72 });
  }
}

function buildMountain(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x55565a, flatShading: true }));
  m.scale.set(1, 0.48, 0.8);
  m.position.set(LM.mountain.x, 0, LM.mountain.z);
  scene.add(m);
  circles.push({ x: LM.mountain.x, z: LM.mountain.z, r: 180, rx: 178, rz: 142 });
  fixedSign(scene, "Stone Mountain", LM.mountain.x - 96, 16, LM.mountain.z, -Math.PI / 2, 9);
}

function buildFarm(scene) {
  const { x, z } = LM.farmHouse;
  const wood = new THREE.MeshLambertMaterial({ color: 0x4d4034 });
  const house = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 9), wood);
  house.position.set(x, 2.5, z);
  scene.add(house);
  addBox(x - 6, x + 6, z - 4.5, z + 4.5);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(9, 4, 4), new THREE.MeshLambertMaterial({ color: 0x2b2622 }));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1, 1, 0.75);
  roof.position.set(x, 7, z);
  scene.add(roof);
  const winMat = new THREE.MeshBasicMaterial({ color: 0xe8b765 });
  for (const dx of [-3.5, 3.5]) {
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.4), winMat);
    w.position.set(x + dx, 2.8, z - 4.55);
    w.rotation.y = Math.PI;
    scene.add(w);
  }
  const porch = new THREE.Mesh(new THREE.BoxGeometry(12, 0.3, 3), wood);
  porch.position.set(x, 0.3, z - 6);
  scene.add(porch);
  const light = new THREE.PointLight(0xffc070, 30, 30, 1.6);
  light.position.set(x, 4, z - 7);
  scene.add(light);
  const fence = new THREE.MeshLambertMaterial({ color: 0x3a3026 });
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.2, 0.2), fence);
    p.position.set(x - 30 + i * 3.5, 0.6, z - 18);
    scene.add(p);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(60, 0.12, 0.12), fence);
  rail.position.set(x, 1, z - 18);
  scene.add(rail);
  addBox(x - 30, x + 29.5, z - 18.2, z - 17.8);
  fixedSign(scene, "Reid farm", x, 4.15, z - 4.7, Math.PI, 6);
}

function buildHighway(scene) {
  const K = LM.kirk;
  const asphalt = new THREE.MeshLambertMaterial({ color: 0x4a5058 });
  const paint = new THREE.MeshBasicMaterial({ color: 0xe6d36a });
  const edge = new THREE.MeshBasicMaterial({ color: 0xd5d8de });
  const slab = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), asphalt);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.045, z);
    scene.add(m);
  };
  const stripe = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), paint);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.06, z);
    scene.add(m);
  };
  slab(258, (-344 + -1000) / 2, 22, 656);
  slab((258 + K.x) / 2, -1000, K.x - 258, 22);
  slab(K.x, (-1000 + (K.z + 28)) / 2, 22, -1000 - (K.z + 28));
  for (let z = -380; z > -1000; z -= 18) stripe(258, z, 0.28, 8);
  for (let x = 280; x < K.x; x += 18) stripe(x, -1000, 8, 0.28);
  for (let z = -1010; z > K.z + 28; z -= 18) stripe(K.x, z, 0.28, 8);
  const shoulder = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), edge);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.055, z);
    scene.add(m);
  };
  shoulder(258 - 10.6, -672, 0.35, 640);
  shoulder(258 + 10.6, -672, 0.35, 640);
  shoulder((258 + K.x) / 2, -1010.6, K.x - 258, 0.35);
  shoulder((258 + K.x) / 2, -989.4, K.x - 258, 0.35);
  const wallMat = new THREE.MeshLambertMaterial({ color: 0x6d746c });
  const wall = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.3, d), wallMat);
    m.position.set(x, 1.15, z);
    scene.add(m);
    bars.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  };
  wall((-1460 + 246) / 2, -960, 1460 + 246, 1.4);
  wall((270 + 1460) / 2, -960, 1460 - 270, 1.4);
  roadBoard(scene, "Highway", 270, -420, Math.PI / 2);
  roadBoard(scene, "Highway", 258, -680, 0);
  roadBoard(scene, "Utah Valley", K.x + 16, -980, Math.PI / 2);
}

function buildPhone(scene) {
  const { x, z } = LM.phone;
  const booth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.4), new THREE.MeshLambertMaterial({ color: 0x7a1f18, emissive: 0x220000 }));
  booth.position.set(x, 1.5, z);
  scene.add(booth);
  addBox(x - 0.7, x + 0.7, z - 0.7, z + 0.7);
}

function buildCountryside(scene) {
  const wood = new THREE.MeshLambertMaterial({ color: 0xc4b59a });
  const barnMat = new THREE.MeshLambertMaterial({ color: 0x7c342c });
  const dark = new THREE.MeshLambertMaterial({ color: 0x3a332c });
  const white = new THREE.MeshLambertMaterial({ color: 0xd9d3c4 });
  const siloMat = new THREE.MeshLambertMaterial({ color: 0xc8c2b4 });
  const fenceMat = new THREE.MeshLambertMaterial({ color: 0x6a5844 });
  const trackMat = new THREE.MeshLambertMaterial({ color: 0x5c4a34 });
  const winMat = new THREE.MeshBasicMaterial({ color: 0xe7c27a });
  const bankMat = new THREE.MeshLambertMaterial({ color: 0x2a3324 });
  const cotton = [];
  const corn = [];
  const posts = [];

  function track(x, z, w, d) {
    const m = batched(new THREE.PlaneGeometry(w, d), trackMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.035, z);
    tracks.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }
  function crop(list, x, z, w, d, step) {
    plots.push({ x, z, w, d, kind: list === corn ? "corn" : "cotton" });
    for (let ix = -w / 2; ix <= w / 2; ix += step)
      for (let iz = -d / 2; iz <= d / 2; iz += step) {
        const px = x + ix, pz = z + iz;
        if (onTrack(px, pz)) continue;
        list.push(px, pz);
      }
  }
  function house(x, z, w, h, d, mat) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, h / 2, z);
    scene.add(b);
    addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.62, 2.4, 4), dark);
    roof.rotation.y = Math.PI / 4;
    roof.position.set(x, h + 1.1, z);
    scene.add(roof);
    for (const dx of [-w * 0.28, w * 0.28]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.05), winMat);
      win.position.set(x + dx, h * 0.55, z - d / 2 - 0.04);
      scene.add(win);
    }
  }
  function barn(x, z) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(16, 7, 10), barnMat);
    b.position.set(x, 3.5, z);
    scene.add(b);
    addBox(x - 8, x + 8, z - 5, z + 5);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.45, 11), dark);
    roof.position.set(x, 7.2, z);
    scene.add(roof);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.2), new THREE.MeshLambertMaterial({ color: 0x2a2118 }));
    door.position.set(x, 2.2, z - 5.06);
    scene.add(door);
  }
  function silo(x, z) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.8, 10, 10), siloMat);
    s.position.set(x, 5, z);
    scene.add(s);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.2, 10), dark);
    cap.position.set(x, 11, z);
    scene.add(cap);
    circles.push({ x, z, r: 1.85 });
  }
  function rail(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.14, 0.14), fenceMat);
    m.position.set((x1 + x2) / 2, 0.85, (z1 + z2) / 2);
    m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    scene.add(m);
    const pad = 0.2;
    addBox(Math.min(x1, x2) - pad, Math.max(x1, x2) + pad, Math.min(z1, z2) - pad, Math.max(z1, z2) + pad);
    const n = Math.max(2, Math.round(len / 4));
    for (let i = 0; i <= n; i++) posts.push(x1 + ((x2 - x1) * i) / n, z1 + ((z2 - z1) * i) / n);
  }
  function yard(x, z, w, d) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, g = 4.5;
    rail(x0, z0, x - g, z0);
    rail(x + g, z0, x1, z0);
    rail(x0, z1, x1, z1);
    rail(x0, z0, x0, z1);
    rail(x1, z0, x1, z1);
  }
  function shed(x, z) {
    house(x, z, 7, 4.2, 5.5, wood);
  }

  for (const [x, z, w, d] of countryRoads) track(x, z, w, d);

  house(540, 62, 9, 5, 7, wood);
  barn(592, 66);
  silo(568, 82);
  yard(566, 70, 40, 32);

  house(688, -56, 8, 4.8, 6.5, white);
  barn(742, -60);
  silo(716, -76);
  yard(714, -64, 38, 30);

  house(-760, 52, 9, 5, 7, wood);
  barn(-804, 58);
  silo(-778, 74);
  yard(-782, 60, 42, 32);

  house(268, -490, 8, 5, 7, white);
  barn(314, -496);
  silo(290, -478);
  yard(290, -494, 36, 28);

  house(-250, 500, 9, 5, 7, wood);
  barn(-292, 508);
  silo(-268, 522);
  yard(-270, 506, 42, 32);

  house(270, 530, 9, 5, 7, white);
  barn(312, 538);
  silo(292, 554);
  yard(290, 536, 42, 32);

  const soilCorn = new THREE.MeshLambertMaterial({ color: 0x5a4828 });
  const soilCotton = new THREE.MeshLambertMaterial({ color: 0x6d654c });
  for (const f of fields) {
    const soil = batched(new THREE.PlaneGeometry(f.w, f.d), f.kind === "corn" ? soilCorn : soilCotton);
    soil.rotation.x = -Math.PI / 2;
    soil.position.set(f.x, 0.028, f.z);
    crop(f.kind === "corn" ? corn : cotton, f.x, f.z, f.w, f.d, f.step);
  }
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 11, 6), dark);
  pole.position.set(236, 5.5, -470);
  scene.add(pole);
  circles.push({ x: 236, z: -470, r: 0.35 });
  for (const a of [0, Math.PI / 2]) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 7), white);
    blade.position.set(236, 10.2, -470);
    blade.rotation.x = a;
    scene.add(blade);
  }

  house(455, 24, 7, 4, 5, white);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(10, 0.18, 6), barnMat);
  canopy.position.set(455, 3.3, 16);
  scene.add(canopy);
  for (const dx of [-3.2, 3.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 6), dark);
    col.position.set(455 + dx, 1.6, 16);
    scene.add(col);
    circles.push({ x: 455 + dx, z: 16, r: 0.2 });
  }
  for (const dx of [-1.6, 1.6]) {
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.3, 0.4), barnMat);
    pump.position.set(455 + dx, 0.7, 15.2);
    scene.add(pump);
    addBox(455 + dx - 0.3, 455 + dx + 0.3, 15, 15.5);
  }

  house(785, 112, 10, 4.6, 7, wood);
  house(760, 158, 8, 5, 6.5, white);
  house(900, 154, 8, 4.8, 6.5, wood);
  const nave = new THREE.Mesh(new THREE.BoxGeometry(8, 7, 16), white);
  nave.position.set(838, 3.5, 142);
  scene.add(nave);
  addBox(834, 842, 134, 150);
  const steeple = new THREE.Mesh(new THREE.BoxGeometry(2.4, 8, 2.4), white);
  steeple.position.set(838, 9, 136);
  scene.add(steeple);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 4), dark);
  spire.position.set(838, 15, 136);
  scene.add(spire);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.2), winMat);
  glass.position.set(838, 3.4, 133.9);
  scene.add(glass);
  for (let i = 0; i < 8; i++) {
    const stone = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 0.16), siloMat);
    stone.position.set(868 + (i % 4) * 2.2, 0.4, 116 + Math.floor(i / 4) * 2.4);
    scene.add(stone);
  }
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 2.2, 10), siloMat);
  tank.position.set(912, 9, 96);
  scene.add(tank);
  for (const dx of [-0.7, 0.7]) for (const dz of [-0.7, 0.7]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 8, 5), dark);
    leg.position.set(912 + dx, 4, 96 + dz);
    scene.add(leg);
  }
  circles.push({ x: 912, z: 96, r: 1.3 });

  shed(-470, -600);
  shed(450, 800);

  for (const [x, z] of [[-790, 78], [-748, 86], [214, -470], [560, 86]]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 8), new THREE.MeshLambertMaterial({ color: 0xc6a15a }));
    bale.rotation.z = Math.PI / 2;
    bale.position.set(x, 0.7, z);
    scene.add(bale);
  }

  const edge = WORLD * 1.1 - 4;
  const span = edge * 2 + 8;
  for (const [x, z, w, d] of [[0, -edge, span, 8], [0, edge, span, 8], [-edge, 0, 8, span], [edge, 0, 8, span]]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), bankMat);
    bank.position.set(x, 1.1, z);
    scene.add(bank);
    addBox(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
  }

  const m4 = new THREE.Matrix4();
  if (posts.length) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1.25, 0.16), fenceMat, posts.length / 2);
    for (let i = 0; i < posts.length; i += 2) {
      m4.makeTranslation(posts[i], 0.62, posts[i + 1]);
      mesh.setMatrixAt(i / 2, m4);
    }
    scene.add(mesh);
  }
  const plant = (list, geo, mat, y) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length / 2);
    for (let i = 0; i < list.length; i += 2) {
      m4.makeTranslation(list[i], y, list[i + 1]);
      mesh.setMatrixAt(i / 2, m4);
    }
    scene.add(mesh);
  };
  plant(cotton, new THREE.SphereGeometry(0.45, 6, 5), new THREE.MeshLambertMaterial({ color: 0xe4dcc8 }), 0.45);
  plant(corn, new THREE.CylinderGeometry(0.12, 0.28, 1.5, 5), new THREE.MeshLambertMaterial({ color: 0xd2b15a }), 0.75);
}

function buildCityDetails(scene) {
  const stripeMat = new THREE.MeshBasicMaterial({ color: 0xd5d0c4 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x2c3036 });
  const benchMat = new THREE.MeshLambertMaterial({ color: 0x5c4636 });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xd8d2c6 });
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const stripes = [];
  const nStripe = 5;
  const gap = 0.72;
  for (let i = 0; i <= N; i++) {
    for (let j = 0; j <= N; j++) {
      const x = roadCenter(i);
      const z = roadCenter(j);
      const arm = ROAD / 2 + 1.15;
      for (let k = 0; k < nStripe; k++) {
        const o = (k - (nStripe - 1) / 2) * gap;
        stripes.push(x, z + arm + o, ROAD - 2.4, 0.34);
        stripes.push(x, z - arm - o, ROAD - 2.4, 0.34);
        stripes.push(x + arm + o, z, 0.34, ROAD - 2.4);
        stripes.push(x - arm - o, z, 0.34, ROAD - 2.4);
      }
    }
  }
  const paint = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.02, 1), stripeMat, stripes.length / 4);
  for (let i = 0; i < stripes.length; i += 4) {
    m4.compose(new THREE.Vector3(stripes[i], 0.06, stripes[i + 1]), q, new THREE.Vector3(stripes[i + 2], 1, stripes[i + 3]));
    paint.setMatrixAt(i / 4, m4);
  }
  scene.add(paint);

  const holes = [];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) holes.push(roadCenter(i), roadCenter(j));
  const holeMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.72, 0.72, 0.04, 10), iron, holes.length / 2);
  for (let i = 0; i < holes.length; i += 2) {
    m4.makeTranslation(holes[i], 0.05, holes[i + 1]);
    holeMesh.setMatrixAt(i / 2, m4);
  }
  scene.add(holeMesh);

  const hydrants = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const c = blockCenter(i, j);
    hydrants.push(c.x - BLOCK / 2 + 1.7, c.z - BLOCK / 2 + 1.7);
  }
  const hydrantBody = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.18, 0.7, 8), new THREE.MeshLambertMaterial({ color: 0x9c2a24 }), hydrants.length / 2);
  const hydrantCap = new THREE.InstancedMesh(new THREE.SphereGeometry(0.18, 8, 6), headMat, hydrants.length / 2);
  for (let i = 0; i < hydrants.length; i += 2) {
    m4.makeTranslation(hydrants[i], 0.45, hydrants[i + 1]);
    hydrantBody.setMatrixAt(i / 2, m4);
    m4.makeTranslation(hydrants[i], 0.86, hydrants[i + 1]);
    hydrantCap.setMatrixAt(i / 2, m4);
    circles.push({ x: hydrants[i], z: hydrants[i + 1], r: 0.26 });
  }
  scene.add(hydrantBody, hydrantCap);

  const cans = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if ((i + j) % 2 || special[`${i},${j}`] === "forest") continue;
    const c = blockCenter(i, j);
    const x = c.x;
    const z = c.z - BLOCK / 2 + 2.1;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.48), benchMat);
    seat.position.set(x, 0.48, z);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.08), benchMat);
    back.position.set(x, 0.72, z + 0.2);
    scene.add(seat, back);
    circles.push({ x, z, r: 0.5 });
    cans.push(x + 1.35, z);
  }
  if (cans.length) {
    const canMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.2, 0.7, 8), new THREE.MeshLambertMaterial({ color: 0x3a3e36 }), cans.length / 2);
    for (let i = 0; i < cans.length; i += 2) {
      m4.makeTranslation(cans[i], 0.4, cans[i + 1]);
      canMesh.setMatrixAt(i / 2, m4);
      circles.push({ x: cans[i], z: cans[i + 1], r: 0.24 });
    }
    scene.add(canMesh);
  }

  const mail = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    if ((i + j) % 2) continue;
    const c = blockCenter(i, j);
    mail.push(c.x + BLOCK / 2 - 1.8, c.z + BLOCK / 2 - 1.8);
  }
  const mailPost = new THREE.InstancedMesh(new THREE.BoxGeometry(0.08, 1.05, 0.08), iron, mail.length / 2);
  const mailBox = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.26, 0.26), new THREE.MeshLambertMaterial({ color: 0x2f4f6f }), mail.length / 2);
  for (let i = 0; i < mail.length; i += 2) {
    m4.makeTranslation(mail[i], 0.55, mail[i + 1]);
    mailPost.setMatrixAt(i / 2, m4);
    m4.makeTranslation(mail[i], 1.02, mail[i + 1]);
    mailBox.setMatrixAt(i / 2, m4);
    circles.push({ x: mail[i], z: mail[i + 1], r: 0.2 });
  }
  scene.add(mailPost, mailBox);

  const meters = [];
  for (const k of [2, 4, 6]) {
    const x = roadCenter(k) + ROAD / 2 + 1.2;
    for (let j = 0; j < N; j += 2) {
      for (let z = roadCenter(j) + 14; z < roadCenter(j + 1) - 12; z += 16) meters.push(x, z);
    }
  }
  const meterPost = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.04, 1.1, 6), iron, meters.length / 2);
  const meterHead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.26, 0.12), headMat, meters.length / 2);
  for (let i = 0; i < meters.length; i += 2) {
    m4.makeTranslation(meters[i], 0.65, meters[i + 1]);
    meterPost.setMatrixAt(i / 2, m4);
    m4.makeTranslation(meters[i], 1.15, meters[i + 1]);
    meterHead.setMatrixAt(i / 2, m4);
    circles.push({ x: meters[i], z: meters[i + 1], r: 0.14 });
  }
  scene.add(meterPost, meterHead);

  const roofMat = new THREE.MeshLambertMaterial({ color: 0x2f5c4e });
  const glassMat = new THREE.MeshPhongMaterial({ color: 0x9bb8c4, transparent: true, opacity: 0.35 });
  for (const [i, j] of [[1, 2], [3, 5], [6, 3], [2, 6], [4, 1], [5, 6], [0, 3], [7, 4]]) {
    const c = blockCenter(i, j);
    const x = c.x + BLOCK / 2 - 2.6;
    const z = c.z;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 3.1), roofMat);
    roof.position.set(x, 2.45, z);
    const pane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 2.8), glassMat);
    pane.position.set(x + 0.45, 1.7, z);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.45, 6), iron);
    pole.position.set(x - 0.45, 1.22, z - 1.25);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.28, 0.06), headMat);
    sign.position.set(x - 0.45, 2.3, z - 1.25);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.4), benchMat);
    bench.position.set(x, 0.48, z);
    scene.add(roof, pane, pole, sign, bench);
    circles.push({ x: x - 0.45, z: z - 1.25, r: 0.18 });
    circles.push({ x, z, r: 0.4 });
  }

  const nsNames = ["Peachtree", "Forsyth", "Pryor", "Whitehall", "Luckie", "Spring", "Courtland", "Ivy", "Butler"];
  const ewNames = ["Marietta", "Decatur", "Auburn", "Mitchell", "Hunter", "Alabama", "Edgewood", "Trinity", "Fair"];
  const signs = [];
  for (let i = 0; i <= N; i += 2) for (let j = 0; j <= N; j += 2) signs.push(i, j, roadCenter(i) + ROAD / 2 + 1.5, roadCenter(j) + ROAD / 2 + 1.5);
  const signPost = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), iron, signs.length / 4);
  for (let n = 0; n < signs.length; n += 4) {
    const x = signs[n + 2], z = signs[n + 3];
    m4.makeTranslation(x, 1.25, z);
    signPost.setMatrixAt(n / 4, m4);
    const ns = streetBlade(nsNames[signs[n]]);
    ns.position.set(x, 2.55, z);
    const ew = streetBlade(ewNames[signs[n + 1]]);
    ew.position.set(x, 2.18, z);
    ew.rotation.y = Math.PI / 2;
    scene.add(ns, ew);
    circles.push({ x, z, r: 0.16 });
  }
  scene.add(signPost);
  roadBoard(scene, "STONE MOUNTAIN", HALF + 18, 9, -Math.PI / 2);
  roadBoard(scene, "SOUTH ROAD", 9, HALF + 18, Math.PI);
  buildBridge(scene);
}

const BRIDGE_TOP = 1.2;
const BRIDGE_DECK = 8;
const BRIDGE_RAMP = 16;

export function bridgeHeight(x, z) {
  if (Math.abs(x) > 5.4) return 0;
  const a = Math.abs(z - LM.bridge.z);
  if (a <= BRIDGE_DECK) return BRIDGE_TOP;
  if (a >= BRIDGE_DECK + BRIDGE_RAMP) return 0;
  const t = (a - BRIDGE_DECK) / BRIDGE_RAMP;
  const s = t * t * (3 - 2 * t);
  return BRIDGE_TOP * (1 - s);
}

function buildBridge(scene) {
  const z = LM.bridge.z;
  const deep = new THREE.MeshLambertMaterial({ color: 0x123840 });
  const water = new THREE.MeshLambertMaterial({ color: 0x1c5560 });
  const streak = new THREE.MeshLambertMaterial({ color: 0x2f7c86, transparent: true, opacity: 0.4 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(480, 0.14, 36), deep);
  bed.position.set(0, 0.07, z);
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(480, 0.08, 26), water);
  sheet.position.set(0, 0.14, z);
  scene.add(bed, sheet);
  const flows = [];
  for (let i = 0; i < 20; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(16, 0.03, 0.28), streak);
    s.position.set(-230 + i * 24, 0.2, z + ((i % 5) - 2) * 4);
    s.userData.flowLimit = 236;
    scene.add(s);
    flows.push(s);
  }
  scene.userData.riverFlow = flows;

  const wood = new THREE.MeshLambertMaterial({ color: 0x6d5642 });
  const dark = new THREE.MeshLambertMaterial({ color: 0x2e2822 });
  const stone = new THREE.MeshLambertMaterial({ color: 0x6a655c });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(10, 0.24, BRIDGE_DECK * 2), wood);
  deck.position.set(0, BRIDGE_TOP - 0.12, z);
  scene.add(deck);
  const span = Math.hypot(BRIDGE_RAMP, BRIDGE_TOP);
  const ang = Math.atan2(BRIDGE_TOP, BRIDGE_RAMP);
  for (const sign of [-1, 1]) {
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(10, 0.22, span), wood);
    ramp.rotation.x = sign * ang;
    ramp.position.set(0, BRIDGE_TOP / 2, z + sign * (BRIDGE_DECK + BRIDGE_RAMP / 2));
    scene.add(ramp);
  }
  for (const dz of [-4, 4]) {
    for (const dx of [-3.2, 3.2]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.7, BRIDGE_TOP - 0.1, 0.7), stone);
      pier.position.set(dx, (BRIDGE_TOP - 0.1) / 2, z + dz);
      scene.add(pier);
    }
  }
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.7, BRIDGE_DECK * 2 + 2), dark);
    rail.position.set(side * 4.7, BRIDGE_TOP + 0.45, z);
    scene.add(rail);
    for (const dz of [-6, 0, 6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.95, 0.22), dark);
      post.position.set(side * 4.7, BRIDGE_TOP + 0.4, z + dz);
      scene.add(post);
    }
  }
  addBox(-240, -5.6, z - 18, z + 18);
  addBox(5.6, 240, z - 18, z + 18);
  const lamp = new THREE.PointLight(0xffe2b0, 18, 28, 1.4);
  lamp.position.set(0, BRIDGE_TOP + 3.2, z);
  scene.add(lamp);
  roadBoard(scene, "BRIDGE", 7.2, z + BRIDGE_DECK + BRIDGE_RAMP + 4, Math.PI);
}

function stormFloorHeight(x, z) {
  const c = LM.capitolHall;
  const floor = LM.capitolFloor;
  const upper = LM.capitolUpper;
  if (Math.abs(x - c.x) < 6 && z <= c.z + 18.6 && z >= c.z + 13) {
    const u = (c.z + 18.6 - z) / 5.6;
    return Math.max(0, Math.min(1, u)) * floor;
  }
  const n = 22;
  const run = 0.42;
  const rise = (upper - floor) / n;
  const zBottom = c.z + 1.2;
  const zTop = zBottom - n * run;
  if (Math.abs(x - c.x) < 2.2 && z <= zBottom && z >= zTop) {
    const i = Math.min(n - 1, Math.max(0, Math.floor((zBottom - z) / run)));
    return floor + (i + 1) * rise;
  }
  if (Math.abs(x - c.x) < 27.3 && z < zTop && z > c.z - 23.5) return upper;
  if (Math.abs(x - c.x) < 27 && z < c.z + 12.1 && z > c.z - 23.4) return floor;
  return 0;
}

function stormClear(x, z) {
  const c = LM.capitolHall;
  return Math.abs(x - c.x) < 34 && Math.abs(z - c.z) < 30;
}

function congressStepHeight(x, z) {
  const c = LM.congress;
  const doorZ = c.z - 9.12;
  const rise = 0.18, run = 0.95, n = 4;
  if (Math.abs(x - c.x) > 2.6) return 0;
  const landingSouth = doorZ - 1.35;
  if (z >= landingSouth && z <= doorZ + 0.2) return n * rise;
  const stairSouth = landingSouth - n * run;
  if (z < stairSouth || z >= landingSouth) return 0;
  const i = Math.min(n - 1, Math.floor((z - stairSouth) / run));
  return (i + 1) * rise;
}

function clubFloorHeight(x, z) {
  const c = LM.diddy;
  const dx = x - c.x;
  const dz = z - c.z;
  if (dx < -7.7 || dx > 7.7 || dz < -6.8 || dz > 6.6) return null;
  if (Math.abs(dx) < 1.65 && dz >= -1.2 && dz <= 3.55) {
    const u = (dz + 1.2) / 4.75;
    return 0.2 + (-3.55 - 0.2) * Math.max(0, Math.min(1, u));
  }
  if (dz > 3.15) return -3.55;
  return 0.2;
}

export function groundHeight(x, z) {
  const step = congressStepHeight(x, z) || stormFloorHeight(x, z);
  if (step) return step;
  const club = clubFloorHeight(x, z);
  if (club != null) return club;
  if (Math.abs(x) > HALF || Math.abs(z) > HALF) return 0;
  const lx = ((x + HALF) % PITCH + PITCH) % PITCH;
  const lz = ((z + HALF) % PITCH + PITCH) % PITCH;
  const inBlock = (v) => v > ROAD / 2 && v < PITCH - ROAD / 2;
  return inBlock(lx) && inBlock(lz) ? 0.2 : 0;
}

export function resolveCapsule(pos, heading, radius, reach) {
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const x0 = pos.x, z0 = pos.z;
  let px = 0, pz = 0, hit = false;
  for (const s of [reach, 0, -reach]) {
    const p = { x: x0 + px + fx * s, z: z0 + pz + fz * s };
    const beforeX = p.x, beforeZ = p.z;
    if (resolveCircle(p, radius)) hit = true;
    px += p.x - beforeX;
    pz += p.z - beforeZ;
  }
  pos.x = x0 + px;
  pos.z = z0 + pz;
  return { hit, x: px, z: pz };
}

export function resolveCircle(pos, radius) {
  let hit = false;
  for (const b of colliders) {
    if (pos.x + radius < b.minX || pos.x - radius > b.maxX || pos.z + radius < b.minZ || pos.z - radius > b.maxZ) continue;
    const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
    let dx = pos.x - cx, dz = pos.z - cz;
    let d = Math.hypot(dx, dz);
    if (d >= radius) continue;
    if (d < 1e-4) {
      const pushes = [pos.x - b.minX, b.maxX - pos.x, pos.z - b.minZ, b.maxZ - pos.z];
      const m = Math.min(...pushes);
      if (m === pushes[0]) pos.x = b.minX - radius;
      else if (m === pushes[1]) pos.x = b.maxX + radius;
      else if (m === pushes[2]) pos.z = b.minZ - radius;
      else pos.z = b.maxZ + radius;
    } else {
      pos.x = cx + (dx / d) * radius;
      pos.z = cz + (dz / d) * radius;
    }
    hit = true;
  }
  for (const c of circles) {
    const dx = pos.x - c.x, dz = pos.z - c.z;
    if (c.down) continue;
    if (c.rx) {
      const ex = c.rx + radius, ez = c.rz + radius;
      if (Math.abs(dx) > ex || Math.abs(dz) > ez) continue;
      const nx = dx / ex, nz = dz / ez;
      const d = Math.hypot(nx, nz);
      if (d < 1 && d > 1e-4) {
        pos.x = c.x + (nx / d) * ex;
        pos.z = c.z + (nz / d) * ez;
        hit = true;
      }
      continue;
    }
    if (Math.abs(dx) > c.r + radius || Math.abs(dz) > c.r + radius) continue;
    const d = Math.hypot(dx, dz);
    if (d < c.r + radius && d > 1e-4) {
      pos.x = c.x + (dx / d) * (c.r + radius);
      pos.z = c.z + (dz / d) * (c.r + radius);
      hit = true;
    }
  }
  return hit;
}

export function lineOfSight(ax, az, bx, bz) {
  for (const b of colliders) {
    if (segHitsBox(ax, az, bx, bz, b)) return false;
  }
  return true;
}

function segHitsBox(ax, az, bx, bz, b) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dz = bz - az;
  const check = (p, q) => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  return check(-dx, ax - b.minX) && check(dx, b.maxX - ax) && check(-dz, az - b.minZ) && check(dz, b.maxZ - az) && t0 <= t1;
}

export function minimapBase() {
  const S = 0.5;
  const size = Math.ceil(WORLD * 2 * S);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  const tx = (v) => (v + WORLD) * S;
  g.fillStyle = "#1c2619";
  g.fillRect(0, 0, size, size);
  g.fillStyle = "#3a3c42";
  g.fillRect(tx(-HALF - ROAD / 2), tx(-HALF - ROAD / 2), (HALF * 2 + ROAD) * S, (HALF * 2 + ROAD) * S);
  g.fillStyle = "#5a4a38";
  g.fillRect(tx(HALF), tx(-5), (848 - HALF) * S, 10 * S);
  g.fillRect(tx(800), tx(-13), 48 * S, 26 * S);
  g.fillRect(tx(-5), tx(HALF), 10 * S, (LM.farm.z - HALF + 10) * S);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const b = blockCenter(i, j);
      const kind = special[`${i},${j}`];
      g.fillStyle = kind === "forest" ? "#1a331c" : kind === "park" ? "#2c4426" : "#6b675f";
      g.fillRect(tx(b.x - BLOCK / 2), tx(b.z - BLOCK / 2), BLOCK * S, BLOCK * S);
    }
  g.fillStyle = "#8d2c2c";
  g.fillRect(tx(LM.gop.x - 9), tx(LM.gop.z - 4), 18 * S, 11 * S);
  g.fillStyle = "#8a8070";
  for (const b of colliders) {
    if (b.maxX - b.minX > 200 || b.maxZ - b.minZ > 200) continue;
    g.fillRect(tx(b.minX), tx(b.minZ), (b.maxX - b.minX) * S, (b.maxZ - b.minZ) * S);
  }
  g.fillStyle = "#6a542c";
  for (const t of tracks) g.fillRect(tx(t.minX), tx(t.minZ), (t.maxX - t.minX) * S, (t.maxZ - t.minZ) * S);
  for (const p of plots) {
    g.fillStyle = p.kind === "corn" ? "#6a6230" : "#3f5340";
    g.fillRect(tx(p.x - p.w / 2), tx(p.z - p.d / 2), p.w * S, p.d * S);
  }
  g.fillStyle = "#16301c";
  g.beginPath();
  g.arc(tx(LM.cross.x), tx(LM.cross.z), 100 * S, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#5a4a38";
  g.fillRect(tx(850), tx(-1.2), (LM.cross.x - 24 - 850) * S, 2.4 * S);
  g.fillStyle = "#3a3428";
  g.beginPath();
  g.arc(tx(LM.cross.x), tx(LM.cross.z), 22 * S, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#d9d4c8";
  g.fillRect(tx(LM.congress.x - 16), tx(LM.congress.z - 9), 32 * S, 18 * S);
  g.fillStyle = "#b7b2a6";
  g.beginPath();
  g.arc(tx(LM.congress.x), tx(LM.congress.z - 38), 28 * S, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#4a4b50";
  g.beginPath();
  g.ellipse(tx(LM.mountain.x), tx(LM.mountain.z), 180 * S, 144 * S, 0, 0, Math.PI * 2);
  g.fill();
  const K = LM.kirk;
  g.fillStyle = "#5c636c";
  g.fillRect(tx(247), tx(-1000), 22 * S, 656 * S);
  g.fillRect(tx(258), tx(-1011), (K.x - 258) * S, 22 * S);
  g.fillRect(tx(K.x - 11), tx(K.z + 28), 22 * S, (-1000 - (K.z + 28)) * S);
  g.fillStyle = "#3f6a34";
  g.fillRect(tx(K.x - 85), tx(K.z - 80), 170 * S, 150 * S);
  g.fillStyle = "#d9d4c8";
  g.fillRect(tx(K.x - 8), tx(K.z - 14), 16 * S, 12 * S);
  g.fillStyle = "#8d4e3a";
  g.fillRect(tx(K.x + 20), tx(K.z - 54), 24 * S, 16 * S);
  g.fillRect(tx(K.x - 43), tx(K.z + 3), 18 * S, 14 * S);
  g.fillStyle = "#c5c8cc";
  g.fillRect(tx(K.x - 4), tx(K.z - 3), 8 * S, 6 * S);
  g.fillStyle = "#6d746c";
  g.fillRect(tx(-1460), tx(-961), (246 + 1460) * S, 2 * S);
  g.fillRect(tx(270), tx(-961), (1460 - 270) * S, 2 * S);
  return { canvas: c, scale: S };
}

let roadNodes = null;
let roadAdj = null;
let roadEdges = null;

function buildRoadGraph() {
  if (roadNodes) return;
  roadNodes = [];
  roadAdj = [];
  roadEdges = [];
  const add = (x, z) => {
    const i = roadNodes.length;
    roadNodes.push({ x, z });
    roadAdj.push([]);
    return i;
  };
  const link = (a, b) => {
    const w = Math.hypot(roadNodes[a].x - roadNodes[b].x, roadNodes[a].z - roadNodes[b].z);
    if (w < 0.5) return;
    roadAdj[a].push({ to: b, w });
    roadAdj[b].push({ to: a, w });
    roadEdges.push([a, b, w]);
  };
  const id = [];
  for (let i = 0; i <= N; i++) {
    id[i] = [];
    for (let j = 0; j <= N; j++) id[i][j] = add(roadCenter(i), roadCenter(j));
  }
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    if (i < N) link(id[i][j], id[i + 1][j]);
    if (j < N) link(id[i][j], id[i][j + 1]);
  }
  let prev = id[N][N / 2];
  for (let x = HALF + 80; x < 820; x += 80) {
    const n = add(x, 0);
    link(prev, n);
    prev = n;
  }
  link(prev, add(836, 0));
  prev = id[N / 2][N];
  for (let z = HALF + 80; z < LM.farm.z - 10; z += 80) {
    const n = add(0, z);
    link(prev, n);
    prev = n;
  }
  link(prev, add(0, LM.farm.z));
  let hop = id[7][0];
  for (const z of [-520, -740, -960, -1000]) {
    const n = add(258, z);
    link(hop, n);
    hop = n;
  }
  for (const x of [480, 720, 960, LM.kirk.x]) {
    const n = add(x, -1000);
    link(hop, n);
    hop = n;
  }
  const spur = add(LM.kirk.x, LM.kirk.z + 30);
  link(hop, spur);
}

function projectRoad(x, z) {
  buildRoadGraph();
  let best = null;
  for (const [a, b, len] of roadEdges) {
    const A = roadNodes[a], B = roadNodes[b];
    const dx = B.x - A.x, dz = B.z - A.z;
    const len2 = len * len || 1;
    let u = ((x - A.x) * dx + (z - A.z) * dz) / len2;
    u = Math.max(0, Math.min(1, u));
    const px = A.x + dx * u, pz = A.z + dz * u;
    const d = Math.hypot(x - px, z - pz);
    if (!best || d < best.d) best = { a, b, u, px, pz, d, len };
  }
  return best;
}

export function roadRoute(x0, z0, x1, z1) {
  buildRoadGraph();
  const s = projectRoad(x0, z0);
  const g = projectRoad(x1, z1);
  const straight = [{ x: x0, z: z0 }, { x: x1, z: z1 }];
  if (!s || !g) return { points: straight, meters: Math.hypot(x1 - x0, z1 - z0) };
  const n = roadNodes.length;
  const S = n, G = n + 1;
  const extra = new Map();
  const addE = (from, to, w) => {
    if (!extra.has(from)) extra.set(from, []);
    extra.get(from).push({ to, w });
  };
  const snap = (hit, virt) => {
    addE(virt, hit.a, hit.u * hit.len);
    addE(hit.a, virt, hit.u * hit.len);
    addE(virt, hit.b, (1 - hit.u) * hit.len);
    addE(hit.b, virt, (1 - hit.u) * hit.len);
  };
  snap(s, S);
  snap(g, G);
  const neigh = (i) => {
    const base = i < n ? roadAdj[i] : [];
    return extra.has(i) ? base.concat(extra.get(i)) : base;
  };
  const dist = new Float64Array(n + 2);
  dist.fill(Infinity);
  dist[S] = 0;
  const prev = new Int32Array(n + 2);
  prev.fill(-1);
  const used = new Uint8Array(n + 2);
  for (let k = 0; k < n + 2; k++) {
    let u = -1, best = Infinity;
    for (let i = 0; i < n + 2; i++) if (!used[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u < 0) break;
    used[u] = 1;
    if (u === G) break;
    for (const e of neigh(u)) {
      const nd = dist[u] + e.w;
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; }
    }
  }
  if (!isFinite(dist[G])) return { points: straight, meters: Math.hypot(x1 - x0, z1 - z0) };
  const chain = [];
  for (let cur = G; cur >= 0 && chain.length < n + 4; cur = prev[cur]) {
    chain.push(cur);
    if (cur === S) break;
  }
  chain.reverse();
  const points = [{ x: x0, z: z0 }];
  for (const i of chain) {
    if (i === S) points.push({ x: s.px, z: s.pz });
    else if (i === G) points.push({ x: g.px, z: g.pz });
    else points.push({ x: roadNodes[i].x, z: roadNodes[i].z });
  }
  points.push({ x: x1, z: z1 });
  const clean = [];
  for (const p of points) {
    const last = clean[clean.length - 1];
    if (!last || Math.hypot(last.x - p.x, last.z - p.z) > 1.2) clean.push(p);
  }
  let meters = 0;
  for (let i = 1; i < clean.length; i++) meters += Math.hypot(clean[i].x - clean[i - 1].x, clean[i].z - clean[i - 1].z);
  const crow = Math.hypot(x1 - x0, z1 - z0);
  if (meters > crow + 80 && meters > crow * 3) return { points: [{ x: x0, z: z0 }, { x: x1, z: z1 }], meters: crow };
  return { points: clean, meters };
}
