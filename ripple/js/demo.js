import * as THREE from "three";

const canvas = document.getElementById("game");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101820);
scene.fog = new THREE.Fog(0x101820, 16, 48);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.08, 80);
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

scene.add(new THREE.HemisphereLight(0xb7c6d6, 0x2a2018, 0.8));
const fill = new THREE.DirectionalLight(0xffe0c2, 0.45);
fill.position.set(6, 8, 4);
scene.add(fill);
const moon = new THREE.DirectionalLight(0xd5e2f2, 0.7);
moon.position.set(-10, 16, 8);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
scene.add(moon);
const lamp = new THREE.PointLight(0xffb56a, 22, 18, 1.6);
lamp.position.set(5.2, 4.1, 3.4);
scene.add(lamp);

function tex(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const brick = tex(128, 128, (g, w, h) => {
  g.fillStyle = "#6e3a32";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#8a4a3e";
  for (let y = 0; y < h; y += 16) {
    const off = (y / 16) % 2 ? 16 : 0;
    for (let x = -16; x < w; x += 32) g.fillRect(x + off + 1, y + 1, 28, 12);
  }
  g.strokeStyle = "#3a221c";
  g.lineWidth = 2;
  for (let y = 0; y < h; y += 16) g.beginPath(), g.moveTo(0, y), g.lineTo(w, y), g.stroke();
});
const bark = tex(64, 128, (g, w, h) => {
  g.fillStyle = "#4a3424";
  g.fillRect(0, 0, w, h);
  g.strokeStyle = "#2a1c12";
  g.lineWidth = 3;
  for (let x = 6; x < w; x += 12) {
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + 4, h * 0.3, x - 4, h * 0.6, x + 2, h);
    g.stroke();
  }
});
const cloth = tex(64, 64, (g, w, h) => {
  g.fillStyle = "#5c5146";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    g.fillStyle = `rgba(30,24,18,${Math.random() * 0.25})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
});
const asphalt = tex(64, 64, (g, w, h) => {
  g.fillStyle = "#2a2e34";
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 120; i++) {
    g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 1);
  }
});

function mesh(geo, mat, x, y, z, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra });

const boxes = [];
function box(w, h, d, mat, x, y, z) {
  const m = mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  boxes.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  return m;
}

const roadMat = new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.55, metalness: 0.08 });
mesh(new THREE.PlaneGeometry(48, 48), new THREE.MeshStandardMaterial({ color: 0x3a4034, roughness: 1 }), 0, 0, 0).rotation.x = -Math.PI / 2;
const road = mesh(new THREE.PlaneGeometry(48, 8), roadMat, 0, 0.01, 6);
road.rotation.x = -Math.PI / 2;
road.receiveShadow = true;
const walk = mesh(new THREE.PlaneGeometry(48, 4), std(0xb7aea0, { roughness: 0.95 }), 0, 0.02, 2.2);
walk.rotation.x = -Math.PI / 2;

const brickMat = new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 });
box(14, 7.2, 8, brickMat, -6, 3.6, -4);
const winMat = new THREE.MeshStandardMaterial({ color: 0xffd7a2, emissive: 0xffb15a, emissiveIntensity: 0.8, roughness: 0.3 });
for (const [x, z, ry] of [[-6, 0.02, 0], [-2.2, 0.02, 0], [-9.8, 0.02, 0], [-13.02, -4, Math.PI / 2]]) {
  const w = mesh(new THREE.PlaneGeometry(1.5, 1.8), winMat, x, 3.4, z, false);
  w.rotation.y = ry;
}
const door = mesh(new THREE.BoxGeometry(1.4, 2.6, 0.12), std(0x2a2118), -6, 1.3, 0.08);
door.castShadow = true;
const signTex = tex(256, 64, (g, w, h) => {
  g.fillStyle = "#1a120e";
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#f3d2a4";
  g.font = "600 28px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("Night shop", w / 2, h / 2);
});
const sign = mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6 }), -6, 5.3, 0.08, false);

const pole = mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.2, 8), std(0x1a1c20), 5.2, 2.1, 3.4);
const globe = mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffe0b0, emissive: 0xffb56a, emissiveIntensity: 1 }), 5.2, 4.2, 3.4, false);

function makeTree(x, z) {
  mesh(new THREE.CylinderGeometry(0.28, 0.42, 3.2, 8), new THREE.MeshStandardMaterial({ map: bark, roughness: 1 }), x, 1.6, z);
  const leaf = new THREE.MeshStandardMaterial({ color: 0x3d6a34, roughness: 0.9 });
  mesh(new THREE.SphereGeometry(1.7, 12, 10), leaf, x, 3.8, z);
  mesh(new THREE.SphereGeometry(1.25, 10, 8), leaf, x + 0.8, 4.4, z + 0.3);
  mesh(new THREE.SphereGeometry(1.15, 10, 8), leaf, x - 0.7, 4.5, z - 0.4);
  boxes.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45 });
}
makeTree(4.2, -1.2);

function makeCar(x, z, heading) {
  const body = new THREE.MeshStandardMaterial({ color: 0x73824a, roughness: 0.4, metalness: 0.3 });
  const g = new THREE.Group();
  const add = (geo, mat, px, py, pz) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.castShadow = true;
    g.add(m);
  };
  add(new THREE.BoxGeometry(1.7, 0.55, 4.1), body, 0, 0.55, 0);
  add(new THREE.BoxGeometry(1.5, 0.5, 1.8), body, 0, 1.05, -0.15);
  add(new THREE.BoxGeometry(1.35, 0.38, 1.5), new THREE.MeshStandardMaterial({ color: 0x9ec4d4, roughness: 0.15, metalness: 0.1 }), 0, 1.08, -0.1);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, metalness: 0.8, roughness: 0.25 });
  add(new THREE.BoxGeometry(1.5, 0.28, 0.12), chrome, 0, 0.55, 2.02);
  for (const s of [-1, 1]) {
    add(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffe2a0, emissiveIntensity: 0.4 }), s * 0.55, 0.62, 2.0);
    for (const fz of [-1.35, 1.25]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 12), std(0x151515));
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(s * 0.85, 0.34, fz);
      g.add(wheel);
    }
  }
  g.position.set(x, 0, z);
  g.rotation.y = heading;
  scene.add(g);
  boxes.push({ minX: x - 2.2, maxX: x + 2.2, minZ: z - 1.05, maxZ: z + 1.05 });
}
makeCar(1.6, 6.1, Math.PI / 2);

function coatGeometry() {
  const rings = [
    [0.00, 0.27, 0.14],
    [0.16, 0.265, 0.135],
    [0.34, 0.25, 0.13],
    [0.52, 0.235, 0.125],
    [0.68, 0.24, 0.13],
    [0.82, 0.26, 0.145],
    [0.92, 0.2, 0.11],
    [1.0, 0.13, 0.08],
  ];
  const n = 14;
  const pos = [];
  const idx = [];
  const ringAt = (y, hw, hd) => {
    const base = pos.length / 3;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      pos.push(Math.sign(cx) * Math.pow(Math.abs(cx), 0.72) * hw, y, Math.sign(cz) * Math.pow(Math.abs(cz), 0.72) * hd);
    }
    return base;
  };
  let prev = ringAt(...rings[0]);
  for (let i = 1; i < rings.length; i++) {
    const cur = ringAt(...rings[i]);
    for (let k = 0; k < n; k++) {
      const a = prev + k;
      const b = prev + (k + 1) % n;
      const c = cur + k;
      const d = cur + (k + 1) % n;
      idx.push(a, b, c, b, d, c);
    }
    prev = cur;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function hang(parent, drop, radius, mat) {
  const length = Math.max(0.04, drop - radius * 2);
  const m = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 3, 8), mat);
  m.position.y = -(length / 2 + radius);
  m.castShadow = true;
  parent.add(m);
  return m;
}

function makePerson() {
  const g = new THREE.Group();
  const skin = std(0xc9956e, { roughness: 0.58 });
  const coatMat = new THREE.MeshStandardMaterial({ map: cloth, color: 0xe4d2c0, roughness: 0.94, side: THREE.DoubleSide });
  const wool = std(0x3a332e, { roughness: 0.92 });
  const shoeMat = std(0x2c1810, { roughness: 0.42, metalness: 0.12 });
  const hatMat = std(0x6a5344, { roughness: 0.7 });
  const bandMat = std(0x2a2118, { roughness: 0.8 });
  const hairMat = std(0x2c2118, { roughness: 0.8 });
  const shirt = std(0xe8e2d8, { roughness: 0.65 });
  const eyeMat = std(0x241c18, { roughness: 0.4 });

  const coat = new THREE.Mesh(coatGeometry(), coatMat);
  coat.position.y = 0.42;
  coat.castShadow = true;
  g.add(coat);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.46, 0.01), std(0x4a3c32));
  seam.position.set(0, 0.66, -0.16);
  g.add(seam);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.12, 0.09, 14, 1, true), coatMat);
  collar.position.set(0, 1.46, 0);
  g.add(collar);
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.01), shirt);
    wing.position.set(s * 0.03, 1.48, 0.08);
    wing.rotation.z = s * -0.35;
    g.add(wing);
  }

  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.09, 0.96, 0);
    hang(hip, 0.42, 0.07, wool);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);
    hang(knee, 0.4, 0.052, wool);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.16), shoeMat);
    shoe.position.set(0, -0.4, 0.02);
    shoe.castShadow = true;
    knee.add(shoe);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 6), shoeMat);
    toe.scale.set(1, 0.55, 1.15);
    toe.position.set(0, -0.4, 0.1);
    knee.add(toe);
    g.add(hip);
    return { hip, knee };
  };
  const left = makeLeg(-1);
  const right = makeLeg(1);

  const makeArm = (side) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.16, 1.26, 0.02);
    shoulder.rotation.z = side * 0.22;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.36, 10), coatMat);
    upper.position.y = -0.1;
    upper.castShadow = true;
    shoulder.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.28;
    shoulder.add(elbow);
    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.04, 0.32, 10), coatMat);
    fore.position.set(0, -0.12, 0.015);
    fore.rotation.x = 0.12;
    fore.castShadow = true;
    elbow.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), skin);
    hand.scale.set(0.75, 1.2, 0.5);
    hand.position.set(side * 0.005, -0.28, 0.04);
    hand.castShadow = true;
    elbow.add(hand);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 5), skin);
    thumb.position.set(side * -0.02, -0.27, 0.05);
    elbow.add(thumb);
    g.add(shoulder);
    return shoulder;
  };
  const armL = makeArm(-1);
  const armR = makeArm(1);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.08, 10), skin);
  neck.position.set(0, 1.52, 0);
  g.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.11, 20, 16), skin);
  skull.scale.set(0.86, 1.16, 0.94);
  skull.castShadow = true;
  head.add(skull);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.114, 18, 14), hairMat);
  hair.scale.set(0.98, 0.78, 1.02);
  hair.position.set(0, 0.03, -0.03);
  head.add(hair);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), skin);
  chin.scale.set(0.9, 0.7, 0.85);
  chin.position.set(0, -0.095, 0.04);
  head.add(chin);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), skin);
    ear.scale.set(0.5, 1.05, 0.7);
    ear.position.set(s * 0.096, -0.01, 0);
    head.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), eyeMat);
    eye.position.set(s * 0.036, 0.01, 0.1);
    head.add(eye);
  }
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.012, 0.02), hairMat);
  brow.position.set(0, 0.032, 0.09);
  head.add(brow);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.05, 0.04), skin);
  nose.position.set(0, -0.012, 0.095);
  head.add(nose);
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.008, 0.01), std(0x7a4038));
  mouth.position.set(0, -0.052, 0.098);
  head.add(mouth);

  const hat = new THREE.Group();
  hat.position.y = 0.08;
  const brimPts = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8;
    brimPts.push(new THREE.Vector2(0.1 + t * 0.09, -t * t * 0.022));
  }
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 28), hatMat);
  brim.castShadow = true;
  hat.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.108, 0.1, 18), hatMat);
  crown.position.y = 0.045;
  crown.scale.z = 0.92;
  crown.castShadow = true;
  hat.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.016, 18), bandMat);
  band.position.y = 0.006;
  hat.add(band);
  head.add(hat);
  g.add(head);

  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return { root: g, legL: left.hip, legR: right.hip, kneeL: left.knee, kneeR: right.knee, armL, armR };
}
const person = makePerson();
scene.add(person.root);

const player = { x: -1.2, z: 4.2, heading: 2.15 };
let yaw = 2.15;
let pitch = 0.12;
const keys = new Set();
let gait = 0;

function collide(x, z) {
  const r = 0.38;
  for (let n = 0; n < 3; n++) {
    for (const b of boxes) {
      const cx = Math.max(b.minX, Math.min(x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
      let dx = x - cx, dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d < r) {
        if (d < 1e-4) { dx = 1; dz = 0; }
        else { dx /= d; dz /= d; }
        x = cx + dx * r;
        z = cz + dz * r;
      }
    }
  }
  return [Math.max(-18, Math.min(18, x)), Math.max(-14, Math.min(14, z))];
}

function frame(dt) {
  const f = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
  const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
  const mv = new THREE.Vector3();
  if (keys.has("KeyW") || keys.has("ArrowUp")) mv.add(f);
  if (keys.has("KeyS") || keys.has("ArrowDown")) mv.sub(f);
  if (keys.has("KeyD") || keys.has("ArrowRight")) mv.add(right);
  if (keys.has("KeyA") || keys.has("ArrowLeft")) mv.sub(right);
  const moving = mv.lengthSq() > 0;
  if (moving) {
    mv.normalize();
    const speed = keys.has("ShiftLeft") ? 3.4 : 2.1;
    const [x, z] = collide(player.x + mv.x * speed * dt, player.z + mv.z * speed * dt);
    player.x = x;
    player.z = z;
    player.heading = Math.atan2(mv.x, mv.z);
    gait += dt * speed * 2.2;
  }
  person.root.position.set(player.x, 0, player.z);
  person.root.rotation.y = player.heading;
  const swing = moving ? Math.sin(gait) * 0.5 : 0;
  person.legL.rotation.x = -swing;
  person.legR.rotation.x = swing;
  person.kneeL.rotation.x = Math.max(0, swing) * 1.15;
  person.kneeR.rotation.x = Math.max(0, -swing) * 1.15;
  person.armL.rotation.x = swing * 0.6;
  person.armR.rotation.x = -swing * 0.6;
  const look = new THREE.Vector3(player.x, 1.35, player.z);
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  camera.position.copy(look).addScaledVector(dir, -5.6);
  camera.position.y = Math.max(0.4, camera.position.y);
  camera.lookAt(look);
  renderer.render(scene, camera);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frame(dt);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

addEventListener("keydown", (e) => keys.add(e.code));
addEventListener("keyup", (e) => keys.delete(e.code));
canvas.addEventListener("click", () => canvas.requestPointerLock());
addEventListener("mousemove", (e) => {
  if (document.pointerLockElement !== canvas) return;
  yaw -= e.movementX * 0.0022;
  pitch = Math.max(-0.4, Math.min(1.05, pitch - e.movementY * 0.002));
});

window.__demo = {
  player,
  keys,
  scene,
  camera,
  renderer,
  step(dt, n = 1) { for (let i = 0; i < n; i++) frame(dt); },
  setCam(y, p) { yaw = y; if (p != null) pitch = p; },
  pose() {
    person.root.position.set(player.x, 0, player.z);
    person.root.rotation.y = player.heading;
    renderer.render(scene, camera);
  },
};
