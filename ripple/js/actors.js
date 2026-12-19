import * as THREE from "three";
import { resolveCircle, resolveCapsule, groundHeight, bridgeHeight, blockCenter, lineOfSight, onTrack, redLight, carBlocks, pushOut, strikeLamp, PITCH, ROAD } from "./world.js";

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
const COATS = [0x3a3a40, 0x4a3a2c, 0x2c3a4a, 0x5a4a3a, 0x6b5a48, 0x2a2f2a, 0x7a6a58, 0x3d2b2b, 0x6a3030, 0x1c3a6e];
const DRESSES = [0x6a2c3a, 0x2c4a6a, 0x7a6a3a, 0x3a5a4a, 0x8a5a4a];
const PANTS = [0x24252a, 0x3a3228, 0x1c2430, 0x4a3a2a, 0x2f5278, 0x5a4030, 0xc2a36b, 0x1a1c22];
const SHIRTS = [0xf4f1ea, 0xe7e1d6, 0xcfc8b4, 0x8a3030, 0x2c4a6a, 0x3a5a4a];
const OUTFITS = ["coat", "jacket", "shirt", "sweater"];

const SHAPE = {
  slim: { hip: 0.070, waist: 0.050, chest: 0.082, shoulder: 0.094, belly: 0, depth: 0.50, limb: 0.50 },
  average: { hip: 0.132, waist: 0.118, chest: 0.145, shoulder: 0.164, belly: 0.08, depth: 0.78, limb: 1 },
  broad: { hip: 0.228, waist: 0.262, chest: 0.210, shoulder: 0.248, belly: 1, depth: 1.24, limb: 2.05 },
  huge: { hip: 0.34, waist: 0.42, chest: 0.30, shoulder: 0.32, belly: 1.85, depth: 1.55, limb: 2.35 },
};

const skinMats = new Map();
function skinMat(color) {
  if (!skinMats.has(color)) {
    skinMats.set(color, new THREE.MeshPhongMaterial({ color, shininess: 12, specular: new THREE.Color(0x3a2a24) }));
  }
  return skinMats.get(color);
}
const eyeWhite = new THREE.MeshPhongMaterial({ color: 0xf4f1ea, shininess: 20, specular: new THREE.Color(0xffffff) });
const irisMat = new THREE.MeshPhongMaterial({ color: 0x3a2a1c, shininess: 30, specular: new THREE.Color(0x222222) });

