export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function fmt(str) {
  const out = [];
  str.split(/(\*[^*]+\*)/g).forEach((part) => {
    if (!part) return;
    if (part.startsWith("*") && part.endsWith("*")) out.push(h("em", {}, part.slice(1, -1)));
    else out.push(document.createTextNode(part));
  });
  return out;
}

const $ = {};

export function init(root) {
  $.missionTitle = h("div", { class: "m-title" });
  $.objective = h("div", { class: "m-obj" });
  $.timer = h("div", { class: "m-timer hidden" });
  $.mission = h("div", { id: "mission", class: "hidden" }, $.missionTitle, $.objective, $.timer);

  $.coverBar = h("i");
  $.coverVal = h("span", { class: "val" });
  $.cover = h("div", { class: "stat" }, h("span", { class: "lbl" }, "Cover"), h("div", { class: "bar" }, $.coverBar), $.coverVal);
  $.healthBar = h("i");
  $.health = h("div", { class: "stat hidden health" }, h("span", { class: "lbl" }, "Health"), h("div", { class: "bar" }, $.healthBar));
  $.evidence = h("div", { class: "stat ev" }, "");
  $.stats = h("div", { id: "stats" }, $.cover, $.health, $.evidence);

  $.minimap = h("canvas", { id: "minimap", width: 200, height: 200 });
  $.speed = h("div", { id: "speed", class: "hidden" });
  $.prompt = h("div", { id: "prompt", class: "hidden" });
  $.detect = h("div", { id: "detect", class: "hidden" }, h("span", {}, "SUSPICION"), h("div", { class: "bar" }, h("i")));
  $.progress = h("div", { id: "progress", class: "hidden" }, h("div", { class: "bar" }, h("i")));
  $.toasts = h("div", { id: "toasts" });
  $.pops = h("div", { id: "pops" });
  $.worldMap = h("canvas", { id: "worldmap", width: 800, height: 800 });
  $.mapHint = h("div", { id: "map-hint" }, "Scroll or + / − to zoom", h("span", {}, "M to close"));
  $.mapScreen = h("div", { id: "map-screen", class: "hidden" }, $.worldMap, $.mapHint);
  $.overlay = h("div", { id: "overlay", class: "hidden" });
  const gear = h("span", { class: "gear", "aria-hidden": "true" });
  gear.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.02 7.02 0 0 0-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.56-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.6.22l2.39-.96c.5.38 1.04.7 1.63.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.56 1.63-.94l2.39.96c.22.09.47 0 .6-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>';
  $.menuHint = h("div", { id: "menu-hint" }, gear, h("kbd", {}, "Esc"));
  $.cash = h("div", { id: "cash" }, "$0");
  $.wanted = h("div", { id: "wanted", class: "hidden" });
  $.weaponName = h("div", { id: "weapon-name" }, "Fists");
  $.wheel = h("div", { id: "wheel", class: "hidden" });
  $.bark = h("div", { id: "bark", class: "hidden" }, h("div", { class: "who" }), h("div", { class: "line" }));
  $.hud = h("div", { id: "hud" }, $.mission, $.stats, $.minimap, $.speed, $.prompt, $.detect, $.progress, $.cash, $.wanted, $.weaponName, $.menuHint);
  $.barTop = h("div", { class: "bar-top" });
  $.barBot = h("div", { class: "bar-bot" });
  $.where = h("div", { id: "where" });
  $.subName = h("div", { class: "who" });
  $.subText = h("div", { class: "line" });
  $.sub = h("div", { class: "sub hidden" }, $.subName, $.subText);
  $.choices = h("div", { id: "choices", class: "hidden" });
  $.fade = h("div", { id: "fade" });
  $.cine = h("div", { id: "cine" }, $.barTop, $.barBot, $.where, $.sub, $.choices);
  root.append($.hud, $.wheel, $.bark, $.toasts, $.pops, $.mapScreen, $.cine, $.fade, $.overlay);
  return $;
}

export const worldMapCtx = () => $.worldMap.getContext("2d");

