// 손으로 해 보는 실험 화면. 암호 계산은 script.js의 함수를 그대로 씁니다.
const q = (s) => document.querySelector(s);
const qa = (s) => [...document.querySelectorAll(s)];
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

let bombeCache = null;
const plainSearch = searchCrib;
searchCrib = (c, w, order) => { const r = plainSearch(c, w, order); bombeCache = { ...r, order: order.join() }; return r; };

/* 탭 */
function showLab() {
  const id = qa(".lab-section").some((s) => s.id === location.hash.slice(1)) ? location.hash.slice(1) : "scytale";
  qa(".lab-section").forEach((s) => s.classList.toggle("on", s.id === id));
  qa(".section-nav a").forEach((a) => a.setAttribute("aria-current", String(a.hash === `#${id}`)));
  window.scrollTo(0, 0);
  if (id === "scytale") drawRod();
  if (id === "bombe") drawSlide();
}

/* 스키테일: 띠가 막대에 감기고 풀림 */
let rodMode = "encode";
let wound = true;
let rodTimer = 0;
function drawRod() {
  const box = q("#rod");
  if (!box.clientWidth) return;
  const columns = Math.max(2, Number(q("#scytale-columns").value) || 5);
  const text = q("#scytale-input").value;
  const result = rodMode === "encode" ? scytaleEncode(text, columns) : scytaleDecode(text, columns);
  const all = columnSequence(result.grid);
  const total = all.length;
  const limit = 72;
  const grid = total > limit ? (rodMode === "encode" ? scytaleEncode(result.clean.slice(0, limit), columns) : scytaleDecode(result.clean.slice(0, limit), columns)).grid : result.grid;
  const seq = columnSequence(grid);
  const rows = grid.length;
  const W = box.clientWidth;
  const cw = Math.min(64, (W - 72) / columns);
  const th = Math.max(13, Math.min(34, 238 / Math.max(rows, 1)));
  const rodH = Math.max(90, rows * th + 20);
  const x0 = (W - cw * columns) / 2;
  const sw = W < 500 ? 21 : 27;
  const per = Math.max(1, Math.floor((W - 16) / sw));
  const stripTop = rodH + 44;

  if (box.dataset.n !== `${seq.length}`) {
    box.dataset.n = seq.length;
    box.innerHTML = "";
    box.append(make("div", "wood"), make("div", "bands"), make("p", "strip-title"), make("div", "slots"), make("div", "tiles"));
    seq.forEach(() => box.lastChild.append(make("span", "tile")));
  }
  const [wood, bands, title, slots, tiles] = box.children;
  Object.assign(wood.style, { left: `${Math.max(4, x0 - 34)}px`, width: `${Math.min(W - 8, cw * columns + 68)}px`, height: `${rodH}px` });
  bands.innerHTML = "";
  for (let c = 0; c < columns; c += 1) {
    const band = make("i", c % 2 ? "odd" : "");
    Object.assign(band.style, { left: `${x0 + c * cw}px`, width: `${cw - 2}px`, height: `${rodH}px` });
    bands.append(band);
  }
  bands.classList.toggle("off", !wound);
  title.style.top = `${rodH + 12}px`;
  title.textContent = wound ? "막대를 따라 가로로 읽어 보세요" : "풀어낸 띠: 앞에서부터 읽으면 암호문";
  slots.innerHTML = "";
  seq.forEach((cell, k) => {
    const slot = make("i");
    Object.assign(slot.style, { left: `${8 + (k % per) * sw}px`, top: `${stripTop + Math.floor(k / per) * 36}px`, width: `${sw - 2}px` });
    slots.append(slot);
    const tile = tiles.children[k];
    tile.textContent = cell.char;
    tile.className = `tile ${cell.column % 2 ? "odd" : ""} ${wound ? "on-rod" : ""}`;
    const x = wound ? x0 + cell.column * cw + (cell.row / Math.max(rows, 1)) * 6 : 8 + (k % per) * sw;
    const y = wound ? 10 + cell.row * th : stripTop + Math.floor(k / per) * 36;
    tile.style.width = `${wound ? cw - 8 : sw - 2}px`;
    tile.style.height = `${wound ? th - 1 : 34}px`;
    tile.style.fontSize = `${wound ? Math.max(13, Math.min(20, th - 2)) : 18}px`;
    tile.style.transform = `translate(${x}px, ${y}px)`;
    tile.style.transitionDelay = calm() ? "0s" : `${k * 18}ms`;
  });
  box.style.height = `${stripTop + Math.ceil(seq.length / per) * 36 + 4}px`;
  q("#rod-info").textContent = `한 바퀴에 ${rows}글자, ${columns}바퀴${total > limit ? ` (그림은 앞 ${limit}글자)` : ""}`;
}
function playRod(mode) {
  rodMode = mode;
  clearTimeout(rodTimer);
  wound = mode === "encode";
  const tiles = q("#rod .tiles");
  if (tiles) tiles.classList.add("still");
  drawRod();
  rodTimer = setTimeout(() => { const t = q("#rod .tiles"); if (t) t.classList.remove("still"); wound = !wound; drawRod(); }, 700);
}
function initRod() {
  q("#scytale-encode").addEventListener("click", () => playRod("encode"));
  q("#scytale-decode").addEventListener("click", () => playRod("decode"));
  q("#scytale-example").addEventListener("click", () => { rodMode = "encode"; wound = true; drawRod(); });
  q('[data-reuse="scytale-output scytale-input"]').addEventListener("click", () => { rodMode = "decode"; wound = false; updateScytale("decode"); drawRod(); });
  ["#scytale-input", "#scytale-columns"].forEach((s) => q(s).addEventListener("input", () => { updateScytale(rodMode); drawRod(); }));
  const turn = (d) => {
    const input = q("#scytale-columns");
    input.value = Math.min(12, Math.max(2, (Number(input.value) || 5) + d));
    updateScytale(rodMode);
    drawRod();
  };
  q("#thick").addEventListener("click", () => turn(-1));
  q("#thin").addEventListener("click", () => turn(1));
}

