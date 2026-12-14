// PENDEKAR KAMPUNG: JAGA SAWAH — mesin taktik giliran murni (tanpa DOM).
// Grid 12x9, urutan giliran menurut kecepatan, medan memengaruhi biaya
// gerak + pertahanan, serangan balik, jurus berkala, AI bandit, 3 level.

export const COLS = 12;
export const ROWS = 9;

export const TERRAIN = {
  '.': { name: 'Padang', cost: 1, def: 0, pass: true },
  s: { name: 'Sawah', cost: 2, def: 1, pass: true },
  h: { name: 'Hutan', cost: 2, def: 2, pass: true },
  l: { name: 'Lumpur', cost: 2, def: 0, pass: true },
  '=': { name: 'Jembatan', cost: 1, def: 0, pass: true },
  '~': { name: 'Sungai', cost: 99, def: 0, pass: false },
  R: { name: 'Rumah', cost: 99, def: 0, pass: false },
  '#': { name: 'Batu', cost: 99, def: 0, pass: false },
};

export const KINDS = {
  pendekar: { name: 'Pendekar', hp: 30, atk: 9, move: 4, range: 1, spd: 8, skill: 'Tebas Melingkar', skillDesc: 'Hantam semua bandit di petak bersebelahan.' },
  pemanah: { name: 'Pemanah', hp: 22, atk: 8, move: 3, range: 3, spd: 7, skill: 'Hujan Panah', skillDesc: 'Panah meledak: sasaran + bandit di sekitarnya kena.' },
  tabib: { name: 'Tabib', hp: 20, atk: 4, move: 3, range: 2, spd: 6, heal: 9, skill: 'Ramuan Agung', skillDesc: 'Pulihkan semua kawan sebesar 7 HP.' },
  petani: { name: 'Petani Tombak', hp: 26, atk: 8, move: 3, range: 2, spd: 5, skill: 'Tombak Terbang', skillDesc: 'Lemparan jauh jarak 3, kerusakan besar.' },
  kerbau: { name: 'Kerbau', hp: 36, atk: 8, move: 5, range: 1, spd: 9, skill: 'Seruduk!', skillDesc: 'Semua bandit bersebelahan kena + pingsan 1 giliran.' },
  rampok: { name: 'Rampok', hp: 22, atk: 7, move: 4, range: 1, spd: 6 },
  begal: { name: 'Begal Cepat', hp: 18, atk: 6, move: 5, range: 1, spd: 10 },
  pemanahLiar: { name: 'Pemanah Liar', hp: 18, atk: 7, move: 3, range: 3, spd: 7 },
  kepala: { name: 'Kepala Bandit', hp: 42, atk: 11, move: 3, range: 1, spd: 6 },
};

const LEVELS = [
  {
    title: 'Level 1 — Sawah Pagi',
    goal: 'Usir semua bandit dari sawah kampung!',
    map: [
      '....hh......',
      '.ss....~~.h.',
      '.ss.R..~~...',
      '....R.==..s.',
      '..hh...~~.ss',
      '......~~....',
      '.ll...~~.hh.',
      '.ll.R.~~....',
      '....hh...ss.',
    ],
    players: [['pendekar', 1, 4], ['pemanah', 0, 3], ['tabib', 0, 5], ['petani', 1, 6], ['kerbau', 2, 4]],
    enemies: [['rampok', 9, 3], ['rampok', 10, 5], ['begal', 11, 4], ['pemanahLiar', 10, 2], ['rampok', 9, 6]],
  },
  {
    title: 'Level 2 — Jembatan Sungai',
    goal: 'Bandit menyeberang! Tahan jembatan dan lumpur.',
    map: [
      '..hh.~~..hh.',
      '.....~~.....',
      '.R...~~..R..',
      '.ss..==..ss.',
      '.ss..==..ss.',
      '.....~~.....',
      '..ll.~~.ll..',
      '.R...~~...R.',
      '..hh.~~..hh.',
    ],
    players: [['pendekar', 3, 4], ['pemanah', 2, 3], ['tabib', 1, 4], ['petani', 3, 5], ['kerbau', 2, 6]],
    enemies: [['rampok', 8, 3], ['begal', 9, 4], ['pemanahLiar', 10, 2], ['rampok', 8, 5], ['begal', 10, 6], ['pemanahLiar', 11, 4]],
  },
  {
    title: 'Level 3 — Sarang Kepala Bandit',
    goal: 'Kalahkan Kepala Bandit dan gerombolannya!',
    map: [
      'hh....##..hh',
      'h..ss....ss.',
      '...ss.RR....',
      '.ll....RR.h.',
      '.ll..hh.....',
      '....hh..ll..',
      '.R......ll..',
      '.R..ss......',
      'hh..ss...hh.',
    ],
    players: [['pendekar', 1, 4], ['pemanah', 0, 3], ['tabib', 0, 5], ['petani', 2, 6], ['kerbau', 2, 4]],
    enemies: [['kepala', 10, 4], ['rampok', 9, 3], ['rampok', 9, 5], ['begal', 11, 2], ['pemanahLiar', 10, 1], ['pemanahLiar', 11, 6], ['begal', 8, 7]],
  },
];
export const LEVEL_COUNT = LEVELS.length;

