import * as THREE from "three";
import { LM, UVU, groundHeight, blockCenter } from "./world.js";
import { makeHuman, makeRobed, randomCivilian, lam, Car } from "./actors.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HEAD = 1.68;

const LOOKS = {
  perkins: () => null,
  barnett: () => makeHuman({ coat: 0x5a4a38, pants: 0x3a3228, skin: 0xe2b896, hatColor: 0x6a5a40, hair: 0x3a2a1a, tieColor: 0x7a2a20 }),
  earl: () => makeHuman({ coat: 0x2a2620, pants: 0x24221e, skin: 0xd8a888, hat: false, hair: 0x5a4a38, outfit: "jacket" }),
  secretary: () => makeHuman({ coat: 0x3a3a40, skin: 0xe6c0a0, hat: false, hair: 0x8a7a68, tieColor: 0x24304a }),
  reid: () => makeHuman({ coat: 0x4a4a3a, pants: 0x3a3a30, skin: 0x5c3a24, hat: false, hair: 0x0c0a08, shirt: 0xcfc8b4, tieColor: 0x4a4a3a }),
  mae: () => makeHuman({ coat: 0x5a6a7a, skin: 0x6e4a30, hat: false, skirt: true, hair: 0x0c0a08 }),
  clerk: () => makeHuman({ coat: 0x2c3a4a, skin: 0xe6c0a0, hat: false, hair: 0x4a3420, shirt: 0xe8e2d4 }),
  hal: () => makeHuman({ coat: 0x6b5a48, skin: 0xd9b08c, hatColor: 0x3a3a3a, hair: 0x2a1f16, tieColor: 0x3a3a2a }),
  duke: () => makeHuman({ coat: 0x24252a, pants: 0x24252a, skin: 0xe2b896, hat: false, hair: 0x6a5a48, tieColor: 0x2a2a3a }),
  kirk: () => makeHuman({ coat: 0xf7f7f5, pants: 0x2f5278, skin: 0xf0c8a2, hat: false, hair: 0x6b4424, hairStyle: "parted", shirt: 0xf7f7f5, build: "average", tee: true }),
  shop: () => makeHuman({ coat: 0x1c3a6e, pants: 0x24262c, skin: 0xe6c0a0, hat: false, hair: 0x4a3420, shirt: 0xf4f1ea, tieColor: 0x9c1c1c }),
  randy: () => makeHuman({ coat: 0x9c1c1c, pants: 0xc2a36b, skin: 0xe6c0a0, hat: true, cap: true, hatColor: 0xc41e3a, hair: 0x4a3420, hairStyle: "short", shirt: 0xf7f7f5, build: "huge", outfit: "coat" }),
  biden: () => makeHuman({ coat: 0x1a2744, pants: 0x1c2430, skin: 0xe6c0a0, hat: false, hair: 0xc8c8c8, hairStyle: "short", shirt: 0xf4f1ea, tieColor: 0x9c1c1c, build: "average" }),
  nighthawk: () => makeRobed(0x8a1f18),
  cyclops: () => makeRobed(0x2f4a2a),
  robed: () => makeRobed(),
};

export function makeKirk() {
  return LOOKS.kirk();
}

export function sit(m) {
  m.legL.rotation.x = m.legR.rotation.x = -1.45;
  m.body.position.y = -0.4;
  m.armL.rotation.x = m.armR.rotation.x = -0.6;
  m.posed = true;
}
export function kneel(m) {
  m.legL.rotation.x = m.legR.rotation.x = 1.2;
  m.body.position.y = -0.55;
  m.body.rotation.x = 0.35;
  m.armL.rotation.x = m.armR.rotation.x = 0.3;
  m.posed = true;
}

let interiors = null;
function buildInteriors(scene) {
  const g = { hall: new THREE.Group(), room: new THREE.Group(), chamber: new THREE.Group() };
  const room = (grp, o, w, d, h, wall, floor) => {
    const f = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), lam(floor));
    f.position.set(o.x, o.y - 0.1, o.z);
    const c = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), lam(0x2a2622));
    c.position.set(o.x, o.y + h, o.z);
    grp.add(f, c);
    for (const [sx, sz, ww, dd] of [[0, -d / 2, w, 0.2], [0, d / 2, w, 0.2], [-w / 2, 0, 0.2, d], [w / 2, 0, 0.2, d]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(ww, h, dd), lam(wall));
      m.position.set(o.x + sx, o.y + h / 2, o.z + sz);
      grp.add(m);
    }
  };
  const H = V(0, -60, 0);
  room(g.hall, H, 20, 13, 4.4, 0x4a3a2c, 0x3a2c20);
  const wain = new THREE.Mesh(new THREE.BoxGeometry(19.8, 1.1, 12.8), lam(0x2e2219));
  wain.position.set(H.x, H.y + 0.55, H.z);
  wain.scale.set(1, 1, 1);
  const lectern = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.6), lam(0x3a2414));
  lectern.position.set(H.x, H.y + 0.58, H.z - 3.9);
  const dais = new THREE.Mesh(new THREE.BoxGeometry(6, 0.3, 2.6), lam(0x33261a));
  dais.position.set(H.x, H.y + 0.15, H.z - 5);
  g.hall.add(lectern, dais);
  for (const x of [-7, 7]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2), lam(0x050505));
    win.position.set(H.x + x, H.y + 2.3, H.z - 6.38);
    g.hall.add(win);
  }
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.1), new THREE.MeshLambertMaterial({ map: textTex("KLAVERN No. 1", "#d8cfb8", "#5a1a14") }));
  banner.position.set(H.x, H.y + 3.2, H.z - 6.38);
  g.hall.add(banner);
  for (const z of [-0.5, 1.5, 3.5])
    for (let x = -5; x <= 5; x += 1.25) {
      if (Math.abs(x) < 0.7) continue;
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.5), lam(0x4a3420));
      chair.position.set(H.x + x, H.y + 0.23, H.z + z + 0.45);
      g.hall.add(chair);
    }
  for (const z of [-2, 3]) {
    const bulb = new THREE.PointLight(0xffc27a, 9, 14, 1.4);
    bulb.position.set(H.x, H.y + 3.7, H.z + z);
    const glob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a8 }));
    glob.position.copy(bulb.position);
    const cord = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.6, 0.02), lam(0x111111));
    cord.position.set(H.x, H.y + 4.05, H.z + z);
    g.hall.add(bulb, glob, cord);
  }

  const R = V(40, -60, 0);
  room(g.room, R, 5, 4.2, 3, 0x5a5440, 0x3a2e24);
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.9), new THREE.MeshLambertMaterial({ map: wallpaperTex() }));
  paper.position.set(R.x, R.y + 1.5, R.z - 1.98);
  g.room.add(paper);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.45, 2), lam(0x8a8070));
  bed.position.set(R.x - 1.6, R.y + 0.23, R.z);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.08), lam(0x2a2018));
  frame.position.set(R.x - 1.6, R.y + 0.45, R.z - 1.0);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.6), lam(0x4a3420));
  desk.position.set(R.x + 1.5, R.y + 0.38, R.z - 1.6);
  const lamp = new THREE.PointLight(0xffb870, 5, 9, 1.4);
  lamp.position.set(R.x + 1.8, R.y + 1.15, R.z - 1.6);
  const shadeM = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.22, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xe8c890, side: THREE.DoubleSide }));
  shadeM.position.set(R.x + 1.8, R.y + 1.1, R.z - 1.6);
  const radio = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.25), lam(0x5a3a22));
  radio.position.set(R.x + 1.25, R.y + 0.9, R.z - 1.65);
  const window = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.3), new THREE.MeshBasicMaterial({ color: 0x25344a }));
  window.position.set(R.x + 2.48, R.y + 1.6, R.z + 0.4);
  window.rotation.y = -Math.PI / 2;
  const moon = new THREE.PointLight(0x7f9cc8, 2.5, 6, 1.4);
  moon.position.set(R.x + 2, R.y + 1.6, R.z + 0.4);
  const paperPile = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.22), lam(0xd8d0bc));
  paperPile.position.set(R.x + 1.5, R.y + 0.78, R.z - 1.5);
  g.room.add(bed, frame, desk, lamp, shadeM, radio, window, moon, paperPile);

  const C = V(0, -120, 0);
  room(g.chamber, C, 22, 14, 6, 0xe4dfd4, 0x6a5c48);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(14, 0.9, 1.4), lam(0x4a3424));
  bench.position.set(C.x, C.y + 0.7, C.z - 4.2);
  const deskTop = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 1.6), lam(0x3a2a1c));
  deskTop.position.set(C.x, C.y + 1.2, C.z - 4.2);
  const seal = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshLambertMaterial({ map: textTex("CONGRESS", "#6a1a2a", "#f4efe2") }));
  seal.position.set(C.x, C.y + 4.2, C.z - 6.85);
  const lampC = new THREE.PointLight(0xfff1d4, 18, 24, 1.4);
  lampC.position.set(C.x, C.y + 5.2, C.z);
  g.chamber.add(bench, deskTop, seal, lampC);

  scene.add(g.hall, g.room, g.chamber);
  g.hall.visible = g.room.visible = g.chamber.visible = false;
  return { ...g, H, R, C };
}

