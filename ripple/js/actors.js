import * as THREE from "three";
import { resolveCircle, resolveCapsule, groundHeight, blockCenter, lineOfSight, onTrack, redLight } from "./world.js";

const mats = new Map();
export function lam(color) {
  if (!mats.has(color)) mats.set(color, new THREE.MeshLambertMaterial({ color }));
  return mats.get(color);
}
const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getHex();
const HAIR = [0x2a1f16, 0x14100c, 0x4a3420, 0x6a5a48, 0x8a7a68, 0x0c0a08];

export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const lerpAngle = (a, b, t) => a + wrapAngle(b - a) * Math.min(1, t);

const SKINS = [0xe6c0a0, 0xc89f7d, 0x8d5f3e, 0x5c3a24, 0xd9b08c, 0x6e4a30];
const COATS = [0x3a3a40, 0x4a3a2c, 0x2c3a4a, 0x5a4a3a, 0x6b5a48, 0x2a2f2a, 0x7a6a58, 0x3d2b2b];
const DRESSES = [0x6a2c3a, 0x2c4a6a, 0x7a6a3a, 0x3a5a4a, 0x8a5a4a];

const BUILD = {
  slim: { tw: 0.42, td: 0.24, aw: 0.11, lw: 0.14, ax: 0.28 },
  average: { tw: 0.52, td: 0.3, aw: 0.14, lw: 0.18, ax: 0.34 },
  broad: { tw: 0.68, td: 0.4, aw: 0.18, lw: 0.24, ax: 0.44 },
};

export function makeHuman(opts = {}) {
  const { coat = 0x3a3a40, pants = 0x24252a, skin = 0xc89f7d, hat = true, hatColor = 0x2a2a2a, skirt = false } = opts;
  const { shirt = skirt ? coat : 0xd8d2c2, tieColor = skirt ? coat : 0x5a2a24, hair = 0x2a1f16, hairStyle } = opts;
  const B = BUILD[opts.build] || BUILD.average;
  const root = new THREE.Group();
  root.traverse = root.traverse.bind(root);
  const body = new THREE.Group();
  root.add(body);
  const torso = box(B.tw, 0.68, B.td, lam(coat));
  torso.position.y = 1.18;
  body.add(torso);
  const collar = box(0.2, 0.2, 0.02, lam(shirt));
  collar.position.set(0, 1.42, 0.155);
  const tie = box(0.06, 0.26, 0.025, lam(tieColor));
  tie.position.set(0, 1.36, 0.165);
  body.add(collar, tie);
  const neck = box(0.12, 0.1, 0.12, lam(skin));
  neck.position.y = 1.55;
  body.add(neck);
  const head = new THREE.Group();
  head.position.y = 1.6;
  body.add(head);
  const skull = box(0.25, 0.3, 0.26, lam(skin));
  skull.position.y = 0.11;
  const jaw = box(0.21, 0.08, 0.22, lam(skin));
  jaw.position.set(0, -0.06, 0.01);
  const nose = box(0.045, 0.08, 0.05, lam(shade(skin, 0.9)));
  nose.position.set(0, 0.09, 0.15);
  const eyeL = box(0.045, 0.025, 0.01, lam(0x16120e));
  eyeL.position.set(-0.06, 0.14, 0.131);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.06;
  const brow = box(0.18, 0.025, 0.01, lam(hairStyle === "bald" ? shade(skin, 0.72) : hair));
  brow.position.set(0, 0.175, 0.132);
  const earL = box(0.03, 0.08, 0.05, lam(skin));
  earL.position.set(-0.135, 0.1, 0);
  const earR = earL.clone();
  earR.position.x = 0.135;
  head.add(skull, jaw, nose, eyeL, eyeR, brow, earL, earR);
  if (hairStyle) addHair(head, hairStyle, hair);
  else {
    const hairTop = box(0.26, skirt ? 0.12 : 0.06, 0.27, lam(hair));
    hairTop.position.set(0, skirt ? 0.25 : 0.27, -0.005);
    head.add(hairTop);
    if (skirt) {
      const bun = box(0.16, 0.14, 0.1, lam(hair));
      bun.position.set(0, 0.2, -0.16);
      head.add(bun);
    }
  }
  if (hat) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 12), lam(hatColor));
    brim.position.y = 0.28;
    brim.rotation.x = -0.2;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.16, 12), lam(hatColor));
    crown.position.y = 0.36;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.167, 0.167, 0.035, 12), lam(0x141210));
    band.position.y = 0.3;
    head.add(brim, crown, band);
  }
  const limb = (x, y, w, h, mat) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    const m = box(w, h, w, mat);
    m.position.y = -h / 2;
    pivot.add(m);
    body.add(pivot);
    return pivot;
  };
  const armL = limb(-B.ax, 1.5, B.aw, 0.64, lam(coat));
  const armR = limb(B.ax, 1.5, B.aw, 0.64, lam(coat));
  if (skirt) {
    const sk = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.6, 10, 1, true), lam(coat));
    sk.position.y = 0.6;
    body.add(sk);
  }
  const legW = skirt ? Math.min(0.12, B.lw) : B.lw;
  const legL = limb(-0.13, 0.84, legW, 0.84, lam(skirt ? skin : pants));
  const legR = limb(0.13, 0.84, legW, 0.84, lam(skirt ? skin : pants));
  return {
    root, body, head, armL, armR, legL, legR, phase: 0, punchT: 0,
    animate(dt, speed) {
      this.phase += dt * (2 + speed * 1.9);
      const a = Math.sin(this.phase) * Math.min(0.95, speed * 0.2);
      legL.rotation.x = a;
      legR.rotation.x = -a;
      if (this.punchT > 0) {
        const dur = this.punchDur || 0.24;
        const swing = Math.sin(Math.min(1, 1 - this.punchT / dur) * Math.PI);
        const style = this.punchStyle || "jab";
        armL.rotation.z = armR.rotation.z = 0;
        if (style === "cross") {
          armL.rotation.x = -0.25 - swing * 1.75;
          armR.rotation.x = 0.35;
          body.rotation.y = -swing * 0.5;
        } else if (style === "hook") {
          armR.rotation.x = -0.85;
          armR.rotation.z = -0.15 - swing * 1.2;
          armL.rotation.x = 0.2;
          body.rotation.y = swing * 0.75;
        } else {
          armR.rotation.x = -0.25 - swing * 1.6;
          armL.rotation.x = 0.2;
          body.rotation.y = swing * 0.2;
        }
        this.punchT -= dt;
        if (this.punchT <= 0) { body.rotation.y = 0; armR.rotation.z = 0; }
      } else {
        armL.rotation.x = -a * 0.8;
        armR.rotation.x = a * 0.8;
        armR.rotation.z = 0;
        body.rotation.y = 0;
      }
      body.position.y = Math.abs(Math.cos(this.phase)) * 0.05 * Math.min(1, speed / 2);
    },
  };
}

