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
  portal: bc(0, 7, 0, 0),
  rally: { x: 860, z: 0 },
  cross: { x: 905, z: 0 },
  mountain: { x: 1110, z: 0 },
  farm: { x: 20, z: 960 },
  farmHouse: { x: 48, z: 985 },
  woods: { x: 110, z: 1040 },
};

export const colliders = [];
export const circles = [];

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

const MURALS = {
  "3,3,-17,17": { src: "img/kirk.jpg", name: "Kirk", side: 1, w: 14, d: 14, h: 14 },
  "3,3,17,17": { src: "img/epstein.jpg", name: "Epstein", side: -1, w: 14, d: 14, h: 14 },
  "3,3,-17,-17": { src: "img/hitler.jpg", name: "Hitler", side: 0, w: 16, d: 12, h: 14, shift: 9, px: 2 },
  "3,3,17,-17": { src: "img/indigenous.jpg", name: "Indigenous people", side: 0, w: 16, d: 12, h: 14, shift: -9, px: -2 },
};

function muralMaterial(src, name) {
  const mat = new THREE.MeshLambertMaterial({ color: 0x2a241c, emissive: 0xffffff, emissiveIntensity: 0.72 });
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 768;
    const g = c.getContext("2d");
    g.fillStyle = "#1a1612";
    g.fillRect(0, 0, 512, 768);
    const dw = 512;
    const dh = 688;
    const scale = Math.max(dw / img.width, dh / img.height);
    const sw = dw / scale;
    const sh = dh / scale;
    g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, dw, dh);
    g.fillStyle = "rgba(12,10,8,0.88)";
    g.fillRect(0, 688, 512, 80);
    g.font = name.length > 12 ? "600 34px Georgia, serif" : "600 46px Georgia, serif";
    g.fillStyle = "#f3ead8";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(name, 256, 728);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    mat.map = tex;
    mat.emissiveMap = tex;
    mat.color.set(0xffffff);
    mat.needsUpdate = true;
  };
  img.src = src;
  return mat;
}

