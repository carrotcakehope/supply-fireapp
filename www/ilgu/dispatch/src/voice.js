// 녹음한 목소리 (2D판만). 녹음이 있는 말은 녹음으로, 없는 말은 글자만 나온다
// 무전 소리는 파일에 이미 입혀 두었다. 대사를 바꾸면 여기 글도 같이 바꾸고 다시 녹음해야 한다 (tests/voice.js가 확인)
(function (D) {
  'use strict';
  // 방 이름은 너무 많아 글자로만 보여 주고 소리에서는 뺀다
  D.spoken = (s) => s.replace(/ (지하 1층|\d층) (왼쪽|가운데|오른쪽) .+에 있다던/, ' $1 $2에 있다던').replace(/^(지하 1층|\d층) (왼쪽|가운데|오른쪽) .+에 있다던/, '$1 $2에 있다던')
    // 신고와 상황실 말의 방 이름도 뺀다: "3층 306호에 있는데요" → "3층에 있는데요" (2026-12-28)
    .replace(/^살려 주세요! (지하 1층|\d층) .+에 있는데요/, '살려 주세요! $1에 있는데요').replace(/못 나왔어요! (지하 1층|\d층) .+에 있어요!$/, '못 나왔어요! $1에 있어요!').replace(/^(지하 1층|\d층) .+인데요, /, '$1인데요, ').replace(/와 봤는데요, (지하 1층|\d층) .+ 문틈으로/, '와 봤는데요, $1 문틈으로')
    .replace(/신고자가 (지하 1층|\d층) .+에 고립됨/, '신고자가 $1에 고립됨').replace(/불은 .+에서 시작됐다고 함\. /, '').replace(/(^|화재\. )[^.]+ 문이 뜨겁다고 함/, '$1문이 뜨겁다고 함').replace(/(지하 1층|\d층) [^.]+(에 다리를 다|에 갇혔다는|에서 불이 시작됐다는| 문이 뜨겁다는)/, '$1$2');
  // 한 사람이 읽은 목소리: 화면에 뜨는 이름 → voice/ 안의 묶음. 여기 없는 이름은 다른 팀이다
  const CAST = D.CAST = { 팀장: 'chief', 조수석: 'chief', '진압 2': 'mate', '진압 3': 'mate2', '진압 4': 'mate2', 기관원: 'pump', 구급대: 'medic', 나: 'me' }, OWN = ['상황실', '내비', '신고자', '안에 있는 사람'];
  // 상황실의 긴 말은 앞(주소와 층)과 뒤(덧붙이는 말)를 따로 녹음해 이어 튼다. 그때는 파일이 둘이다 (2026-12-28)
  const HALF = D.HALF = /^(알았다\. 관계인에게 .+?명이다\.|다시 알립니다\. .+? 화재\.|.+? 화재, 동일 신고 다수 접수 중\.) (.+)$/;
  D.clipOf = (who, text, kind, man) => { const one = clip(who, text, kind, man), m = !one && (who === '상황실' || who === '팀장') && D.spoken(text).match(HALF); if (!m) return one; const l = [clip(who, m[1], kind), clip(who, m[2], kind)]; return l[0] && l[1] ? l : undefined; };
  const clip = (who, text, kind, man) => { const C = D.CLIP || {}, k = who === '안에 있는 사람' ? (man ? 'man' : 'woman') : OWN.includes(who) ? who : CAST[who] || 'crew', t = D.spoken(text); return (kind === 'radio' && C[k + ' 무전|' + t]) || C[k + '|' + t] || C[k + ' 무전|' + t]; };
  // 눈앞에 없는 사람의 말에 '무전'이라고 적을지. 처음부터 무전으로 하는 말은 늘 적고, 곁에서 하려던 말은 무전판 녹음이 있을 때만 적는다. 무전판이 없으면 맨목소리로 나온다 (2026-12-28, 사용자가 정함)
  D.onAir = (who, text, kind) => kind !== 'mate' || (!D.clipOf(who, text, 'mate') || !!(D.CLIP || {})[(OWN.includes(who) ? who : CAST[who] || 'crew') + ' 무전|' + D.spoken(text)]);
  const S = D.sound; if (!S || typeof Audio === 'undefined') return;
  const hush = S.hushVoice, talking = () => !!(window.speechSynthesis && speechSynthesis.speaking); let au = null, next = null, wait = 0, waiting = false;
  // 말이 겹치지 않게 한다: 녹음이 나오는 동안 들어온 말은 마지막 것 하나만 이어서 한다
  const after = () => { au = null; const q = next; next = null; if (q && S.now() - q.t < 5000) S.say(...q.a); };
  function play(src, vol) { const l = [].concat(src), a = au = new Audio(l[0]); a.volume = vol || 0.95; a.onended = a.onerror = () => { if (au !== a) return; if (l.length > 1) play(l.slice(1), vol); else after(); }; a.play().catch(() => { if (au === a && !S.held) after(); }); }
  S.say = function (text, kind, vol, who, man) {
    const src = D.clipOf(who, text, kind, man); if (au) { next = { a: [text, kind, vol, who, man], t: S.now() }; return; } if (!src) return; /* 녹음이 없으면 기계음 대신 글자만 (2026-12-27, 사용자가 정함) */ if (!S.on) return;
    clearInterval(wait); if (!talking()) { play(src, vol); return; }
    const t0 = S.now(); waiting = true; wait = setInterval(() => { if (S.held || talking() && S.now() - t0 < 2500) return; clearInterval(wait); waiting = false; hush(); if (!au) play(src, vol); }, 80); // 앞사람 말이 끝나기를 잠깐 기다린다
  };
  // 멈춤(pause.js): 녹음을 그 자리에 세웠다가 끊긴 데부터 잇는다
  S.voiceHold = () => { if (au) au.pause(); }; S.voiceGo = () => { if (!au) return; const a = au; a.play().catch(() => { if (au === a) after(); }); };
  S.speaking = () => !!au || !!waiting || talking(); // 아직 말하는 중인지. 말하는 차례(turns.js)가 본다
  S.hushVoice = () => { waiting = false; clearInterval(wait); next = null; if (au) { const a = au; au = null; a.pause(); } hush(); };
})(globalThis.D = globalThis.D || {});