export function randomCivilian(r = Math.random) {
  const skirt = r() < 0.4;
  return makeHuman({
    coat: skirt ? DRESSES[Math.floor(r() * DRESSES.length)] : COATS[Math.floor(r() * COATS.length)],
    skin: SKINS[Math.floor(r() * SKINS.length)],
    hat: skirt ? r() < 0.3 : r() < 0.75,
    hatColor: r() < 0.5 ? 0x2a2a2a : 0x5a4a3a,
    hair: HAIR[Math.floor(r() * HAIR.length)],
    tieColor: [0x5a2a24, 0x24304a, 0x3a3a2a, 0x2a2a2a][Math.floor(r() * 4)],
    skirt,
  });
}

export function makeRobed(color = 0xe9e4d8) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.52, 1.65, 10), lam(color));
  robe.position.y = 0.83;
  const head = new THREE.Group();
  head.position.y = 1.62;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lam(color));
  skull.position.y = 0.16;
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.62, 10), lam(color));
  hood.position.y = 0.46;
  const eyeMat = lam(0x0a0a0a);
  const e1 = box(0.06, 0.035, 0.02, eyeMat);
  e1.position.set(-0.07, 0.2, 0.19);
  const e2 = e1.clone();
  e2.position.x = 0.07;
  const flap = box(0.3, 0.32, 0.02, lam(shade(color, 0.94)));
  flap.position.set(0, -0.02, 0.17);
  flap.rotation.x = 0.12;
  head.add(skull, hood, e1, e2, flap);
  const sash = box(0.08, 0.9, 0.02, lam(0x7a1a14));
  sash.position.set(0, 1.15, 0.3);
  sash.rotation.set(0.26, 0, 0.55);
  sash.visible = color !== 0xe9e4d8 && color !== 0xe2ddd0;
  body.add(robe, head, sash);
  const arm = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 1.55, 0);
    const m = box(0.15, 0.62, 0.15, lam(color));
    m.position.y = -0.3;
    p.add(m);
    body.add(p);
    return p;
  };
  const armL = arm(-0.27), armR = arm(0.27);
  return {
    root, body, head, armL, armR, phase: 0, punchT: 0,
    animate(dt, speed) {
      this.phase += dt * (2 + speed * 1.9);
      const a = Math.sin(this.phase) * Math.min(0.6, speed * 0.15);
      armL.rotation.x = -a;
      armR.rotation.x = this.punchT > 0 ? -1.6 : a;
      if (this.punchT > 0) this.punchT -= dt;
      body.position.y = Math.abs(Math.cos(this.phase)) * 0.06 * Math.min(1, speed / 2);
      body.rotation.z = Math.sin(this.phase) * 0.04 * Math.min(1, speed);
    },
  };
}

