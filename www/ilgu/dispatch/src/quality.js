// 화면 품질: 저사양(기본)과 높음. 운전과 현장에만 쓰고 소방서 안은 늘 높음이다. 환경설정에서 바꾸고 이 브라우저에 적어 둔다 (2026-12-27, 사용자가 정함)
// 저사양은 느린 것만 작은 그림(small)에 그려 화면 크기로 늘린다. 운전은 장면 전체, 건물과 앞마당은 불, 연기, 어둠만이다. 연기의 짙기와 보이는 거리는 그대로다
// 건물의 바닥, 도면, 사람은 저사양에서도 제 크기로 그린다. 소방관과 도면은 한 장면에 칠하는 점의 0.5%쯤이라 줄여도 빨라지지 않고 흐려서 눈만 아팠다
(function (D) {
  'use strict';
  const Q = D.quality = { low: true, small: document.createElement('canvas') }; Q.ctx = Q.small.getContext('2d');
  try { Q.low = localStorage.getItem('dispatch.look') !== 'high'; } catch (e) { /* 저장 공간 없음 */ }
  const DOTS = 560000; // 저사양에서 한 장면에 그리는 점의 수. 1920x1080이면 가로세로 0.52배쯤
  Q.full = () => Math.min(2, window.devicePixelRatio || 1);
  Q.scale = (w, h) => (Q.low ? Math.min(Q.full(), Math.sqrt(DOTS / Math.max(1, w * h))) : Q.full());
  // 저사양일 때 장면을 그릴 작은 그림. 크기가 바뀌었으면 맞춘다
  Q.scene = (w, h) => { const s = Q.scale(w, h), a = Math.round(w * s), b = Math.round(h * s); if (Q.small.width !== a || Q.small.height !== b) { Q.small.width = a; Q.small.height = b; } return Q.ctx; };
  Q.show = (cv, main, over) => { /* over: 이미 그린 바닥과 사람 위에 얹는다 */ main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = over ? 'source-over' : 'copy'; main.imageSmoothingEnabled = true; main.imageSmoothingQuality = 'low'; main.drawImage(Q.small, 0, 0, cv.width, cv.height); main.globalCompositeOperation = 'source-over'; };
  // 큰 그림을 작게 그릴 때 쓴다. 한 번에 확 줄이면 점을 건너뛰어 투구가 얼룩지고 글자가 깨질 수 있다. 반씩 줄여 둔 것 가운데 알맞은 크기를 골라 그린다
  const half = new WeakMap(), fit = (im, px) => { let l = half.get(im), i = 0; if (!l) half.set(im, l = [im]); while (l[i].width > px * 1.5 && l[i].width > 8 && l[i].height > 8) { if (!l[i + 1]) { const a = l[i], e = document.createElement('canvas'); e.width = Math.ceil(a.width / 2); e.height = Math.ceil(a.height / 2); e.getContext('2d').drawImage(a, 0, 0, e.width, e.height); l.push(e); } i++; } return l[i]; };
  globalThis.G.art.blit = (c, im, x, y, w, h) => { const m = c.getTransform(); c.drawImage(fit(im, w * Math.hypot(m.a, m.b)), x, y, w, h); };
  Q.set = (low) => { if (low === Q.low) return; Q.low = low; try { if (low) localStorage.removeItem('dispatch.look'); else localStorage.setItem('dispatch.look', 'high'); } catch (e) { /* 저장 못 해도 그대로 쓴다 */ } dispatchEvent(new Event('resize')); }; // 화면 크기가 바뀐 것처럼 다시 맞춘다
})(globalThis.D = globalThis.D || {});
