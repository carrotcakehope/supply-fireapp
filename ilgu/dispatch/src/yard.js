// 건물 앞마당: 도면을 아래로 늘려 정문 밖에 실제로 걸어 다니는 자리를 만든다. 지휘소, 공기통, 임시응급의료소가 여기 있다
// rescue/building.js(복사본)는 28줄짜리 건물만 안다. 그래서 building 다음, sim 앞에서 불러 줄 수를 늘리고 건물 자료의 아래쪽을 채운다
(function (G) {
  'use strict';
  const W = G.W, T = G.T, BH = G.BH = G.H, H = G.H = BH + 7, make = G.makeBuilding;
  // 걸어 다니는 자리와, 물건이 있어 못 지나가는 자리(칸)
  const Y = G.YARD = { x: 9, y: BH, w: 28, h: 6, solid: [[18, 29, 2, 1], [16, 31, 2, 1], [28, 29, 8, 1], [28, 32, 8, 1]] };
  G.inYard = (o) => o.f === 1 && !o.stair && o.y >= BH - 0.2;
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
