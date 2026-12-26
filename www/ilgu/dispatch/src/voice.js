// 녹음한 목소리 (2D판만). 녹음이 있는 말은 녹음으로, 없는 말은 전처럼 컴퓨터 목소리로 나온다
// 무전 소리는 파일에 이미 입혀 두었다. 대사를 바꾸면 여기 글도 같이 바꾸고 다시 녹음해야 한다 (tests/voice.js가 확인)
(function (D) {
  'use strict';
  const CLIP = D.CLIP; // src/voicemap.js
  const S = D.sound; if (!S || typeof Audio === 'undefined') return;
  const robot = S.say, hush = S.hushVoice, talking = () => !!(window.speechSynthesis && speechSynthesis.speaking); let au = null, next = null, wait = 0, waiting = false;
  // 말이 겹치지 않게 한다: 녹음이 나오는 동안 들어온 말은 마지막 것 하나만 이어서 한다
  const after = () => { au = null; const q = next; next = null; if (q && Date.now() - q.t < 5000) S.say(...q.a); };
  function play(src, vol) { const a = au = new Audio(src); a.volume = vol || 0.95; a.onended = a.onerror = () => { if (au === a) after(); }; a.play().catch(() => { if (au === a) after(); }); }
  S.say = function (text, kind, vol, who) {
    const src = CLIP[who + '|' + text]; if (au) { next = { a: [text, kind, vol, who], t: Date.now() }; return; } if (!src) { robot(text, kind, vol); return; } if (!S.on) return;
    clearInterval(wait); if (!talking()) { play(src, vol); return; }
    const t0 = Date.now(); waiting = true; wait = setInterval(() => { if (talking() && Date.now() - t0 < 2500) return; clearInterval(wait); waiting = false; hush(); if (!au) play(src, vol); }, 80); // 앞사람 말이 끝나기를 잠깐 기다린다
  };
  S.speaking = () => !!au || !!waiting || talking(); // 아직 말하는 중인지. 말하는 차례(turns.js)가 본다
  S.hushVoice = () => { waiting = false; clearInterval(wait); next = null; if (au) { const a = au; au = null; a.pause(); } hush(); };
})(globalThis.D = globalThis.D || {});
