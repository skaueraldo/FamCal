import * as THREE from "three";
import { nodes, CAST } from "./story.js";
import { buildSet } from "./sets.js";

const VOICES = new Set(["jarvis", "sergeant"]);
const TYPE_CPS = 28;
const HOLD_TIME = 1.7;
const ease = (t) => t * t * (3 - 2 * t);

export function createCinema(ctx) {
  const { camera, ui, audio, keys } = ctx;
  let steps = [];
  let set = null;
  let nodeId = null;
  let shotCam = null, shotT = 0, shotDur = 9;
  let line = null;
  let choices = null;
  let hold = { i: -1, v: 0 };
  let mouseHold = -1;
  let fade = 0, bars = 0, barsTarget = 0;
  let clock = 0;
  const look = new THREE.Vector3();

  const api = {
    active: false,
    get node() { return nodeId; },
    get waitingChoice() { return !!choices; },
    play(id) {
      if (!api.active) {
        api.active = true;
        barsTarget = 1;
        ui.cinema(true);
      }
      queueNode(id);
    },
    skip() {
      if (!line) return;
      audio.hush();
      line.voiceDone = true;
      if (line.shown < line.text.length) line.shown = line.text.length;
      else line.t = line.hold;
    },
    mouseDown(i) { mouseHold = i; },
    mouseUp() { mouseHold = -1; },
    update,
  };

  function resolve(v) {
    return typeof v === "function" ? v(ctx.S) : v;
  }

  function queueNode(id) {
    const node = nodes[id];
    const lines = resolve(node.lines).filter(Boolean);
    const want = node.set || "here";
    steps.push({ type: "call", fn: () => (nodeId = id) });
    if (!set || set.name !== want) {
      if (set) steps.push({ type: "fade", to: 1, dur: 0.45 });
      else steps.push({ type: "fade", to: 1, dur: 0.3 });
      steps.push({ type: "call", fn: () => {
        set?.cleanup();
        set = buildSet(want, { ...ctx, node: id });
        shotCam = null;
        cut(lines[0]?.[2] || pickCam(lines[0]?.[0]) || "wide");
      } });
      steps.push({ type: "fade", to: 0, dur: 0.7 });
    }
    if (node.where) steps.push({ type: "call", fn: () => ui.where(node.where) });
    lines.forEach((l) => steps.push({ type: "line", l }));
    const cs = resolve(node.choices);
    if (cs.length === 1 && !cs[0].label) {
      steps.push({ type: "wait", t: 0.9 });
      steps.push({ type: "call", fn: () => apply(cs[0]) });
    } else {
      steps.push({ type: "wait", t: 1.1 });
      steps.push({ type: "choices", cs });
    }
  }

  function apply(c) {
    c.do?.(ctx.S);
    if (ctx.S.exposed) {
      steps = [{ type: "wait", t: 0.6 }, { type: "fade", to: 1, dur: 0.6 }, { type: "call", fn: () => { end(); ctx.onExposed(); } }];
      return;
    }
    const tail = [];
    if (c.say) tail.push(["perkins", c.say]);
    if (c.after) tail.push(...c.after);
    steps = tail.map((l) => ({ type: "line", l }));
    if (tail.length) steps.push({ type: "wait", t: 0.6 });
    if (c.finish) {
      steps.push({ type: "fade", to: 1, dur: 0.55 });
      steps.push({ type: "call", fn: () => { ctx.markEnding?.(); end(); ctx.onFinish?.(); } });
      return;
    }
    if (c.go) steps.push({ type: "call", fn: () => queueNode(c.go) });
    else {
      steps.push({ type: "fade", to: 1, dur: 0.5 });
      steps.push({ type: "call", fn: () => { end(); if (c.then) ctx.onThen(c.then); } });
      steps.push({ type: "fade", to: 0, dur: 0.6 });
    }
  }

  function end() {
    set?.cleanup();
    set = null;
    line = null;
    choices = null;
    nodeId = null;
    ui.subtitle(null);
    ui.choices(null);
    audio.hush();
    barsTarget = 0;
    ui.cinema(false);
    api.active = false;
    ctx.onEnd();
  }

  function pickCam(who) {
    if (!set || !who) return null;
    if (set.cams[who]) return who;
    return null;
  }

  function cut(name) {
    const c = set?.cams[name];
    if (!c || shotCam === c) return;
    shotCam = c;
    shotT = 0;
    shotDur = c.dur || 9;
    c.enter?.();
    look.copy(c.look);
  }

  function startLine(l) {
    const [who, text, cam] = l;
    const target = cam || (VOICES.has(who) ? null : pickCam(who));
    if (target) cut(target);
    const words = text.split(/\s+/).length;
    line = { who, text, shown: 0, t: 0, voiceDone: false, hold: 1.3 + words * 0.24 + (who === "~" || who === "!" ? 0.6 : 0) };
    audio.say(who, text, () => { if (line && line.text === text) line.voiceDone = true; });
  }

  function update(dt) {
    clock += dt;
    bars += (barsTarget - bars) * Math.min(1, dt * 3);
    ui.bars(bars);

    while (steps.length && !line && !choices) {
      const s = steps[0];
      if (s.type === "call") { steps.shift(); s.fn(); continue; }
      if (s.type === "line") { steps.shift(); startLine(s.l); break; }
      if (s.type === "wait") { s.t -= dt; if (s.t <= 0) steps.shift(); break; }
      if (s.type === "fade") {
        s.from ??= fade;
        s.k = (s.k || 0) + dt / s.dur;
        fade = s.from + (s.to - s.from) * Math.min(1, s.k);
        if (s.k >= 1) steps.shift();
        break;
      }
      if (s.type === "choices") {
        steps.shift();
        choices = s.cs;
        hold = { i: -1, v: 0 };
        if (set?.cams.choice) cut("choice");
        ui.subtitle(null);
        ui.choices(choices.map((c) => c.label), clock);
        break;
      }
    }
    ui.fade(fade);

    if (line) {
      line.shown = Math.min(line.text.length, line.shown + dt * TYPE_CPS);
      if (line.shown >= line.text.length) line.t += dt;
      ui.subtitle(line.who === "~" || line.who === "!" ? null : CAST[line.who] || line.who, line.text.slice(0, Math.floor(line.shown)), line.who === "!" ? "warn" : line.who === "~" ? "cap" : VOICES.has(line.who) ? "voice" : "");
      const heard = line.voiceDone || line.t >= line.hold + 6;
      if (line.t >= line.hold && heard) { line = null; ui.subtitle(null); }
    }

    if (choices) {
      let want = mouseHold;
      for (let i = 0; i < choices.length; i++) if (keys.has(`Digit${i + 1}`) || keys.has(`Numpad${i + 1}`)) want = i;
      if (want !== hold.i) hold = { i: want, v: 0 };
      if (want >= 0) hold.v += dt / HOLD_TIME;
      ui.choiceHold(hold.i, Math.min(1, hold.v));
      if (want >= 0 && hold.v >= 1) {
        const c = choices[want];
        choices = null;
        mouseHold = -1;
        ui.choices(null);
        audio.sfx("select");
        apply(c);
      }
    }

    if (set) {
      animateActors(dt);
      set.tick?.(dt);
    }
    if (shotCam) {
      shotT += dt;
      const k = ease(Math.min(1, shotT / shotDur));
      if (shotCam.eye2) camera.position.lerpVectors(shotCam.eye, shotCam.eye2, k);
      else camera.position.copy(shotCam.eye);
      if (shotCam.snap) look.copy(shotCam.look);
      else look.lerp(shotCam.look, Math.min(1, dt * 4));
      camera.position.y += Math.sin(clock * 0.7) * 0.012;
      camera.lookAt(look);
      if (camera.fov !== shotCam.fov) { camera.fov = shotCam.fov; camera.updateProjectionMatrix(); }
    }
  }

  function animateActors(dt) {
    const speaking = line && line.shown < line.text.length ? line.who : null;
    for (const [key, m] of Object.entries(set.actors)) {
      if (!m.head) continue;
      const seed = key.length * 1.7;
      const talk = speaking === key;
      m.head.rotation.x = talk ? Math.sin(clock * 9 + seed) * 0.06 - 0.02 : Math.sin(clock * 0.6 + seed) * 0.03;
      m.head.rotation.y = Math.sin(clock * 0.37 + seed) * (talk ? 0.12 : 0.06);
      if (talk && !m.posed && key !== "perkins") m.armL.rotation.x = -0.25 - Math.max(0, Math.sin(clock * 2.3 + seed)) * 0.35;
    }
  }

  return api;
}

export function restoreFov(camera) {
  if (camera.fov !== 65) { camera.fov = 65; camera.updateProjectionMatrix(); }
}
