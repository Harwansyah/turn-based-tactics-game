// Adegan deterministik untuk screenshot: ?shot=start|play|end
import { startLevel } from './logic.js';

export function applyShot(st, shot) {
  if (shot === 'start') {
    st.screen = 'title';
    return st;
  }
  if (shot === 'play') {
    startLevel(st, 0, true);
    st.screen = 'play';
    st.round = 3; st.elapsed = 154; st.score = 300;
    const put = (kind, nth, x, y, hp) => {
      const u = st.units.filter((v) => v.kind === kind)[nth];
      u.x = x; u.y = y; if (hp) u.hp = hp;
      return u;
    };
    const pendekar = put('pendekar', 0, 6, 3, 24);
    put('pemanah', 0, 4, 3, 22);
    put('tabib', 0, 3, 4, 17);
    put('petani', 0, 4, 5, 20);
    const kerbau = put('kerbau', 0, 5, 5, 31);
    const rampokA = put('rampok', 0, 7, 3, 13);
    put('rampok', 1, 9, 4, 22);
    const begal = put('begal', 0, 8, 5, 18);
    put('pemanahLiar', 0, 10, 2, 18);
    put('rampok', 2, 9, 6, 16);
    // urutan inisiatif ronde 3: Begal & Kerbau sudah bertindak, kini Pendekar
    const bySpd = [...st.units].sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
    st.queue = bySpd.map((u) => u.id);
    st.qi = st.queue.indexOf(pendekar.id);
    st.activeId = pendekar.id;
    begal.acted = true; kerbau.acted = true;
    st.phase = 'move'; st.mode = 'attack';
    st.cursor = { x: pendekar.x, y: pendekar.y };
    st.log = [
      'Kerbau menyeruduk Begal Cepat: 8',
      'Begal Cepat menyerang Tabib: 6',
      '— Ronde 3 —',
      'Pemanah menyerang Rampok: 7 KRITIS!',
    ];
    void rampokA;
    return st;
  }
  if (shot === 'end') {
    startLevel(st, 2, true);
    st.screen = 'win';
    st.round = 6; st.elapsed = 612; st.score = 1850;
    st.stats = { kills: 18, damage: 214, healed: 47, crits: 6, fallen: 0, rounds: 14 };
    for (const u of st.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    const hp = { pendekar: 19, pemanah: 22, tabib: 20, petani: 14, kerbau: 27 };
    for (const u of st.units) if (u.side === 'player') u.hp = hp[u.kind];
    st.log = ['Kepala Bandit gugur!', 'Pendekar menyerang Kepala Bandit: 12 KRITIS!'];
    return st;
  }
  return st;
}