function labelSprite(text, color = "#f3ead8") {
  const tex = canvasTex(512, 96, (g, w, h) => {
    g.font = "600 44px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineWidth = 8;
    g.strokeStyle = "rgba(0,0,0,0.8)";
    g.strokeText(text, w / 2, h / 2);
    g.fillStyle = color;
    g.fillText(text, w / 2, h / 2);
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  s.scale.set(16, 3, 1);
  return s;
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
  scene.add(new THREE.HemisphereLight(0xb7c6e4, 0x3a4038, 1.65));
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

  const moonDisk = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0xe9e3cf, fog: false }));
  moonDisk.position.set(-700, 420, -900);
  moonDisk.lookAt(0, 0, 0);
  scene.add(moonDisk);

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
  const east = batched(new THREE.PlaneGeometry(LM.rally.x - HALF + 40, 11), dirt);
  east.rotation.x = -Math.PI / 2;
  east.position.set((HALF + LM.rally.x + 40) / 2, 0.03, 0);
  const south = batched(new THREE.PlaneGeometry(11, LM.farm.z - HALF + 10), dirt);
  south.rotation.x = -Math.PI / 2;
  south.position.set(0, 0.03, (HALF + LM.farm.z + 10) / 2);

  const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x8d867c });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x4a403c });
  const tints = [0xc4a882, 0x9aafb0, 0xb7c4a1, 0xd4c4a8, 0xa67c62, 0xc17a62, 0x8e97a3, 0xa7b0b8];
  const facades = Array.from({ length: 6 }, (_, i) => facadeTextures(100 + i));

  const labels = [];
  const lampSpots = [];

  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const c = blockCenter(i, j);
      const kind = special[`${i},${j}`];
      const walk = batched(new THREE.BoxGeometry(BLOCK, 0.2, BLOCK), sidewalkMat);
      walk.position.set(c.x, 0.1, c.z);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) lampSpots.push({ x: c.x + sx * 33, z: c.z + sz * 33 });

      if (kind === "park") {
        const grass = batched(new THREE.BoxGeometry(BLOCK - 8, 0.25, BLOCK - 8), new THREE.MeshLambertMaterial({ color: 0x23361f }));
        grass.position.set(c.x, 0.12, c.z);
        for (let t = 0; t < 14; t++) treeSpots.push({ x: c.x + (r() - 0.5) * 54, z: c.z + (r() - 0.5) * 54 });
        continue;
      }
      if (kind === "capitol") {
        buildCapitol(scene, c);
        labels.push(["Georgia State Capitol", c.x, 40, c.z + 20]);
        continue;
      }

      const lots = [[-17, -17], [17, -17], [-17, 17], [17, 17]];
      lots.forEach(([lx, lz], li) => {
        if (kind === "klavern" && lz > 0) return;
        const mural = MURALS[`${i},${j},${lx},${lz}`];
        let w = 30, d = 30;
        let hgt = 8 + r() * 16;
        const centerness = 1 - Math.hypot(c.x, c.z) / (HALF * 1.2);
        if (r() < 0.25 * centerness) hgt += 20 + r() * 30;
        if (kind === "barber" && lz < 0 && lx < 0) hgt = 7;
        if (kind === "klavern" && lx < 0) { w = 64; hgt = 11; }
        if (kind === "klavern" && lx > 0) return;
        if (kind === "radio" && lx < 0 && lz < 0) hgt = 14;
        let x = kind === "klavern" ? c.x : c.x + lx;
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
        if (style === "house") { w = 15 + r() * 6; d = 13 + r() * 4; hgt = 6 + r() * 2.2; }
        if (style === "cafe") { w = 18; d = 13; hgt = 6.5; }
        if (style === "store") { w = 20 + r() * 8; d = 15; hgt = 8 + r() * 3; }
        if (mural) { style = "office"; w = mural.w; d = mural.d; hgt = mural.h; x += mural.shift || 0; }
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
        if (mural) {
          const poster = new THREE.Mesh(new THREE.PlaneGeometry(mural.side === 0 ? 8 : 7.4, 10.4), muralMaterial(mural.src, mural.name));
          if (mural.side === 0) {
            poster.position.set(x + (mural.px || 0), 5.6, z + d / 2 + 0.16);
          } else {
            poster.position.set(x + mural.side * (w / 2 + 0.16), 5.2, z + 2.4);
            poster.rotation.y = mural.side === 1 ? Math.PI / 2 : -Math.PI / 2;
          }
          scene.add(poster);
        }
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
        if (kind === "radio" && li === 0) buildRadioTower(scene, x, z, hgt);
      });

      if (kind === "barber") labels.push(["Dixie Barber Shop", c.x - 17, 12, c.z - 34]);
      if (kind === "klavern") { buildKlavernLot(scene, c); labels.push(["Klavern No. 1", c.x, 16, c.z - 34]); }
      if (kind === "radio") labels.push(["Western Union", c.x - 34, 18, c.z]);
      if (kind === "paper") labels.push(["The Atlanta Daily Ledger", c.x + 34, 30, c.z]);
    }

  for (let k = 0; k < 900; k++) {
    const x = (r() - 0.5) * WORLD * 2, z = (r() - 0.5) * WORLD * 2;
    if (Math.abs(x) < HALF + 30 && Math.abs(z) < HALF + 30) continue;
    if (Math.abs(z) < 14 && x > HALF && x < LM.rally.x + 60) continue;
    if (Math.abs(x) < 14 && z > HALF && z < LM.farm.z + 30) continue;
    if (Math.hypot(x - LM.mountain.x, z - LM.mountain.z) < 200) continue;
    if (Math.hypot(x - LM.rally.x, z - LM.rally.z) < 70) continue;
    if (Math.hypot(x - LM.farmHouse.x, z - LM.farmHouse.z) < 45) continue;
    treeSpots.push({ x, z });
  }
  buildTrees(scene);
  buildLamps(scene, lampSpots);
  buildSignals(scene);
  buildMountain(scene);
  buildFarm(scene);
  buildPhone(scene);

  labels.push(["Stone Mountain", LM.mountain.x - 120, 70, LM.mountain.z]);
  labels.push(["Reid farm", LM.farmHouse.x, 14, LM.farmHouse.z]);
  labels.push(["Payphone", LM.phone.x, 5, LM.phone.z]);
  for (const [t, x, y, z] of labels) {
    const s = labelSprite(t);
    s.position.set(x, y, z);
    scene.add(s);
  }

  const W = WORLD;
  addBox(-W - 50, W + 50, -W - 50, -W);
  addBox(-W - 50, W + 50, W, W + 50);
  addBox(-W - 50, -W, -W - 50, W + 50);
  addBox(W, W + 50, -W - 50, W + 50);
  flushBatches(scene);
}

const treeSpots = [];