export function makeHuman(opts = {}) {
  const { coat = 0x3a3a40, pants = 0x24252a, skin = 0xc89f7d, hat = false, hatColor = 0x2a2a2a, skirt = false } = opts;
  const robed = !!opts.robe;
  const { tieColor = skirt ? coat : 0x5a2a24, hair = 0x2a1f16, hairStyle } = opts;
  const base = SHAPE[opts.build] || SHAPE.average;
  const shape = skirt
    ? { ...base, hip: base.hip * 1.02, waist: base.waist * 0.9, chest: base.chest * 0.9, shoulder: base.shoulder * 0.9, belly: base.belly * 0.35 }
    : base;
  const style = hairStyle === "bald" ? "bald" : (hairStyle || (skirt ? "rolls" : "short"));
  const skinM = skinMat(skin);
  const darker = skinMat(shade(skin, 0.9));
  const cloth = robed ? 0xe9e4d8 : coat;
  const coatM = lam(cloth);
  const pantsM = lam(robed ? 0xe9e4d8 : pants);
  const handM = robed ? lam(0xe9e4d8) : skinM;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const head = new THREE.Group();
  head.position.y = 1.5;
  body.add(head);
  const profile = [
    [0.070, 0.000], [0.096, 0.018], [0.108, 0.055],
    [0.112, 0.110], [0.110, 0.160], [0.096, 0.190],
    [0.055, 0.210], [0.012, 0.222],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  if (robed) {
    const white = lam(0xe9e4d8);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.64, 10), white);
    hood.position.y = 0.22;
    const cowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.36, 10), white);
    cowl.position.y = -0.04;
    const eyeMat = lam(0x111111);
    const e1 = box(0.062, 0.03, 0.03, eyeMat);
    e1.position.set(-0.062, 0.07, 0.155);
    const e2 = e1.clone();
    e2.position.x = 0.062;
    head.add(hood, cowl, e1, e2);
  }
  const skull = new THREE.Mesh(new THREE.LatheGeometry(profile, 10), skinM);
  skull.scale.set(1.15, 1.02, 0.92);
  if (!robed) head.add(skull);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.05, 0.028), darker);
  nose.position.set(0, 0.10, 0.096);
  if (!robed) head.add(nose);
  const pupil = lam(0x12100e);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), eyeWhite);
    eye.scale.set(1.45, 0.48, 0.4);
    eye.position.set(s * 0.042, 0.128, 0.092);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), irisMat);
    iris.scale.set(1.15, 0.65, 0.55);
    iris.position.set(s * 0.042, 0.126, 0.100);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 8, 8), pupil);
    dot.position.set(s * 0.042, 0.126, 0.106);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.012, 0.012), lam(style === "bald" ? shade(skin, 0.72) : hair));
    brow.position.set(s * 0.04, 0.154, 0.098);
    const ear = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.05, 0.028), darker);
    ear.position.set(s * 0.128, 0.11, 0);
    if (!robed) head.add(eye, iris, dot, brow, ear);
  }
  const lipColor = new THREE.Color(skin).lerp(new THREE.Color(0xc48a86), 0.42).getHex();
  const lips = skinMat(lipColor);
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.046, 4, 8), lips);
  upper.rotation.z = Math.PI / 2;
  upper.scale.set(0.5, 1, 0.4);
  upper.position.set(0, 0.062, 0.110);
  const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.007, 0.042, 4, 8), lips);
  lower.rotation.z = Math.PI / 2;
  lower.scale.set(0.62, 1, 0.45);
  lower.position.set(0, 0.050, 0.110);
  const crease = new THREE.Mesh(new THREE.CapsuleGeometry(0.0011, 0.032, 2, 6), skinMat(new THREE.Color(lipColor).multiplyScalar(0.78).getHex()));
  crease.rotation.z = Math.PI / 2;
  crease.position.set(0, 0.056, 0.106);
  if (!robed) {
    head.add(upper, lower, crease);
    addHair(head, style, hair, hat);
    if (opts.cap) addCap(head, hatColor);
    else if (hat) addHat(head, hatColor);
  }

  const neckR = 0.040 + shape.limb * 0.016;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(neckR, neckR + 0.008, 0.07, 12), robed ? lam(0xe9e4d8) : darker);
  neck.position.y = 1.49;
  body.add(neck);

  const outfit = skirt ? "dress" : (opts.outfit || (opts.tee ? "shirt" : "jacket"));
  const longCoat = !robed && outfit === "coat";
  const bareArms = !robed && outfit === "shirt";
  const torso = new THREE.Mesh(new THREE.LatheGeometry(longCoat ? [
    new THREE.Vector2(shape.hip * 1.15, 0.00),
    new THREE.Vector2(shape.hip * 1.08, 0.18),
    new THREE.Vector2(shape.waist * 0.92, 0.42),
    new THREE.Vector2(shape.chest * 0.98, 0.64),
    new THREE.Vector2(shape.shoulder * 1.02, 0.86),
    new THREE.Vector2(shape.shoulder * 0.55, 0.96),
    new THREE.Vector2(0.055, 1.04),
  ] : [
    new THREE.Vector2(shape.hip, 0.00),
    new THREE.Vector2(shape.waist, 0.12),
    new THREE.Vector2(shape.chest, 0.28),
    new THREE.Vector2(shape.shoulder, 0.42),
    new THREE.Vector2(shape.shoulder * 0.72, 0.48),
    new THREE.Vector2(0.05, 0.52),
  ], 16), coatM);
  torso.scale.set(longCoat ? 1.32 : 1.58, 1, longCoat ? Math.min(shape.depth, 1.05) : shape.depth);
  torso.position.y = longCoat ? 0.44 : 0.94;
  body.add(torso);
  if (longCoat) {
    const seam = box(0.012, 0.55, 0.01, lam(shade(cloth, 0.72)));
    seam.position.set(0, 0.74, -0.12 * Math.min(shape.depth, 1.15));
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.055 + shape.limb * 0.008, 0.078 + shape.limb * 0.01, 0.08, 12, 1, true), coatM);
    stand.position.y = 1.46;
    body.add(seam, stand);
  }
  if (!robed && shape.belly > 0.4) {
    const gut = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), coatM);
    gut.scale.set(1.45 * shape.belly, 0.92 * Math.min(shape.belly, 1.4), 1.05 * Math.min(shape.belly, 1.35));
    gut.position.set(0, 1.02, 0.13 * Math.min(shape.belly, 1.4));
    body.add(gut);
  }

  if (!robed && outfit === "dress") {
    const sk = new THREE.Mesh(new THREE.CylinderGeometry(shape.waist, 0.22, 0.72, 18), coatM);
    sk.position.y = 0.68;
    body.add(sk);
  } else if (!robed && outfit === "jacket") {
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.01), lam(opts.shirt || 0xe7e1d6));
    collar.position.set(0, 1.46, 0.045);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.16, 0.008), lam(tieColor));
    tie.position.set(0, 1.35, 0.05);
    body.add(collar, tie);
  }

  const armOf = (s) => {
    const arm = new THREE.Group();
    arm.position.set(s * (shape.shoulder * (longCoat ? 1.05 : 1.32) + Math.max(0, shape.limb - 1) * 0.16), longCoat ? 1.32 : 1.38, 0);
    arm.rotation.z = s * (longCoat ? 0.14 : 0.04);
    const sleeveR = Math.min(shape.limb, 1.55);
    const sleeve = bareArms ? lam(opts.shirt || coat) : coatM;
    const upperArm = longCoat
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.064 * sleeveR, 0.05 * sleeveR, 0.32, 8), coatM)
      : new THREE.Mesh(new THREE.CapsuleGeometry(0.052 * shape.limb, 0.22, 4, 8), sleeve);
    upperArm.position.y = longCoat ? -0.1 : -0.14;
    const fore = longCoat
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.05 * sleeveR, 0.04 * sleeveR, 0.3, 8), coatM)
      : new THREE.Mesh(new THREE.CapsuleGeometry(0.044 * shape.limb, 0.18, 4, 8), bareArms ? skinM : coatM);
    fore.position.y = longCoat ? -0.34 : -0.40;
    const hand = new THREE.Group();
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), handM);
    palm.scale.set(0.7, 1.05, 0.46);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), handM);
    thumb.position.set(-s * 0.018, 0.01, 0.014);
    hand.add(palm, thumb);
    hand.position.y = longCoat ? -0.5 : -0.54;
    arm.add(upperArm, fore, hand);
    body.add(arm);
    return arm;
  };
  const armL = armOf(-1);
  const armR = armOf(1);

  const legOf = (s) => {
    const leg = new THREE.Group();
    if (!skirt) {
      leg.position.set(s * (0.075 + shape.hip * 0.55), 0.96, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.074 * shape.limb, 0.32, 4, 8), pantsM);
      thigh.position.y = -0.24;
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.056 * shape.limb, 0.34, 4, 8), pantsM);
      calf.position.y = -0.64;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.08 * Math.min(shape.limb, 1.45), 0.05, 0.15), lam(0x1a1612));
      shoe.position.set(0, -0.88, 0.02);
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.034 * Math.min(shape.limb, 1.4), 8, 6), lam(0x1a1612));
      toe.scale.set(1, 0.55, 1.15);
      toe.position.set(0, -0.88, 0.09);
      leg.add(thigh, calf, shoe, toe);
    } else {
      leg.position.set(s * 0.05, 0.52, 0);
      const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.26, 4, 8), skinMat(shade(skin, 0.92)));
      calf.position.y = -0.2;
      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.08, 4, 8), lam(0x1a1612));
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(0, -0.46, 0.02);
      leg.add(calf, shoe);
    }
    body.add(leg);
    return leg;
  };
  const legL = legOf(-1);
  const legR = legOf(1);
  if (robed) {
    torso.visible = false;
    legL.visible = false;
    legR.visible = false;
    const robeW = 0.72 + shape.limb * 0.3;
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * robeW, 0.48 * robeW, 1.55, 12), lam(0xe9e4d8));
    robe.position.y = 0.78;
    body.add(robe);
    root.userData.robe = true;
  }

  return {
    root, body, head, armL, armR, legL, legR, phase: 0, punchT: 0, kickT: 0, robe: robed,
    animate(dt, speed) {
      this.phase += dt * (2 + speed * 1.9);
      const a = Math.sin(this.phase) * Math.min(0.95, speed * 0.2);
      if (this.kickT > 0) {
        const dur = this.kickDur || 0.48;
        const swing = Math.sin(Math.min(1, 1 - this.kickT / dur) * Math.PI);
        if (this.robe) legR.visible = true;
        legL.rotation.x = 0.2;
        legR.rotation.x = -swing * 1.5;
        body.rotation.x = swing * 0.28;
        armL.rotation.x = -0.4;
        armR.rotation.x = 0.55;
        armL.rotation.z = 0.25;
        armR.rotation.z = -0.2;
        body.rotation.y = -swing * 0.12;
        this.kickT -= dt;
        if (this.kickT <= 0) {
          body.rotation.x = 0;
          body.rotation.y = 0;
          legR.rotation.x = 0;
          armR.rotation.z = 0;
          if (this.robe) legR.visible = false;
        }
      } else {
      legL.rotation.x = a;
      legR.rotation.x = -a;
      if (this.punchT > 0) {
        const dur = this.punchDur || 0.24;
        const swing = Math.sin(Math.min(1, 1 - this.punchT / dur) * Math.PI);
        const punch = this.punchStyle || "jab";
        armL.rotation.z = armR.rotation.z = 0;
        if (punch === "cross") {
          armL.rotation.x = -0.25 - swing * 1.75;
          armR.rotation.x = 0.35;
          body.rotation.y = -swing * 0.5;
        } else if (punch === "hook") {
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
        armL.rotation.z = -0.04;
        armR.rotation.z = 0.04;
        body.rotation.y = 0;
      }
      }
      body.position.y = Math.abs(Math.cos(this.phase)) * 0.05 * Math.min(1, speed / 2);
    },
  };
}