export const CAR_COLORS = [0x15161a, 0x4a1c1c, 0x1f3a2c, 0x1c2a4a, 0xcfc3a0, 0x5c5f63, 0x6a4a2a];

function addHair(head, style, color) {
  if (style === "bald") return;
  const mat = lam(color);
  const top = box(style === "long" ? 0.28 : 0.27, style === "short" ? 0.07 : 0.1, 0.28, mat);
  top.position.set(style === "parted" ? 0.03 : 0, 0.29, style === "long" ? -0.02 : 0);
  head.add(top);
  if (style === "parted") {
    const side = box(0.09, 0.18, 0.2, mat);
    side.position.set(0.11, 0.14, 0.02);
    head.add(side);
  }
  if (style === "long") {
    const back = box(0.24, 0.38, 0.1, mat);
    back.position.set(0, 0.06, -0.16);
    head.add(back);
  }
  if (style === "short") {
    const sideL = box(0.05, 0.12, 0.14, mat);
    sideL.position.set(-0.13, 0.12, 0.02);
    const sideR = sideL.clone();
    sideR.position.x = 0.13;
    head.add(sideL, sideR);
  }
}

function addWheels(g, spots, radius, width) {
  const black = lam(0x0d0d0f);
  const wheels = [];
  for (const [x, z, front] of spots) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 12), black);
    w.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.set(x, radius, z);
    holder.add(w);
    g.add(holder);
    wheels.push({ holder, w, front });
  }
  g.userData.wheels = wheels;
}