function buildTrees(scene) {
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 3, 6), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }), treeSpots.length);
  const crown = new THREE.InstancedMesh(new THREE.ConeGeometry(2.4, 6.5, 7), new THREE.MeshLambertMaterial({ color: 0x1f3a22, flatShading: true }), treeSpots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  treeSpots.forEach((t, i) => {
    const s = 0.8 + ((i * 37) % 10) / 15;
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
      g.position.set(x + 5.5, 0, z + 5.5);
      scene.add(g);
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
  spots.forEach((s, i) => {
    m.makeTranslation(s.x, 2.7, s.z);
    pole.setMatrixAt(i, m);
    m.makeTranslation(s.x, 5.2, s.z);
    bulb.setMatrixAt(i, m);
    m.makeTranslation(s.x, 0.23, s.z);
    pool.setMatrixAt(i, m);
  });
  scene.add(pole, bulb, pool);
  scene.userData.lamps = { pole, bulb, pool, spots };
}

function buildCapitol(scene, c) {
  const stone = new THREE.MeshLambertMaterial({ color: 0xcfc6b0 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(56, 18, 34), stone);
  base.position.set(c.x, 9.2, c.z - 4);
  scene.add(base);
  addBox(c.x - 28, c.x + 28, c.z - 21, c.z + 13);
  const portico = new THREE.Mesh(new THREE.BoxGeometry(22, 2, 8), stone);
  portico.position.set(c.x, 17, c.z + 17);
  scene.add(portico);
  for (let i = 0; i < 6; i++) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 16, 10), stone);
    col.position.set(c.x - 9 + i * 3.6, 8.2, c.z + 19);
    scene.add(col);
  }
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 10, 20), stone);
  drum.position.set(c.x, 23, c.z - 4);
  scene.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(8.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhongMaterial({ color: 0xd9a93a, emissive: 0x3a2805, shininess: 80 }));
  dome.position.set(c.x, 28, c.z - 4);
  scene.add(dome);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(1, 6, 8), dome.material);
  spire.position.set(c.x, 39, c.z - 4);
  scene.add(spire);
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
  const spots = [[-20, 10, 4, 3, 3], [-6, 22, 6, 3, 2.5], [4, 6, 3, 3, 3], [26, 26, 3, 6, 3], [-26, 28, 3, 3, 2]];
  for (const [dx, dz, w, d, h] of spots) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), crate);
    b.position.set(c.x + dx, h / 2 + 0.2, c.z + dz);
    scene.add(b);
    addBox(c.x + dx - w / 2, c.x + dx + w / 2, c.z + dz - d / 2, c.z + dz + d / 2);
  }
  const lamp = new THREE.PointLight(0xffb060, 40, 40, 1.6);
  lamp.position.set(c.x, 8, c.z + 2);
  scene.add(lamp);
}

function buildMountain(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(180, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x55565a, flatShading: true }));
  m.scale.set(1, 0.48, 0.8);
  m.position.set(LM.mountain.x, 0, LM.mountain.z);
  scene.add(m);
  circles.push({ x: LM.mountain.x, z: LM.mountain.z, r: 150 });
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
}

function buildPhone(scene) {
  const { x, z } = LM.phone;
  const booth = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.4), new THREE.MeshLambertMaterial({ color: 0x7a1f18, emissive: 0x220000 }));
  booth.position.set(x, 1.5, z);
  scene.add(booth);
  addBox(x - 0.7, x + 0.7, z - 0.7, z + 0.7);
}

export function groundHeight(x, z) {
  if (Math.abs(x) > HALF || Math.abs(z) > HALF) return 0;
  const lx = ((x + HALF) % PITCH + PITCH) % PITCH;
  const lz = ((z + HALF) % PITCH + PITCH) % PITCH;
  const inBlock = (v) => v > ROAD / 2 && v < PITCH - ROAD / 2;
  return inBlock(lx) && inBlock(lz) ? 0.2 : 0;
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
  g.fillRect(tx(HALF), tx(-5), (LM.rally.x - HALF + 40) * S, 10 * S);
  g.fillRect(tx(-5), tx(HALF), 10 * S, (LM.farm.z - HALF + 10) * S);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const b = blockCenter(i, j);
      const kind = special[`${i},${j}`];
      g.fillStyle = kind === "park" ? "#2c4426" : "#6b675f";
      g.fillRect(tx(b.x - BLOCK / 2), tx(b.z - BLOCK / 2), BLOCK * S, BLOCK * S);
    }
  g.fillStyle = "#8a8070";
  for (const b of colliders) {
    if (b.maxX - b.minX > 200 || b.maxZ - b.minZ > 200) continue;
    g.fillRect(tx(b.minX), tx(b.minZ), (b.maxX - b.minX) * S, (b.maxZ - b.minZ) * S);
  }
  g.fillStyle = "#4a4b50";
  g.beginPath();
  g.ellipse(tx(LM.mountain.x), tx(LM.mountain.z), 180 * S, 144 * S, 0, 0, Math.PI * 2);
  g.fill();
  return { canvas: c, scale: S };
}
