// 출동하는 동안 뒷자리에 탄 진압 2, 3, 4의 말풍선. 소리는 없다. 부딪히거나 방지턱을 세게 넘으면 놀라서 한마디 한다 (2026-12-30, 사용자가 정함): node tests/rear.js
(function (D) {
  'use strict';
  // hump: 방지턱을 세게, scrape: 살짝 긁음, crash: 쿵 부딪힘, after: 크게 부딪힌 뒤 다른 대원의 대답
  const REAR = D.REAR = {
    who: ['진압 2', '진압 3', '진압 4'], gap: 7, wait: 0.9 /* 조수석 말이 먼저 나온다 */,
    hump: ['어이쿠! 머리 찧을 뻔했습니다!', '으악, 엉덩이야!', '주임님, 조금만 천천히요!', '몸이 붕 떴습니다!', '장비 다 쏟아지겠습니다!'],
    scrape: ['어, 방금 긁힌 소리 났습니다!', '주임님, 옆이 닿은 것 같습니다!', '바짝 붙었습니다! 조심하십시오!'],
    crash: ['으악! 뭡니까, 방금?', '어이쿠! 부딪쳤습니다!', '윽! 다들 괜찮습니까?', '꽉 잡으십시오!'],
    after: ['저는 괜찮습니다!', '다친 사람 없습니다! 계속 가시죠!', '손잡이 꽉 잡고 있었습니다!'],
  };
  // 사건 하나에 할 말들. [{ who, text, at }], 말할 것이 없으면 빈 줄. 한 번 말하면 7초는 조용하고, 크게 부딪힌 것만 먼저 끼어든다
  D.rearSay = function (G, e) {
    if (G.S || G.state !== 'drive') return []; const kind = e.n === 'bump' ? (e.hard > 0.3 ? 'hump' : '') : e.n === 'hit' && e.what !== '사람' ? (e.grade >= 2 ? 'crash' : 'scrape') : ''; if (!kind) return [];
    const M = G.rear = G.rear || { next: 0, last: '', turn: (G.seed | 0) % 3, used: {}, R: D.rng((G.seed | 0) + 4211) /* G의 다른 뽑기 순서를 건드리지 않게 따로 뽑는다 */ }; if (G.time < M.next && !(kind === 'crash' && M.last !== 'crash')) return [];
    M.next = G.time + REAR.gap; M.last = kind; const line = (k, at) => { const u = M.used[k] = M.used[k] || [], left = REAR[k].filter((t) => !u.includes(t)); if (!left.length) u.length = 0; const l = left.length ? left : REAR[k], text = l[Math.floor(M.R() * l.length)]; u.push(text); const who = REAR.who[M.turn = (M.turn + 1) % 3]; return { who, text, at: G.time + at, side: REAR.who.indexOf(who) - 1 }; };
    const l = kind === 'crash' ? [line('crash', REAR.wait), line('after', REAR.wait + 2.2)] : [line(kind, REAR.wait)];
    l.forEach((q, i) => { if (!q.side) { const o = l[1 - i]; q.side = o && o.side ? -o.side : (M.flip = -(M.flip || 1)); } }); return l; /* 가운데 앉은 진압 3은 다른 대원의 반대쪽에서 */
  };
  // 뒷자리 줄의 한가운데. side: 말풍선이 나올 쪽(-1 왼쪽 문, 1 오른쪽 문). 말풍선을 차 위나 앞에 띄우면 운전원이 하는 말처럼 보여서 문 옆에 띄운다 (2026-12-30, 사용자가 정함)
  D.rearSeat = (t, side) => ({ x: t.x + Math.cos(t.a) * 3.75, y: t.y + Math.sin(t.a) * 3.75, a: t.a, side });
})(globalThis.D = globalThis.D || {});
