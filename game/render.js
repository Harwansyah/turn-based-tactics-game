// Menggambar PENDEKAR KAMPUNG ke canvas 1280x720: papan grid sawah,
// unit, sorotan gerak/jangkauan, panel urutan giliran, HUD, overlay.
import {
  COLS, ROWS, activeUnit, unitById, reachable, rangeTiles, targetsFrom,
  healTargetsFrom, skillTargets, skillReady, terrainAt, formatTime, starsFor,
} from './logic.js';

export const TILE = 64;
export const BOARD = { x: 24, y: 92 };
export const PANEL = { x: 812, w: 444 };
export const tileCenter = (x, y) => ({ x: BOARD.x + x * TILE + TILE / 2, y: BOARD.y + y * TILE + TILE / 2 });
export function tileAtPixel(px, py) {
  const x = Math.floor((px - BOARD.x) / TILE), y = Math.floor((py - BOARD.y) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

const SKIN = '#e8b07d';
const LOOK = {
  pendekar: { body: '#1d6fb8', trim: '#ffd23f', hat: 'ikat' },
  pemanah: { body: '#2e8b57', trim: '#f4e3b2', hat: 'caping' },
  tabib: { body: '#f2ead8', trim: '#c0392b', hat: 'sorban' },
  petani: { body: '#b8860b', trim: '#5d4037', hat: 'caping' },
  kerbau: { body: '#6d5a4e', trim: '#3e2f26', hat: 'tanduk' },
  rampok: { body: '#7b241c', trim: '#1a1a1a', hat: 'bandana' },
  begal: { body: '#4a235a', trim: '#e74c3c', hat: 'bandana' },
  pemanahLiar: { body: '#6e2c00', trim: '#f39c12', hat: 'bandana' },
  kepala: { body: '#922b21', trim: '#ffd23f', hat: 'mahkota' },
};

export function buttonsFor(st) {
  if (st.screen === 'title') return [
    { id: 'diff1', x: 340, y: 470, w: 180, h: 46, label: '1 · SANTAI' },
    { id: 'diff2', x: 550, y: 470, w: 180, h: 46, label: '2 · NORMAL' },
    { id: 'diff3', x: 760, y: 470, w: 180, h: 46, label: '3 · BERAT' },
    { id: 'start', x: 490, y: 545, w: 300, h: 58, label: '⚔  MULAI BERTARUNG' },
  ];
  if (st.screen === 'levelclear') return [{ id: 'next', x: 490, y: 520, w: 300, h: 58, label: 'LEVEL BERIKUTNYA ▶' }];
  if (st.screen === 'win' || st.screen === 'lose') return [{ id: 'again', x: 490, y: 545, w: 300, h: 58, label: '↻  MAIN LAGI' }];
  const u = activeUnit(st);
  const mine = u && u.side === 'player' && st.phase !== 'anim';
  return [
    { id: 'skill', x: PANEL.x + 16, y: 566, w: 200, h: 44, label: u && u.skill ? `✦ JURUS (Q)${u.skillCd > 0 ? ' · ' + u.skillCd : ''}` : '✦ JURUS (Q)', enabled: !!(mine && skillReady(st, u)) },
    { id: 'wait', x: PANEL.x + 228, y: 566, w: 200, h: 44, label: '⏭ TUNGGU (Spasi)', enabled: !!mine },
  ];
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}

function drawTile(ctx, st, x, y, time) {
  const px = BOARD.x + x * TILE, py = BOARD.y + y * TILE;
  const ch = st.map[y][x];
  const alt = (x + y) % 2 === 0;
  if (ch === '~') {
    ctx.fillStyle = alt ? '#2e86c1' : '#2874a6'; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 14 + i * 18, off = Math.sin(time / 500 + x + i) * 4;
      ctx.beginPath(); ctx.arc(px + 16 + off, wy, 7, Math.PI, 0); ctx.arc(px + 36 + off, wy, 7, Math.PI, 0); ctx.stroke();
    }
  } else if (ch === '=') {
    ctx.fillStyle = '#2e86c1'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#a9743f'; ctx.fillRect(px, py + 8, TILE, TILE - 16);
    ctx.fillStyle = '#8a5a2e';
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 4 + i * 16, py + 8, 3, TILE - 16);
    ctx.fillStyle = '#6e4520'; ctx.fillRect(px, py + 6, TILE, 5); ctx.fillRect(px, py + TILE - 11, TILE, 5);
  } else if (ch === 's') {
    ctx.fillStyle = alt ? '#7fb069' : '#74a35e'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(174,214,241,.75)'; ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
    ctx.strokeStyle = '#4e7a3a'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
      const gx = px + 12 + i * 14, gy = py + 16 + j * 16;
      ctx.beginPath(); ctx.moveTo(gx, gy + 6); ctx.lineTo(gx - 3, gy - 5); ctx.moveTo(gx, gy + 6); ctx.lineTo(gx + 3, gy - 6); ctx.stroke();
    }
    ctx.strokeStyle = '#5d8a46'; ctx.lineWidth = 3; ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  } else if (ch === 'h') {
    ctx.fillStyle = alt ? '#3d6b35' : '#38622f'; ctx.fillRect(px, py, TILE, TILE);
    for (const [tx, ty, r] of [[20, 24, 15], [44, 18, 12], [34, 44, 16]]) {
      ctx.fillStyle = '#5d4037'; ctx.fillRect(px + tx - 3, py + ty + 6, 6, 12);
      ctx.fillStyle = '#2d5a27'; ctx.beginPath(); ctx.arc(px + tx, py + ty, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#3f7d36'; ctx.beginPath(); ctx.arc(px + tx - 4, py + ty - 5, r * 0.62, 0, 7); ctx.fill();
    }
  } else if (ch === 'l') {
    ctx.fillStyle = alt ? '#8a6d4b' : '#7f6444'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = 'rgba(90,64,40,.8)';
    for (const [bx, by, br] of [[18, 20, 10], [44, 34, 13], [24, 48, 8]]) {
      ctx.beginPath(); ctx.ellipse(px + bx, py + by, br, br * 0.55, 0, 0, 7); ctx.fill();
    }
  } else if (ch === 'R') {
    ctx.fillStyle = alt ? '#8fbf6f' : '#84b365'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#d9b380'; ctx.fillRect(px + 10, py + 30, 44, 26);
    ctx.fillStyle = '#a93226';
    ctx.beginPath(); ctx.moveTo(px + 4, py + 34); ctx.lineTo(px + 32, py + 10); ctx.lineTo(px + 60, py + 34); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 14, py + 27); ctx.lineTo(px + 50, py + 27); ctx.stroke();
    ctx.fillStyle = '#5d4037'; ctx.fillRect(px + 27, py + 40, 10, 16);
    ctx.fillStyle = '#f9e79f'; ctx.fillRect(px + 15, py + 38, 8, 8); ctx.fillRect(px + 42, py + 38, 8, 8);
  } else if (ch === '#') {
    ctx.fillStyle = alt ? '#8fbf6f' : '#84b365'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#7f8c8d';
    ctx.beginPath(); ctx.moveTo(px + 10, py + 52); ctx.lineTo(px + 22, py + 18); ctx.lineTo(px + 42, py + 12); ctx.lineTo(px + 56, py + 52); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#95a5a6';
    ctx.beginPath(); ctx.moveTo(px + 22, py + 18); ctx.lineTo(px + 42, py + 12); ctx.lineTo(px + 40, py + 52); ctx.lineTo(px + 24, py + 52); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = alt ? '#93c572' : '#88ba68'; ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(70,120,50,.5)'; ctx.lineWidth = 1.5;
    for (const [gx, gy] of [[14, 44], [46, 20], [30, 54]]) {
      ctx.beginPath(); ctx.moveTo(px + gx, py + gy); ctx.lineTo(px + gx - 3, py + gy - 7);
      ctx.moveTo(px + gx, py + gy); ctx.lineTo(px + gx + 3, py + gy - 8); ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(30,60,25,.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawUnit(ctx, st, u, time) {
  const c = tileCenter(u.x, u.y);
  const cx = u.px ?? c.x, cy = u.py ?? c.y;
  const look = LOOK[u.kind];
  const isActive = st.activeId === u.id && st.screen === 'play';
  const bob = isActive ? Math.sin(time / 220) * 2.5 : 0;
  const big = u.kind === 'kepala' || u.kind === 'kerbau' ? 1.14 : 1;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(big, big);
  // cincin pihak + bayangan
  ctx.fillStyle = 'rgba(0,0,0,.28)';
  ctx.beginPath(); ctx.ellipse(0, 24, 20, 7, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = u.side === 'player' ? '#2471a3' : '#c0392b';
  ctx.lineWidth = isActive ? 4 : 3;
  ctx.beginPath(); ctx.ellipse(0, 23, 21, 8, 0, 0, 7); ctx.stroke();
  if (u.kind === 'kerbau') {
    ctx.fillStyle = look.body;
    ctx.beginPath(); ctx.ellipse(-2, 8, 22, 14, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(17, 2, 11, 9, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8dcc3'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(12, -8, 10, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(24, -8, 10, Math.PI * 1.3, Math.PI * 2.05); ctx.stroke();
    ctx.fillStyle = '#2b211b'; ctx.fillRect(-18, 16, 6, 10); ctx.fillRect(6, 16, 6, 10);
    ctx.fillStyle = '#c0392b'; ctx.fillRect(-14, -4, 20, 6); // selendang merah
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(20, 0, 2.2, 0, 7); ctx.fill();
  } else {
    // badan + sabuk
    ctx.fillStyle = look.body;
    rr(ctx, -12, -2, 24, 26, 7); ctx.fill();
    ctx.fillStyle = look.trim; ctx.fillRect(-12, 12, 24, 5);
    // kepala
    ctx.fillStyle = SKIN; ctx.beginPath(); ctx.arc(0, -13, 11, 0, 7); ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath(); ctx.arc(-4, -13, 1.7, 0, 7); ctx.arc(4, -13, 1.7, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -8, 4, 0.2, Math.PI - 0.2); ctx.stroke();
    // penutup kepala
    if (look.hat === 'caping') {
      ctx.fillStyle = '#d9b45b';
      ctx.beginPath(); ctx.ellipse(0, -20, 19, 6, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(0, -31); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill();
    } else if (look.hat === 'ikat') {
      ctx.fillStyle = '#154a75'; ctx.fillRect(-11, -24, 22, 8);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(-11, -18, 22, 3);
      ctx.fillStyle = '#154a75'; ctx.fillRect(9, -22, 5, 13);
    } else if (look.hat === 'sorban') {
      ctx.fillStyle = '#fdfefe'; ctx.beginPath(); ctx.arc(0, -19, 12, Math.PI, 0); ctx.fill();
      ctx.fillRect(-12, -20, 24, 5);
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(0, -25, 3.4, 0, 7); ctx.fill();
    } else if (look.hat === 'mahkota') {
      ctx.fillStyle = '#f7dc6f';
      ctx.beginPath();
      ctx.moveTo(-11, -20); ctx.lineTo(-11, -31); ctx.lineTo(-5, -24); ctx.lineTo(0, -33);
      ctx.lineTo(5, -24); ctx.lineTo(11, -31); ctx.lineTo(11, -20); ctx.closePath(); ctx.fill();
    } else { // bandana bandit
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-11, -24, 22, 9);
      ctx.fillStyle = '#e74c3c'; ctx.beginPath(); ctx.arc(0, -19.5, 3, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a1a1a'; ctx.fillRect(-16, -22, 5, 12);
    }
    // senjata
    ctx.lineCap = 'round';
    if (u.kind === 'pendekar' || u.kind === 'rampok' || u.kind === 'begal' || u.kind === 'kepala') {
      ctx.strokeStyle = '#d5dbdb'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(13, 8); ctx.quadraticCurveTo(26, -2, 27, -18); ctx.stroke();
      ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, 13); ctx.lineTo(14, 6); ctx.stroke();
    } else if (u.kind === 'pemanah' || u.kind === 'pemanahLiar') {
      ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(16, 0, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.4;
      const bx = 16 + Math.cos(1.25) * 17, by = Math.sin(1.25) * 17;
      ctx.beginPath(); ctx.moveTo(bx, -by); ctx.lineTo(bx, by); ctx.stroke();
    } else if (u.kind === 'petani') {
      ctx.strokeStyle = '#7a4a21'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(20, -20); ctx.stroke();
      ctx.fillStyle = '#d5dbdb';
      ctx.beginPath(); ctx.moveTo(17, -20); ctx.lineTo(23, -20); ctx.lineTo(20, -31); ctx.closePath(); ctx.fill();
    } else if (u.kind === 'tabib') {
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(14, -4, 5, 16); ctx.fillRect(8.5, 1.5, 16, 5);
    }
  }
  ctx.restore();
  // nama + bilah HP
  const w = 52, hx = cx - w / 2, hy = cy - 44 * big;
  ctx.font = 'bold 10.5px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,30,18,.72)';
  const tw = ctx.measureText(u.name).width + 10;
  rr(ctx, cx - tw / 2, hy - 15, tw, 14, 4); ctx.fill();
  ctx.fillStyle = u.side === 'player' ? '#aed6f1' : '#f5b7b1';
  ctx.fillText(u.name, cx, hy - 7.5);
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(hx - 1, hy - 1, w + 2, 8);
  const frac = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = frac > 0.5 ? '#58d68d' : frac > 0.25 ? '#f5b041' : '#ec7063';
  ctx.fillRect(hx, hy, w * frac, 6);
  text(ctx, `${u.hp}`, cx, hy + 13, 10, '#fff', 'center');
  if (isActive) {
    const ay = hy - 30 + Math.sin(time / 200) * 3;
    ctx.fillStyle = '#ffd23f'; ctx.strokeStyle = '#7a5b00'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx - 9, ay); ctx.lineTo(cx + 9, ay); ctx.lineTo(cx, ay + 13); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }
  if (u.acted && !isActive && st.screen === 'play') {
    ctx.fillStyle = 'rgba(40,40,40,.34)';
    ctx.beginPath(); ctx.arc(cx, cy, 25, 0, 7); ctx.fill();
  }
  if (u.stunned) text(ctx, '💫', cx + 20, cy - 26, 17, '#ffd23f', 'center');
}

export function draw(ctx, st, view) {
  const time = view.time;
  ctx.save();
  if (view.shake > 0) ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  // latar
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#274d2a'); grad.addColorStop(1, '#17301b');
  ctx.fillStyle = grad; ctx.fillRect(-10, -10, 1300, 740);

  // HUD atas
  ctx.fillStyle = 'rgba(12,26,14,.92)'; ctx.fillRect(0, 0, 1280, 78);
  ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, 78, 1280, 3);
  text(ctx, '🌾 PENDEKAR KAMPUNG: JAGA SAWAH', 24, 26, 25, '#ffe9a8');
  text(ctx, st.title + '  ·  ' + st.goal, 24, 56, 15, '#cfe8c8', 'left', 'normal');
  const enemiesLeft = st.units.filter((u) => u.alive && u.side === 'enemy').length;
  const playersLeft = st.units.filter((u) => u.alive && u.side === 'player').length;
  text(ctx, `RONDE ${st.round}`, 830, 26, 22, '#fff', 'center');
  text(ctx, `⏱ ${formatTime(st.elapsed)}`, 960, 26, 20, '#cfe8c8', 'center');
  text(ctx, `SKOR ${st.score}`, 1100, 26, 22, '#ffd23f', 'center');
  text(ctx, `🛡 Kawan ${playersLeft}   ⚔ Bandit tersisa ${enemiesLeft}`, 965, 56, 16, enemiesLeft ? '#f5b7b1' : '#abebc6', 'center');

  // papan
  ctx.fillStyle = '#10240f';
  rr(ctx, BOARD.x - 6, BOARD.y - 6, COLS * TILE + 12, ROWS * TILE + 12, 10); ctx.fill();
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTile(ctx, st, x, y, time);

  const active = activeUnit(st);
  const showHints = st.screen === 'play' && active && active.side === 'player' && st.phase !== 'anim';
  if (showHints) {
    if (st.phase === 'move') {
      for (const node of reachable(st, active).values()) {
        if (node.x === active.x && node.y === active.y) continue;
        const px = BOARD.x + node.x * TILE, py = BOARD.y + node.y * TILE;
        ctx.fillStyle = 'rgba(52,152,219,.42)'; ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        ctx.strokeStyle = 'rgba(174,214,241,.95)'; ctx.lineWidth = 2;
        ctx.strokeRect(px + 3, py + 3, TILE - 6, TILE - 6);
        text(ctx, String(node.cost), px + TILE - 10, py + TILE - 10, 11, 'rgba(255,255,255,.9)', 'center');
      }
    }
    // jangkauan serangan (merah) / jurus (ungu)
    const range = st.mode === 'skill' && (active.kind === 'pemanah' || active.kind === 'petani') ? 3 : active.range;
    for (const t of rangeTiles(active.x, active.y, range)) {
      const px = BOARD.x + t.x * TILE, py = BOARD.y + t.y * TILE;
      ctx.strokeStyle = st.mode === 'skill' ? 'rgba(195,155,211,.95)' : 'rgba(231,76,60,.8)';
      ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]);
      ctx.strokeRect(px + 5, py + 5, TILE - 10, TILE - 10);
      ctx.setLineDash([]);
    }
    const pulse = 3 + Math.sin(time / 180) * 1.6;
    const mark = (u, color, glyph) => {
      const c = tileCenter(u.x, u.y);
      ctx.strokeStyle = color; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(c.x, c.y, 27 + pulse, 0, 7); ctx.stroke();
      text(ctx, glyph, c.x + 24, c.y - 24, 19, color, 'center');
    };
    if (st.mode === 'skill') for (const u of skillTargets(st, active)) mark(u, '#c39bd3', '✦');
    else {
      for (const u of targetsFrom(st, active)) mark(u, '#ff5347', '⚔');
      for (const u of healTargetsFrom(st, active)) mark(u, '#58d68d', '✚');
    }
    if (view.hover) {
      const px = BOARD.x + view.hover.x * TILE, py = BOARD.y + view.hover.y * TILE;
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2.5;
      ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
    }
    // kursor keyboard
    const cxp = BOARD.x + st.cursor.x * TILE, cyp = BOARD.y + st.cursor.y * TILE;
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3.5;
    for (const [ox, oy, dx, dy] of [[2, 2, 1, 1], [TILE - 2, 2, -1, 1], [2, TILE - 2, 1, -1], [TILE - 2, TILE - 2, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cxp + ox + dx * 13, cyp + oy); ctx.lineTo(cxp + ox, cyp + oy); ctx.lineTo(cxp + ox, cyp + oy + dy * 13);
      ctx.stroke();
    }
  }

  // unit (urut y agar tumpang tindih wajar)
  for (const u of [...st.units].filter((u) => u.alive).sort((a, b) => a.y - b.y)) drawUnit(ctx, st, u, time);

  // partikel + teks melayang
  for (const p of view.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.font = `bold ${f.size || 21}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.75)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  drawPanel(ctx, st, view);
  ctx.restore();

  if (st.screen !== 'play') drawOverlay(ctx, st, view);
}

function drawPanel(ctx, st, view) {
  const x = PANEL.x;
  ctx.fillStyle = 'rgba(16,34,18,.94)';
  rr(ctx, x, BOARD.y - 6, PANEL.w, ROWS * TILE + 12, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,210,63,.5)'; ctx.lineWidth = 2;
  rr(ctx, x, BOARD.y - 6, PANEL.w, ROWS * TILE + 12, 10); ctx.stroke();

  text(ctx, '📜 URUTAN GILIRAN', x + 16, BOARD.y + 18, 19, '#ffe9a8');
  text(ctx, 'cepat bertindak duluan', x + PANEL.w - 16, BOARD.y + 18, 12.5, '#9db89a', 'right', 'normal');
  let ly = BOARD.y + 40;
  for (const id of st.queue) {
    const u = unitById(st, id);
    if (!u) continue;
    const isActive = st.activeId === id && st.screen === 'play';
    if (isActive) { ctx.fillStyle = 'rgba(255,210,63,.22)'; rr(ctx, x + 10, ly - 11, PANEL.w - 20, 23, 6); ctx.fill(); }
    text(ctx, isActive ? '▶' : u.alive ? (u.acted ? '✓' : '·') : '✝', x + 24, ly, 15, isActive ? '#ffd23f' : '#8aa887', 'center');
    ctx.fillStyle = u.side === 'player' ? '#5dade2' : '#ec7063';
    ctx.beginPath(); ctx.arc(x + 44, ly, 6, 0, 7); ctx.fill();
    text(ctx, u.name + (u.stunned && u.alive ? ' 💫' : ''), x + 58, ly, 14.5,
      !u.alive ? '#6b7a68' : isActive ? '#fff' : '#dcead8');
    // bilah HP mini
    const bw = 104, bx = x + PANEL.w - 16 - bw - 44;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(bx, ly - 5, bw, 10);
    ctx.fillStyle = u.side === 'player' ? '#58d68d' : '#ec7063';
    if (u.alive) ctx.fillRect(bx, ly - 5, bw * (u.hp / u.maxHp), 10);
    text(ctx, u.alive ? `${u.hp}/${u.maxHp}` : 'gugur', x + PANEL.w - 16, ly, 12.5, '#cfe8c8', 'right');
    ly += 24.5;
  }

  // kartu unit aktif
  const u = activeUnit(st);
  const cardY = 468;
  ctx.fillStyle = 'rgba(255,255,255,.06)';
  rr(ctx, x + 12, cardY, PANEL.w - 24, 88, 9); ctx.fill();
  if (u && st.screen === 'play') {
    const mine = u.side === 'player';
    text(ctx, (mine ? '🟦 GILIRANMU: ' : '🟥 GILIRAN BANDIT: ') + u.name.toUpperCase(), x + 24, cardY + 19, 17, mine ? '#aed6f1' : '#f5b7b1');
    text(ctx, `HP ${u.hp}/${u.maxHp}   👣 Gerak ${u.move}   🎯 Jarak ${u.range}   ⚔ Serang ${u.atk}${u.heal ? '   ✚ Obat ' + u.heal : ''}`,
      x + 24, cardY + 43, 15, '#fff');
    const terr = terrainAt(st, u.x, u.y);
    const hint = !mine ? 'Bandit sedang bergerak…'
      : st.mode === 'skill' ? `Pilih sasaran ${u.skill} (ungu) — Esc batal`
      : st.phase === 'move' ? `Klik petak biru untuk bergerak · medan ${terr.name} (tahan +${terr.def})`
      : 'Klik bandit berlingkar merah untuk menyerang, atau TUNGGU';
    text(ctx, hint, x + 24, cardY + 67, 13.5, '#ffe9a8', 'left', 'normal');
  } else {
    text(ctx, 'Siap bertarung!', x + 24, cardY + 30, 17, '#ffe9a8');
    text(ctx, 'Klik petak biru = bergerak, klik bandit merah = serang.', x + 24, cardY + 58, 13.5, '#dcead8', 'left', 'normal');
  }

  for (const b of buttonsFor(st).filter((b) => b.id === 'skill' || b.id === 'wait')) {
    const on = b.enabled !== false;
    ctx.fillStyle = on ? (b.id === 'skill' ? '#6c3483' : '#1d6fb8') : 'rgba(90,100,90,.45)';
    rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = on ? 'rgba(255,255,255,.65)' : 'rgba(255,255,255,.2)'; ctx.lineWidth = 2;
    rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, 16, on ? '#fff' : '#aab5a8', 'center');
  }

  // log pertempuran
  const logY = 622;
  text(ctx, '🗞 Kabar pertempuran', x + 16, logY, 13.5, '#9db89a');
  st.log.slice(0, 3).forEach((line, i) => {
    text(ctx, '• ' + line, x + 16, logY + 18 + i * 16, 13, i === 0 ? '#fff' : '#b9cdb4', 'left', 'normal');
  });
  text(ctx, view.muted ? 'M suara: MATI' : 'M suara · R ulang · panah+Enter bisa juga', x + PANEL.w - 16, 700, 11.5, '#7d967a', 'right', 'normal');
}

function drawOverlay(ctx, st, view) {
  ctx.fillStyle = 'rgba(8,20,10,.78)'; ctx.fillRect(0, 0, 1280, 720);
  const cx = 640;
  if (st.screen === 'title') {
    text(ctx, '🌾', cx, 92, 52, '#ffd23f', 'center');
    text(ctx, 'PENDEKAR KAMPUNG', cx, 152, 58, '#ffe9a8', 'center');
    text(ctx, 'J A G A   S A W A H', cx, 198, 30, '#ffd23f', 'center');
    text(ctx, 'Gerombolan bandit menyerbu sawah kampung! Pimpin Pendekar, Pemanah, Tabib,', cx, 244, 18, '#eaf5e6', 'center', 'normal');
    text(ctx, 'Petani Tombak, dan Kerbau perkasa dalam taktik giliran di atas grid.', cx, 270, 18, '#eaf5e6', 'center', 'normal');
    const rows = [
      '🟦 Petak biru = jangkauan gerakmu      🟥 Garis merah = jangkauan serangan',
      '📜 Urutan giliran di panel kanan — yang tercepat bertindak duluan',
      '🌲 Hutan & sawah memberi pertahanan · sungai hanya bisa lewat jembatan',
      '✦ Jurus (Q) tiap 3 ronde · serangan balik setengah kerusakan · kritis 15%',
      '🏆 Menangkan 3 level: Sawah Pagi → Jembatan Sungai → Sarang Kepala Bandit',
    ];
    rows.forEach((r, i) => text(ctx, r, cx, 306 + i * 28, 16.5, '#cfe8c8', 'center', 'normal'));
    text(ctx, 'Pilih kesulitan:', cx, 446, 16, '#ffe9a8', 'center');
  } else if (st.screen === 'levelclear') {
    text(ctx, '🎉', cx, 170, 60, '#ffd23f', 'center');
    text(ctx, 'KAMPUNG AMAN… SEMENTARA!', cx, 240, 44, '#ffe9a8', 'center');
    text(ctx, `${st.title} selesai dalam ${st.round} ronde. Kawan yang masih berdiri pulih +10 HP.`, cx, 292, 18, '#eaf5e6', 'center', 'normal');
    drawStats(ctx, st, cx, 340);
  } else if (st.screen === 'win') {
    text(ctx, '🏆', cx, 130, 62, '#ffd23f', 'center');
    text(ctx, 'KAMPUNG SELAMAT!', cx, 198, 52, '#ffe9a8', 'center');
    const stars = starsFor(st);
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), cx, 248, 44, '#ffd23f', 'center');
    text(ctx, 'Kepala Bandit tumbang, sawah kembali hijau, panen pun tiba. 🌾', cx, 292, 18, '#eaf5e6', 'center', 'normal');
    drawStats(ctx, st, cx, 332);
  } else if (st.screen === 'lose') {
    text(ctx, '💀', cx, 150, 60, '#fff', 'center');
    text(ctx, 'KAMPUNG JATUH…', cx, 220, 50, '#f5b7b1', 'center');
    text(ctx, 'Semua pendekar gugur. Bandit menguasai sawah — coba taktik lain!', cx, 268, 18, '#eaf5e6', 'center', 'normal');
    drawStats(ctx, st, cx, 318);
  }
  for (const b of buttonsFor(st)) {
    const selected = b.id.startsWith('diff') && Number(b.id.slice(4)) === st.diff;
    ctx.fillStyle = selected ? '#b7950b' : b.id === 'start' || b.id === 'next' || b.id === 'again' ? '#1e8449' : 'rgba(255,255,255,.13)';
    rr(ctx, b.x, b.y, b.w, b.h, 11); ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23f' : 'rgba(255,255,255,.6)'; ctx.lineWidth = selected ? 3.5 : 2;
    rr(ctx, b.x, b.y, b.w, b.h, 11); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, b.h > 50 ? 21 : 17, '#fff', 'center');
  }
  if (st.screen === 'title') text(ctx, 'Klik / Enter untuk mulai · tetikus + papan ketik · sepenuhnya offline', cx, 650, 14, '#9db89a', 'center', 'normal');
}

function drawStats(ctx, st, cx, y) {
  const s = st.stats;
  const lines = [
    [`Skor akhir`, `${st.score}`], [`Bandit dikalahkan`, `${s.kills}`],
    [`Total kerusakan`, `${s.damage}`], [`HP dipulihkan`, `${s.healed}`],
    [`Serangan kritis`, `${s.crits}`], [`Kawan gugur`, `${s.fallen}`],
    [`Waktu bermain`, formatTime(st.elapsed)],
  ];
  lines.forEach(([k, v], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = cx - 250 + col * 270;
    text(ctx, k, x, y + row * 34, 16, '#cfe8c8', 'left', 'normal');
    text(ctx, v, x + 190, y + row * 34, 17, '#ffe9a8', 'right');
  });
}