export function randomCivilian(r = Math.random) {
  const skirt = r() < 0.35;
  const styles = ["short", "parted", "long", "rolls"];
  return makeHuman({
    coat: skirt ? DRESSES[Math.floor(r() * DRESSES.length)] : COATS[Math.floor(r() * COATS.length)],
    pants: PANTS[Math.floor(r() * PANTS.length)],
    shirt: SHIRTS[Math.floor(r() * SHIRTS.length)],
    skin: SKINS[Math.floor(r() * SKINS.length)],
    hat: false,
    hair: HAIR[Math.floor(r() * HAIR.length)],
    hairStyle: styles[Math.floor(r() * styles.length)],
    tieColor: [0x5a2a24, 0x24304a, 0x3a3a2a, 0x2a2a2a][Math.floor(r() * 4)],
    outfit: skirt ? "dress" : OUTFITS[Math.floor(r() * OUTFITS.length)],
    skirt,
    build: r() < 0.15 ? "slim" : r() < 0.85 ? "average" : "broad",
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

function addHair(head, style, color, hat) {
  if (style === "bald") return;
  const m = lam(color);
  if (hat) {
    for (const s of [-1, 1]) {
      const burn = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.055, 3, 6), m);
      burn.scale.set(0.65, 1, 0.5);
      burn.position.set(s * 0.122, 0.115, 0.015);
      head.add(burn);
    }
    const nape = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), m);
    nape.scale.set(1.6, 0.45, 0.5);
    nape.position.set(0, 0.145, -0.09);
    head.add(nape);
    if (style === "long") {
      const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.18, 3, 8), m);
      back.position.set(0, 0.02, -0.1);
      head.add(back);
    }
    return;
  }
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.134, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), m);
  cap.scale.set(1.14, 0.95, 1);
  cap.position.set(0, 0.125, -0.008);
  head.add(cap);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.08, 3, 6), m);
    side.position.set(s * 0.108, 0.08, 0.012);
    head.add(side);
  }
  if (style === "rolls") {
    for (const s of [-1, 1]) {
      const roll = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), m);
      roll.scale.set(1.25, 0.5, 0.6);
      roll.position.set(s * 0.072, 0.15, 0.03);
      head.add(roll);
    }
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), m);
    bun.scale.set(1.2, 0.85, 0.8);
    bun.position.set(0, 0.15, -0.085);
    head.add(bun);
  } else if (style === "parted") {
    const sweep = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), m);
    sweep.scale.set(1.5, 0.32, 0.45);
    sweep.position.set(0.03, 0.162, 0.095);
    head.add(sweep);
    const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.07, 3, 6), m);
    side.scale.set(0.6, 1, 0.5);
    side.position.set(0.12, 0.12, 0.015);
    head.add(side);
  } else if (style === "long") {
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.22, 4, 8), m);
    back.position.set(0, 0.02, -0.105);
    head.add(back);
  }
}