export function showMap(on) {
  $.mapScreen.classList.toggle("hidden", !on);
}

export const minimapCtx = () => $.minimap.getContext("2d");

export function setMission(title, objective) {
  $.missionTitle.textContent = title || "";
  setObjective(objective);
  $.mission.classList.toggle("hidden", !title);
  $.mission.classList.remove("flash");
  void $.mission.offsetWidth;
  $.mission.classList.add("flash");
}

export function setObjective(objective) {
  $.objective.replaceChildren(...[].concat(objective || []).map((l) => h("div", {}, ...fmt(l))));
}

export function setTimer(sec) {
  $.timer.classList.toggle("hidden", sec == null);
  if (sec != null) {
    const s = Math.max(0, Math.ceil(sec));
    $.timer.textContent = `Sunrise in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    $.timer.classList.toggle("urgent", s < 30);
  }
}

export function setCover(v) {
  $.coverBar.style.width = `${v}%`;
  $.coverVal.textContent = String(Math.round(v));
  $.cover.classList.toggle("low", v <= 25);
}

export function setHealth(v) {
  $.health.classList.toggle("hidden", v == null);
  if (v != null) $.healthBar.style.width = `${Math.max(0, v)}%`;
}

export function setEvidence(n) {
  $.evidence.textContent = n ? `${n} piece${n > 1 ? "s" : ""} of evidence  [Tab]` : "";
}

export function prompt(text) {
  $.prompt.classList.toggle("hidden", !text);
  if (text) $.prompt.textContent = text;
}

export function speed(v) {
  $.speed.classList.toggle("hidden", v == null);
  if (v != null) $.speed.textContent = `${Math.round(Math.abs(v) * 2.237)} mph`;
}

export function detect(v) {
  $.detect.classList.toggle("hidden", v == null || v <= 0);
  if (v != null) $.detect.querySelector("i").style.width = `${Math.min(1, v) * 100}%`;
}

export function progress(v) {
  $.progress.classList.toggle("hidden", v == null);
  if (v != null) $.progress.querySelector("i").style.width = `${Math.min(1, v) * 100}%`;
}

let barkTimer = 0;
export function bark(name, text) {
  $.bark.classList.remove("hidden");
  $.bark.querySelector(".who").textContent = name;
  $.bark.querySelector(".line").textContent = `"${text}"`;
  barkTimer = performance.now() + 4200;
}

export function tickBark() {
  if (!$.bark || $.bark.classList.contains("hidden")) return;
  if (performance.now() > barkTimer) $.bark.classList.add("hidden");
}

export function weaponWheel(items, selected, onPick) {
  if (!items) {
    $.wheel.classList.add("hidden");
    return;
  }
  $.wheel.replaceChildren(...items.map((item, i) => {
    const name = typeof item === "string" ? item : item.name;
    const locked = typeof item === "object" && item.locked;
    return h("button", {
      class: "slice" + (i === selected ? " on" : "") + (locked ? " locked" : ""),
      type: "button",
      "data-i": String(i),
      onclick: () => onPick?.(i),
    }, h("span", {}, String(i + 1)), name);
  }));
  $.wheel.classList.remove("hidden");
}

let purseOn = false;
function paintCash() {
  const n = Math.max(0, Math.floor(Number($.cash.dataset.n) || 0));
  $.cash.textContent = purseOn ? `You have $${n}` : `$${n}`;
  $.cash.classList.toggle("here", purseOn);
}
export function setCash(n) {
  $.cash.dataset.n = String(Math.max(0, Math.floor(n)));
  paintCash();
}
export function setWanted(n) {
  const stars = Math.max(0, Math.min(5, n | 0));
  $.wanted.classList.toggle("hidden", stars <= 0);
  $.wanted.textContent = stars ? `WANTED ${"★".repeat(stars)}` : "";
}

export function showPurse(on) {
  purseOn = !!on;
  paintCash();
}

export function weaponLabel(name) {
  $.weaponName.textContent = name || "";
  $.weaponName.classList.toggle("hidden", !name);
}

export function toast(msg, kind = "") {
  const t = h("div", { class: `toast ${kind}` }, msg);
  $.toasts.append(t);
  setTimeout(() => t.remove(), 3000);
}

export function killFlash(n) {
  const el = h("div", { class: "kill-pop" }, h("small", {}, "KILLS"), String(n));
  $.pops.append(el);
  setTimeout(() => el.remove(), 1300);
}

export function comboFlash(n, name) {
  const el = h("div", { class: "combo-pop" }, n > 1 ? `${n}  ${name.toUpperCase()}` : name.toUpperCase());
  $.pops.append(el);
  setTimeout(() => el.remove(), 900);
}

export function hideHud(hidden) {
  $.hud.classList.toggle("hidden", hidden);
}

export function cinema(on) {
  document.body.classList.toggle("in-cinema", on);
}

export function bars(v) {
  $.barTop.style.transform = `translateY(${(v - 1) * 100}%)`;
  $.barBot.style.transform = `translateY(${(1 - v) * 100}%)`;
}

export function fade(v) {
  $.fade.style.opacity = String(v);
}

export function where(text) {
  $.where.textContent = text;
  $.where.classList.remove("show");
  void $.where.offsetWidth;
  $.where.classList.add("show");
}

export function subtitle(name, text, kind = "") {
  if (text == null) {
    $.sub.classList.add("hidden");
    return;
  }
  $.sub.className = `sub ${kind}`;
  $.subName.textContent = name || "";
  $.subName.classList.toggle("hidden", !name);
  const narrating = kind === "cap" || kind === "warn";
  const body = narrating ? `(${text})` : name ? `"${text}"` : text;
  $.subText.replaceChildren(...fmt(body));
}

export function choices(labels) {
  if (!labels) {
    $.choices.classList.add("hidden");
    return;
  }
  $.choiceRows = labels.map((label, i) => {
    const fill = h("i", { class: "fill" });
    const row = h("div", {
      class: "opt",
      style: `animation-delay:${0.35 + i * 0.55}s`,
      "data-choice": String(i + 1),
      onpointerdown: (e) => { e.preventDefault(); $.onHold?.(i); },
    }, fill, h("span", { class: "k" }, String(i + 1)), h("span", { class: "t" }, label));
    row.fill = fill;
    return row;
  });
  $.choices.replaceChildren(
    h("div", { class: "ask", style: `animation-delay:${0.35 + labels.length * 0.55}s` }, "Hold a number, or hold the mouse on a choice"),
    ...$.choiceRows);
  $.choices.classList.remove("hidden");
}

export function onChoiceHold(fn) {
  $.onHold = fn;
}

export function choiceHold(i, v) {
  ($.choiceRows || []).forEach((r, k) => {
    r.fill.style.transform = `scaleX(${k === i ? v : 0})`;
    r.classList.toggle("held", k === i && v > 0);
  });
}

export function dialogueOpen() {
  return document.body.classList.contains("in-cinema");
}

export function overlay(...children) {
  $.overlay.replaceChildren(...children);
  $.overlay.classList.toggle("hidden", children.length === 0);
}

export function overlayOpen() {
  return !$.overlay.classList.contains("hidden");
}

export const controlsList = () =>
  h("div", { class: "controls" },
    ...[
      ["W A S D", "Walk, drive"],
      ["Mouse", "Look (click the game first)"],
      ["Shift", "Run"],
      ["Space", "Jump, handbrake, skip a line"],
      ["E", "Car door, rob, buy, pay the cover"],
      ["F / click", "Swing, or shoot"],
      ["G / right click", "Kick. Also when they are down."],
      ["Q", "Weapon wheel. Click one, or press 1 to 6."],
      ["Money", "Rob people. Spend it at the gun shop or the club."],
      ["Health", "Comes back if you are not hit."],
      ["H", "Horn"],
      ["1 2 3 4", "Hold to decide"],
      ["Tab", "What you have"],
      ["Y", "Sound"],
      ["M", "Map"],
      ["Esc", "Pause"],
    ].map(([k, v]) => h("div", { class: "row" }, h("kbd", {}, k), h("span", {}, v))));
