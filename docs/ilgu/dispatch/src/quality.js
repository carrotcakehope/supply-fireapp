// 화면 품질: 저사양(기본)과 높음. 운전과 현장에만 쓰고 소방서 안은 늘 높음이다. 환경설정에서 바꾸고 이 브라우저에 적어 둔다 (2026-12-27, 사용자가 정함)
// 저사양은 장면을 작은 그림(small)에 그려 화면 크기로 늘린다. 글자는 늘린 뒤에 제 크기로 써서 또렷하다. 연기의 짙기와 보이는 거리는 그대로다
(function (D) {
  'use strict';
  const Q = D.quality = { low: true, small: document.createElement('canvas') }; Q.ctx = Q.small.getContext('2d');
  try { Q.low = localStorage.getItem('dispatch.look') !== 'high'; } catch (e) { /* 저장 공간 없음 */ }
  const DOTS = 560000; // 저사양에서 한 장면에 그리는 점의 수. 1920x1080이면 가로세로 0.52배쯤
  Q.full = () => Math.min(2, window.devicePixelRatio || 1);
  Q.scale = (w, h) => (Q.low ? Math.min(Q.full(), Math.sqrt(DOTS / Math.max(1, w * h))) : Q.full());
  // 저사양일 때 장면을 그릴 작은 그림. 크기가 바뀌었으면 맞춘다
  Q.scene = (w, h) => { const s = Q.scale(w, h), a = Math.round(w * s), b = Math.round(h * s); if (Q.small.width !== a || Q.small.height !== b) { Q.small.width = a; Q.small.height = b; } return Q.ctx; };
  Q.show = (cv, main) => { main.setTransform(1, 0, 0, 1, 0, 0); main.globalAlpha = 1; main.globalCompositeOperation = 'copy'; main.imageSmoothingEnabled = true; main.imageSmoothingQuality = 'low'; main.drawImage(Q.small, 0, 0, cv.width, cv.height); main.globalCompositeOperation = 'source-over'; };
  Q.set = (low) => { if (low === Q.low) return; Q.low = low; try { if (low) localStorage.removeItem('dispatch.look'); else localStorage.setItem('dispatch.look', 'high'); } catch (e) { /* 저장 못 해도 그대로 쓴다 */ } dispatchEvent(new Event('resize')); }; // 화면 크기가 바뀐 것처럼 다시 맞춘다
})(globalThis.D = globalThis.D || {});
