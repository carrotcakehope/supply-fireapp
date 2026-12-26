// 복사본: fire-dispatch/src/rescue/util.js (tools/copy.js가 만든다. 여기서 고치지 말 것)
// 복사본: fire-escape/src/util.js (tools/copy-rules.js가 만든다. 여기서 고치지 말 것)
// 공통 도구: 씨앗이 있는 난수, 자주 쓰는 계산
(function (G) {
  'use strict';
  G.rng = function (seed) {
    let a = seed >>> 0;
    const r = function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (n) => Math.floor(r() * n);
    r.range = (lo, hi) => lo + r() * (hi - lo);
    r.pick = (list) => list[r.int(list.length)];
    r.shuffle = (list) => {
      const o = list.slice();
      for (let i = o.length - 1; i > 0; i--) { const j = r.int(i + 1); [o[i], o[j]] = [o[j], o[i]]; }
      return o;
    };
    return r;
  };
  G.clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  G.lerp = (a, b, k) => a + (b - a) * k;
  G.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  G.angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  G.DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
})(typeof window !== 'undefined' ? (window.G = window.G || {}) : (globalThis.G = globalThis.G || {}));