let nextId = 1;
export function makeUnit(kind, side, x, y, diff = 1) {
  const k = KINDS[kind];
  const hpBonus = side === 'enemy' ? Math.round((diff - 1) * 4) : 0;
  return {
    id: nextId++, kind, side, x, y,
    name: k.name, hp: k.hp + hpBonus, maxHp: k.hp + hpBonus,
    atk: k.atk + (side === 'enemy' && diff > 1 ? 1 : 0),
    move: k.move, range: k.range, spd: k.spd,
    heal: k.heal || 0, skill: k.skill || null, skillDesc: k.skillDesc || '',
    skillCd: 0, stunned: false, acted: false, alive: true,
  };
}

export function newGame(diff = 1) {
  nextId = 1;
  const st = {
    screen: 'title', diff, level: 0, round: 1, units: [], map: [],
    queue: [], qi: 0, activeId: null, phase: 'move', mode: 'attack',
    cursor: { x: 1, y: 4 }, log: [], score: 0, startedAt: 0, elapsed: 0,
    stats: { kills: 0, damage: 0, healed: 0, crits: 0, fallen: 0, rounds: 0 },
    message: '', title: '', goal: '',
  };
  startLevel(st, 0, true);
  return st;
}

export function startLevel(st, idx, fresh = false) {
  const lv = LEVELS[idx];
  st.level = idx; st.title = lv.title; st.goal = lv.goal;
  st.map = lv.map.map((r) => r.split(''));
  const old = fresh ? [] : st.units.filter((u) => u.side === 'player');
  st.units = [];
  for (const [kind, x, y] of lv.players) {
    const u = makeUnit(kind, 'player', x, y, st.diff);
    const prev = old.find((o) => o.kind === kind);
    if (prev && !fresh) { // pulih sebagian antar-level, yang gugur bangkit lemah
      u.hp = prev.alive ? Math.min(u.maxHp, prev.hp + 10) : Math.ceil(u.maxHp / 2);
    }
    st.units.push(u);
  }
  for (const [kind, x, y] of lv.enemies) st.units.push(makeUnit(kind, 'enemy', x, y, st.diff));
  st.round = 1; st.phase = 'move'; st.mode = 'attack';
  buildQueue(st);
  st.log = [lv.goal];
  st.message = lv.title;
  return st;
}

export function buildQueue(st) {
  st.queue = st.units.filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1))
    .map((u) => u.id);
  st.qi = 0;
  for (const u of st.units) u.acted = false;
  setActive(st);
}

function setActive(st) {
  while (st.qi < st.queue.length) {
    const u = unitById(st, st.queue[st.qi]);
    if (u && u.alive) { st.activeId = u.id; st.cursor = { x: u.x, y: u.y }; return u; }
    st.qi++;
  }
  st.activeId = null;
  return null;
}

export const unitById = (st, id) => st.units.find((u) => u.id === id) || null;
export const activeUnit = (st) => unitById(st, st.activeId);
export const unitAt = (st, x, y) => st.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const terrainAt = (st, x, y) => TERRAIN[st.map[y][x]];
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (ax, ay, bx, by) => Math.abs(ax - bx) + Math.abs(ay - by);
const key = (x, y) => x + ',' + y;

// Dijkstra: petak yang bisa dicapai unit (termasuk petaknya sendiri, biaya 0).
// Petak berisi kawan boleh dilewati tapi tidak boleh ditempati akhir;
// petak musuh tidak boleh dilewati sama sekali.
export function reachable(st, unit) {
  const best = new Map([[key(unit.x, unit.y), { x: unit.x, y: unit.y, cost: 0, path: [[unit.x, unit.y]] }]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    const curNode = best.get(key(cur.x, cur.y));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const t = terrainAt(st, x, y);
      if (!t.pass) continue;
      const occ = unitAt(st, x, y);
      if (occ && occ.side !== unit.side) continue;
      const cost = cur.cost + t.cost;
      if (cost > unit.move) continue;
      const prev = best.get(key(x, y));
      if (!prev || cost < prev.cost) {
        best.set(key(x, y), { x, y, cost, path: [...curNode.path, [x, y]] });
        frontier.push({ x, y, cost });
      }
    }
  }
  for (const [k, node] of [...best]) {
    const occ = unitAt(st, node.x, node.y);
    if (occ && occ.id !== unit.id) best.delete(k);
  }
  return best;
}

