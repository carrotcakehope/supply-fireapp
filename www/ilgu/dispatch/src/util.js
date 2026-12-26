// 복사본: fire-dispatch/src/util.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 공통 계산. 거리 단위는 모두 m, x는 동쪽, y는 남쪽 (3D에서는 y가 z가 된다)
(function (D) {
  'use strict';
  D.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    const r = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    r.range = (a, b) => a + (b - a) * r();
    r.pick = (l) => l[Math.floor(r() * l.length)];
    return r;
  };
  D.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  D.lerp = (a, b, t) => a + (b - a) * t;
  D.toward = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
  D.angle = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // 중심, 방향, 앞뒤 길이로 네모(볼록 다각형) 만들기
  D.box = function (x, y, a, back, front, half) {
    const c = Math.cos(a), s = Math.sin(a), p = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    return [p(front, -half), p(front, half), p(-back, half), p(-back, -half)];
  };
  D.rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  D.bounds = function (P) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of P) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    return [x0, y0, x1, y1];
  };
  // 볼록 다각형끼리 겹치면 A를 밀어낼 방향과 깊이를 돌려준다
  D.overlap = function (A, B) {
    let best = Infinity, nx = 0, ny = 0;
    for (const P of [A, B]) {
      for (let i = 0; i < P.length; i++) {
        const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length];
        let ex = by - ay, ey = ax - bx; const l = Math.hypot(ex, ey); if (l < 1e-9) continue; ex /= l; ey /= l;
        let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
        for (const [x, y] of A) { const d = x * ex + y * ey; if (d < a0) a0 = d; if (d > a1) a1 = d; }
        for (const [x, y] of B) { const d = x * ex + y * ey; if (d < b0) b0 = d; if (d > b1) b1 = d; }
        const left = a1 - b0, right = b1 - a0; if (left <= 0 || right <= 0) return null;
        const d = Math.min(left, right); if (d < best) { best = d; const s = left < right ? -1 : 1; nx = ex * s; ny = ey * s; }
      }
    }
    return { nx, ny, depth: best };
  };
  // 점에서 (dx,dy) 쪽으로 쏜 빛이 다각형에 닿는 거리
  D.ray = function (x, y, dx, dy, P, max) {
    let best = max;
    for (let i = 0; i < P.length; i++) {
      const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length], ex = bx - ax, ey = by - ay, den = dx * ey - dy * ex;
      if (Math.abs(den) < 1e-9) continue;
      const t = ((ax - x) * ey - (ay - y) * ex) / den, u = ((ax - x) * dy - (ay - y) * dx) / den;
      if (t >= 0 && t < best && u >= 0 && u <= 1) best = t;
    }
    return best;
  };
  // 꺾은선 길: 길이를 재 두고, 거리 s에서의 자리와 방향을 찾는다
  D.path = function (pts) {
    const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const P = { pts, at, len: at[at.length - 1] };
    P.pose = function (s, off) {
      let i = 1; while (i < pts.length - 1 && at[i] < s) i++;
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = at[i] - at[i - 1] || 1, t = (s - at[i - 1]) / l, a = Math.atan2(by - ay, bx - ax), o = off || 0;
      return { x: ax + (bx - ax) * t - Math.sin(a) * o, y: ay + (by - ay) * t + Math.cos(a) * o, a };
    };
    P.near = function (x, y) {
      let best = { d: Infinity, s: 0 };
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], ex = bx - ax, ey = by - ay, l2 = ex * ex + ey * ey || 1, t = D.clamp(((x - ax) * ex + (y - ay) * ey) / l2, 0, 1);
        const d = Math.hypot(ax + ex * t - x, ay + ey * t - y); if (d < best.d) best = { d, s: at[i - 1] + Math.sqrt(l2) * t };
      }
      return best;
    };
    return P;
  };
})(globalThis.D = globalThis.D || {});
