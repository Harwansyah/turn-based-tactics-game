// Penghubung PENDEKAR KAMPUNG: masukan tetikus/papan ketik, animasi gerak
// dan serangan, giliran AI bandit, efek partikel/teks melayang.
import {
  newGame, startLevel, activeUnit, unitById, unitAt, reachable, targetsFrom,
  healTargetsFrom, skillTargets, skillReady, skillNeedsTarget, doAttack,
  doHeal, doSkill, endTurn, checkEnd, aiPlan, pushLog, LEVEL_COUNT,
} from './logic.js';
import { draw, tileAtPixel, tileCenter, buttonsFor } from './render.js';
import { sfx, setMuted, isMuted } from './sound.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('sawah');
const ctx = canvas.getContext('2d');
let st = newGame(1);
const view = { time: 0, hover: null, floaters: [], particles: [], shake: 0, muted: false };
let busy = false;
let preMove = null;
let lastTs = performance.now();

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(st, shot);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function floater(unit, label, color, size = 21) {
  const c = tileCenter(unit.x, unit.y);
  view.floaters.push({ x: c.x, y: c.y - 52, text: label, color, size, life: 1.25 });
}
function burst(unit, color, n = 14) {
  const c = tileCenter(unit.x, unit.y);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 0.6 + Math.random() * 2.2;
    view.particles.push({ x: c.x, y: c.y - 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, r: 2 + Math.random() * 3, color, life: 0.8 });
  }
}

async function showEvents(events) {
  for (const ev of events) {
    const u = unitById(st, ev.unitId);
    if (!u) continue;
    if (ev.type === 'damage') {
      floater(u, ev.label, ev.label.includes('KRITIS') ? '#ffd23f' : '#ff6b5e', ev.label.includes('KRITIS') ? 26 : 21);
      burst(u, '#e74c3c', 10); view.shake = Math.max(view.shake, 5);
      if (ev.label.includes('KRITIS')) sfx.crit(); else sfx.hit();
    } else if (ev.type === 'heal') { floater(u, ev.label, '#58d68d'); burst(u, '#58d68d', 12); sfx.heal(); }
    else if (ev.type === 'stun') { floater(u, ev.label, '#c39bd3'); sfx.stun(); }
    else if (ev.type === 'death') { floater(u, 'GUGUR!', '#f5b7b1', 19); burst(u, '#f9e79f', 22); sfx.death(); }
  }
  await sleep(620);
}

async function animatePath(unit, path) {
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i];
    const from = tileCenter(unit.x, unit.y), to = tileCenter(x, y);
    const t0 = performance.now(), dur = 150;
    sfx.move();
    await new Promise((resolve) => {
      const step = (now) => {
        const k = Math.min(1, (now - t0) / dur);
        unit.px = from.x + (to.x - from.x) * k;
        unit.py = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * 7;
        if (k < 1) requestAnimationFrame(step); else resolve();
      };
      requestAnimationFrame(step);
    });
    unit.x = x; unit.y = y; unit.px = undefined; unit.py = undefined;
  }
}

