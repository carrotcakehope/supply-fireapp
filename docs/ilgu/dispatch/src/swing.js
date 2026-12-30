// 계단참을 지나는 호스와 라이트라인의 그림. 팽팽하게 당긴 길을 그대로 그리면 난간 끝에서 V자로 꺾여, 계단참을 넓게 돌아 나가는 U자로 휘어 그린다 (2026-12-31, 사용자가 그려 준 노란 선)
// 규칙이 쓰는 길(Z.trail, Z.lite.pts)과 길이는 건드리지 않는다. 한쪽 계단에서 올라와 다른 쪽 계단으로 빠진 자리만 휜다
(function () {
  const D = globalThis.D, G = globalThis.G, ease = (v) => { v = D.clamp(v, 0, 1); return v * v * (3 - 2 * v); }, len = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2]);
  // 이 점이 어느 계단실의 어느 쪽 계단인가: 0 계단참, 1 올라감, 2 내려감. 계단실 밖이면 null
  const spot = (q) => { const st = G.STAIRS.find((s) => q[1] >= s.x && q[1] < s.x + s.w && q[2] >= s.y && q[2] < s.y + s.h); if (!st) return null; const y0 = st.up[1], on = q[2] >= y0 && q[2] < y0 + 3; return { st, way: !on ? 0 : q[1] < st.down[0] ? 1 : 2 }; };
  // 지나간 자리를 대신할 U자: 바깥쪽으로 붙어 올라와 계단참을 크게 돌고 바깥쪽으로 내려간다. inn: 줄마다 안쪽으로 조금씩 비켜 겹치지 않게
  function curve(st, a, b, way, inn) {
    const s = st.up[1] < st.land ? 1 : -1, edge = s > 0 ? st.up[1] + 3 : st.up[1], lane = (w) => (w === 1 ? st.up[0] + 0.55 + inn : st.down[0] + 1.45 - inn), xa = lane(way), xb = lane(3 - way), top = edge + s * (2.15 - inn * 1.3), P = [], bez = (p, q, r, t, n) => { for (let i = 1; i <= n; i++) { const u = i / n, v = 1 - u; P.push([0, v * v * v * p[0] + 3 * v * v * u * q[0] + 3 * v * u * u * r[0] + u * u * u * t[0], v * v * v * p[1] + 3 * v * v * u * q[1] + 3 * v * u * u * r[1] + u * u * u * t[1]]); } };
    P.push([0, a[1], a[2]]); const m = (y) => (y + edge) / 2; bez([a[1], a[2]], [a[1], m(a[2])], [xa, m(a[2])], [xa, edge], 10); bez([xa, edge], [xa, top], [xb, top], [xb, edge], 20); bez([xb, edge], [xb, m(b[2])], [b[1], m(b[2])], [b[1], b[2]], 10); return P;
  }
  // 아직 다른 쪽 계단으로 안 빠졌어도 난간 끝의 뾰족한 모서리는 둥글린다. 앞뒤 1.4칸을 고르게 섞고, 양 끝으로 갈수록 덜 섞어 끝은 제자리다
  const SOFT = 7;
  function soften(l, f, solid) {
    let out = l; for (let i = 1; i < l.length - 1; i++) { if (l[i][0] !== f || !spot(l[i])) continue; let n = 0; while (n < SOFT && i - n > 0 && i + n < l.length - 1 && l[i - n - 1][0] === f && l[i + n + 1][0] === f) n++; if (!n) continue; let x = 0, y = 0, w = 0; for (let k = -n; k <= n; k++) { const v = n + 1 - Math.abs(k); x += l[i + k][1] * v; y += l[i + k][2] * v; w += v; } x /= w; y /= w; if (solid && solid(x, y)) continue; if (out === l) out = l.slice(); out[i] = [f, x, y]; }
    return out;
  }
  // l: [층, x, y] 길. free: 줄 끝을 사람이 쥐고 같은 층에 있으면 참. 쥔 데는 그대로 두고 뒤로 갈수록 휘어, 걷는 동안 갑자기 튀지 않는다. 돌려주는 길은 점의 수와 차례가 l과 같다
  // flat: 모서리만 둥글리고 크게 돌리지는 않는다
  D.swing = function (l, f, inn, free, solid, flat) {
    l = soften(l, f, solid); if (flat) return l; let out = l, last = null; const all = l.length - 1;
    for (let i = 0; i <= all; i++) {
      const q = l[i][0] === f ? spot(l[i]) : null; if (!q) { last = null; continue; } if (!q.way) continue; if (!last || last.st !== q.st || last.way === q.way) { last = { st: q.st, way: q.way, i }; continue; }
      // last.i는 앞 계단에서 마지막으로 밟은 점. 두 계단에서 각각 끝까지 넓힌다
      let a = last.i, b = i; const same = (k, w) => { if (k < 0 || k > all || l[k][0] !== f) return false; const p = spot(l[k]); return !!p && p.st === q.st && p.way === w; }; while (same(a - 1, last.way)) a--; while (same(b + 1, q.way)) b++;
      const C = curve(q.st, l[a], l[b], last.way, inn || 0); if (!solid || !C.some((p) => solid(p[1], p[2]))) {
        const S = [0], R = [0]; for (let k = 1; k < C.length; k++) S.push(S[k - 1] + len(C[k - 1], C[k])); for (let k = a + 1; k <= b; k++) R.push(R[k - a - 1] + len(l[k - 1], l[k])); const sum = S[S.length - 1], run = R[R.length - 1] || 1, deep = free && b === all ? ease(Math.abs(l[b][2] - (q.st.up[1] < q.st.land ? q.st.up[1] + 3 : q.st.up[1])) / 2) : 1; if (out === l) out = l.slice();
        for (let k = a, j = 1; k <= b; k++) { const t = R[k - a] / run * sum; while (j < S.length - 1 && S[j] < t) j++; const u = D.clamp((t - S[j - 1]) / (S[j] - S[j - 1] || 1), 0, 1), w = deep * (free && b === all ? ease((run - R[k - a]) / 2.2) : 1); out[k] = [f, D.lerp(l[k][1], D.lerp(C[j - 1][1], C[j][1], u), w), D.lerp(l[k][2], D.lerp(C[j - 1][2], C[j][2], u), w)]; }
      }
      last = { st: q.st, way: q.way, i: b }; i = b;
    }
    return out;
  };
})();
