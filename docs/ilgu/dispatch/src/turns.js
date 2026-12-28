// 말하는 차례: 한 번에 한 사람만 말한다. 앞말이 끝나야 다음 말이 나오고, 글자도 그때 같이 뜬다
// 급한 말이 먼저 나오고, 기다리다 쓸모없어진 말은 버린다. 다른 팀 무전은 소리 없이 구석에 글자만 뜬다
(function (D) {
  'use strict';
  const DANGER = /면체부터|숙이세요|너무 뜨겁|엽니다|화염 지나|문 옆으로 붙어|철수|쓰러졌|불이 번집|불길에 막|아직 물이|물이 없는 상태로|25초!|공기 \d분|공기가 (다 돼|\d분|바닥)|타서 떨어|다 두고|차가 퍼졌/, VOICE = /^(팀장|기관원|상황실|진압 2)$/;
  // [차례(작을수록 먼저), 기다리는 시간(초)]
  D.turnOf = (e) => {
    if (e.soft || e.voice === 'radio' && !VOICE.test(e.who)) return null; // 구석에 글자만
    if (e.cry) return [6, 3]; /* 살려 달라는 말은 맨 나중이다. 다른 말이 없고 조용해진 지 1초가 지나야 나온다. 방수 개시 같은 말이 묻힌다고 함 (2026-12-27, 사용자가 정함) */ if (e.wait) return [2, e.wait]; if (DANGER.test(e.text)) return [0, 5]; if (e.who === '팀장' && /^(알았다|47,)/.test(e.text)) return [1, e.late ? 25 : 12]; /* 내 무전에 대한 답은 기다리던 다른 말보다 먼저 한다 (2026-12-28, 사용자가 정함) */ if (e.idle) return [5, 1.2]; if (e.who === '내비') return [1, 2.5]; if (e.voice === 'caller' && e.o) return [1, 4]; if (e.who === '조수석') return [2, 4]; if (e.late) return [3, 25]; /* 팀장이 지휘소에서 전하는 소식 */ return [2, 12];
  };
  // 팀장과 나의 대화가 1순위다. 기다리는 말 가운데 먼저 나오고, 둘이 소리 내어 말하는 동안 곁의 대원 말은 위험 경고까지 모두 말풍선으로만 뜬다 (2026-12-28, 사용자가 정함)
  const voiced = (e) => !e.mute && !(e.who === '나' && D.clipOf && !D.clipOf(e.who, e.text, e.voice)), lead = (e) => (e.who === '팀장' || e.who === '나') && voiced(e), order = (e, r) => (lead(e) && r < 5 ? r - 4 : r);
  // 눈앞에서 하는 말인지. { o: 말하는 사람, talk: 말풍선을 띄울 수 있는지 } 아니면 null이고, 그때는 무전 소리에 '무전'이라고 적는다. 표시와 소리가 늘 같게 한다 (2026-12-28, 사용자가 정함)
  const PALS = { '진압 2': 'mate', '진압 3': 'mate2', '진압 4': 'mate3' }, medic = { f: 1 };
  D.facing = function (Z, e) {
    const p = Z.me; if (e.who === '나') return { o: p, talk: true }; if (!PALS[e.who] && e.voice !== 'mate') return null; const far = (o) => Math.hypot(o.x - p.x, o.y - p.y); let l;
    if (e.who === '팀장') l = [Z.chief]; else if (PALS[e.who]) l = [Z[PALS[e.who]]]; else if (e.who === '구급대') { [medic.x, medic.y] = D.ENTER.medic; l = [medic]; } else l = Z.team.filter((o) => o.job === e.who && !o.off);
    const o = l.filter((q) => q && (q.f === p.f || (q.stair || p.stair) && Math.abs(q.f - p.f) < 2) && far(q) < (e.who === '팀장' ? 12 : 9)).sort((a, b) => far(a) - far(b))[0]; return o ? { o, talk: o.f === p.f && !o.stair } : null;
  };
  // show(e): 글자를 띄우고, 지우는 함수를 돌려준다. speak(e): 소리. busy(): 아직 소리가 나는지. hush(): 소리 끊기. quiet(e): 구석 글자. hold(): 참이면 급하지 않은 무전은 미룬다
  // aside(e): 말풍선으로 보여 줄 수 있는지. 누가 소리 내어 말하는 중이면 그런 말은 기다리지 않고 소리 없이 말풍선으로만 뜬다 (한 번에 하나). 위험 경고와, 끝나는 때가 중요한 말(done)은 빼고
  D.makeTurns = function ({ show, speak, busy, hush, quiet, hold, aside }) {
    let t = 0, gap = 0, spoke = -9, cur = null, wait = [], old = null, side = null; const T = { log: null }, read = (s) => 1 + s.length * 0.07, wipe = () => { if (old) old.close(); old = null; };
    const end = (cut) => { const c = cur; cur = null; if (!c.e.cry) spoke = t; wipe(); old = { close: c.close || (() => {}), at: t + 0.7 }; if (cut) { hush(); wipe(); } if (c.e.done) { gap = t + 0.15; c.e.done(true); } }; // gap: 보고가 끝나면 그 답이 줄을 설 틈을 준다. 틈이 없으면 기다리던 다른 말이 답보다 먼저 나왔다
    const start = (q) => { wipe(); cur = q; q.age = 0; q.close = show(q.e); if (T.log) T.log(q, t); if (!q.e.mute) speak(q.e); };
    T.add = function (e) {
      if (D.silent && D.silent(e.text)) e.mute = true; const r = D.turnOf(e); if (!r) { quiet(e); if (e.done) { gap = t + 0.15; e.done(true); } return; } const key = e.who + '|' + e.text; if (cur && cur.key === key || side && side.key === key || wait.some((q) => q.key === key)) return;
      if (cur && (r[0] === 0 && cur.r > 0 && !(lead(cur.e) && !lead(e) && aside && aside(e)) || cur.r === 5 && cur.e.mute /* 소리 없는 혼잣말은 다음 말을 기다리게 하지 않는다 */ || e.answers && cur.e.ok && !cur.e.ok() && !/^진압/.test(cur.e.who))) end(true); /* 이미 한 일을 시키던 말은 끊는다. 곁의 관창보조가 하던 말은 끝까지 듣는다 (2026-12-27, 사용자가 정함) */ wait.push({ e, key, r: r[0], n: order(e, r[0]), t0: t, until: t + r[1] }); wait.sort((a, b) => a.n - b.n || a.t0 - b.t0); if (!cur) next(); whisper();
    };
    const whisper = () => {
      const top = !!cur && lead(cur.e); if (!aside || !cur || !top && (cur.e.mute || cur.e.who === '나' || !busy())) return; if (side) { if (top && side.r > 0 && wait.some((q) => q.r === 0 && !lead(q.e) && aside(q.e))) side.at = t; /* 위험 경고는 다른 말풍선을 밀어낸다 */ return; } const i = wait.findIndex((q) => !lead(q.e) /* 팀장과 내 말은 소리를 잃지 않고 차례를 기다린다 */ && (top || q.r > 0 && !(q.e.done && q.e.who !== '나')) && !q.e.cry && q.e.who !== cur.e.who && t <= q.until && (!q.e.ok || q.e.ok()) && aside(q.e)); if (i < 0) return;
      side = wait.splice(i, 1)[0]; side.close = show(side.e) || (() => {}); side.at = t + read(side.e.text) + 0.6; if (T.log) T.log(side, t, true);
    };
    const next = () => { const late = hold && hold(), stay = (q) => t <= q.until && (q.e.cry && t - spoke < 1 || t < gap && q.r > 1 || late && q.r > 2) || side && side.e.who === q.e.who && q.r > 0; /* 같은 사람의 말풍선이 떠 있으면 다 읽을 때까지 */ while (!cur && wait.length) { const i = wait.findIndex((q) => !stay(q)); if (i < 0) break; /* 미뤄 둔 팀장 소식이 맨 앞에 있어도 다른 말은 나온다 */ const q = wait.splice(i, 1)[0]; if (t > q.until || q.e.ok && !q.e.ok()) { if (T.lost) T.lost(q, t); if (q.e.done) q.e.done(false); } else start(q); } };
    T.step = function (dt) { t += dt; if (cur && cur.e.gone && cur.e.gone()) end(true); /* 부르다가 기절하면 말이 끊긴다 */ if (side && side.e.gone && side.e.gone()) side.at = 0; if (cur) { cur.age += dt; const n = cur.e.text.length; if (cur.age >= read(cur.e.text) && (cur.e.mute || !busy() || cur.age > 3 + n * 0.28)) end(cur.age > 3 + n * 0.28); } if (old && t > old.at) wipe(); if (side && t > side.at) { const q = side; side = null; q.close(); if (q.e.done) q.e.done(true); } next(); whisper(); };
    T.clear = () => { if (cur && cur.close) cur.close(); if (side) side.close(); wipe(); cur = side = null; wait = []; }; T.idle = () => !cur && !side && !wait.length; T.now = () => cur && cur.e; return T;
  };
})(globalThis.D = globalThis.D || {});
