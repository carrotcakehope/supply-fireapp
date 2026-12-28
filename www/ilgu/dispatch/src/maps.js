// 맵 메이커(tools/maker.html)에서 바꾼 문, 창문, 유도등을 건물에 끼워 넣는다. 바꾼 것은 src/mapedit.js에 층별로 있고, 거기 없는 층은 원래 도면 그대로다 (2026-12-28, 사용자가 정함)
// 한 층: { doors: [[x, y]], windows: [[x, y]], guides: [[x, y, nx, ny, 방향들]] }. 방향은 'LRUD' 글자, 바닥 유도등은 nx와 ny가 0이고 x, y가 한가운데다(0.5나 정수). 벽 유도등의 x, y는 벽 앞 칸, nx, ny는 벽 쪽
(function (D) {
  'use strict';
  const G = globalThis.G, W = G.W, H = G.H, T = G.T, at = G.at, WAY = D.WAY = { L: [-1, 0], R: [1, 0], U: [0, -1], D: [0, 1] }, far = (a, b, x, y) => Math.max(Math.abs(a - x), Math.abs(b - y));
  const inn = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x > G.YARD.left && y > G.YARD.top && x < W - 1 && y < G.BH - 1, has = (l, x, y) => l.some((q) => q[0] === x && q[1] === y);
  const fixed = (F) => [...F.hydrants, ...F.ext, ...F.descent, F.plan0], room = (F, x, y) => F.rooms[F.room[at(x, y)]], inside = (r) => !!r && r.type !== 'hall' && r.type !== 'stair';
  // 문을 다 메운 벽을 놓고 본다. 문 자리는 마주 보는 두 쪽만 바닥이어야 한다
  const wallAt = (F, x, y) => F.t[at(x, y)] === T.WALL || F.doors.some((d) => d.kind !== 'fire' && d.x === x && d.y === y), floorAt = (F, x, y) => F.t[at(x, y)] === T.FLOOR;
  const sides = (F, x, y) => { const o = G.DIR.filter(([a, b]) => floorAt(F, x + a, y + b)); return o.length === 2 && o[0][0] === -o[1][0] && o[0][1] === -o[1][1] ? o.map(([a, b]) => [x + a, y + b]) : null; };
  const outer = (F, x, y) => { if (!Number.isInteger(x) || !Number.isInteger(y)) return null; const l = G.YARD.left, t = G.YARD.top; if (y > t && y < G.BH - 1) { if (x === l) return [1, 0]; if (x === W - 1) return [-1, 0]; } if (x > l && x < W - 1) { if (y === t) return [0, 1]; if (y === G.BH - 1) return [0, -1]; } return null; };

  // 하나씩 놓을 수 있는 자리인지. 안 되면 까닭을 돌려준다
  D.doorSpot = (F, x, y) => { if (!inn(x, y) || !wallAt(F, x, y)) return '문은 건물 안쪽 벽에 놓는다'; if (fixed(F).some((h) => h.x === x && h.y === y)) return '소화전, 소화기, 안내도가 있는 벽이다'; const s = sides(F, x, y); if (!s) return '문 양쪽이 바닥이어야 한다. 벽 모서리나 두꺼운 벽에는 못 놓는다'; const r = s.map((q) => room(F, ...q)); if (r.some((q) => q && q.type === 'stair')) return '계단실에는 방문을 못 놓는다'; if (!r.some(inside)) return '문은 방에 붙은 벽에 놓는다'; if (F.items.some((i) => ['receiver', 'mybed'].includes(i.kind) && s.some(([a, b]) => a >= i.x - 1 && b >= i.y - 1 && a <= i.x + i.w && b <= i.y + i.h))) return '수신기와 침대 앞이라 못 놓는다'; return ''; };
  D.windowSpot = (F, x, y) => { if (!F.f) return '지하에는 창문이 없다'; const n = outer(F, x, y); if (!n || F.t[at(x, y)] !== T.WALL) return '창문은 건물 바깥벽에 놓는다'; if (!floorAt(F, x + n[0], y + n[1])) return '창문 안쪽이 바닥이어야 한다'; if (room(F, x + n[0], y + n[1]).type === 'stair') return '계단실에는 창문을 못 놓는다'; if (fixed(F).some((h) => h.x === x && h.y === y)) return '소화기나 완강기가 있는 벽이다'; return ''; };
  D.guideSpot = (F, [x, y, nx, ny, way], doors) => {
    if (typeof way !== 'string' || !way || !/^[LRUD]+$/.test(way) || new Set(way).size !== way.length) return '유도등 화살표를 하나 이상 켠다'; const dry = (a, b) => a >= 0 && b >= 0 && a < W && b < G.BH && floorAt(F, a, b);
    if (!nx && !ny) { if (![x, y].every((v) => Number.isFinite(v) && Number.isInteger(v * 2)) || Number.isInteger(x) !== Number.isInteger(y)) return '유도등 자리가 이상하다'; const l = Number.isInteger(x) ? [[x - 1, y - 1], [x, y - 1], [x - 1, y], [x, y]] : [[Math.floor(x), Math.floor(y)]]; if (!l.every(([a, b]) => dry(a, b))) return '바닥 유도등은 바닥에 놓는다'; return l.some(([a, b]) => F.solid[at(a, b)]) ? '가구가 있는 자리다' : ''; }
    if (Math.abs(nx) + Math.abs(ny) !== 1 || ![x, y].every(Number.isInteger) || !dry(x, y)) return '벽 유도등은 바닥과 맞닿은 벽에 놓는다'; const a = x + nx, b = y + ny; if (a < 0 || b < 0 || a >= W || b >= G.BH || !wallAt(F, a, b) || has(doors || [], a, b)) return '벽 유도등은 문이 없는 벽에 놓는다'; return fixed(F).some((h) => h.x === a && h.y === b) ? '소화전, 소화기, 안내도가 있는 벽이다' : '';
  };

  // 지금 층을 저장하는 꼴로 적는다. wins: 그 층 창문
  const back = ([a, b]) => Object.keys(WAY).find((k) => WAY[k][0] === a && WAY[k][1] === b);
  D.readFloor = (F, wins) => ({ doors: F.doors.filter((d) => d.kind !== 'fire').map((d) => [d.x, d.y]), windows: wins.filter((w) => !w.fan).map((w) => [w.x, w.y]), guides: F.guides.map((g) => [g.floor ? g.cx : g.x, g.floor ? g.cy : g.y, g.nx, g.ny, g.dirs ? g.dirs.map(back).join('') : [[g.dx, g.dy], g.two].filter(Boolean).map(back).join('')]) });

  // 한 층이 게임을 할 수 있는 맵인지. 안 되는 까닭과 자리를 모두 적는다. F는 고치기 전 층
  D.checkFloor = function (F, e) {
    const l = [], no = (text, x, y) => l.push({ f: F.f, text, x, y }); if (!e || !['doors', 'windows', 'guides'].every((k) => Array.isArray(e[k]) && e[k].length < 400 && e[k].every(Array.isArray))) { no('맵 자료가 깨졌다'); return l; }
    const twice = (k, name) => e[k].forEach(([x, y, a, b], i) => { if (e[k].some((q, j) => j < i && q[0] === x && q[1] === y && (k !== 'guides' || q[2] === a && q[3] === b))) no(`같은 자리에 ${name} 두 개다`, x, y); }); twice('doors', '문이'); twice('windows', '창문이'); twice('guides', '유도등이');
    let good = true; e.doors.forEach(([x, y], i) => { const why = D.doorSpot(F, x, y); if (why) { good = false; no(why, x, y); } else if (e.doors.some(([a, b], j) => j < i && Math.abs(a - x) + Math.abs(b - y) === 1)) no('문 두 개가 붙어 있다. 한 칸 띄운다', x, y); });
    e.windows.forEach(([x, y]) => { const why = D.windowSpot(F, x, y); if (why) no(why, x, y); }); e.guides.forEach((g) => { const why = D.guideSpot(F, g, e.doors); if (why && why !== '가구가 있는 자리다') no(why, g[0], g[1]); }); if (!good) return l;
    // 방마다 문이 있고, 복도에서 걸어서 갈 수 있어야 한다
    const link = e.doors.map(([x, y]) => sides(F, x, y).map(([a, b]) => F.room[at(a, b)])), seen = new Set(F.rooms.filter((r) => r.type === 'hall').map((r) => r.id)); for (let i = 0; i < F.rooms.length; i++) link.forEach(([a, b]) => { if (seen.has(a)) seen.add(b); else if (seen.has(b)) seen.add(a); });
    F.rooms.filter(inside).forEach((r) => { const own = link.filter((q) => q.includes(r.id)), cx = r.x + r.w / 2, cy = r.y + r.h / 2; if (!own.length) no(`${r.name}에 문이 없다`, cx, cy); else if (!seen.has(r.id)) no(`${r.name}에 복도에서 갈 수 없다`, cx, cy); }); return l;
  };

  // 방 안의 빈칸이 모두 이어져 있는지
  function whole(F, r) { const free = G.freeCells(F, r); if (!free.length) return false; const seen = new Set([at(...free[0])]), q = [free[0]]; while (q.length) { const [x, y] = q.pop(); G.DIR.forEach(([i, j]) => { const X = x + i, Y = y + j, k = at(X, Y); if (X >= r.x && Y >= r.y && X < r.x + r.w && Y < r.y + r.h && !F.solid[k] && F.t[k] === T.FLOOR && !seen.has(k)) { seen.add(k); q.push([X, Y]); } }); } return seen.size === free.length; }
  // 새 문과 창문 앞을 막는 가구를 치운다. 치운 자리가 다른 가구에 갇히면 가까운 것부터 더 치운다
  function clear(F, x, y, r, hit) {
    const out = (i) => { F.items.splice(F.items.indexOf(i), 1); for (let b = i.y; b < i.y + i.h; b++) for (let a = i.x; a < i.x + i.w; a++) F.solid[at(a, b)] = 0; }, mine = () => F.items.filter((i) => i.room === r.id && !['receiver', 'mybed'].includes(i.kind)); mine().filter(hit).forEach(out);
    while (!whole(F, r)) { const l = mine().sort((a, b) => far(a.x, a.y, x, y) - far(b.x, b.y, x, y)); if (!l.length) return; out(l[0]); }
  }
  function fit(F, e) {
    const old = F.doors.filter((d) => d.kind !== 'fire'), was = (x, y) => old.findIndex((d) => d.x === x && d.y === y), doors = e.doors.map(([x, y]) => ({ x, y, n: was(x, y), s: sides(F, x, y).map(([a, b]) => room(F, a, b)) })), had = new Map(F.rooms.map((r) => [r.id, r.doors || []]));
    old.forEach((d) => { F.t[at(d.x, d.y)] = T.WALL; }); doors.forEach((d) => { F.t[at(d.x, d.y)] = T.DOOR; const r = d.s.filter(inside); d.own = r.find((q) => has(had.get(q.id), d.x, d.y)) || r[0]; d.hall = d.s.some((q) => q.type === 'hall'); });
    // 문 차례: 원래 있던 문이 먼저, 그다음 복도로 난 문. 방의 첫 문은 불난 방 앞문으로도 쓴다
    doors.sort((a, b) => (a.n < 0) - (b.n < 0) || a.n - b.n || b.hall - a.hall); F.rooms.filter(inside).forEach((r) => { let l = doors.filter((d) => d.own === r); if (!l.length) l = doors.filter((d) => d.s.includes(r)); r.doors = l.map((d) => [d.x, d.y]); });
    F.doors = [...F.doors.filter((d) => d.kind === 'fire'), ...doors.map((d) => ({ f: F.f, x: d.x, y: d.y, kind: 'wood', open: false, burn: 0 }))]; delete F.doorMap;
    doors.filter((d) => d.n < 0).forEach((d) => d.s.filter(inside).forEach((r) => clear(F, d.x, d.y, r, (i) => i.x <= d.x + 1 && i.y <= d.y + 1 && i.x + i.w > d.x - 1 && i.y + i.h > d.y - 1)));
    if (F.f) F.wins = e.windows.map(([x, y]) => { const [nx, ny] = outer(F, x, y), ax = x + nx, ay = y + ny, r = room(F, ax, ay); if (F.solid[at(ax, ay)] && inside(r)) clear(F, ax, ay, r, (i) => ax >= i.x && ay >= i.y && ax < i.x + i.w && ay < i.y + i.h); return { x, y, nx, ny, ax, ay, room: r.id }; });
    F.guides = e.guides.map(([x, y, nx, ny, way], i) => { const dirs = [...way].map((k) => WAY[k]), floor = !nx && !ny; return { id: 'guide' + F.f + '-' + i, f: F.f, x: floor ? Math.ceil(x) - 1 : x, y: floor ? Math.ceil(y) - 1 : y, cx: floor ? x : x + 0.5 + nx * 0.8, cy: floor ? y : y + 0.5 + ny * 0.8, dx: dirs[0][0], dy: dirs[0][1], two: dirs[1] || null, dirs, nx, ny, floor, far: [0, 0] }; });
  }
  // 건물에 끼워 넣는다. 못 쓰는 층은 원래대로 두고 까닭을 B.mapBad에 적는다
  D.applyMap = function (id, B, edit) { const l = (edit || (D.MAPEDIT || {})[id]) || {}; B.mapBad = []; Object.keys(l).forEach((f) => { const F = B.floors[f]; if (!F || F.none) return; const bad = D.checkFloor(F, l[f]); if (bad.length) { B.mapBad.push(...bad); if (typeof console !== 'undefined') console.warn('맵 ' + id + ' ' + G.FLOOR_NAME[f] + ': ' + bad[0].text); return; } fit(F, l[f]); }); return B; };
  // 저장하기 전 검사: 건물 셋을 다 본다
  D.checkMap = function (all) {
    const l = []; if (!all || typeof all !== 'object' || Array.isArray(all)) return [{ text: '맵 자료가 깨졌다' }]; const was = D.house;
    Object.keys(all).forEach((id) => { if (!['villa', 'gosi', 'market'].includes(id)) { l.push({ id, text: '모르는 건물이다' }); return; } const B = D.plainHouse(id); Object.keys(all[id]).forEach((f) => { const F = B.floors[f]; if (!F || F.none) l.push({ id, f, text: '없는 층이다' }); else D.checkFloor(F, all[id][f]).forEach((q) => l.push(Object.assign({ id }, q))); }); }); D.useHouse(was); return l;
  };
  // 원래 도면 그대로의 건물과, 고친 것을 끼운 건물
  D.plainHouse = (id, edit) => { D.useHouse(id); return D.buildHouse(id, edit || {}); };
})(globalThis.D = globalThis.D || {});