export function makeCarMesh(color, type = "sedan") {
  const g = new THREE.Group();
  const paint = new THREE.MeshPhongMaterial({ color, shininess: type === "supercar" ? 90 : 50 });
  const chrome = new THREE.MeshPhongMaterial({ color: 0xbfc4c8, shininess: 100 });
  const glass = new THREE.MeshPhongMaterial({ color: 0x243040, shininess: 90 });
  const black = lam(0x0d0d0f);
  if (type === "van") {
    const body = box(2.05, 1.7, 4.8, paint);
    body.position.set(0, 1.35, 0);
    const win = box(1.9, 0.45, 1.3, glass);
    win.position.set(0, 1.85, 1.5);
    g.add(body, win);
    addWheels(g, [[-0.95, 1.5, true], [0.95, 1.5, true], [-0.95, -1.5, false], [0.95, -1.5, false]], 0.42, 0.28);
    return g;
  }
  if (type === "pickup") {
    const cab = box(1.9, 0.7, 2.1, paint);
    cab.position.set(0, 1.15, 1.15);
    const bed = box(1.85, 0.45, 2.3, paint);
    bed.position.set(0, 0.95, -1.15);
    const glassCab = box(1.7, 0.4, 1.2, glass);
    glassCab.position.set(0, 1.45, 1.05);
    g.add(cab, bed, glassCab);
    addWheels(g, [[-0.95, 1.45, true], [0.95, 1.45, true], [-0.95, -1.4, false], [0.95, -1.4, false]], 0.46, 0.3);
    return g;
  }
  if (type === "supercar") {
    const body = box(2.05, 0.38, 4.6, paint);
    body.position.set(0, 0.52, 0);
    const cabin = box(1.7, 0.32, 1.5, glass);
    cabin.position.set(0, 0.82, -0.2);
    const wing = box(1.95, 0.05, 0.32, paint);
    wing.position.set(0, 1.02, -1.85);
    const strutL = box(0.05, 0.22, 0.05, black);
    strutL.position.set(-0.7, 0.88, -1.85);
    const strutR = strutL.clone();
    strutR.position.x = 0.7;
    g.add(body, cabin, wing, strutL, strutR);
    addWheels(g, [[-0.95, 1.4, true], [0.95, 1.4, true], [-0.95, -1.4, false], [0.95, -1.4, false]], 0.36, 0.32);
    return g;
  }
  if (type === "tractor") {
    const body = box(1.3, 0.7, 2.2, paint);
    body.position.set(0, 1.05, 0.2);
    const hood = box(0.9, 0.45, 1.1, lam(0x2a2c30));
    hood.position.set(0, 1.15, 1.15);
    const stack = box(0.12, 0.7, 0.12, lam(0x222));
    stack.position.set(0.3, 1.7, 0.7);
    g.add(body, hood, stack);
    addWheels(g, [[-0.7, 1.05, true], [0.7, 1.05, true]], 0.38, 0.22);
    const small = g.userData.wheels;
    addWheels(g, [[-0.85, -0.7, false], [0.85, -0.7, false]], 0.72, 0.34);
    g.userData.wheels = small.concat(g.userData.wheels);
    return g;
  }
  const body = box(1.9, 0.55, 4.7, paint);
  body.position.y = 0.78;
  const hood = box(1.3, 0.25, 1.7, paint);
  hood.position.set(0, 1.12, 1.35);
  const cabin = box(1.72, 0.66, 2.1, paint);
  cabin.position.set(0, 1.38, -0.45);
  const win = box(1.76, 0.42, 1.9, glass);
  win.position.set(0, 1.42, -0.45);
  const trunk = box(1.6, 0.2, 1.0, paint);
  trunk.position.set(0, 1.12, -1.9);
  const board = box(2.2, 0.08, 2.4, black);
  board.position.set(0, 0.5, -0.2);
  const grille = box(0.9, 0.42, 0.06, chrome);
  grille.position.set(0, 0.86, 2.37);
  const bf = box(2.0, 0.14, 0.14, chrome);
  bf.position.set(0, 0.55, 2.42);
  const bb = bf.clone();
  bb.position.z = -2.42;
  g.add(body, hood, cabin, win, trunk, board, grille, bf, bb);
  const fender = new THREE.CylinderGeometry(0.55, 0.55, 0.36, 12, 1, false, 0, Math.PI);
  const wheels = [];
  for (const [x, z] of [[-0.92, 1.45], [0.92, 1.45], [-0.92, -1.5], [0.92, -1.5]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14), black);
    w.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.set(x, 0.42, z);
    holder.add(w);
    g.add(holder);
    wheels.push({ holder, w, front: z > 0 });
    const f = new THREE.Mesh(fender, paint);
    f.rotation.z = Math.PI / 2;
    f.rotation.y = Math.PI / 2;
    f.position.set(x * 1.02, 0.62, z);
    g.add(f);
  }
  const hl = new THREE.MeshBasicMaterial({ color: 0xfff0c0 });
  for (const x of [-0.62, 0.62]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), hl);
    l.position.set(x, 1.0, 2.3);
    g.add(l);
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff3020 }));
    t.position.set(x, 0.95, -2.42);
    g.add(t);
  }
  g.userData.wheels = wheels;
  return g;
}

function offroad(x, z) {
  return !onTrack(x, z);
}

const BODY_R = 0.8;
const BODY_REACH = 1.45;

export function separateCars(a, b) {
  const fa = a.forward(), fb = b.forward();
  let best = 1e9, ax = 0, az = 0, bx = 0, bz = 0;
  for (let i = -2; i <= 2; i++) {
    const px = a.pos.x + fa.x * BODY_REACH * (i / 2);
    const pz = a.pos.z + fa.z * BODY_REACH * (i / 2);
    for (let j = -2; j <= 2; j++) {
      const qx = b.pos.x + fb.x * BODY_REACH * (j / 2);
      const qz = b.pos.z + fb.z * BODY_REACH * (j / 2);
      const d = Math.hypot(px - qx, pz - qz);
      if (d < best) { best = d; ax = px; az = pz; bx = qx; bz = qz; }
    }
  }
  const need = BODY_R * 2;
  if (best >= need || best < 0.01) return null;
  return { nx: (ax - bx) / best, nz: (az - bz) / best, overlap: need - best };
}

