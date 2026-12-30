// 첫 화면 음악 (2026-12-28, 사용자가 고른 곡). 제미나이로 만든 가사 없는 곡이다
// 첫 화면과 그 안의 화면(게임 시작, 조작법, 환경설정)에서만 나온다. 출동하면 바로 끊긴다. 소리를 끄거나 다른 탭을 보면 그 자리에 멈췄다가 이어서 나온다
(function (D) {
  'use strict';
  const M = D.music = { vol: 0.4, up: 2.5, down: 0.25, slow: 1.3 /* 막이 내려올 때는 화면과 같이 천천히 줄어든다 */, turn: 111.5 /* 끝이 스르르 꺼지는 이때 처음을 겹쳐 틀어 끊김 없이 돈다 */ };
  // 지금 나와야 하는지: 'play' 나온다, 'hold' 자리를 지키고 멈춘다, 'stop' 끝낸다
  M.want = (title, on, hidden) => (!title ? 'stop' : on && !hidden ? 'play' : 'hold');
  if (typeof Audio === 'undefined' || typeof document === 'undefined') return;
  let now = null, old = null, level = 0, shut = false, last = 0;
  const make = () => { const a = new Audio('assets/music/title.mp3'); a.preload = 'auto'; a.volume = 0; return a; };
  const go = (a) => { const p = a.play(); if (p) p.catch(() => { if (a === now) shut = true; }); }; // 브라우저는 한 번 누르기 전에는 소리를 막는다. 막히면 누를 때까지 기다린다
  M.now = () => now; M.shut = () => shut; M.wake = () => { shut = false; M.step(0); }; M.step = function (dt) {
    const veil = !!D.veil && D.veil.on === 'down', w = veil && now ? 'hold' : M.want(!!document.querySelector('#screen:not([hidden]) > .title'), D.sound.on, document.hidden); if (w === 'stop' && !now) return; if (!now) now = make();
    level = Math.max(0, Math.min(1, level + (w === 'play' ? (now.paused ? 0 : dt / M.up) : -dt / (veil ? M.slow : M.down)))); [now, old].forEach((a) => { if (a) a.volume = level * M.vol; });
    if (w === 'play') { if (!shut) [now, old].forEach((a) => { if (a && a.paused && !a.ended) go(a); }); if (now.currentTime >= M.turn) { old = now; now = make(); now.volume = level * M.vol; go(now); } if (old && old.ended) old = null; return; }
    if (level > 0) return; [now, old].forEach((a) => { if (a && !a.paused) a.pause(); }); if (w === 'stop') now = old = null;
  };
  ['pointerdown', 'click', 'keydown'].forEach((n) => addEventListener(n, () => { if (shut) M.wake(); }, true)); // 손가락으로 누를 때는 뗀 뒤(click)에야 소리가 풀린다
  document.addEventListener('visibilitychange', () => { if (document.hidden) { level = 0; M.step(0); } }); // 안 보이는 탭에서는 시계가 느려서 바로 멈춘다
  setInterval(() => { const t = performance.now(), dt = Math.min(0.2, (t - last) / 1000); last = t; M.step(dt); }, 50);
})(globalThis.D = globalThis.D || {});