function magaTex() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 40;
  const g = c.getContext("2d");
  g.clearRect(0, 0, 128, 40);
  g.fillStyle = "#fff8e8";
  g.font = "700 28px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("MAGA", 64, 22);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function addCap(head, color) {
  const felt = lam(color);
  const h = new THREE.Group();
  h.name = "cap";
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.118, 0.07, 12), felt);
  crown.position.y = 0.04;
  const brim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.012, 0.1), felt);
  brim.position.set(0, 0.018, 0.12);
  const letters = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.032),
    new THREE.MeshBasicMaterial({ map: magaTex(), transparent: true }),
  );
  letters.position.set(0, 0.052, 0.122);
  h.add(crown, brim, letters);
  h.position.y = 0.2;
  head.add(h);
  return h;
}

export function wearCap(model, color = 0xc41e3a) {
  if (!model?.head || model.head.getObjectByName("cap")) return;
  addCap(model.head, color);
}

function addHat(head, color) {
  const felt = lam(color);
  const h = new THREE.Group();
  const brimPts = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    brimPts.push(new THREE.Vector2(0.1 + t * 0.075, -t * t * 0.018));
  }
  const brim = new THREE.Mesh(new THREE.LatheGeometry(brimPts, 18), felt);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.104, 0.08, 14), felt);
  crown.position.y = 0.04;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.014, 14), lam(0x241c16));
  band.position.y = 0.008;
  h.add(brim, crown, band);
  h.position.y = 0.2;
  head.add(h);
}

const carGeos = new Map();
function carGeo(key, make) {
  if (!carGeos.has(key)) carGeos.set(key, make());
  return carGeos.get(key);
}
const carPhong = new Map();
function carPaint(color, shine) {
  const key = `${color}:${shine}`;
  if (!carPhong.has(key)) carPhong.set(key, new THREE.MeshPhongMaterial({ color, shininess: shine, specular: new THREE.Color(0x666666) }));
  return carPhong.get(key);
}
const CHROME = new THREE.MeshPhongMaterial({ color: 0xd7dadf, shininess: 100, specular: new THREE.Color(0xffffff) });
const GLASS = new THREE.MeshPhongMaterial({ color: 0x243848, shininess: 100, specular: new THREE.Color(0x9eb4c8), transparent: true, opacity: 0.78 });
const LAMP = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
const TAIL = new THREE.MeshBasicMaterial({ color: 0xc43232 });
const RUBBER = lam(0x161616);
const HUB = new THREE.MeshPhongMaterial({ color: 0xc8ccd2, shininess: 70, specular: new THREE.Color(0xeeeeee) });