async function lunge(unit, target) {
  const home = tileCenter(unit.x, unit.y), tc = tileCenter(target.x, target.y);
  const dx = (tc.x - home.x) * 0.32, dy = (tc.y - home.y) * 0.32;
  const t0 = performance.now(), dur = 300;
  await new Promise((resolve) => {
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      const s = Math.sin(k * Math.PI);
      unit.px = home.x + dx * s; unit.py = home.y + dy * s;
      if (k < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
  unit.px = undefined; unit.py = undefined;
}

async function finishAction() {
  const end = checkEnd(st);
  if (end) {
    busy = false;
    if (st.screen === 'win') {
      sfx.win();
      try {
        const best = Number(localStorage.getItem('pendekar-kampung-best') || 0);
        if (st.score > best) localStorage.setItem('pendekar-kampung-best', String(st.score));
      } catch { /* penyimpanan tidak wajib */ }
    } else if (st.screen === 'lose') sfx.lose();
    else sfx.win();
    return;
  }
  endTurn(st);
  await activate();
}

async function activate() {
  const u = activeUnit(st);
  if (!u || st.screen !== 'play') { busy = false; return; }
  st.phase = 'move'; st.mode = 'attack'; preMove = null;
  if (u.stunned) {
    u.stunned = false;
    pushLog(st, `${u.name} pingsan, giliran dilewati!`);
    floater(u, '💫 PINGSAN', '#c39bd3');
    sfx.stun();
    await sleep(750);
    await finishAction();
    return;
  }
  if (u.side === 'enemy') {
    busy = true; st.phase = 'anim';
    sfx.enemyTurn();
    await sleep(420);
    const plan = aiPlan(st, u);
    if (plan && plan.path.length > 1) await animatePath(u, plan.path);
    const target = plan && plan.targetId ? unitById(st, plan.targetId) : null;
    if (target && target.alive) {
      if (u.range > 1) sfx.bow(); else sfx.slash();
      await lunge(u, target);
      await showEvents(doAttack(st, u, target));
    } else {
      pushLog(st, `${u.name} mendekat…`);
      await sleep(260);
    }
    await finishAction();
  } else {
    busy = false;
    sfx.turn();
  }
}

function startGame(diff) {
  st = newGame(diff);
  st.screen = 'play';
  busy = false;
  sfx.skill();
  activate();
}

async function playerAttack(target) {
  const u = activeUnit(st);
  busy = true; st.phase = 'anim';
  if (u.range > 1) sfx.bow(); else sfx.slash();
  await lunge(u, target);
  await showEvents(doAttack(st, u, target));
  await finishAction();
}

async function playerSkill(target) {
  const u = activeUnit(st);
  busy = true; st.phase = 'anim'; st.mode = 'attack';
  sfx.skill();
  burst(u, '#c39bd3', 20);
  await sleep(280);
  await showEvents(doSkill(st, u, target));
  await finishAction();
}

async function clickTile(x, y) {
  if (st.screen !== 'play' || busy) return;
  const u = activeUnit(st);
  if (!u || u.side !== 'player') return;
  st.cursor = { x, y };
  const clicked = unitAt(st, x, y);
  if (st.mode === 'skill') {
    if (clicked && skillTargets(st, u).some((t) => t.id === clicked.id)) { await playerSkill(clicked); return; }
    st.mode = 'attack'; sfx.select(); return;
  }
  if (clicked && clicked.side === 'enemy' && targetsFrom(st, u).some((t) => t.id === clicked.id)) {
    await playerAttack(clicked); return;
  }
  if (clicked && clicked.side === 'player' && healTargetsFrom(st, u).some((t) => t.id === clicked.id)) {
    busy = true; st.phase = 'anim';
    await showEvents(doHeal(st, u, clicked));
    await finishAction(); return;
  }
  if (st.phase === 'move') {
    const node = reachable(st, u).get(x + ',' + y);
    if (node) {
      busy = true; st.phase = 'anim';
      preMove = { x: u.x, y: u.y };
      if (node.path.length > 1) await animatePath(u, node.path);
      st.phase = 'act'; busy = false;
      sfx.select();
      const canAct = targetsFrom(st, u).length || healTargetsFrom(st, u).length || skillReady(st, u);
      if (!canAct) {
        pushLog(st, `${u.name} menunggu di posisinya.`);
        busy = true;
        await sleep(320);
        await finishAction();
      }
      return;
    }
  }
  sfx.select();
}

async function pressSkill() {
  if (st.screen !== 'play' || busy) return;
  const u = activeUnit(st);
  if (!u || u.side !== 'player' || !skillReady(st, u)) return;
  if (skillNeedsTarget(u)) { st.mode = st.mode === 'skill' ? 'attack' : 'skill'; sfx.select(); }
  else await playerSkill(null);
}

async function pressWait() {
  if (st.screen !== 'play' || busy) return;
  const u = activeUnit(st);
  if (!u || u.side !== 'player') return;
  pushLog(st, `${u.name} menunggu.`);
  busy = true;
  await sleep(200);
  await finishAction();
}

function handleButton(id) {
  if (id.startsWith('diff')) { st.diff = Number(id.slice(4)); sfx.select(); }
  else if (id === 'start' || id === 'again') startGame(st.diff);
  else if (id === 'next') {
    startLevel(st, Math.min(LEVEL_COUNT - 1, st.level + 1));
    st.screen = 'play'; busy = false;
    sfx.skill();
    activate();
  }
  else if (id === 'skill') pressSkill();
  else if (id === 'wait') pressWait();
}

canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  view.hover = tileAtPixel((e.clientX - r.left) * 1280 / r.width, (e.clientY - r.top) * 720 / r.height);
});
canvas.addEventListener('pointerdown', (e) => {
  const r = canvas.getBoundingClientRect();
  const px = (e.clientX - r.left) * 1280 / r.width;
  const py = (e.clientY - r.top) * 720 / r.height;
  for (const b of buttonsFor(st)) {
    if (px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h) {
      if (b.enabled === false) return;
      handleButton(b.id); return;
    }
  }
  const t = tileAtPixel(px, py);
  if (t) clickTile(t.x, t.y);
});

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') { setMuted(!isMuted()); view.muted = isMuted(); return; }
  if (st.screen === 'title') {
    if (k === '1' || k === '2' || k === '3') st.diff = Number(k);
    else if (k === 'enter') startGame(st.diff);
    return;
  }
  if (st.screen === 'levelclear' && k === 'enter') { handleButton('next'); return; }
  if ((st.screen === 'win' || st.screen === 'lose') && k === 'enter') { startGame(st.diff); return; }
  if (st.screen !== 'play') return;
  if (k === 'r') { startGame(st.diff); return; }
  if (busy) return;
  const c = { ...st.cursor };
  if (k === 'arrowup' || k === 'w') c.y = Math.max(0, c.y - 1);
  else if (k === 'arrowdown' || k === 's') c.y = Math.min(8, c.y + 1);
  else if (k === 'arrowleft' || k === 'a') c.x = Math.max(0, c.x - 1);
  else if (k === 'arrowright' || k === 'd') c.x = Math.min(11, c.x + 1);
  else if (k === 'enter') { clickTile(st.cursor.x, st.cursor.y); return; }
  else if (k === ' ') { pressWait(); return; }
  else if (k === 'q') { pressSkill(); return; }
  else if (k === 'escape') {
    const u = activeUnit(st);
    if (st.mode === 'skill') st.mode = 'attack';
    else if (u && st.phase === 'act' && preMove) {
      u.x = preMove.x; u.y = preMove.y; st.phase = 'move'; preMove = null;
      pushLog(st, `${u.name} mundur ke posisi awal.`);
    }
    return;
  } else return;
  st.cursor = c;
  sfx.select();
});

function frame(now) {
  const dt = Math.min(0.05, (now - lastTs) / 1000);
  lastTs = now;
  view.time = now;
  if (st.screen === 'play' && !shot) st.elapsed += dt;
  for (const f of view.floaters) { f.y -= dt * 42; f.life -= dt; }
  view.floaters = view.floaters.filter((f) => f.life > 0);
  for (const p of view.particles) { p.x += p.vx; p.y += p.vy; p.vy += 0.05; p.life -= dt; }
  view.particles = view.particles.filter((p) => p.life > 0);
  view.shake = Math.max(0, view.shake - dt * 26);
  draw(ctx, st, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