export function separateFromCar(pos, radius, car) {
  const f = car.forward();
  let best = 1e9, qx = car.pos.x, qz = car.pos.z;
  for (let i = -2; i <= 2; i++) {
    const x = car.pos.x + f.x * BODY_REACH * (i / 2);
    const z = car.pos.z + f.z * BODY_REACH * (i / 2);
    const d = Math.hypot(pos.x - x, pos.z - z);
    if (d < best) { best = d; qx = x; qz = z; }
  }
  const need = BODY_R + radius;
  if (best < need && best > 0.01) {
    pos.x = qx + ((pos.x - qx) / best) * need;
    pos.z = qz + ((pos.z - qz) / best) * need;
    return true;
  }
  return false;
}

export function nearCarBody(x, z, pad, car) {
  const f = car.forward();
  let best = 1e9;
  for (let i = -2; i <= 2; i++) {
    best = Math.min(best, Math.hypot(x - car.pos.x - f.x * BODY_REACH * (i / 2), z - car.pos.z - f.z * BODY_REACH * (i / 2)));
  }
  return best < BODY_R + pad;
}

export class Car {
  constructor(scene, color, x, z, heading = 0, type = "sedan") {
    this.type = type;
    this.mesh = makeCarMesh(color, type);
    this.pos = new THREE.Vector3(x, 0, z);
    this.heading = heading;
    this.speed = 0;
    this.steer = 0;
    this.radius = BODY_R;
    this.kind = "parked";
    const tops = { supercar: 68, sedan: 30, pickup: 27, van: 23, tractor: 12 };
    const accels = { supercar: 36, sedan: 13, pickup: 11, van: 9, tractor: 5 };
    this.topSpeed = tops[type] || 30;
    this.accel = accels[type] || 13;
    this.color = color;
    this.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(this.mesh);
    this.sync(0);
  }
  forward() {
    return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
  }
  drive(dt, { throttle = 0, brake = 0, steer = 0, handbrake = false }, maxSpeed = 30) {
    const rough = offroad(this.pos.x, this.pos.z);
    if (throttle > 0) this.speed += (this.speed < 0 ? 22 : this.accel) * throttle * dt;
    if (brake > 0) this.speed -= (this.speed > 0.5 ? 24 : 8) * brake * dt;
    if (!throttle && !brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 3 * dt);
    this.speed -= this.speed * (rough ? 0.9 : 0.12) * dt;
    if (handbrake) this.speed *= 1 - 2.2 * dt;
    this.speed = Math.max(-9, Math.min(rough ? maxSpeed * 0.55 : maxSpeed, this.speed));
    const sport = this.type === "supercar";
    const maxSteer = sport ? 0.42 : 0.36;
    this.steer += (steer * maxSteer - this.steer) * Math.min(1, dt * 1.8);
    const maxYaw = (sport ? 0.58 : 0.4) / (1 + Math.abs(this.speed) / 30);
    const yaw = (this.steer / maxSteer) * maxYaw * Math.sign(this.speed || 0);
    this.heading += yaw * dt * (handbrake ? 1.1 : 1);
    const f = this.forward();
    this.pos.addScaledVector(f, this.speed * dt);
    const push = resolveCapsule(this.pos, this.heading, BODY_R, BODY_REACH);
    let impact = 0;
    if (push.hit) {
      const vx = Math.sin(this.heading) * this.speed;
      const vz = Math.cos(this.heading) * this.speed;
      const plen = Math.hypot(push.x, push.z) || 1;
      const into = -(vx * push.x + vz * push.z) / plen;
      if (into > 3.5) {
        impact = Math.abs(this.speed);
        this.speed *= -0.22;
      }
    }
    this.sync(dt);
    return impact;
  }
  sync(dt) {
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = this.heading;
    for (const w of this.mesh.userData.wheels) {
      w.w.rotation.x += (this.speed * dt) / 0.42;
      if (w.front) w.holder.rotation.y = this.steer;
    }
  }
}

export function bodyFall(actor, dt) {
  actor.pos.x += (actor.vx || 0) * dt;
  actor.pos.z += (actor.vz || 0) * dt;
  const drag = Math.max(0, 1 - 3.2 * dt);
  actor.vx *= drag;
  actor.vz *= drag;
  actor.fallen = Math.min(1, (actor.fallen || 0) + dt * 4.5);
  const m = actor.model;
  m.body.rotation.x = -Math.PI / 2 * actor.fallen;
  m.body.position.y = 0.22 * actor.fallen;
  resolveCircle(actor.pos, 0.35);
  m.root.position.copy(actor.pos);
  m.root.rotation.y = actor.heading;
}