function addWheels(g, spots, radius, width, hub = true) {
  const wheels = [];
  const tire = carGeo(`tire${radius}_${width}`, () => new THREE.CylinderGeometry(radius, radius, width, 14));
  const cap = carGeo(`hub${radius}`, () => new THREE.CylinderGeometry(radius * 0.46, radius * 0.46, width + 0.04, 12));
  for (const [x, z, front] of spots) {
    const w = new THREE.Mesh(tire, RUBBER);
    w.rotation.z = Math.PI / 2;
    const holder = new THREE.Group();
    holder.position.set(x, radius, z);
    holder.add(w);
    if (hub) {
      const capMesh = new THREE.Mesh(cap, HUB);
      capMesh.rotation.z = Math.PI / 2;
      capMesh.userData.noShadow = true;
      holder.add(capMesh);
    }
    g.add(holder);
    wheels.push({ holder, w, front });
  }
  g.userData.wheels = (g.userData.wheels || []).concat(wheels);
}

function fender(g, x, y, z, paint, radius = 0.5) {
  const mesh = new THREE.Mesh(carGeo(`fender${radius}`, () => new THREE.CylinderGeometry(radius, radius, 0.36, 10, 1, false, 0, Math.PI)), paint);
  mesh.rotation.z = Math.PI / 2;
  mesh.rotation.y = Math.PI / 2;
  mesh.position.set(x, y, z);
  g.add(mesh);
}

function slats(g, x, y, z, w, h, n, mat, vertical) {
  for (let i = 0; i < n; i++) {
    const bar = vertical
      ? box(0.035, h, 0.04, mat)
      : box(w, 0.03, 0.04, mat);
    const t = (i + 0.5) / n - 0.5;
    bar.position.set(vertical ? x + t * w : x, vertical ? y : y + t * h, z);
    bar.userData.noShadow = true;
    g.add(bar);
  }
}

function roundLamp(g, x, y, z, r, mat) {
  const mesh = new THREE.Mesh(carGeo(`lamp${r}`, () => new THREE.SphereGeometry(r, 10, 8)), mat);
  mesh.position.set(x, y, z);
  mesh.userData.noShadow = true;
  g.add(mesh);
}