/* 시저: 원판 돌리기 */
let diskAngle = 0;
let diskShift = null;
let pick = "A";
const STEP = 360 / 26;
const shiftNow = () => Number(q("#caesar-shift").value);
function setShift(k) {
  const input = q("#caesar-shift");
  input.value = mod(k, 26);
  input.dispatchEvent(new Event("input"));
}
function buildWheel() {
  const ring = (r, cls) => alphabet.split("").map((c, i) => `<g transform="rotate(${i * STEP})"><text class="${cls}" data-c="${c}" y="${-r}">${c}</text></g>`).join("");
  const ticks = alphabet.split("").map((_, i) => `<line transform="rotate(${(i + 0.5) * STEP})" y1="-194" y2="-108"/>`).join("");
  q("#wheel").innerHTML = `<svg viewBox="-200 -200 400 400" role="img" aria-label="시저 암호 원판. 바깥은 원문 글자, 안쪽은 암호 글자"><circle r="194" class="outer"/><circle r="153" class="inner"/><g class="ticks">${ticks}</g><path class="sel" d="M-20,-193 A194,194 0 0 1 20,-193 L12,-116 L-12,-116 Z"/>${ring(174, "po")}<g id="disk">${ring(136, "ci")}</g><circle r="106" class="hub"/><text class="hub-k" y="-6"></text><text class="hub-t" y="28">칸 밀기</text></svg><div class="row center"><button type="button" class="button big" data-k="-1">◀ 한 칸 덜</button><button type="button" class="button big" data-k="1">한 칸 더 ▶</button></div>`;
  const svg = q("#wheel svg");
  let start = null;
  const angle = (e) => { const b = svg.getBoundingClientRect(); return Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2) * 180 / Math.PI; };
  svg.addEventListener("pointerdown", (e) => { start = { a: angle(e), k: shiftNow(), c: e.target.dataset.c, cls: e.target.getAttribute("class"), moved: false }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener("pointermove", (e) => {
    if (!start) return;
    let d = angle(e) - start.a;
    d = mod(d + 180, 360) - 180;
    const n = Math.round(-d / STEP);
    if (n) start.moved = true;
    if (mod(start.k + n, 26) !== shiftNow()) setShift(start.k + n);
  });
  svg.addEventListener("pointerup", () => {
    if (start && !start.moved && start.c) {
      pick = start.cls === "ci" ? caesarShiftChar(start.c, -shiftNow()) : start.c;
      drawWheel();
    }
    start = null;
  });
  qa("#wheel [data-k]").forEach((b) => b.addEventListener("click", () => setShift(shiftNow() + Number(b.dataset.k))));
}
function drawWheel() {
  const k = shiftNow();
  if (diskShift === null) diskAngle = -k * STEP;
  else diskAngle -= (mod(k - diskShift + 13, 26) - 13) * STEP;
  diskShift = k;
  q("#disk").style.transform = `rotate(${diskAngle}deg)`;
  q("#wheel .sel").setAttribute("transform", `rotate(${charToIndex(pick) * STEP})`);
  q("#wheel .hub-k").textContent = k;
  q("#caesar-shift-value").textContent = k;
  q("#wheel-say").textContent = `바깥 ${josa(pick, "을", "를")} ${k}칸 밀면 안쪽 ${josa(caesarShiftChar(pick, k), "이", "가")} 됩니다. 원판을 손으로 돌려 보세요.`;
}
function initCaesar() {
  buildWheel();
  q("#caesar-shift").addEventListener("input", drawWheel);
  q("#caesar-example").addEventListener("click", drawWheel);
  q("#caesar-ranking").addEventListener("click", (e) => {
    const row = e.target.closest(".rank-item");
    if (!row) return;
    setShift(Number(row.lastElementChild.textContent.replace(/\D/g, "")));
    q("#caesar-decode").click();
    q("#caesar .stage").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
  });
  pick = onlyLetters(q("#caesar-input").value)[0] || "A";
  drawWheel();
}

/* 비제네르: 열쇠 글자 돌리기 */
let vMode = "encode";
let vPick = 0;
function drawVigenere() {
  const key = onlyLetters(q("#vigenere-key").value);
  const dials = q("#dials");
  dials.innerHTML = key.slice(0, 10).split("").map((c, i) => `<span class="dial"><button type="button" data-i="${i}" data-d="1" aria-label="${i + 1}번째 열쇠 글자 올리기">▲</button><b>${c}</b><button type="button" data-i="${i}" data-d="-1" aria-label="${i + 1}번째 열쇠 글자 내리기">▼</button></span>`).join("")
    + '<span class="dial len"><button type="button" data-len="1">+ 글자</button><button type="button" data-len="-1">− 글자</button></span>';
  const pairs = vigenereTransform(q("#vigenere-input").value, key, vMode === "encode" ? 1 : -1).pairs.slice(0, 48);
  vPick = Math.min(vPick, Math.max(0, pairs.length - 1));
  const names = vMode === "encode" ? ["평문", "열쇠", "암호문"] : ["암호문", "열쇠", "평문"];
  q("#vgrid").innerHTML = pairs.length ? `<div class="vcol head"><span>${names[0]}</span><span>${names[1]}</span><span>${names[2]}</span></div>` + pairs.map((p, i) => `<button type="button" class="vcol" data-p="${i}" aria-pressed="${i === vPick}"><span>${p.input}</span><span>${p.key}</span><span>${p.output}</span></button>`).join("") : "";
  const p = pairs[vPick];
  if (!p) { q("#vruler").innerHTML = "<p>영문 문장과 열쇠말을 넣어 주세요.</p>"; return; }
  const plain = vMode === "encode" ? p.input : p.output;
  q("#vruler").innerHTML = `<p><b>${p.key}</b>${josa(p.key, "은", "는").slice(1)} ${p.shift}칸입니다. ${vMode === "encode" ? `평문 <b>${p.input}</b>${josa(p.input, "을", "를").slice(1)} ${p.shift}칸 밀면 <b>${p.output}</b>` : `암호문 <b>${p.input}</b>${josa(p.input, "을", "를").slice(1)} ${p.shift}칸 되돌리면 <b>${p.output}</b>`}</p><div class="ruler">${alphabet.split("").map((c) => `<span class="${c === plain ? "on" : ""}"><i>${c}</i><i>${caesarShiftChar(c, p.shift)}</i></span>`).join("")}</div>`;
}
function setKey(key) {
  q("#vigenere-key").value = key;
  updateVigenere(vMode);
  drawVigenere();
}
function initVigenere() {
  q("#dials").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const key = onlyLetters(q("#vigenere-key").value).split("");
    if (b.dataset.len) {
      if (b.dataset.len === "1" && key.length < 10) key.push("A");
      if (b.dataset.len === "-1" && key.length > 1) key.pop();
    } else key[b.dataset.i] = caesarShiftChar(key[b.dataset.i], Number(b.dataset.d));
    setKey(key.join(""));
  });
  q("#vgrid").addEventListener("click", (e) => { const b = e.target.closest("[data-p]"); if (b) { vPick = Number(b.dataset.p); drawVigenere(); } });
  q("#vigenere-encode").addEventListener("click", () => { vMode = "encode"; drawVigenere(); });
  q("#vigenere-decode").addEventListener("click", () => { vMode = "decode"; drawVigenere(); });
  q("#vigenere-example").addEventListener("click", () => { vMode = "encode"; drawVigenere(); });
  q('[data-reuse="vigenere-output vigenere-input"]').addEventListener("click", () => { vMode = vMode === "encode" ? "decode" : "encode"; updateVigenere(vMode); drawVigenere(); });
  ["#vigenere-input", "#vigenere-key"].forEach((s) => q(s).addEventListener("input", () => { updateVigenere(vMode); drawVigenere(); }));
  drawVigenere();
}