function signBoard(text) {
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
  x.fillText(text, 256, 94);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.46), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  m.position.set(0.02, 1.22, 0.28);
  return m;
}

function addRally(add) {
  const c = LM.congress;
  const dresses = [0x6a2c3a, 0x2c4a6a, 0x7a6a3a, 0x3a5a4a, 0x5a3a4a, 0x4a3a2a, 0x2a3a4a];
  const skins = [0xe6c0a0, 0xc89f7d, 0xd9b08c, 0x8d5f3e, 0x6e4a30, 0x5c3a24];
  for (let i = 0; i < 14; i++) {
    const a = -1.15 + (i / 13) * 2.3;
    const x = c.x + Math.sin(a) * (7 + (i % 3) * 2.5);
    const z = c.z - 36 - (i % 2) * 1.8;
    const m = add(null, makeHuman({
      skirt: true,
      hat: i % 5 === 0,
      hatColor: 0x2a2a2a,
      hairStyle: "rolls",
      coat: dresses[i % dresses.length],
      skin: skins[i % skins.length],
      hair: i % 2 ? 0x3a2a1a : 0x6a5a48,
    }), x, z, 0);
    m.body.add(signBoard("VOTES FOR WOMEN"));
    m.armL.rotation.x = m.armR.rotation.x = -2.15;
    m.armL.rotation.z = 0.25;
    m.armR.rotation.z = -0.25;
    m.posed = true;
  }
}