export function makeCarMesh(color, type = "sedan") {
  const g = new THREE.Group();
  const shine = type === "supercar" ? 90 : 40;
  const paint = carPaint(color, shine);
  const put = (w, h, d, mat, x, y, z) => {
    const mesh = box(w, h, d, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  if (type === "van") {
    put(2.02, 1.55, 4.5, paint, 0, 1.28, 0);
    put(1.96, 0.16, 4.42, paint, 0, 2.08, -0.15);
    const glassL = put(0.72, 0.42, 0.06, GLASS, -0.42, 1.72, 2.26);
    glassL.userData.noShadow = true;
    const glassR = put(0.72, 0.42, 0.06, GLASS, 0.42, 1.72, 2.26);
    glassR.userData.noShadow = true;
    for (const x of [-1.02, 1.02]) {
      const side = put(0.06, 0.38, 1.7, GLASS, x, 1.72, 0.15);
      side.userData.noShadow = true;
    }
    put(1.15, 0.55, 0.06, CHROME, 0, 0.95, 2.28);
    slats(g, 0, 0.95, 2.32, 0.9, 0.42, 6, CHROME, true);
    put(2.1, 0.12, 0.16, CHROME, 0, 0.58, 2.32);
    for (const x of [-0.72, 0.72]) {
      roundLamp(g, x, 0.95, 2.34, 0.13, LAMP);
      roundLamp(g, x, 0.95, -2.28, 0.08, TAIL);
    }
    addWheels(g, [[-0.98, 1.45, true], [0.98, 1.45, true], [-0.98, -1.45, false], [0.98, -1.45, false]], 0.42, 0.28);
    return g;
  }
  if (type === "pickup") {
    put(1.82, 0.72, 1.85, paint, 0, 1.12, 0.95);
    put(1.72, 0.08, 2.15, paint, 0, 0.82, -1.15);
    put(0.08, 0.42, 2.05, paint, -0.88, 1.05, -1.15);
    put(0.08, 0.42, 2.05, paint, 0.88, 1.05, -1.15);
    put(1.76, 0.38, 0.08, paint, 0, 1.02, -2.18);
    const wind = put(1.55, 0.38, 0.06, GLASS, 0, 1.42, 1.72);
    wind.rotation.x = -0.35;
    wind.userData.noShadow = true;
    for (const x of [-0.92, 0.92]) {
      const side = put(0.06, 0.32, 0.7, GLASS, x, 1.38, 0.85);
      side.userData.noShadow = true;
    }
    put(0.95, 0.38, 0.05, CHROME, 0, 0.92, 1.9);
    slats(g, 0, 0.92, 1.94, 0.72, 0.28, 5, CHROME, true);
    put(1.95, 0.1, 0.14, CHROME, 0, 0.52, 1.98);
    for (const x of [-0.62, 0.62]) roundLamp(g, x, 0.98, 1.96, 0.11, LAMP);
    for (const x of [-0.7, 0.7]) roundLamp(g, x, 0.85, -2.24, 0.07, TAIL);
    for (const [x, z] of [[-1.02, 1.35], [1.02, 1.35], [-1.02, -1.35], [1.02, -1.35]]) fender(g, x, 0.62, z, paint, 0.52);
    addWheels(g, [[-0.98, 1.4, true], [0.98, 1.4, true], [-0.98, -1.4, false], [0.98, -1.4, false]], 0.44, 0.3);
    return g;
  }
  if (type === "supercar") {
    put(2.02, 0.32, 4.55, paint, 0, 0.5, 0.05);
    put(1.55, 0.16, 1.7, paint, 0, 0.68, 1.15);
    const canopy = put(1.45, 0.28, 1.35, GLASS, 0, 0.78, -0.25);
    canopy.userData.noShadow = true;
    put(1.9, 0.045, 0.34, paint, 0, 1.02, -1.9);
    put(0.05, 0.22, 0.05, RUBBER, -0.7, 0.88, -1.9);
    put(0.05, 0.22, 0.05, RUBBER, 0.7, 0.88, -1.9);
    put(0.35, 0.1, 0.55, paint, -1.02, 0.58, 0.2);
    put(0.35, 0.1, 0.55, paint, 1.02, 0.58, 0.2);
    for (const x of [-0.62, 0.62]) {
      const lamp = put(0.42, 0.1, 0.08, LAMP, x, 0.54, 2.4);
      lamp.userData.noShadow = true;
      const tail = put(0.36, 0.08, 0.06, TAIL, x, 0.52, -2.34);
      tail.userData.noShadow = true;
    }
    addWheels(g, [[-0.95, 1.45, true], [0.95, 1.45, true], [-0.95, -1.45, false], [0.95, -1.45, false]], 0.36, 0.32, false);
    return g;
  }
  if (type === "tractor") {
    put(1.3, 0.7, 2.2, paint, 0, 1.05, 0.2);
    put(0.9, 0.45, 1.1, lam(0x2a2c30), 0, 1.15, 1.15);
    put(0.12, 0.7, 0.12, lam(0x222), 0.3, 1.7, 0.7);
    addWheels(g, [[-0.7, 1.05, true], [0.7, 1.05, true]], 0.38, 0.22);
    addWheels(g, [[-0.85, -0.7, false], [0.85, -0.7, false]], 0.72, 0.34);
    return g;
  }
  put(1.78, 0.48, 4.15, paint, 0, 0.72, 0);
  put(1.5, 0.18, 1.45, paint, 0, 1.02, 1.2);
  put(1.55, 0.58, 1.85, paint, 0, 1.22, -0.35);
  put(1.45, 0.12, 0.85, paint, 0, 1.02, -1.85);
  put(0.22, 0.06, 1.55, paint, -0.98, 0.5, 0);
  put(0.22, 0.06, 1.55, paint, 0.98, 0.5, 0);
  const wind = put(1.42, 0.4, 0.05, GLASS, 0, 1.28, 0.55);
  wind.rotation.x = -0.28;
  wind.userData.noShadow = true;
  const back = put(1.35, 0.32, 0.05, GLASS, 0, 1.26, -1.22);
  back.userData.noShadow = true;
  for (const x of [-0.8, 0.8]) {
    const side = put(0.05, 0.32, 0.85, GLASS, x, 1.28, -0.35);
    side.userData.noShadow = true;
  }
  put(0.85, 0.4, 0.06, CHROME, 0, 0.82, 2.1);
  slats(g, 0, 0.82, 2.14, 0.62, 0.32, 6, CHROME, true);
  put(1.9, 0.1, 0.12, CHROME, 0, 0.5, 2.16);
  put(1.85, 0.1, 0.12, CHROME, 0, 0.5, -2.12);
  for (const [x, z] of [[-1.0, 1.4], [1.0, 1.4], [-1.0, -1.45], [1.0, -1.45]]) fender(g, x, 0.62, z, paint, 0.48);
  for (const x of [-0.62, 0.62]) {
    roundLamp(g, x, 0.78, 2.16, 0.12, LAMP);
    roundLamp(g, x, 0.78, -2.14, 0.07, TAIL);
  }
  addWheels(g, [[-0.95, 1.42, true], [0.95, 1.42, true], [-0.95, -1.48, false], [0.95, -1.48, false]], 0.4, 0.26);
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
    this.hull = 100;
    this.slip = 0;
    this.wrecked = false;
    const tops = { supercar: 75, sedan: 33, pickup: 30, van: 25, tractor: 13 };
    const accels = { supercar: 19, sedan: 8.5, pickup: 7.5, van: 6.5, tractor: 3.4 };
    this.topSpeed = tops[type] || 30;
    this.accel = accels[type] || 13;
    this.color = color;
    this.mesh.rotation.order = "YXZ";
    this.mesh.traverse((o) => { if (o.isMesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(this.mesh);
    this.sync(0);
  }
  forward() {
    return new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
  }
  drive(dt, { throttle = 0, brake = 0, steer = 0, handbrake = false }, maxSpeed = 30) {
    const rough = offroad(this.pos.x, this.pos.z);
    if (throttle > 0) this.speed += (this.speed < 0 ? 28 : this.accel) * throttle * dt;
    if (brake > 0) this.speed -= (this.speed > 0.5 ? 38 : 12) * brake * dt;
    if (!throttle && !brake) this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 4 * dt);
    this.speed -= this.speed * (rough ? 0.9 : 0.1) * dt;
    if (handbrake) this.speed *= 1 - 2.8 * dt;
    this.speed = Math.max(-11, Math.min(rough ? maxSpeed * 0.55 : maxSpeed, this.speed));
    const sport = this.type === "supercar";
    const maxSteer = sport ? 0.64 : 0.58;
    this.steer += (steer * maxSteer - this.steer) * Math.min(1, dt * 14);
    const maxYaw = (sport ? 1.58 : 1.26) / (1 + Math.abs(this.speed) / 58);
    const yaw = (this.steer / maxSteer) * maxYaw * Math.sign(this.speed || 0);
    this.heading += yaw * dt * (handbrake ? 1.35 : 1);
    const f = this.forward();
    const right = new THREE.Vector3(Math.cos(this.heading), 0, -Math.sin(this.heading));
    const slipTarget = this.steer * this.speed * (handbrake ? 0.85 : 0.38);
    this.slip += (slipTarget - this.slip) * Math.min(1, dt * (handbrake ? 1.4 : 3.6));
    this.pos.addScaledVector(f, this.speed * dt);
    this.pos.addScaledVector(right, this.slip * dt);
    const lamp = strikeLamp(this.pos.x, this.pos.z, this.speed);
    if (lamp?.smashed) {
      const spd = Math.abs(this.speed);
      if (this.kind === "player") {
        this.hull -= spd > 22 ? 100 : 36;
        this.justSmashed = true;
      }
      this.speed *= 0.2;
      this.slip *= 0.15;
    } else if (lamp?.bump) {
      this.speed *= 0.7;
    }
    const push = resolveCapsule(this.pos, this.heading, BODY_R, BODY_REACH);
    if (pushOut(this.pos, BODY_R) && Math.abs(this.speed) > 2) this.speed *= -0.2;
    for (const b of carBlocks) {
      if (this.pos.x < b.minX - BODY_R || this.pos.x > b.maxX + BODY_R) continue;
      if (this.pos.z < b.minZ - BODY_R || this.pos.z > b.maxZ + BODY_R) continue;
      const mid = (b.minX + b.maxX) / 2;
      this.pos.x = this.pos.x < mid ? b.minX - BODY_R - 0.3 : b.maxX + BODY_R + 0.3;
      if (Math.abs(this.speed) > 1) this.speed *= -0.15;
      break;
    }
    let impact = 0;
    if (push.hit) {
      const vx = Math.sin(this.heading) * this.speed;
      const vz = Math.cos(this.heading) * this.speed;
      const plen = Math.hypot(push.x, push.z) || 1;
      const into = -(vx * push.x + vz * push.z) / plen;
      if (into > 3.5) {
        impact = Math.abs(this.speed);
        this.speed *= -0.22;
        if (this.kind === "player" && impact > 18) this.hull -= impact > 26 ? 100 : 28;
      }
    }
    this.sync(dt);
    return impact;
  }
  sync(dt) {
    if (this.wrecked) return;
    const y = bridgeHeight(this.pos.x, this.pos.z);
    this.mesh.position.set(this.pos.x, y, this.pos.z);
    this.mesh.rotation.y = this.heading;
    const f = this.forward();
    const nose = bridgeHeight(this.pos.x + f.x * 1.6, this.pos.z + f.z * 1.6);
    const tail = bridgeHeight(this.pos.x - f.x * 1.6, this.pos.z - f.z * 1.6);
    this.mesh.rotation.x = Math.atan2(tail - nose, 3.2);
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
  actor.pos.y = groundHeight(actor.pos.x, actor.pos.z);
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

const LANE = PITCH / 2 - ROAD / 4;
const TURN = 8;
const LOOP = (2 * (LANE - TURN) + (Math.PI * TURN) / 2) * 4;

export class Traffic {
  constructor(car, i, j, r) {
    this.car = car;
    car.kind = "traffic";
    this.c = blockCenter(i, j);
    this.t = r() * LOOP;
    this.active = true;
    this.speed = 0;
    this.place(0);
    car.heading = this.tangent();
  }
  pointAt(t) {
    const h = LANE, r = TURN;
    const straight = 2 * (h - r);
    const arc = (Math.PI * r) / 2;
    const side = straight + arc;
    const peri = side * 4;
    t = ((t % peri) + peri) % peri;
    const s = Math.floor(t / side);
    const u = t - s * side;
    const dirs = [
      { dx: 1, dz: 0, x: -(h - r), z: -h, cx: h - r, cz: -(h - r), a0: -Math.PI / 2 },
      { dx: 0, dz: 1, x: h, z: -(h - r), cx: h - r, cz: h - r, a0: 0 },
      { dx: -1, dz: 0, x: h - r, z: h, cx: -(h - r), cz: h - r, a0: Math.PI / 2 },
      { dx: 0, dz: -1, x: -h, z: h - r, cx: -(h - r), cz: -(h - r), a0: Math.PI },
    ];
    const d = dirs[s];
    if (u <= straight) return [d.x + d.dx * u, d.z + d.dz * u];
    const ang = d.a0 + (u - straight) / r;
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
    const target = clear ? (fast ? 29 : 10) : 0;
    this.speed += Math.sign(target - this.speed) * Math.min(Math.abs(target - this.speed), (clear ? (fast ? 5 : 1.7) : 18) * dt);
    this.t += this.speed * dt;
    this.place();
    car.speed = this.speed;
    car.heading = this.tangent();
    car.sync(dt);
  }
}

export class Brawler {
  constructor(scene, x, z, color = 0xe9e4d8, slot = 0, extra = null) {
    this.model = extra?.model || makeRobed(color);
    this.pos = new THREE.Vector3(x, 0, z);
    this.heading = 0;
    this.boss = !!extra?.boss;
    this.hp = extra?.hp ?? (this.boss ? 240 : 130);
    this.slot = slot;
    this.state = "ok";
    this.vx = 0;
    this.vz = 0;
    this.fallen = 0;
    this.downT = 0;
    this.hitCd = 0;
    this.cool = 0.35 + slot * 0.22;
    this.stagger = 0;
    this.gun = !!extra?.gun;
    if (this.gun) {
      const pistol = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.32), new THREE.MeshLambertMaterial({ color: 0x14161a }));
      pistol.position.set(0.22, 1.05, 0.28);
      this.model.body.add(pistol);
    }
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
    this.pos.y = groundHeight(this.pos.x, this.pos.z);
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
      this.pos.y = groundHeight(this.pos.x, this.pos.z);
      m.root.position.copy(this.pos);
      m.root.rotation.y = this.heading;
      m.animate(dt, 0);
      if (this.state === "hurt") m.body.rotation.x = 0.28;
      return;
    }
    const pace = this.gun ? 6.6 : this.state === "hurt" ? 2.05 : 3.5;
    const nd = d || 1;
    const side = (this.slot - 2) * 1.25;
    const rx = Math.cos(this.heading), rz = -Math.sin(this.heading);
    const hold = this.gun ? 8 : 1.05;
    const gx = player.x - (dx / nd) * hold + rx * side;
    const gz = player.z - (dz / nd) * hold + rz * side;
    const gx0 = gx - this.pos.x, gz0 = gz - this.pos.z, gd = Math.hypot(gx0, gz0);
    if (d > (this.gun ? 9.2 : 1.35)) {
      this.pos.x += (gx0 / (gd || 1)) * pace * dt;
      this.pos.z += (gz0 / (gd || 1)) * pace * dt;
      resolveCircle(this.pos, 0.4);
      this.pos.y = groundHeight(this.pos.x, this.pos.z);
      m.root.position.copy(this.pos);
      m.animate(dt, pace);
    } else if (this.gun && d < 5.2) {
      this.pos.x -= (dx / nd) * pace * 0.45 * dt;
      this.pos.z -= (dz / nd) * pace * 0.45 * dt;
      resolveCircle(this.pos, 0.4);
      this.pos.y = groundHeight(this.pos.x, this.pos.z);
      m.root.position.copy(this.pos);
      m.animate(dt, pace * 0.5);
    } else {
      m.animate(dt, 0);
      if (!this.gun && this.cool <= 0) {
        this.cool = 0.82 + Math.random() * 0.28;
        m.punchT = 0.25;
        onHitPlayer(this.boss ? 16 : 11);
      }
    }
    if (this.state === "hurt") m.body.rotation.x = 0.28;
  }
}

export class Guard {
  constructor(scene, points, face = null) {
    this.model = makeHuman({ coat: 0x1c2430, pants: 0x1a1c22, hat: false, hair: 0x2a2420, outfit: "jacket" });
    this.points = points;
    this.face = face;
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
    if (this.face != null && speed === 0) this.heading = this.face;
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