// Semua petak dalam jangkauan serangan dari posisi (x,y) — untuk highlight merah.
export function rangeTiles(x, y, range) {
  const out = [];
  for (let ty = 0; ty < ROWS; ty++) for (let tx = 0; tx < COLS; tx++) {
    const d = dist(x, y, tx, ty);
    if (d >= 1 && d <= range) out.push({ x: tx, y: ty });
  }
  return out;
}

export function targetsFrom(st, unit, x = unit.x, y = unit.y, range = unit.range) {
  return st.units.filter((u) => u.alive && u.side !== unit.side && dist(x, y, u.x, u.y) <= range && dist(x, y, u.x, u.y) >= 1);
}
export function healTargetsFrom(st, unit, x = unit.x, y = unit.y) {
  if (!unit.heal) return [];
  return st.units.filter((u) => u.alive && u.side === unit.side && u.id !== unit.id && u.hp < u.maxHp && dist(x, y, u.x, u.y) <= 2);
}

export function damageCalc(st, attacker, defender, bonus = 0) {
  const def = terrainAt(st, defender.x, defender.y).def;
  return Math.max(1, attacker.atk + bonus - def);
}

function hurt(st, target, amount, events, label) {
  target.hp -= amount;
  events.push({ type: 'damage', unitId: target.id, amount, label: label || '-' + amount });
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    events.push({ type: 'death', unitId: target.id });
    if (target.side === 'enemy') { st.stats.kills++; st.score += target.kind === 'kepala' ? 300 : 100; }
    else st.stats.fallen++;
    pushLog(st, `${target.name} gugur!`);
  }
}

export function pushLog(st, text) {
  st.log.unshift(text);
  st.log = st.log.slice(0, 6);
}

// Serangan biasa + kemungkinan kritis + serangan balik setengah kerusakan.
export function doAttack(st, attacker, defender, rng = Math.random, bonus = 0) {
  const events = [];
  let dmg = damageCalc(st, attacker, defender, bonus);
  const crit = rng() < 0.15;
  if (crit) { dmg = Math.round(dmg * 1.5); st.stats.crits++; }
  if (attacker.side === 'player') st.stats.damage += dmg;
  pushLog(st, `${attacker.name} menyerang ${defender.name}: ${dmg}${crit ? ' KRITIS!' : ''}`);
  hurt(st, defender, dmg, events, (crit ? 'KRITIS -' : '-') + dmg);
  if (defender.alive && dist(attacker.x, attacker.y, defender.x, defender.y) <= defender.range) {
    const back = Math.max(1, Math.floor(damageCalc(st, defender, attacker) / 2));
    pushLog(st, `${defender.name} membalas: ${back}`);
    hurt(st, attacker, back, events, '-' + back);
  }
  return events;
}

export function doHeal(st, healer, target) {
  const amount = Math.min(healer.heal, target.maxHp - target.hp);
  target.hp += amount;
  st.stats.healed += amount;
  pushLog(st, `${healer.name} mengobati ${target.name}: +${amount} HP`);
  return [{ type: 'heal', unitId: target.id, amount, label: '+' + amount }];
}

// Jurus pemain. target boleh null untuk jurus area-sendiri / semua kawan.
export function doSkill(st, unit, target, rng = Math.random) {
  const events = [];
  unit.skillCd = 3;
  pushLog(st, `${unit.name} memakai ${unit.skill}!`);
  if (unit.kind === 'pendekar' || unit.kind === 'kerbau') {
    for (const e of targetsFrom(st, unit, unit.x, unit.y, 1)) {
      const dmg = damageCalc(st, unit, e, 2);
      if (unit.side === 'player') st.stats.damage += dmg;
      hurt(st, e, dmg, events, '-' + dmg);
      if (unit.kind === 'kerbau' && e.alive) { e.stunned = true; events.push({ type: 'stun', unitId: e.id, label: 'PINGSAN' }); }
    }
  } else if (unit.kind === 'pemanah' && target) {
    const victims = st.units.filter((u) => u.alive && u.side === 'enemy' && dist(target.x, target.y, u.x, u.y) <= 1);
    for (const e of victims) {
      const dmg = damageCalc(st, unit, e, e.id === target.id ? 2 : -1);
      st.stats.damage += dmg;
      hurt(st, e, dmg, events, '-' + dmg);
    }
  } else if (unit.kind === 'petani' && target) {
    const dmg = damageCalc(st, unit, target, 4);
    st.stats.damage += dmg;
    hurt(st, target, dmg, events, '-' + dmg);
  } else if (unit.kind === 'tabib') {
    for (const a of st.units.filter((u) => u.alive && u.side === 'player')) {
      const amount = Math.min(7, a.maxHp - a.hp);
      if (amount > 0) { a.hp += amount; st.stats.healed += amount; events.push({ type: 'heal', unitId: a.id, amount, label: '+' + amount }); }
    }
  }
  return events;
}

