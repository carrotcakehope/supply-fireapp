// 건물 앞마당: 도면을 아래로 늘려 정문 밖에 실제로 걸어 다니는 자리를 만든다. 지휘소, 공기용기, 임시응급의료소가 여기 있다
// rescue/building.js(복사본)는 28줄짜리 건물만 안다. 그래서 building 다음, sim 앞에서 불러 줄 수를 늘리고 건물 자료의 아래쪽을 채운다
(function (G) {
  'use strict';
  const W = G.W, T = G.T, BH = G.BH = G.H, H = G.H = BH + 7, make = G.makeBuilding;
  // 걸어 다니는 자리와, 물건이 있어 못 지나가는 자리(칸)
  // 앞마당은 남쪽이 기본이고, 투혼고시원은 서쪽이다. 서쪽 마당은 남쪽 마당을 시계 방향으로 90도 돌려 건물 왼쪽에 붙인 것이라, 자리와 규칙은 모두 남쪽 기준으로 적고 turn으로 옮긴다 (2026-12-27, 사용자가 정함)
  const SIDE = { south: { side: 'south', left: 0, top: 0, x: 9, y: BH, w: 28, h: 6, solid: [[18, 29, 2, 1], [16, 31, 2, 1], [28, 29, 8, 1], [28, 32, 8, 1]] }, west: { side: 'west', left: 7, top: 0, x: 1, y: 3, w: 6, h: 28, solid: [[5, 12, 1, 2], [1, 10, 3, 2], [5, 22, 1, 8], [2, 22, 1, 8]] }, north: { side: 'north', left: 0, top: 7, x: 9, y: 1, w: 28, h: 6, solid: [[26, 5, 2, 1], [27, 2, 2, 1], [10, 5, 8, 1], [10, 2, 8, 1]] } };
  const Y = G.YARD = Object.assign({}, SIDE.south), west = () => Y.side === 'west', north = () => Y.side === 'north'; G.setYard = (side) => Object.assign(Y, SIDE[side || 'south']);
  // 북쪽 마당(시장 상가)은 180도 돌린 것이고, 건물이 y 7부터 시작한다
  // turn: 남쪽 기준 자리를 지금 건물의 자리로, face: 보는 쪽, fx와 fy: 지금 건물의 자리를 남쪽 기준으로, isGate: 정문 칸인지(아니면 뒷문이다)
  G.turn = (x, y) => (west() ? [35 - y, x - 6] : north() ? [46 - x, 35 - y] : [x, y]); G.face = (a) => (west() ? a + Math.PI / 2 : north() ? a + Math.PI : a); G.fx = (o) => (west() ? o.y + 6 : north() ? 46 - o.x : o.x); G.fy = (o) => (west() ? 35 - o.x : north() ? 35 - o.y : o.y); G.isGate = (x, y) => (west() ? x === Y.left : y === (north() ? Y.top : BH - 1));
  G.inYard = (o) => o.f === 1 && !o.stair && G.fy(o) >= BH - 0.2;
  G.addYard = function (B) {
    B.floors.forEach((F) => {
      Object.keys(F).forEach((k) => { const a = F[k]; if (!ArrayBuffer.isView(a) || a.length !== W * BH) return; const b = new a.constructor(W * H); if (k === 'room' || k === 'dist') b.fill(-1); b.set(a); F[k] = b; });
      if (F.f !== 1) return; const id = F.rooms.length; F.rooms.push({ id, name: '앞마당', type: 'hall', yard: true });
      for (let y = Y.y; y < Y.y + Y.h; y++) for (let x = Y.x; x < Y.x + Y.w; x++) { F.t[G.at(x, y)] = T.FLOOR; F.room[G.at(x, y)] = id; }
      Y.solid.forEach(([x, y, w, h]) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) F.solid[G.at(i, j)] = 1; });
    });
    return B;
  };
  G.makeBuilding = () => G.addYard(make());
})(typeof window !== 'undefined' ? (window.G = window.G || {}) : (globalThis.G = globalThis.G || {}));