export function bodyHurt(actor, amount, dirx, dirz) {
  if (actor.state === "dead") return null;
  actor.hp -= amount;
  const d = Math.hypot(dirx, dirz) || 1;
  const nx = dirx / d, nz = dirz / d;
  const shove = Math.min(7.5, 1.2 + amount / 18);
  actor.vx = nx * shove;
  actor.vz = nz * shove;
  actor.heading = Math.atan2(-nx, -nz);
  if (actor.hp <= 0) {
    actor.hp = 0;
    const fresh = actor.state !== "dead";
    actor.state = "dead";
    actor.fallen = 0;
    return fresh ? "dead" : null;
  }
  if (actor.hp <= 35 || amount >= 48) {
    actor.state = "out";
    actor.downT = actor.hp <= 20 ? 9 : 5.5;
    actor.fallen = 0;
    return "out";
  }
  if (actor.hp <= 70) actor.state = "hurt";
  actor.stagger = 0.34;
  return "hit";
}

export class Ped {
  constructor(scene, i, j, r) {
    this.c = blockCenter(i, j);
    this.t = r() * 264;
    this.dir = r() < 0.5 ? 1 : -1;
    this.baseSpeed = 1.1 + r() * 0.6;
    this.model = randomCivilian(r);
    this.pos = new THREE.Vector3();
    this.heading = 0;
    this.hp = 100;
    this.state = "ok";
    this.vx = 0;
    this.vz = 0;
    this.fallen = 0;
    this.downT = 0;
    this.hitCd = 0;
    this.flee = 0;
    this.model.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(this.model.root);
    this.place();
  }
  pointAt(t) {
    const L = 66, h = 33;
    t = ((t % 264) + 264) % 264;
    const s = Math.floor(t / L), f = (t % L) - h;
    if (s === 0) return [f, -h];
    if (s === 1) return [h, f];
    if (s === 2) return [-f, h];
    return [-h, -f];
  }
  place() {
    const [x, z] = this.pointAt(this.t);
    this.pos.set(this.c.x + x, 0.2, this.c.z + z);
  }
  hurt(amount, dirx, dirz) {
    return bodyHurt(this, amount, dirx, dirz);
  }
  update(dt, playerPos) {
    const m = this.model;
    if (this.hitCd > 0) this.hitCd -= dt;
    if (this.state === "dead" || this.state === "out") {
      bodyFall(this, dt);
      if (this.state === "out") {
        this.downT -= dt;
        if (this.downT <= 0) {
          this.state = "hurt";
          this.vx = this.vz = 0;
          m.body.rotation.x = 0.32;
          m.body.position.y = 0;
          this.flee = 6;
        }
      }
      return;
    }
    if (this.stagger > 0) {
      this.stagger -= dt;
      this.pos.x += this.vx * dt;
      this.pos.z += this.vz * dt;
      const drag = Math.max(0, 1 - 4.5 * dt);
      this.vx *= drag;
      this.vz *= drag;
      resolveCircle(this.pos, 0.35);
      m.root.position.copy(this.pos);
      m.root.rotation.y = this.heading;
      m.animate(dt, 0);
      if (this.state === "hurt") m.body.rotation.x = 0.32;
      return;
    }
    const speed = this.flee > 0 ? 4.2 : this.state === "hurt" ? this.baseSpeed * 0.5 : this.baseSpeed;
    if (this.flee > 0) this.flee -= dt;
    const d = playerPos ? Math.hypot(playerPos.x - this.pos.x, playerPos.z - this.pos.z) : 99;
    const blocked = d < 0.9;
    if (!blocked) this.t += this.dir * speed * dt;
    const prev = this.pos.clone();
    this.place();
    const dx = this.pos.x - prev.x, dz = this.pos.z - prev.z;
    if (dx || dz) this.heading = lerpAngle(this.heading, Math.atan2(dx, dz), dt * 10);
    m.root.position.copy(this.pos);
    m.root.rotation.y = this.heading;
    m.animate(dt, blocked ? 0 : speed);
    if (this.state === "hurt") m.body.rotation.x = 0.32;
  }
}