function scribbleTex() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 360;
  const x = c.getContext("2d");
  x.fillStyle = "#f6f1e4";
  x.fillRect(0, 0, 256, 360);
  x.strokeStyle = "#2a241c";
  x.lineWidth = 2;
  x.lineCap = "round";
  for (let i = 0; i < 46; i++) {
    const y = 28 + (i % 14) * 22 + (i % 3);
    const x0 = 22 + (i % 5) * 8;
    x.beginPath();
    x.moveTo(x0, y);
    x.bezierCurveTo(x0 + 30, y - 8, x0 + 70, y + 10, x0 + 150, y + (i % 2 ? 4 : -3));
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function harrisTex() {
  const img = new Image();
  const t = new THREE.Texture(img);
  t.colorSpace = THREE.SRGBColorSpace;
  img.onload = () => { t.needsUpdate = true; };
  img.src = "img/harris.jpg";
  return t;
}

function textTex(text, fg, bg) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 160;
  const x = c.getContext("2d");
  x.fillStyle = bg;
  x.fillRect(0, 0, 512, 160);
  x.fillStyle = fg;
  x.font = "bold 64px Georgia, serif";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(text, 256, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wallpaperTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#7a7058";
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = "rgba(60,40,30,0.35)";
  for (let i = 0; i < 256; i += 32) x.fillRect(i, 0, 6, 256);
  for (let k = 0; k < 400; k++) {
    x.fillStyle = `rgba(40,30,20,${Math.random() * 0.12})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "rgba(0,0,0,0.3)");
  g.addColorStop(0.3, "rgba(0,0,0,0)");
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function yardFire(scene, x, z) {
  const g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x3a2414 });
  for (let i = 0; i < 5; i++) {
    const log = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.32), wood);
    log.position.set(0, 0.22 + i * 0.14, 0);
    log.rotation.y = i * 0.55;
    g.add(log);
  }
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 5.4, 0.28), wood);
  post.position.set(0, 2.7, -0.9);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.2, 0.2), wood);
  arm.position.set(0, 4.3, -0.9);
  g.add(post, arm);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff7a22, transparent: true, opacity: 0.92 });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe0a0 });
  const flames = [];
  for (const [sx, sy, sz, h] of [[0, 1.15, 0.1, 1.7], [-0.75, 0.95, 0.25, 1.35], [0.7, 1.0, -0.15, 1.45], [0, 1.7, -0.2, 1.2], [-0.25, 2.5, -0.85, 1.5], [0.3, 2.7, -0.8, 1.3]]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(0.48, h, 7), flameMat);
    f.position.set(sx, sy, sz);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.18, h * 0.45, 6), coreMat);
    c.position.set(sx, sy + 0.15, sz);
    g.add(f, c);
    flames.push(f, c);
  }
  g.userData.flames = flames;
  const light = new THREE.PointLight(0xff6a22, 90, 32, 1.4);
  light.position.set(0, 2.1, 1.2);
  g.userData.light = light;
  g.add(light);
  g.position.set(x, 0, z);
  scene.add(g);
  return g;
}

// A medium close-up of the speaker, off to one side so the listener stays out of the lens.
function ots(speaker, listener, side = 1) {
  const a = speaker.root.position, b = listener.root.position;
  const d = V(a.x - b.x, 0, a.z - b.z);
  const dist = Math.max(0.4, d.length());
  d.multiplyScalar(1 / dist);
  const r = V(-d.z, 0, d.x).multiplyScalar(side);
  const hs = speaker.headY ?? HEAD;
  const gap = Math.min(2.85, Math.max(2.4, dist));
  const eye = V(a.x, a.y + hs - 0.18, a.z).addScaledVector(d, -gap).addScaledVector(r, 0.45);
  const look = V(a.x, a.y + hs - 0.38, a.z);
  return { eye, eye2: eye.clone().addScaledVector(r, 0.06), look, fov: 32 };
}

function front(actor, dist = 2.5, side = 0.4, h = -0.12) {
  const p = actor.root.position;
  const f = V(Math.sin(actor.root.rotation.y), 0, Math.cos(actor.root.rotation.y));
  const r = V(-f.z, 0, f.x);
  const hy = actor.headY ?? HEAD;
  const eye = V(p.x, p.y + hy + h, p.z).addScaledVector(f, dist).addScaledVector(r, side);
  return { eye, eye2: eye.clone().addScaledVector(r, 0.08), look: V(p.x, p.y + hy - 0.32, p.z), fov: 34 };
}

// Approach from the wide shot, close enough to read a face, far enough that the hat
// sits under the letterbox and the choice list on the left stays clear.
function presentChoice(actor, wide) {
  const p = actor.root.position;
  const hs = actor.headY ?? HEAD;
  const chest = V(p.x, p.y + hs - 0.55, p.z);
  const from = (wide?.eye || chest.clone().add(V(0, 0, -4))).clone().sub(chest);
  from.y = 0;
  const len = Math.max(0.01, Math.hypot(from.x, from.z));
  from.multiplyScalar(1 / len);
  const eye = chest.clone().addScaledVector(from, 3.25);
  eye.y = p.y + hs - 0.32;
  const view = V(p.x - eye.x, 0, p.z - eye.z);
  const vlen = Math.max(0.01, Math.hypot(view.x, view.z));
  const right = V(view.z / vlen, 0, -view.x / vlen);
  const look = V(p.x, p.y + hs - 0.62, p.z).addScaledVector(right, -0.55);
  return { eye, eye2: eye.clone().addScaledVector(right, 0.04), look, fov: 42 };
}

const shot = (eye, look, eye2 = null, fov = 50, dur = null) => ({ eye: V(...eye), look: V(...look), eye2: eye2 ? V(...eye2) : null, fov, dur });

export function buildSet(name, ctx) {
  const { scene, player, S } = ctx;
  interiors ||= buildInteriors(scene);
  const actors = {};
  const extras = [];
  const cleanups = [];
  let tick = null;
  const add = (key, model, x, z, face, y = null) => {
    const m = model || LOOKS[key]?.() || randomCivilian();
    m.root.position.set(x, y ?? groundHeight(x, z), z);
    m.root.rotation.y = typeof face === "number" ? face : Math.atan2(face.x - x, face.z - z);
    m.headY = m.head ? (m.head.position.y + 0.12) * m.root.scale.y : HEAD;
    if (m !== player.model) scene.add(m.root);
    if (key) actors[key] = m;
    else extras.push(m);
    return m;
  };
  const perk = (x, z, face, y = null) => {
    player.model.root.visible = true;
    player.model.armL.rotation.x = player.model.armR.rotation.x = player.model.legL.rotation.x = player.model.legR.rotation.x = 0;
    player.model.body.position.y = 0;
    player.model.body.rotation.x = 0;
    return add("perkins", player.model, x, z, face, y);
  };
  const park = (x, z, h) => {
    const car = player.car;
    if (!car) return;
    car.pos.set(x, 0, z);
    car.heading = h;
    car.speed = 0;
    car.sync(0);
  };
  const cams = {};
  const autoCams = (pairs) => {
    for (const [a, b, side] of pairs) cams[a] = ots(actors[a], actors[b], side);
  };
  const P = () => (player.car ? player.car.pos : player.pos);

  switch (name) {
    case "street": {
      const s = LM.spawn;
      perk(s.x, s.z, Math.PI * 0.5);
      cams.crane = shot([s.x + 12, 5.5, s.z + 10], [s.x, 1.4, s.z], [s.x + 7, 3.2, s.z + 5], 46);
      cams.perkins = front(actors.perkins, 2.6, 0.7);
      cams.wide = cams.crane;
      break;
    }
    case "barber":
    case "offer":
    case "donrobe": {
      park(-68, 4.6, Math.PI / 2);
      perk(-61, 8.6, { x: -59, z: 9.8 });
      add("barnett", null, -59, 9.8, { x: -61, z: 8.6 });
      actors.barnett.armR.rotation.x = -0.9;
      autoCams([["barnett", "perkins", 1], ["perkins", "barnett", -1]]);
      cams.wide = shot([-57.2, 1.62, 5.4], [-60.1, 1.42, 9.15], [-57.6, 1.58, 6.1], 36);
      const offering = ctx.node === "k_recruit2";
      let cloth = null;
      if (offering) {
        const white = lam(0xf7f4ee);
        const fold = lam(0xe7e2d4);
        cloth = new THREE.Group();
        const stack = [
          [0.30, 0.04, 0.18, 0, 0, 0, white],
          [0.26, 0.035, 0.15, 0.015, 0.038, 0.01, fold],
          [0.20, 0.03, 0.12, -0.01, 0.07, -0.008, white],
        ];
        for (const [w, h, d, x, y, z, mat] of stack) {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
          slab.position.set(x, y, z);
          cloth.add(slab);
        }
        cloth.position.set(0, 1.05, 0.36);
        cloth.rotation.x = -0.35;
        actors.barnett.body.add(cloth);
        actors.barnett.armL.rotation.x = -1.05;
        actors.barnett.armR.rotation.x = -1.05;
        actors.barnett.armL.rotation.z = 0.42;
        actors.barnett.armR.rotation.z = -0.42;
        actors.barnett.posed = true;
        const b = actors.barnett.root.position;
        const face = actors.barnett.root.rotation.y;
        const f = V(Math.sin(face), 0, Math.cos(face));
        const right = V(-f.z, 0, f.x);
        const eye = V(b.x, b.y + 1.32, b.z).addScaledVector(f, 1.85).addScaledVector(right, 0.42);
        const look = V(b.x, b.y + 1.08, b.z).addScaledVector(f, 0.28);
        cams.offer = { eye, eye2: eye.clone().addScaledVector(right, 0.04), look, fov: 30 };
        cams.choice = cams.offer;
      }
      if (ctx.node === "k_robe") {
        let t = 0;
        let donned = false;
        actors.perkins.posed = true;
        cams.robe = { ...front(actors.perkins, 3.1, 0.2, -0.04), dur: 3.4 };
        tick = (dt) => {
          t += dt;
          const u = Math.min(1, Math.max(0, (t - 0.4) / 1.6));
          const lift = Math.sin(u * Math.PI);
          const m = actors.perkins;
          m.armL.rotation.x = -2.35 * lift;
          m.armR.rotation.x = -2.35 * lift;
          m.armL.rotation.z = 0.42 * lift;
          m.armR.rotation.z = -0.42 * lift;
          m.posed = true;
          if (!donned && t > 1.15) {
            donned = true;
            ctx.wearRobe?.();
            const fresh = player.model;
            fresh.posed = true;
            fresh.root.position.copy(m.root.position);
            fresh.root.rotation.copy(m.root.rotation);
            actors.perkins = fresh;
            if (cloth) cloth.visible = false;
          }
        };
      }
      const shop = new THREE.PointLight(0xffd0a0, 7, 14, 1.6);
      shop.position.set(-60.2, 2.6, 7.4);
      scene.add(shop);
      cleanups.push(() => scene.remove(shop));
      break;
    }
    case "mountain": {
      park(828, 2, Math.PI / 2);
      perk(894.6, 0.7, Math.PI / 2);
      add("nighthawk", null, 898.6, 0.4, -Math.PI / 2);
      add("barnett", null, 893, 2.2, { x: 894.6, z: 0.7 });
      add(null, LOOKS.robed(), 894.6, -1.4, Math.PI / 2).root.scale.setScalar(0.97);
      add(null, randomCivilian(), 894.8, 2.7, Math.PI / 2);
      add(null, randomCivilian(), 894.5, -3.3, Math.PI / 2);
      actors.nighthawk.armR.rotation.x = -2.6;
      autoCams([["nighthawk", "perkins", 1], ["perkins", "nighthawk", -1], ["barnett", "perkins", -1]]);
      cams.wide = shot([884, 2.7, 10], [901, 3.4, 0.2], [886, 2.5, 8], 48);
      const rally = new THREE.PointLight(0xffc090, 46, 30, 1.5);
      rally.position.set(896, 3.4, 6);
      scene.add(rally);
      cleanups.push(() => scene.remove(rally));
      break;
    }
    case "hall": {
      const H = interiors.H;
      interiors.hall.visible = true;
      cleanups.push(() => (interiors.hall.visible = false));
      add("cyclops", null, H.x, H.z - 4.6, 0, H.y + 0.3);
      add("secretary", null, H.x + 4.2, H.z - 3.6, -Math.PI / 2 - 0.4, H.y);
      for (const z of [-0.5, 1.5, 3.5])
        for (let x = -5; x <= 5; x += 1.25) {
          if (Math.abs(x) < 0.7) continue;
          if (z === 1.5 && x === 1.25) continue;
          if (z === 1.5 && x === -1.25) continue;
          if (z === -0.5 && x === -3.75) continue;
          const robed = Math.random() < 0.4;
          const m = add(null, robed ? LOOKS.robed() : randomCivilian(), H.x + x, H.z + z - (robed ? 0.15 : 0), Math.PI, H.y);
          if (!robed && m.legL) sit(m);
        }
      perk(H.x + 1.25, H.z + 1.5, Math.PI, H.y);
      sit(player.model);
      add("barnett", null, H.x - 1.25, H.z + 1.5, Math.PI, H.y);
      sit(actors.barnett);
      add("earl", null, H.x - 3.75, H.z - 0.5, Math.PI - 0.5, H.y);
      [actors.perkins, actors.barnett, actors.earl].forEach((m) => (m.headY = 1.28));
      autoCams([["cyclops", "perkins", 1], ["earl", "perkins", -1], ["barnett", "perkins", -1], ["secretary", "perkins", 1]]);
      cams.perkins = front(actors.perkins, 2.45, 0.4, -0.1);
      cams.wide = shot([H.x + 4.5, H.y + 2.8, H.z + 6.4], [H.x - 0.2, H.y + 1.6, H.z - 1.5], [H.x + 3.8, H.y + 2.5, H.z + 5.2], 44);
      break;
    }
    case "room": {
      const R = interiors.R;
      interiors.room.visible = true;
      if (S.has("hasRobe")) ctx.setRobe(false);
      cleanups.push(() => {
        interiors.room.visible = false;
        if (S.has("hasRobe")) ctx.setRobe(true);
      });
      perk(R.x - 1.45, R.z + 0.2, Math.PI / 2, R.y + 0.18);
      sit(player.model);
      actors.perkins.headY = 1.3;
      cams.perkins = front(actors.perkins, 2.15, -0.35, -0.08);
      cams.wide = shot([R.x + 2.2, R.y + 2.4, R.z + 1.8], [R.x - 1.2, R.y + 0.8, R.z - 0.2], [R.x + 1.9, R.y + 2.2, R.z + 1.4], 58);
      break;
    }
    case "lot": {
      const p = player.pos;
      const c = blockCenter(5, 2);
      perk(p.x, p.z, { x: LM.lotCar.x, z: LM.lotCar.z });
      if (ctx.node === "k_ledger_done") {
        cams.perkins = shot([p.x - 1.4, 1.6, p.z - 1.6], [p.x + 0.6, 1.1, p.z + 0.2], [p.x - 1.2, 1.5, p.z - 1.2], 42);
        cams.wide = cams.perkins;
        actors.perkins.armL.rotation.x = actors.perkins.armR.rotation.x = -1.1;
      } else {
        const d = V(c.x - p.x, 0, c.z + 4 - p.z).normalize();
        add("earl", null, p.x + d.x * 2.2, p.z + d.z * 2.2, { x: p.x, z: p.z });
        const lantern = new THREE.PointLight(0xffc070, 6, 10, 1.4);
        lantern.position.set(0.4, 1.1, 0.3);
        actors.earl.body.add(lantern);
        actors.earl.armR.rotation.x = -1.2;
        actors.perkins.root.rotation.y = Math.atan2(d.x, d.z);
        autoCams([["earl", "perkins", 1], ["perkins", "earl", -1]]);
        cams.wide = cams.earl;
      }
      break;
    }
    case "porch": {
      const f = LM.farmHouse;
      park(f.x - 16, f.z - 20, 0.4);
      perk(f.x - 1.6, f.z - 6.5, Math.PI, 0.45);
      add("reid", null, f.x, f.z - 6.6, Math.PI, 0.45);
      add("mae", null, f.x + 2.6, f.z - 4.9, Math.PI + 0.5, 0.45);
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.1), lam(0x2a2018));
      gun.position.set(0, -0.55, 0.35);
      gun.rotation.x = 0.4;
      actors.reid.armR.add(gun);
      actors.reid.armR.rotation.x = -0.9;
      actors.reid.armL.rotation.x = -0.7;
      autoCams([["reid", "perkins", 1], ["perkins", "reid", -1], ["mae", "perkins", 1]]);
      cams.wide = shot([f.x - 1.4, 1.75, f.z - 12.2], [f.x + 0.4, 1.4, f.z - 5.6], [f.x - 1.2, 1.7, f.z - 11], 40);
      break;
    }
    case "phone": {
      const ph = LM.phone;
      if (player.car) park(ph.x - 5, ph.z + 6, 0);
      perk(ph.x + 1.05, ph.z - 0.2, -Math.PI / 2);
      actors.perkins.armL.rotation.x = -2.4;
      actors.perkins.armL.rotation.z = -0.4;
      cams.perkins = front(actors.perkins, 2.5, -0.5, -0.08);
      cams.wide = shot([ph.x + 6, 2.4, ph.z + 5], [ph.x, 1.4, ph.z], [ph.x + 5, 2.1, ph.z + 4], 46);
      break;
    }
    case "ride":
    case "yard": {
      const f = LM.farmHouse;
      const pp = P();
      const pos = player.car ? V(pp.x + Math.cos(player.car.heading) * 1.8, 0, pp.z - Math.sin(player.car.heading) * 1.8) : pp.clone();
      perk(pos.x, pos.z, { x: f.x, z: f.z - 10 });
      if (name === "ride") {
        add("earl", LOOKS.robed(), f.x - 2.2, f.z - 13, { x: f.x, z: f.z - 7 });
        add("reid", null, f.x, f.z - 6.6, Math.PI, 0.45);
        add("mae", null, f.x + 3.4, f.z - 5.4, Math.PI, 0.45);
        const kids = [];
        for (const [dx, sc] of [[2.4, 0.55], [3.9, 0.62]]) {
          const kid = randomCivilian();
          add(null, kid, f.x + dx, f.z - 5.3, Math.PI, 0.45);
          kid.root.scale.setScalar(sc);
          kids.push(kid);
        }
        const holders = [[-1, -11.2], [1.4, -10.8], [0.4, -12.6], [-3.4, -11.4], [3.2, -13]].map(([dx, dz]) => add(null, LOOKS.robed(), f.x + dx, f.z + dz, { x: f.x - 0.4, z: f.z - 11.6 }));
        const strapScene = () => {
          const reid = actors.reid;
          reid.root.position.set(f.x - 0.4, 0, f.z - 11.6);
          reid.root.rotation.y = Math.PI * 0.8;
          kneel(reid);
          holders[0].armL.rotation.x = holders[0].armR.rotation.x = -1.2;
          holders[1].armL.rotation.x = holders[1].armR.rotation.x = -1.2;
          actors.earl.root.position.set(f.x - 1.8, 0, f.z - 13.2);
          actors.earl.root.rotation.y = Math.atan2(1.4, 1.6);
          actors.earl.armR.rotation.x = -2.9;
        };
        const fx = f.x - 5.2, fz = f.z - 14.2;
        const burn = yardFire(scene, fx, fz);
        cleanups.push(() => scene.remove(burn));
        let throwT = -1;
        const placeThrow = (u) => {
          const reid = actors.reid;
          const lift = Math.sin(u * Math.PI) * 1.45;
          reid.root.position.set(fx, lift, fz + 2.4 - u * 2.25);
          reid.root.rotation.y = Math.PI;
          reid.body.rotation.x = -1.3 * u;
          reid.body.position.y = 0.2 * u;
          reid.posed = true;
          const step = u * 0.45;
          const swing = -0.4 - Math.sin(Math.min(1, u * 1.2) * Math.PI) * 1.55;
          for (const [i, side] of [[0, -1], [1, 1]]) {
            const man = holders[i];
            man.root.position.set(fx + side * 0.72, 0, fz + 2.15 - step);
            man.root.rotation.y = Math.PI;
            man.armL.rotation.x = man.armR.rotation.x = swing;
            man.posed = true;
          }
          actors.earl.root.position.set(fx + 4.2, 0, fz + 3.8);
          actors.earl.root.rotation.y = Math.atan2(-4.2, -3.8);
        };
        const throwScene = () => { throwT = 0; placeThrow(0); };
        tick = (dt) => {
          const tm = performance.now() / 1000;
          burn.userData.flames.forEach((m, i) => {
            const s = 1 + Math.sin(tm * 14 + i) * 0.16;
            m.scale.set(s, 1 + Math.sin(tm * 18 + i * 1.7) * 0.28, s);
          });
          burn.userData.light.intensity = 78 + Math.sin(tm * 21) * 16;
          if (throwT < 0) return;
          throwT += dt;
          placeThrow(Math.min(1, throwT / 1.55));
        };
        const saveScene = () => {
          throwT = -1;
          actors.reid.body.rotation.x = 0;
          actors.reid.body.position.y = 0;
          actors.reid.root.position.set(fx + 1.8, 0, fz + 3.2);
          actors.reid.root.rotation.y = Math.PI;
          actors.perkins.root.position.set(fx + 0.35, 0, fz + 2.15);
          actors.perkins.root.rotation.y = Math.PI;
          holders[0].root.position.set(fx - 1.4, 0, fz + 0.4);
          holders[1].root.position.set(fx + 1.3, 0, fz + 0.2);
        };
        const dragScene = () => {
          throwT = -1;
          actors.reid.body.rotation.x = 0;
          actors.reid.body.position.y = 0;
          actors.reid.root.position.set(fx, 0, fz + 2.5);
          actors.reid.root.rotation.y = Math.PI;
          holders[0].root.position.set(fx - 0.75, 0, fz + 2.55);
          holders[1].root.position.set(fx + 0.75, 0, fz + 2.55);
          holders[0].root.rotation.y = holders[1].root.rotation.y = Math.PI;
          holders[0].armL.rotation.x = holders[0].armR.rotation.x = -0.9;
          holders[1].armL.rotation.x = holders[1].armR.rotation.x = -0.9;
        };
        const familyScene = () => {
          const spots = [
            [actors.mae, 1.6, 5.4],
            [kids[0], 2.9, 5.8],
            [kids[1], 0.4, 5.9],
          ];
          for (const [m, dx, dz] of spots) {
            const x = fx + dx;
            const z = fz + dz;
            m.root.position.set(x, 0, z);
            m.root.rotation.y = Math.atan2(fx - x, fz - z);
            m.body.rotation.x = 0.06;
            m.armL.rotation.x = 0.15;
            m.armR.rotation.x = 0.15;
            m.posed = true;
          }
        };
        cams.wide = shot([fx + 1.5, 3.4, fz + 9.5], [fx, 1.5, fz], [fx + 1.2, 3.1, fz + 8.2], 52);
        cams.family = { ...shot([fx + 4.2, 2.7, fz + 11.2], [fx + 1.1, 1.15, fz + 2.4], [fx + 3.8, 2.5, fz + 10.2], 48, 4), enter: familyScene };
        cams.choice = cams.family;
        cams.drag = { ...shot([fx + 4.6, 1.8, fz + 6.8], [fx, 1.25, fz + 1.6], [fx + 4.1, 1.7, fz + 6], 42), enter: dragScene };
        cams.pyre = { ...shot([fx + 6.2, 2.5, fz + 1.4], [fx - 0.2, 1.15, fz + 0.9], [fx + 5.6, 2.35, fz + 1.2], 48, 2.2), enter: throwScene };
        cams.save = { ...shot([fx + 4.8, 1.7, fz + 7.2], [fx + 0.7, 1.2, fz + 2.2], [fx + 4.2, 1.65, fz + 6.4], 40), enter: saveScene };
        cams.earl = front(actors.earl, 2.2, 0.45, 0.05);
        cams.reid = shot([f.x - 3.2, 1.5, f.z - 12.5], [f.x, 1.9, f.z - 6.6], null, 36);
        cams.strap = { ...shot([f.x - 6.5, 0.9, f.z - 15.5], [f.x - 0.8, 1.7, f.z - 11.8], [f.x - 5.6, 0.95, f.z - 14.6], 44), enter: strapScene };
        cams.window = shot([f.x + 1, 1.3, f.z - 10.5], [f.x + 3, 1.1, f.z - 5.4], [f.x + 1.4, 1.3, f.z - 9.8], 38);
        cams.perkins = front(actors.perkins, 2.4, 0.6, 0.05);
      } else {
        if (S.has("fightLost") || S.has("reidDead")) {
          const pm = player.model;
          pm.body.rotation.x = -Math.PI / 2 + 0.1;
          pm.body.position.y = 0.25;
        }
        if (ctx.node === "k_fight_won") {
          add("reid", null, pos.x + 1.5, pos.z + 0.3, { x: pos.x, z: pos.z });
          autoCams([["reid", "perkins", 1], ["perkins", "reid", -1]]);
        } else {
          add("barnett", LOOKS.robed(), pos.x + 1.6, pos.z + 1.6, { x: pos.x, z: pos.z });
          add("earl", LOOKS.robed(), pos.x - 2.2, pos.z + 0.8, { x: pos.x, z: pos.z });
          cams.barnett = front(actors.barnett, 2.4, 0.5);
          cams.earl = front(actors.earl, 2.4, -0.5);
        }
        cams.wide = shot([pos.x + 7, 4, pos.z - 7], [pos.x, 0.8, pos.z], [pos.x + 6, 3.4, pos.z - 6], 46);
      }
      break;
    }
    case "wire": {
      const w = LM.radio;
      park(w.x - 9, w.z - 7, 0);
      perk(w.x + 1.6, w.z, Math.PI / 2);
      add("clerk", null, w.x + 4.4, w.z, -Math.PI / 2, 0.2);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.1, 2.2), lam(0x4a3420));
      counter.position.set(w.x + 3.6, 0.75, w.z);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshBasicMaterial({ map: textTex("WESTERN UNION", "#f2d070", "#1a1a1a") }));
      sign.position.set(w.x + 3.6, 3.1, w.z);
      sign.rotation.y = -Math.PI / 2;
      const glow = new THREE.PointLight(0xffd890, 5, 8, 1.4);
      glow.position.set(w.x + 3, 2.6, w.z);
      scene.add(counter, sign, glow);
      cleanups.push(() => scene.remove(counter, sign, glow));
      autoCams([["clerk", "perkins", 1], ["perkins", "clerk", -1]]);
      cams.wide = shot([w.x - 4, 2.4, w.z - 5], [w.x + 3, 1.5, w.z], [w.x - 3, 2.2, w.z - 4], 46);
      break;
    }
    case "paper": {
      const w = LM.paper;
      park(w.x + 9, w.z - 7, 0);
      perk(w.x - 1.6, w.z, -Math.PI / 2);
      add("hal", null, w.x - 4, w.z + 0.3, Math.PI / 2, 0.2);
      const door = new THREE.PointLight(0xffd0a0, 5, 8, 1.4);
      door.position.set(w.x - 5, 2.8, w.z);
      scene.add(door);
      cleanups.push(() => scene.remove(door));
      autoCams([["hal", "perkins", -1], ["perkins", "hal", 1]]);
      cams.wide = shot([w.x + 4, 2.2, w.z + 5], [w.x - 3, 1.5, w.z], [w.x + 3, 2, w.z + 4], 46);
      break;
    }
    case "capitol": {
      const cp = LM.capitol;
      park(cp.x - 8, cp.z + 5, Math.PI / 2);
      perk(cp.x, cp.z - 13.4, Math.PI);
      add("duke", null, cp.x + 0.2, cp.z - 16, 0);
      autoCams([["duke", "perkins", 1], ["perkins", "duke", -1]]);
      cams.wide = shot([cp.x + 7, 3.4, cp.z - 4], [cp.x, 3, cp.z - 17], [cp.x + 6, 3, cp.z - 6], 48);
      break;
    }
    case "congress": {
      const c = LM.congress;
      perk(LM.congressSpawn.x, LM.congressSpawn.z, 0);
      addRally(add);
      cams.crane = shot([c.x + 16, 6, c.z - 52], [c.x, 3, c.z - 8], [c.x + 10, 4.5, c.z - 40], 48);
      cams.perkins = front(actors.perkins, 2.6, 0.5);
      cams.wide = cams.crane;
      break;
    }
    case "steps": {
      const d = LM.congressDoor;
      perk(d.x, d.z - 2.2, 0);
      add("guard", makeHuman({ coat: 0x1c2430, pants: 0x1a1c22, hat: false, hair: 0x2a2420, outfit: "jacket" }), d.x + 1.4, d.z + 0.4, Math.PI);
      autoCams([["guard", "perkins", 1], ["perkins", "guard", -1]]);
      cams.wide = shot([d.x - 4, 2.4, d.z - 6], [d.x, 1.6, d.z], [d.x - 3, 2.1, d.z - 4], 42);
      break;
    }
    case "side": {
      const s = LM.congressSide;
      perk(s.x + 1.2, s.z, -Math.PI / 2);
      cams.wide = shot([s.x + 6, 2.6, s.z + 4], [s.x, 1.5, s.z], [s.x + 4, 2.2, s.z + 2], 42);
      cams.perkins = front(actors.perkins, 2.5, 0.4);
      break;
    }
    case "chamber": {
      const C = interiors.C;
      interiors.chamber.visible = true;
      cleanups.push(() => (interiors.chamber.visible = false));
      const seats = [[-4.2, -4.2], [-1.4, -4.2], [1.4, -4.2], [4.2, -4.2]];
      seats.forEach(([dx, dz], i) => {
        const key = i === 2 ? "speaker" : null;
        add(key, makeHuman({
          coat: i === 2 ? 0x2a2428 : 0x2c3a4a,
          pants: 0x24262c,
          hat: false,
          skin: 0xe2b896,
          hair: 0x4a4038,
          tieColor: 0x6a1a2a,
        }), C.x + dx, C.z + dz, 0, C.y);
      });
      add("judge", makeHuman({
        coat: 0x141414,
        pants: 0x141414,
        hat: false,
        skin: 0xd8a888,
        hair: 0xc8c2b4,
        tieColor: 0xf4efe2,
      }), C.x, C.z - 2.2, 0, C.y);
      perk(C.x, C.z + 2.4, Math.PI, C.y);
      const billMat = new THREE.MeshLambertMaterial({ map: scribbleTex(), side: THREE.DoubleSide });
      const bill = new THREE.Group();
      const left = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.48), billMat);
      const right = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.48), billMat);
      left.position.x = -0.16;
      right.position.x = 0.16;
      bill.add(left, right);
      bill.position.set(C.x + 0.35, C.y + 1.28, C.z - 3.5);
      scene.add(bill);
      cleanups.push(() => scene.remove(bill));
      const photo = new THREE.Mesh(
        new THREE.PlaneGeometry(0.48, 0.6),
        new THREE.MeshLambertMaterial({ map: harrisTex(), side: THREE.DoubleSide }),
      );
      photo.visible = false;
      scene.add(photo);
      cleanups.push(() => scene.remove(photo));
      let tearT = -1;
      tick = (dt) => {
        if (tearT < 0) return;
        tearT += dt;
        const u = Math.min(1, tearT / 0.7);
        left.position.x = -0.16 - u * 0.22;
        right.position.x = 0.16 + u * 0.22;
        left.rotation.z = u * 0.55;
        right.rotation.z = -u * 0.5;
        bill.position.y = C.y + 1.28 + Math.sin(u * Math.PI) * 0.35;
      };
      autoCams([["speaker", "perkins", 1], ["perkins", "speaker", -1], ["judge", "perkins", 1]]);
      cams.wide = shot([C.x + 6, C.y + 3.2, C.z + 5], [C.x, C.y + 1.6, C.z - 3], [C.x + 4, C.y + 2.6, C.z + 3], 46);
      cams.photo = {
        ...shot([C.x, C.y + 1.42, C.z + 0.35], [C.x, C.y + 1.38, C.z + 1.9], [C.x, C.y + 1.42, C.z + 0.7], 34),
        enter: () => {
          photo.visible = true;
          photo.position.set(C.x + 0.02, C.y + 1.38, C.z + 1.9);
          photo.rotation.set(0, Math.PI, 0);
          actors.perkins.posed = true;
          actors.perkins.armR.rotation.x = -1.5;
          actors.perkins.armR.rotation.z = -0.15;
        },
      };
      cams.tear = {
        ...shot([C.x + 0.15, C.y + 1.55, C.z - 0.55], [C.x, C.y + 1.38, C.z - 1.65], [C.x + 0.1, C.y + 1.52, C.z - 0.8], 26),
        enter: () => {
          photo.visible = false;
          actors.perkins.armR.rotation.x = 0.15;
          actors.judge.posed = true;
          actors.judge.armL.rotation.x = -1.25;
          actors.judge.armR.rotation.x = -1.25;
          bill.position.set(C.x, C.y + 1.38, C.z - 1.62);
          bill.rotation.set(0, 0, 0);
          tearT = 0;
        },
      };
      cams.judge = front(actors.judge, 2.3, 0.3);
      break;
    }
    case "blast": {
      const z = LM.bridge.z;
      park(0, z - 38, Math.PI);
      const kk = [0x141416, 0x2a120e].map((color, i) => {
        const car = new Car(scene, color, i ? 1.6 : -1.6, z + 42 + i * 9, Math.PI, "sedan");
        const rider = makeRobed(i ? 0x8a1f18 : 0xe9e4d8);
        rider.root.scale.setScalar(0.7);
        rider.root.position.set(0, 0.55, -0.15);
        car.mesh.add(rider.root);
        car.sync(0);
        cleanups.push(() => scene.remove(car.mesh));
        return car;
      });
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xff4a08, transparent: true, opacity: 0.95 });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff0b0 });
      const flames = [];
      const addFlames = (parent, spots) => {
        const g = new THREE.Group();
        for (const [sx, sy, sz, h] of spots) {
          const f = new THREE.Mesh(new THREE.ConeGeometry(h * 0.42, h, 8), flameMat);
          f.position.set(sx, sy, sz);
          const c = new THREE.Mesh(new THREE.ConeGeometry(h * 0.18, h * 0.55, 6), coreMat);
          c.position.set(sx, sy + h * 0.15, sz);
          g.add(f, c);
          flames.push(f, c);
        }
        g.visible = false;
        parent.add(g);
        return g;
      };
      const deckFire = addFlames(scene, [
        [0, 4.2, 0, 9], [-3.2, 3.2, 4, 7], [3.4, 3.4, -3, 7.5],
        [0, 6.5, 2, 8], [-4, 2.8, -5, 6], [4.2, 3, 5, 6.5], [0, 3.6, -6, 7],
      ]);
      deckFire.position.set(0, 1.2, z);
      const carFires = kk.map((car) => addFlames(car.mesh, [[0, 2.4, 0, 4.2], [-0.6, 1.8, -0.8, 3.2], [0.5, 2, 0.7, 3.4]]));
      const ballMat = new THREE.MeshBasicMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.92 });
      const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), ballMat);
      ball.position.set(0, 3.2, z);
      ball.visible = false;
      scene.add(ball);
      const light = new THREE.PointLight(0xff6a14, 0, 90, 1.1);
      light.position.set(0, 6, z);
      scene.add(light);
      cleanups.push(() => { scene.remove(deckFire); scene.remove(ball); scene.remove(light); });
      let elapsed = 0;
      let blown = false;
      let boomT = 0;
      tick = (dt) => {
        elapsed += dt;
        kk.forEach((car) => {
          car.pos.z -= 9 * dt;
          car.heading = Math.PI;
          car.sync(dt);
        });
        if (!blown) return;
        boomT += dt;
        const grow = Math.min(1, boomT / 0.45);
        ball.scale.setScalar(1 + grow * 16);
        ballMat.opacity = 0.95 * (1 - Math.min(1, boomT / 1.6));
        flames.forEach((m, i) => {
          const s = 1 + Math.sin(elapsed * 18 + i) * 0.22;
          m.scale.set(s, 1 + Math.sin(elapsed * 22 + i) * 0.4, s);
        });
        light.intensity = 520 + Math.sin(elapsed * 24) * 80;
      };
      const ignite = () => {
        if (blown) return;
        blown = true;
        deckFire.visible = true;
        carFires.forEach((g) => { g.visible = true; });
        ball.visible = true;
        light.intensity = 640;
      };
      cams.follow = shot([16, 5.2, z + 10], [0, 1.8, z + 18], [14, 4.4, z + 4], 52, 6);
      cams.blast = {
        ...shot([8, 5.5, z - 48], [0, 4, z], [6, 4.8, z - 40], 52, 5),
        enter: ignite,
      };
      cams.wide = cams.blast;
      break;
    }
    case "uvu": {
      const K = LM.kirk;
      const atRope = S.has("kirkIn");
      const z = atRope ? K.z + 5.2 : K.z + 23.2;
      perk(K.x, z + 1.1, Math.PI);
      add("staff", makeHuman({ coat: 0x1c2430, pants: 0x1a1c22, hat: false, hair: 0x2a2420, shirt: 0xe8e4dc }), K.x + 0.15, z - 0.9, 0);
      autoCams([["staff", "perkins", 1], ["perkins", "staff", -1]]);
      cams.wide = shot([K.x + 4.2, 2.5, z + 2.4], [K.x, 1.4, z], [K.x + 2.4, 2.1, z + 1.4], 42);
      break;
    }
    case "uvusneak": {
      const K = LM.kirk;
      const back = S.has("kirkIn");
      const x = back ? K.x - 12 : K.x - 14.6;
      const z = back ? K.z + 2 : K.z + 12.5;
      perk(x, z, back ? 0 : Math.PI / 2);
      cams.wide = shot([x + (back ? -4 : 4), 2.4, z + 3], [x, 1.4, z], [x + (back ? -2 : 2), 2, z + 1.6], 42);
      cams.perkins = front(actors.perkins, 2.4, 0.3);
      break;
    }
    case "debate": {
      const K = LM.kirk;
      const L = UVU.losee;
      const sx = K.x + L.dx;
      const edgeZ = K.z + L.dz + L.d / 2;
      const sz = edgeZ - 2.2;
      const sy = L.h + 0.02;
      const seated = scene.userData.seatedKirk;
      if (seated) seated.root.visible = false;
      cleanups.push(() => { if (seated) seated.root.visible = true; });
      const kirk = add("kirk", null, K.x, K.z, 0);
      sit(kirk);
      perk(K.x + 1.55, K.z + 0.4, -Math.PI / 2);
      const face = Math.atan2(K.x - sx, K.z - sz);
      const shooter = add("shooter", makeHuman({
        coat: 0x2a2c30, pants: 0x24262a, skin: 0xd8b090, hat: false, hair: 0x3a2a1a, hairStyle: "short", shirt: 0x3a3a3a,
      }), sx, sz, face, sy + 0.48);
      shooter.root.rotation.order = "YXZ";
      shooter.root.rotation.x = Math.PI / 2;
      shooter.posed = true;
      shooter.armR.rotation.x = -0.4;
      shooter.armL.rotation.x = -0.35;
      const rifle = new THREE.Group();
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 1.2), new THREE.MeshLambertMaterial({ color: 0x1a1a1a }));
      gun.position.set(0, 0, 0.48);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.28), new THREE.MeshLambertMaterial({ color: 0x3a2a1c }));
      stock.position.set(0, -0.02, -0.12);
      rifle.add(gun, stock);
      rifle.position.set(0.16, 1.08, 0.04);
      rifle.rotation.x = -Math.PI / 2;
      shooter.body.add(rifle);
      const flash = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff6d0 }));
      flash.position.set(0, 0, 1.15);
      flash.visible = false;
      rifle.add(flash);
      const flashLight = new THREE.PointLight(0xffe2a0, 0, 18, 2);
      scene.add(flashLight);
      const aim = new THREE.Vector3(K.x - sx, 0, K.z - sz).normalize();
      const muzzle = new THREE.Vector3(sx, sy + 0.62, sz).addScaledVector(aim, 2.05);
      const toBody = new THREE.Vector3(K.x, 1.15, K.z + 0.05);
      const toChair = new THREE.Vector3(K.x, 0.92, K.z - 0.32);
      const bullet = new THREE.Group();
      const slug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 10), new THREE.MeshBasicMaterial({ color: 0xf0d56a }));
      slug.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff8dc }));
      tip.position.z = 0.4;
      bullet.add(slug, tip);
      const trailMat = new THREE.MeshBasicMaterial({ color: 0xffe7a0, transparent: true, opacity: 0.45 });
      for (let i = 1; i <= 3; i++) {
        const bit = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), trailMat);
        bit.position.z = -0.42 - i * 0.22;
        bit.scale.setScalar(1 - i * 0.18);
        bullet.add(bit);
      }
      bullet.visible = false;
      scene.add(bullet);
      const bulletLight = new THREE.PointLight(0xffe2a0, 0, 8, 2);
      scene.add(bulletLight);
      const blood = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), new THREE.MeshBasicMaterial({ color: 0x8e1a16 }));
      blood.position.set(0.02, 1.18, 0.16);
      blood.scale.setScalar(0.01);
      blood.visible = false;
      kirk.body.add(blood);
      const hole = new THREE.Group();
      const puncture = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), new THREE.MeshBasicMaterial({ color: 0x0c0908 }));
      const scorch = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.085, 16), new THREE.MeshBasicMaterial({ color: 0x241c16, side: THREE.DoubleSide }));
      const pit = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.04, 0.05, 12), new THREE.MeshBasicMaterial({ color: 0x120e0c }));
      pit.rotation.x = Math.PI / 2;
      pit.position.z = -0.02;
      hole.add(puncture, scorch, pit);
      hole.position.set(K.x, 0.86, K.z - 0.345);
      hole.visible = false;
      scene.add(hole);
      cleanups.push(() => { scene.remove(flashLight); scene.remove(bullet); scene.remove(bulletLight); scene.remove(hole); });
      let dive = -1;
      let hit = -1;
      let boom = -1;
      let fly = -1;
      tick = (dt) => {
        if (dive >= 0) {
          dive += dt;
          const u = Math.min(1, dive / 0.42);
          const p = actors.perkins.root.position;
          p.x = K.x + 1.55 - u * 0.85;
          p.z = K.z + 0.4 + u * 1.35;
          p.y = Math.sin(u * Math.PI) * 0.55;
          actors.perkins.body.rotation.z = -u * 0.55;
          actors.perkins.body.rotation.x = u * 1.15;
          kirk.root.position.x = K.x + u * 0.45;
          kirk.root.position.z = K.z + u * 1.6;
          kirk.root.position.y = 0.02;
          kirk.root.rotation.z = -u * 1.35;
        }
        if (boom >= 0) {
          boom += dt;
          const burst = boom > 0.28 && boom < 0.48 ? 1 : boom >= 0.48 && boom < 0.85 ? 0.55 : 0;
          flash.visible = burst > 0;
          flash.scale.setScalar(burst ? 1.7 : 0.15);
          flash.getWorldPosition(flashLight.position);
          flashLight.intensity = burst * 36;
          shooter.armR.rotation.x = burst > 0.5 ? -0.7 : -0.4;
        }
        if (fly >= 0) {
          fly += dt;
          const u = Math.min(1, fly / 2.2);
          const end = dive >= 0 ? toChair : toBody;
          bullet.visible = u < 1;
          bullet.position.lerpVectors(muzzle, end, u);
          const dir = end.clone().sub(bullet.position);
          const aimed = dir.lengthSq() > 0.05;
          if (aimed) {
            dir.normalize();
            bullet.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
          }
          bulletLight.position.copy(bullet.position);
          bulletLight.intensity = u < 1 ? 6 : 0;
          const cam = cams.bullet;
          if (cam && aimed) {
            cam.look.copy(bullet.position).addScaledVector(dir, 6);
            const ex = bullet.position.x - dir.x * 5.2 + flank.x * 1.5;
            const ey = bullet.position.y + 1.7;
            const ez = bullet.position.z - dir.z * 5.2 + flank.z * 1.5;
            cam.eye.set(ex, ey, ez);
            if (cam.eye2) cam.eye2.set(ex, ey, ez);
          }
          if (u >= 1 && dive >= 0) hole.visible = true;
          if (u >= 1 && dive < 0) {
            blood.visible = true;
            blood.scale.setScalar(0.35 + Math.min(1, (fly - 2.2) / 0.5) * 1.35);
          }
        }
        if (hit >= 0 && dive < 0) {
          hit += dt;
          const u = Math.min(1, Math.max(0, (hit - 0.08) / 0.55));
          kirk.body.rotation.z = -u * 0.42;
          kirk.head.rotation.x = u * 0.7;
          kirk.body.position.y = -0.4 - u * 0.05;
          blood.visible = true;
          blood.scale.setScalar(Math.max(blood.scale.x, 0.8 + u * 0.9));
        }
      };
      cams.wide = shot([K.x + 5.2, 2.5, K.z + 5.5], [K.x, 1.2, K.z], [K.x + 3.2, 2.1, K.z + 3.4], 40);
      cams.dive = {
        ...shot([K.x + 4.4, 1.9, K.z + 4.8], [K.x + 0.5, 0.55, K.z + 1.8], [K.x + 3, 1.6, K.z + 3.2], 34),
        enter: () => { dive = 0; actors.perkins.posed = true; },
      };
      cams.roof = {
        ...shot([sx - 6.4, sy + 3.8, edgeZ + 1.6], [sx + 0.2, sy + 0.7, edgeZ - 1.15], [sx - 4.2, sy + 3.1, edgeZ + 0.4], 38, 2.2),
        enter: () => { boom = 0; },
      };
      const flank = new THREE.Vector3(-aim.z, 0, aim.x);
      cams.bullet = {
        eye: muzzle.clone().add(new THREE.Vector3(flank.x * 2.2, 0.85, flank.z * 2.2)),
        look: muzzle.clone(),
        eye2: muzzle.clone().add(new THREE.Vector3(flank.x * 2.2, 0.85, flank.z * 2.2)),
        fov: 34,
        dur: 2.6,
        enter: () => { fly = 0; bullet.visible = true; bulletLight.intensity = 14; },
      };
      cams.hit = {
        ...shot([K.x + 2.1, 1.85, K.z + 4.4], [K.x, 1.05, K.z], [K.x + 1.2, 1.7, K.z + 2.8], 34),
        enter: () => { hit = 0; bullet.visible = false; bulletLight.intensity = 0; },
      };
      cams.hole = {
        ...shot([K.x + 3.4, 2.15, K.z + 5.2], [K.x + 0.4, 0.55, K.z + 0.5], [K.x + 2.2, 1.75, K.z + 3.4], 36),
        enter: () => { bullet.visible = false; bulletLight.intensity = 0; hole.visible = true; },
      };
      cams.perkins = front(actors.perkins, 2.4, 0.3);
      break;
    }
    case "gopshop": {
      const g = LM.gop;
      const live = ctx.scene.userData.gopClerk;
      if (live) live.root.visible = false;
      cleanups.push(() => { if (live) live.root.visible = true; });
      perk(g.x - 0.4, g.z - 1.5, 0);
      add("shop", null, g.x + 0.4, g.z + 0.4, Math.PI);
      autoCams([["shop", "perkins", 1], ["perkins", "shop", -1]]);
      cams.wide = shot([g.x + 3.2, 2.2, g.z + 3.4], [g.x, 1.4, g.z - 0.4], [g.x + 2, 1.9, g.z + 2.2], 40);
      cams.cap = {
        ...shot([g.x + 1.6, 1.7, g.z + 2.2], [g.x, 1.55, g.z + 0.4], [g.x + 1.1, 1.65, g.z + 1.6], 34),
        enter: () => ctx.wearCap?.(),
      };
      break;
    }
    case "charge": {
      const rally = ctx.scene.userData.stormRally || [];
      rally.forEach((m) => { if (m?.root) m.root.visible = false; });
      cleanups.push(() => rally.forEach((m) => { if (m?.root) m.root.visible = true; }));
      const p = LM.capitol;
      const doorZ = p.z - 16;
      perk(p.x + 1.4, p.z + 1.2, Math.PI);
      const randy = add("randy", null, p.x - 0.4, p.z - 0.6, 0);
      const flag = new THREE.Group();
      const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.04), lam(0xc5c8ce));
      stick.position.y = 0.3;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.32, 0.02), lam(0x9c1c1c));
      cloth.position.set(0.28, 0.62, 0);
      flag.add(stick, cloth);
      flag.position.set(0.22, 0.9, 0.15);
      randy.body.add(flag);
      const crowd = [];
      for (let i = 0; i < 14; i++) {
        const m = add(null, makeHuman({
          coat: i % 2 ? 0x9c1c1c : 0x1c3a6e,
          pants: i % 3 ? 0x2a3344 : 0xc2a36b,
          skin: i % 4 === 0 ? 0xc9966e : 0xe6c0a0,
          hat: true,
          cap: true,
          hatColor: 0xc41e3a,
          outfit: i % 3 === 0 ? "coat" : "jacket",
          hair: 0x3a2a1a,
          hairStyle: "short",
          build: i % 6 === 0 ? "broad" : "average",
          shirt: 0xf4f1ea,
        }), p.x - 6 + (i % 7) * 2.1, p.z + 2.4 + Math.floor(i / 7) * 1.8, Math.PI);
        crowd.push(m);
      }
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.3), new THREE.MeshBasicMaterial({ color: 0xc5d8ea, transparent: true, opacity: 0.65 }));
      glass.position.set(p.x + 7.5, 3.1, doorZ);
      scene.add(glass);
      cleanups.push(() => scene.remove(glass));
      let rush = -1;
      tick = (dt) => {
        if (rush < 0) return;
        rush += dt;
        const u = Math.min(1, rush / 1.6);
        crowd.forEach((m, i) => {
          const hop = i % 3 === 0;
          m.root.position.z = (p.z + 2.4 + Math.floor(i / 7) * 1.8) - u * (hop ? 10 : 14);
          m.root.position.x = p.x - 6 + (i % 7) * 2.1 + (hop ? u * 4 : 0);
          if (hop) m.root.position.y = Math.sin(Math.min(1, u * 1.3) * Math.PI) * 1.15;
          m.posed = true;
          m.armL.rotation.x = -0.8;
          m.armR.rotation.x = -0.5;
        });
        randy.root.position.z = p.z - 0.6 - u * 12;
        if (u > 0.35) {
          glass.rotation.x = Math.min(1.2, (u - 0.35) * 4);
          glass.position.y = 3.1 - (u - 0.35) * 4;
        }
      };
      cams.wide = shot([p.x + 8, 3.4, p.z + 8], [p.x, 1.5, p.z], [p.x + 5, 2.6, p.z + 5], 46);
      cams.go = shot([p.x - 3.6, 2.2, p.z + 2.4], [p.x - 0.3, 1.15, p.z - 0.2], [p.x - 2.4, 1.9, p.z + 1.6], 38);
      cams.rush = {
        ...shot([p.x + 12, 4.2, p.z + 2], [p.x + 2, 1.6, doorZ + 2], [p.x + 8, 3.2, p.z], 42, 2.4),
        enter: () => { rush = 0; },
      };
      break;
    }
    case "oval": {
      const hallC = LM.capitolHall;
      const s = { x: hallC.x - 18, z: hallC.z - 19.2, floor: LM.capitolUpper };
      const standing = scene.userData.standingBiden;
      if (standing) standing.root.visible = false;
      cleanups.push(() => { if (standing) standing.root.visible = true; });
      const floorY = s.floor;
      const table = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.7), lam(0x4a3424));
      table.position.set(s.x + 3.4, floorY + 0.9, s.z + 0.6);
      const syringe = new THREE.Group();
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xf4f1ea }));
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), lam(0xc0c6cc));
      needle.position.y = 0.18;
      syringe.add(barrel, needle);
      syringe.position.set(s.x + 3.3, floorY + 0.9, s.z + 0.6);
      const light = new THREE.PointLight(0xfff1d4, 18, 16, 1.4);
      light.position.set(s.x + 1.5, floorY + 2.4, s.z);
      scene.add(table, syringe, light);
      cleanups.push(() => scene.remove(table, syringe, light));
      perk(s.x + 3.6, s.z + 1.1, -Math.PI / 2, floorY);
      const biden = add("biden", null, s.x + 0.6, s.z, Math.PI / 2, floorY);
      biden.root.name = "biden-fly";
      autoCams([["biden", "perkins", 1], ["perkins", "biden", -1]]);
      let walk = -1;
      let jab = -1;
      let fly = -1;
      let bounces = 0;
      let stuck = false;
      const flyPos = new THREE.Vector3();
      const flyVel = new THREE.Vector3(-16, 8, 0.2);
      tick = (dt) => {
        if (walk >= 0 && walk < 1) {
          walk = Math.min(1, walk + dt / 0.9);
          actors.perkins.root.position.x = s.x + 3.6 - walk * 2.2;
          actors.perkins.root.position.z = s.z + 1.1 - walk * 0.7;
          actors.perkins.root.rotation.y = -Math.PI / 2;
          actors.perkins.posed = true;
          actors.perkins.armR.rotation.x = -0.4;
        }
        if (jab >= 0) {
          jab += dt;
          const u = Math.min(1, jab / 0.8);
          const p = actors.perkins.root.position;
          syringe.position.set(p.x - 0.15, floorY + 1.12, p.z + 0.12);
          syringe.rotation.z = 1.15;
          actors.perkins.armR.rotation.x = -1.15 + u * 0.15;
          actors.perkins.posed = true;
        }
        if (fly >= 0 && !stuck) {
          fly += dt;
          flyVel.y -= 16 * dt;
          if (flyPos.x < hallC.x - 28.6 && flyVel.x < -6) flyVel.x = -6;
          flyPos.addScaledVector(flyVel, dt);
          const gy = groundHeight(flyPos.x, flyPos.z);
          if (flyPos.y <= gy + 0.2 && flyPos.y < 4) {
            flyPos.y = gy + 0.2;
            if (bounces < 3 && flyVel.y < -3.2) {
              bounces += 1;
              flyVel.y = -flyVel.y * 0.46;
              flyVel.x *= 0.62;
              flyVel.z *= 0.62;
            } else {
              stuck = true;
              flyVel.set(0, 0, 0);
              flyPos.y = gy + 0.22;
            }
          }
          biden.root.position.copy(flyPos);
          if (stuck) {
            biden.root.rotation.x = Math.PI / 2;
            biden.root.rotation.z = 0;
            biden.root.rotation.y = -Math.PI / 2;
          } else {
            biden.root.rotation.z = -Math.min(1.1, fly * 0.7);
            biden.root.rotation.x = bounces ? Math.min(1.15, 0.4 + bounces * 0.25) : Math.min(1.2, fly * 0.9);
          }
        }
        if (fly >= 0) {
          const cam = cams.fly;
          const aim = flyPos.clone().setY(flyPos.y + (stuck ? 0.35 : 0.4));
          if (cam) {
            const horiz = new THREE.Vector3(flyVel.x, 0, flyVel.z);
            if (horiz.lengthSq() < 1) horiz.set(-1, 0, 0);
            horiz.normalize();
            const back = stuck ? 8.5 : 6.2;
            const up = stuck ? 3.2 : 1.6;
            cam.look.copy(aim);
            cam.eye.set(aim.x - horiz.x * back, Math.max(aim.y + up, 2.2), aim.z - horiz.z * back + 2.4);
            if (cam.eye2) cam.eye2.copy(cam.eye);
          }
          if (cams.far) {
            cams.far.look.copy(aim);
            cams.far.eye.set(aim.x + 7, Math.max(2.4, aim.y + 3.2), aim.z + 8);
          }
        }
      };
      cams.wide = shot([s.x + 5.2, floorY + 2.2, s.z + 3.4], [s.x + 0.4, floorY + 1.4, s.z], [s.x + 3.4, floorY + 1.9, s.z + 2.2], 38);
      cams.biden = front(biden, 2.5, 0.4);
      cams.walk = {
        ...shot([s.x + 2.2, floorY + 1.8, s.z + 3.2], [s.x + 1.2, floorY + 1.1, s.z + 0.4], [s.x + 2, floorY + 1.6, s.z + 2.4], 36),
        enter: () => { walk = 0; },
      };
      cams.jab = {
        ...shot([s.x + 1.2, floorY + 1.9, s.z + 2.6], [s.x + 2.4, floorY + 1.05, s.z + 0.2], [s.x + 1.4, floorY + 1.7, s.z + 2], 40),
        enter: () => { jab = 0; },
      };
      cams.fly = {
        eye: V(s.x + 2, floorY + 3.2, s.z + 3),
        look: V(s.x - 4, floorY + 1.4, s.z),
        eye2: V(s.x + 2, floorY + 3.2, s.z + 3),
        fov: 42,
        dur: 5.6,
        snap: true,
        enter: () => {
          if (fly >= 0) return;
          fly = 0;
          bounces = 0;
          stuck = false;
          flyPos.set(hallC.x - 26.4, floorY + 1.35, hallC.z - 19.2);
          flyVel.set(-14, 4, 0.05);
          biden.root.position.copy(flyPos);
        },
      };
      cams.far = shot([s.x - 6, 6, s.z + 10], [s.x - 20, 1, s.z], [s.x - 8, 4.5, s.z + 8], 48);
      break;
    }
    default: {
      const pp = P();
      const h = player.car ? player.car.heading : player.heading;
      cams.wide = shot([pp.x + Math.sin(h) * 7 + Math.cos(h) * 3, 3.2, pp.z + Math.cos(h) * 7 - Math.sin(h) * 3], [pp.x, 1.2, pp.z], [pp.x + Math.sin(h) * 6, 2.6, pp.z + Math.cos(h) * 6], 50);
    }
  }
  if (!cams.choice) cams.choice = actors.perkins && cams.wide ? presentChoice(actors.perkins, cams.wide) : (cams.perkins || cams.wide);
  return {
    name,
    actors,
    cams,
    tick,
    cleanup() {
      for (const [k, m] of Object.entries(actors)) if (k !== "perkins") scene.remove(m.root);
      extras.forEach((m) => scene.remove(m.root));
      cleanups.forEach((f) => f());
      const pm = player.model;
      pm.body.position.y = 0;
      pm.body.rotation.x = 0;
      pm.armL.rotation.z = 0;
      pm.posed = false;
    },
  };
}