export function skillTargets(st, unit) {
  if (!unit.skill || unit.skillCd > 0) return [];
  if (unit.kind === 'pemanah') return targetsFrom(st, unit, unit.x, unit.y, 3);
  if (unit.kind === 'petani') return targetsFrom(st, unit, unit.x, unit.y, 3);
  return []; // area-sendiri / semua kawan: tidak perlu sasaran
}
export const skillNeedsTarget = (unit) => unit.kind === 'pemanah' || unit.kind === 'petani';
export function skillReady(st, unit) {
  if (!unit.skill || unit.skillCd > 0) return false;
  if (unit.kind === 'pendekar' || unit.kind === 'kerbau') return targetsFrom(st, unit, unit.x, unit.y, 1).length > 0;
  if (skillNeedsTarget(unit)) return skillTargets(st, unit).length > 0;
  if (unit.kind === 'tabib') return st.units.some((u) => u.alive && u.side === 'player' && u.hp < u.maxHp);
  return false;
}

// Selesai bertindak: maju ke unit berikutnya / ronde baru. Mengembalikan
// unit aktif baru atau null bila pertempuran berakhir.
export function endTurn(st) {
  const cur = activeUnit(st);
  if (cur) cur.acted = true;
  st.phase = 'move'; st.mode = 'attack';
  st.qi++;
  let next = setActive(st);
  if (!next) {
    st.round++; st.stats.rounds++;
    for (const u of st.units) if (u.skillCd > 0) u.skillCd--;
    buildQueue(st);
    next = activeUnit(st);
    pushLog(st, `— Ronde ${st.round} —`);
  }
  return next;
}

// Cek akhir pertempuran. 'win' | 'lose' | null. Level terakhir menang = tamat.
export function checkEnd(st) {
  const enemies = st.units.some((u) => u.alive && u.side === 'enemy');
  const players = st.units.some((u) => u.alive && u.side === 'player');
  if (!players) { st.screen = 'lose'; return 'lose'; }
  if (!enemies) {
    st.score += 200 + Math.max(0, 12 - st.round) * 25;
    if (st.level >= LEVEL_COUNT - 1) { st.screen = 'win'; return 'win'; }
    st.screen = 'levelclear';
    return 'win';
  }
  return null;
}

// Rencana AI bandit: pilih petak tujuan + sasaran terbaik.
// Skor: bisa menyerang > kerusakan > sasaran sekarat/tabib > makin dekat.
export function aiPlan(st, unit) {
  const reach = reachable(st, unit);
  let best = null;
  for (const node of reach.values()) {
    const targets = targetsFrom(st, unit, node.x, node.y);
    const nearest = Math.min(...st.units.filter((u) => u.alive && u.side === 'player')
      .map((u) => dist(node.x, node.y, u.x, u.y)), 99);
    const terrainDef = terrainAt(st, node.x, node.y).def;
    for (const t of [null, ...targets]) {
      let score = -nearest * 3 + terrainDef * 2 - node.cost * 0.1;
      if (t) {
        const dmg = Math.max(1, unit.atk - terrainAt(st, t.x, t.y).def);
        score += 100 + dmg * 4 + (t.hp <= dmg ? 60 : 0) + (t.kind === 'tabib' ? 18 : 0) - t.hp * 0.3;
        // hindari serangan balik mematikan bila bisa
        if (t.alive && dist(node.x, node.y, t.x, t.y) <= t.range && t.atk / 2 >= unit.hp) score -= 40;
      }
      if (!best || score > best.score) best = { score, x: node.x, y: node.y, path: node.path, targetId: t ? t.id : null };
    }
  }
  return best;
}

export function starsFor(st) {
  if (st.screen !== 'win') return 0;
  if (st.stats.fallen === 0 && st.stats.rounds <= 16) return 3;
  if (st.stats.fallen <= 1) return 2;
  return 1;
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