export class Traffic {
  constructor(car, i, j, r) {
    this.car = car;
    car.kind = "traffic";
    this.c = blockCenter(i, j);
    this.t = r() * 328;
    this.active = true;
    this.speed = 0;
    this.place(0);
    car.heading = this.tangent();
  }
  pointAt(t) {
    const h = 41, r = 22;
    const straight = 2 * (h - r);
    const arc = (Math.PI * r) / 2;
    const side = straight + arc;
    const peri = side * 4;
    t = ((t % peri) + peri) % peri;
    const s = Math.floor(t / side);
    const u = t - s * side;
    const dirs = [
      { dx: -1, dz: 0, x: h - r, z: -h, cx: -(h - r), cz: -(h - r), a0: -Math.PI / 2 },
      { dx: 0, dz: 1, x: -h, z: -(h - r), cx: -(h - r), cz: h - r, a0: Math.PI },
      { dx: 1, dz: 0, x: -(h - r), z: h, cx: h - r, cz: h - r, a0: Math.PI / 2 },
      { dx: 0, dz: -1, x: h, z: h - r, cx: h - r, cz: -(h - r), a0: 0 },
    ];
    const d = dirs[s];
    if (u <= straight) return [d.x + d.dx * u, d.z + d.dz * u];
    const ang = d.a0 - (u - straight) / r;
    return [d.cx + Math.cos(ang) * r, d.cz + Math.sin(ang) * r];
  }
  tangent() {
    const [ax, az] = this.pointAt(this.t), [bx, bz] = this.pointAt(this.t + 2);
    return Math.atan2(bx - ax, bz - az);
  }
  place() {
    const [x, z] = this.pointAt(this.t);
    this.car.pos.set(this.c.x + x, 0, this.c.z + z);
  }
  update(dt, obstacles) {
    if (!this.active) return;
    const car = this.car;
    const f = car.forward();
    const fast = car.type === "supercar";
    const look = fast ? 20 : 9;
    let clear = true;
    for (const o of obstacles) {
      if (o === car.pos) continue;
      const dx = o.x - car.pos.x, dz = o.z - car.pos.z;
      const ahead = dx * f.x + dz * f.z;
      const side = Math.abs(dx * f.z - dz * f.x);
      if (ahead > 0 && ahead < look && side < (fast ? 3.1 : 2.6)) { clear = false; break; }
    }
    if (redLight(car.pos.x, car.pos.z, car.heading)) clear = false;
    const target = clear ? (fast ? 26 : 9) : 0;
    this.speed += Math.sign(target - this.speed) * Math.min(Math.abs(target - this.speed), (clear ? (fast ? 12 : 4) : 18) * dt);
    this.t += this.speed * dt;
    this.place();
    car.speed = this.speed;
    car.heading = this.tangent();
    car.sync(dt);
  }
}

export class Brawler {
  constructor(scene, x, z, color = 0xe9e4d8) {
    this.model = makeRobed(color);
    this.pos = new THREE.Vector3(x, 0, z);
    this.heading = 0;
    this.hp = 100;
    this.state = "ok";
    this.vx = 0;
    this.vz = 0;
    this.fallen = 0;
    this.downT = 0;
    this.hitCd = 0;
    this.cool = 1 + Math.random();
    this.stagger = 0;
    this.model.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(this.model.root);
  }
  get down() { return this.state === "out" || this.state === "dead"; }
  hurt(amount, dirx, dirz) {
    return bodyHurt(this, amount, dirx, dirz);
  }
  update(dt, player, onHitPlayer) {
    const m = this.model;
    if (this.hitCd > 0) this.hitCd -= dt;
    if (this.state === "dead") { bodyFall(this, dt); return; }
    if (this.state === "out") {
      bodyFall(this, dt);
      this.downT -= dt;
      if (this.downT <= 0) {
        this.state = "hurt";
        this.vx = this.vz = 0;
        m.body.rotation.x = 0.28;
        m.body.position.y = 0;
      }
      return;
    }
    m.root.position.copy(this.pos);
    const dx = player.x - this.pos.x, dz = player.z - this.pos.z, d = Math.hypot(dx, dz);
    this.heading = lerpAngle(this.heading, Math.atan2(dx, dz), dt * 8);
    m.root.rotation.y = this.heading;
    this.cool -= dt;
    if (this.stagger > 0) {
      this.stagger -= dt;
      this.pos.x += this.vx * dt;
      this.pos.z += this.vz * dt;
      const drag = Math.max(0, 1 - 5 * dt);
      this.vx *= drag;
      this.vz *= drag;
      resolveCircle(this.pos, 0.4);
      m.root.position.copy(this.pos);
      m.root.rotation.y = this.heading;
      m.animate(dt, 0);
      if (this.state === "hurt") m.body.rotation.x = 0.28;
      return;
    }
    const pace = this.state === "hurt" ? 1.7 : 3.1;
    if (d > 1.3) {
      this.pos.x += (dx / d) * pace * dt;
      this.pos.z += (dz / d) * pace * dt;
      resolveCircle(this.pos, 0.4);
      m.animate(dt, pace);
    } else {
      m.animate(dt, 0);
      if (this.cool <= 0) {
        this.cool = 1.1 + Math.random() * 0.5;
        m.punchT = 0.25;
        onHitPlayer(8);
      }
    }
    if (this.state === "hurt") m.body.rotation.x = 0.28;
  }
}