/* 에니그마: 자판을 누르면 램프가 켜짐 */
const QWERTZ = ["QWERTZUIO", "ASDFGHJK", "PYXCVBNML"];
let typed = "";
function drawEnigma() {
  const settings = getEnigmaSettings();
  const built = createEnigmaMachine(settings.order, settings.positions, settings.plugboard);
  let frame = null;
  let out = "";
  if (!built.error) for (const c of typed) { frame = enigmaLetter(c, built.machine); out += frame.output; }
  const windows = frame ? frame.after.split("") : settings.positions;
  qa("#enigma .rotor").forEach((r, i) => { r.querySelector(".window").textContent = windows[i]; });
  qa("#lamps span").forEach((l) => l.classList.toggle("on", !!frame && l.textContent === frame.output));
  q("#typed").textContent = typed.slice(-24) || "아직 없음";
  q("#lit").textContent = out.slice(-24) || "아직 없음";
  const p = frame && frame.path;
  const steps = [["자판", p?.input], ["플러그보드", p?.plug], ["오른쪽 로터", p?.right], ["가운데 로터", p?.middle], ["왼쪽 로터", p?.left], ["반사판", p?.reflector], ["로터 셋을 거꾸로", p?.back], ["플러그보드를 지나 램프", p?.output]];
  q("#route").innerHTML = built.error ? `<li class="err">${built.error}</li>` : steps.map(([n, v], i) => `<li class="${p ? "on" : ""}" style="animation-delay:${i * 90}ms"><span>${n}</span><b>${v || "·"}</b></li>`).join("");
}
function press(c) { typed += c; drawEnigma(); }
function initEnigma() {
  qa("#enigma .rotor").forEach((r) => r.querySelector(".turn").after(make("b", "window", "A")));
  q("#lamps").innerHTML = QWERTZ.map((row) => `<div>${row.split("").map((c) => `<span>${c}</span>`).join("")}</div>`).join("");
  q("#keys").innerHTML = QWERTZ.map((row) => `<div>${row.split("").map((c) => `<button type="button">${c}</button>`).join("")}</div>`).join("");
  q("#keys").addEventListener("click", (e) => { if (e.target.matches("button")) press(e.target.textContent); });
  qa("[data-turn]").forEach((b) => b.addEventListener("click", () => {
    const input = q(`#enigma-${b.dataset.turn}-position`);
    const shown = qa("#enigma .window").map((w) => w.textContent);
    qa('#enigma [id$="-position"]').forEach((el, i) => { el.value = shown[i]; });
    input.value = indexToChar(charToIndex(input.value) + Number(b.dataset.d));
    typed = "";
    updateEnigma();
    drawEnigma();
  }));
  qa("#enigma .stage select, #enigma .stage input").forEach((el) => el.addEventListener("input", () => { typed = ""; updateEnigma(); drawEnigma(); }));
  q("#type-clear").addEventListener("click", () => { typed = ""; drawEnigma(); });
  ["#enigma-example", "#enigma-reset"].forEach((s) => q(s).addEventListener("click", () => { typed = ""; drawEnigma(); }));
  document.addEventListener("keydown", (e) => {
    if (!q("#enigma").classList.contains("on") || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (/^Key[A-Z]$/.test(e.code)) press(e.code.slice(3));
  });
  drawEnigma();
}

/* 봄브: 크립을 밀어 보기 */
let offset = 0;
const bombeOrder = () => ["left", "middle", "right"].map((s) => q(`#bombe-${s}-rotor`).value).join();
function drawSlide() {
  const cipher = onlyLetters(q("#bombe-ciphertext").value);
  const crib = onlyLetters(q("#bombe-crib").value);
  const max = cipher.length - crib.length;
  const box = q("#slide");
  if (!cipher || !crib || max < 0) { box.innerHTML = ""; q("#bombe").classList.add("before"); q("#verdict").textContent = "암호문과, 그보다 짧은 낱말을 영문으로 넣어 주세요."; q("#offset-now").textContent = ""; return; }
  offset = Math.min(Math.max(offset, 0), max);
  const clash = (o) => [...crib].some((c, i) => c === cipher[o + i]);
  const fresh = bombeCache && bombeCache.cleanCipher === cipher && bombeCache.cleanCrib === crib && bombeCache.order === bombeOrder();
  const found = fresh ? bombeCache.alignments[offset] : null;
  const same = new Set(bombeOrder().split(",")).size < 3;
  q("#bombe").classList.toggle("before", !fresh);
  const kind = (o) => (clash(o) ? "bad" : !fresh || !bombeCache.alignments[o] ? "todo" : bombeCache.alignments[o].candidates.length ? "good" : "none");
  const kindName = { bad: "같은 글자가 만나 버린 자리", todo: "아직 찾아보지 않은 자리", good: "맞는 창 위치를 찾은 자리", none: "맞는 창 위치가 없는 자리" };
  const cells = (f) => [...cipher].map((_, i) => f(i)).join("");
  box.innerHTML = `<div class="tracks"><div class="track" style="--n:${cipher.length}">${cells((i) => `<span class="${i >= offset && i < offset + crib.length && crib[i - offset] === cipher[i] ? "clash" : ""}">${cipher[i]}</span>`)}</div><div class="track crib" style="--n:${cipher.length}">${cells((i) => { const c = crib[i - offset]; return c ? `<span class="in ${c === cipher[i] ? "clash" : ""}">${c}</span>` : "<span></span>"; })}</div></div><div class="pips">${Array.from({ length: max + 1 }, (_, o) => `<button type="button" data-o="${o}" class="${kind(o)}" aria-pressed="${o === offset}" aria-label="${o}칸 옮김, ${kindName[kind(o)]}">${o}</button>`).join("")}</div>`;
  const tracks = box.firstElementChild;
  const at = tracks.firstElementChild.children[offset];
  tracks.scrollLeft = at.offsetLeft - tracks.firstElementChild.offsetLeft - 20;
  q("#offset-now").textContent = `${offset}칸 옮김`;
  const v = q("#verdict");
  v.className = kind(offset);
  if (clash(offset)) {
    const i = [...crib].findIndex((c, n) => c === cipher[offset + n]);
    v.textContent = `위와 아래 칸에 똑같은 글자가 있어요(${crib[i]}). 에니그마는 글자를 자기 자신으로 바꾸지 못하므로 이 자리는 버립니다.`;
  } else if (same) v.textContent = "세 로터를 서로 다른 것으로 골라 주세요.";
  else if (!found) v.textContent = "같은 글자가 만난 칸이 없어요. 탐색 실행을 누르면 맞는 창 위치를 찾아봅니다.";
  else v.textContent = found.candidates.length ? `맞는 창 위치를 찾았어요. ${found.candidates.join(", ")}에서 시작하면 ${josa(crib, "이", "가")} ${ro(found.segment)} 바뀝니다.` : "같은 글자가 만난 칸은 없어요. 그런데 창 위치를 모두 넣어 봐도 맞는 것이 없어요.";
}
function initBombe() {
  const go = (o) => { offset = o; drawSlide(); };
  q("#slide-left").addEventListener("click", () => go(offset - 1));
  q("#slide-right").addEventListener("click", () => go(offset + 1));
  const box = q("#slide");
  box.addEventListener("click", (e) => { if (e.target.dataset.o !== undefined) go(Number(e.target.dataset.o)); });
  let drag = null;
  box.addEventListener("pointerdown", (e) => { const t = e.target.closest(".crib"); if (t) { drag = { x: e.clientX, o: offset, w: t.firstElementChild.getBoundingClientRect().width }; box.setPointerCapture(e.pointerId); } });
  box.addEventListener("pointermove", (e) => { if (drag) { const o = drag.o + Math.round((e.clientX - drag.x) / drag.w); if (o !== offset) go(o); } });
  box.addEventListener("pointerup", () => { drag = null; });
  ["#bombe-ciphertext", "#bombe-crib", "#bombe-left-rotor", "#bombe-middle-rotor", "#bombe-right-rotor"].forEach((s) => q(s).addEventListener("input", drawSlide));
  // 탐색을 마치면 맞는 창 위치를 찾은 자리로 옮겨 보여 줍니다.
  ["#bombe-run", "#bombe-example"].forEach((s) => q(s).addEventListener("click", () => {
    const hit = bombeCache ? bombeCache.alignments.findIndex((a) => a.candidates.length) : -1;
    if (hit >= 0) offset = hit;
    drawSlide();
  }));
  bombeCache = null; // 처음에는 직접 밀어 보고, 탐색 실행을 눌러야 결과가 나옵니다.
  drawSlide();
}

/* 튜링 머신: 테이프 칸을 눌러 바꾸고, 지금 쓰는 규칙 표시 */
function tmExtra() {
  const preset = currentTmPreset();
  const read = tmRead(tmState.head);
  const rule = tmState.halted ? null : preset.transitions[tmState.state]?.[read];
  const say = () => {
    const at = `'${tmState.state}' 상태에서 ${josa(symName(read), "을", "를")}`;
    if (tmState.halted && tmState.state !== preset.accept) return `규칙에 없는 글자라서 기계가 멈췄습니다. 이 기계는 ${preset.reads}`;
    if (tmState.halted && tmState.presetKey === "selfMapCheck") {
      return [...tmState.tape.values()].includes("!") ? "기계가 멈췄습니다. !가 적혔으니 같은 글자가 만난 것이고, 이 자리는 버립니다." : "기계가 멈췄습니다. !가 없으니 두 글자가 서로 다릅니다. 이 자리는 버리지 않고 더 살펴봅니다.";
    }
    if (tmState.halted) return "기계가 멈췄습니다. 리셋을 누르면 처음 테이프로 돌아갑니다.";
    return rule ? `${at} 읽으면 ${josa(symName(rule.write), "을", "를")} 쓰고 ${moveSay[rule.move]}. 다음 상태는 '${rule.next}'입니다.` : `${at} 읽는 규칙이 없습니다. 한 단계를 누르면 멈춥니다.`;
  };
  q("#tm-say").textContent = say();
  qa("#tm-table .trace-row").forEach((row) => row.classList.toggle("now", !tmState.halted && row.children[0].textContent === tmState.state && row.children[1].textContent === symName(read)));
  qa("#tm-tape .tape-cell").forEach((c) => { c.setAttribute("role", "button"); c.tabIndex = 0; });
  const now = q("#tm-tape .tape-cell.active");
  const tape = q("#tm-tape");
  if (now) tape.scrollLeft = now.offsetLeft - tape.clientWidth / 2;
}
const plainTm = renderTm;
renderTm = () => { plainTm(); tmExtra(); };
function editCell(cell) {
  const i = Number(cell.querySelector(".tape-index").textContent);
  const preset = currentTmPreset();
  const symbols = [...new Set([...Object.values(preset.transitions).flatMap((t) => Object.keys(t)), preset.blank])];
  tmState.tape.set(i, symbols[(symbols.indexOf(tmRead(i)) + 1) % symbols.length]);
  if (!tmState.steps) {
    const max = Math.max(...tmState.tape.keys());
    tmState.initialTape = Array.from({ length: max + 1 }, (_, n) => tmRead(n)).join("");
    q("#tm-input").value = tmState.initialTape;
  }
  tmState.halted = false;
  renderTm();
}

/* 컴퓨터: 데이터 칸을 눌러 값 바꾸기 */
const plainVn = renderVn;
renderVn = () => {
  plainVn();
  qa("#vn-memory .memory-cell").forEach((cell, address) => {
    if (vnState.memory.get(address)?.kind !== "data") return;
    cell.classList.add("data");
    cell.dataset.address = address;
    cell.setAttribute("role", "button");
    cell.tabIndex = 0;
  });
};
function bump(cell) {
  const re = new RegExp(`^(\\s*${cell.dataset.address}\\s*:\\s*DATA\\s+)(-?\\d+)`, "im");
  const area = q("#vn-program");
  area.value = area.value.replace(re, (_, head, n) => head + mod(Number(n) + 1, 10));
  q("#vn-load").click();
}

document.addEventListener("DOMContentLoaded", () => {
  initRod();
  initCaesar();
  initVigenere();
  initEnigma();
  initBombe();
  [["#tm-tape", ".tape-cell", editCell], ["#vn-memory", ".memory-cell.data", bump]].forEach(([host, item, act]) => {
    q(host).addEventListener("click", (e) => { const c = e.target.closest(item); if (c) act(c); });
    q(host).addEventListener("keydown", (e) => { const c = e.target.closest(item); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act(c); } });
  });
  tmExtra();
  addEventListener("hashchange", showLab);
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { drawRod(); }, 150); });
  showLab();
});
