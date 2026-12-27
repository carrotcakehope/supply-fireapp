// 멈춤: 소리를 끊지 않고 그 자리에 세워 두었다가, 이어서 하면 끊긴 데부터 그대로 다시 낸다 (2D판만)
// 소리판(엔진, 사이렌, 벨, 경종, 불)은 통째로 재우고, 말하던 녹음과 컴퓨터 목소리는 일시정지한다
(function (D) {
  'use strict';
  const S = D.sound, clock = () => (typeof performance === 'undefined' ? Date.now() : performance.now()), synth = () => (typeof window !== 'undefined' && window.speechSynthesis) || null; let lost = 0, from = 0, slept = [];
  S.decks = S.decks || []; // 소리판을 돌려주는 함수들. 소리판을 만드는 파일이 넣는다
  S.held = false; S.now = () => (S.held ? from : clock()) - lost; // 멈춘 동안은 가지 않는 시계. 말이 얼마나 남았는지는 이것으로 잰다
  S.hold = function () { if (S.held) return; from = clock(); S.held = true; slept = S.decks.map((f) => f()).filter((a) => a && a.state === 'running'); slept.forEach((a) => a.suspend()); if (S.voiceHold) S.voiceHold(); const y = synth(); if (y) y.pause(); };
  // drop: 이어서 하지 않고 처음으로 돌아가거나 다시 시작한다. 세워 둔 소리를 버린다
  S.release = function (drop) { if (!S.held) return; if (drop) { S.hushVoice(); if (S.bellOff) S.bellOff(); } lost += clock() - from; S.held = false; slept.forEach((a) => a.resume()); slept = []; if (S.voiceGo) S.voiceGo(); const y = synth(); if (y) y.resume(); };
})(globalThis.D = globalThis.D || {});