export class Guard {
  constructor(scene, points) {
    this.model = makeHuman({ coat: 0x2a2620, hat: true });
    this.points = points;
    this.i = 0;
    this.pos = new THREE.Vector3(points[0].x, 0.2, points[0].z);
    this.heading = 0;
    this.wait = 0;
    this.range = 13;
    this.half = 0.5;
    const geo = new THREE.CircleGeometry(this.range, 24, -Math.PI / 2 - this.half, this.half * 2);
    geo.rotateX(-Math.PI / 2);
    this.cone = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffd070, transparent: true, opacity: 0.18, depthWrite: false }));
    this.cone.position.y = 0.26;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd070 }));
    lantern.position.set(0.4, 0.9, 0.2);
    this.model.body.add(lantern);
    this.model.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    scene.add(this.model.root, this.cone);
  }
  update(dt) {
    const target = this.points[this.i];
    const dx = target.x - this.pos.x, dz = target.z - this.pos.z, d = Math.hypot(dx, dz);
    let speed = 0;
    if (this.wait > 0) {
      this.wait -= dt;
      this.heading += Math.sin(performance.now() / 600) * dt * 0.8;
    } else if (d < 0.3) {
      this.wait = 1.8;
      this.i = (this.i + 1) % this.points.length;
    } else {
      speed = 1.5;
      this.pos.x += (dx / d) * speed * dt;
      this.pos.z += (dz / d) * speed * dt;
      this.heading = lerpAngle(this.heading, Math.atan2(dx, dz), dt * 6);
    }
    this.model.root.position.copy(this.pos);
    this.model.root.rotation.y = this.heading;
    this.model.animate(dt, speed);
    this.cone.position.x = this.pos.x;
    this.cone.position.z = this.pos.z;
    this.cone.rotation.y = this.heading;
  }
  sees(p) {
    const dx = p.x - this.pos.x, dz = p.z - this.pos.z, d = Math.hypot(dx, dz);
    if (d > this.range) return false;
    if (d < 1.5) return true;
    if (Math.abs(wrapAngle(Math.atan2(dx, dz) - this.heading)) > this.half) return false;
    return lineOfSight(this.pos.x, this.pos.z, p.x, p.z);
  }
  remove(scene) {
    scene.remove(this.model.root, this.cone);
  }
}

export class Trail {
  constructor() { this.pts = []; }
  push(pos, heading) {
    const last = this.pts[this.pts.length - 1];
    if (last && Math.hypot(last.x - pos.x, last.z - pos.z) < 0.5) return;
    this.pts.push({ x: pos.x, z: pos.z, h: heading });
    if (this.pts.length > 600) this.pts.shift();
  }
  at(back) {
    let acc = 0;
    for (let k = this.pts.length - 1; k > 0; k--) {
      const a = this.pts[k], b = this.pts[k - 1];
      const seg = Math.hypot(a.x - b.x, a.z - b.z);
      if (acc + seg >= back) {
        const t = (back - acc) / seg;
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, h: a.h };
      }
      acc += seg;
    }
    return this.pts[0] || null;
  }
}

export function chaseInput(car, target, dt) {
  const dx = target.x - car.pos.x, dz = target.z - car.pos.z;
  const want = Math.atan2(dx, dz);
  const diff = wrapAngle(want - car.heading);
  car.stuck = Math.abs(car.speed) < 1.5 ? (car.stuck || 0) + dt : 0;
  if (car.reverse > 0) {
    car.reverse -= dt;
    return { brake: 1, steer: -Math.sign(diff) };
  }
  if (car.stuck > 1.6) { car.reverse = 1.2; car.stuck = 0; }
  return { throttle: Math.abs(diff) > 1.2 ? 0.85 : 1, steer: Math.max(-1, Math.min(1, diff * 0.55)) };
}

export { groundHeight };
