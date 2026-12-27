// 신고 전화와 상황실 말: 현장(site.js)에서 실제로 벌어질 일로 만든다. 불난 방, 갇힌 사람이 있는 방, 다리를 다친 사람, 위층에 남은 사람이 그 판과 똑같다 (2026-12-27, 사용자가 정함: 신고와 상황실이 늘 같은 말이라 재미없다)
// 신고를 잘 들으면 어디부터 찾을지 안다. 녹음이 없는 말은 글자로만 나온다. 시험은 tests/calls.js
(function (D) {
  'use strict';
  const G = globalThis.G, NAME = G.FLOOR_NAME;
  // 불난 방에 맞는 까닭. 앞에서부터 맞는 것을 쓴다
  const WHY = [[/주방/, '음식을 하다가 불이 붙었어요!'], [/탕비실/, '커피포트 쪽에서 불이 났어요!'], [/세탁/, '건조기에서 불이 났어요!'], [/전기실|서버실/, '펑 소리가 나더니 불이 붙었어요!'], [/번 방|단체방/, '기계에서 불꽃이 튀더니 불이 붙었어요!'], [/./, '안에서 불이 났어요!']];
  const why = (room) => WHY.find(([r]) => r.test(room))[1];
  // 이 판에 할 수 있는 신고를 모두 적는다. { id, tel(신고자 말), post(상황실이 다시 알릴 때 덧붙이는 말), same(출동 중에 다른 신고로 들어올 때) }
  D.callsFor = function (c) {
    const n = NAME[c.ff], l = [], add = (id, tel, post, same) => l.push({ id, tel, post, same });
    if (c.trapped) add('trapped', `살려 주세요! ${n} ${c.trapped}에 있는데요, 복도가 연기로 꽉 차서 못 나가겠어요!`, `신고자가 ${n} ${c.trapped}에 고립됨. 연기 때문에 대피 못 하는 상태.`, `${n} ${c.trapped}에 갇혔다는 신고도 있음.`);
    if (c.leg) add('leg', `불났어요! 같이 있던 사람이 다리를 다쳐서 못 나왔어요! ${n} ${c.leg}에 있어요!`, `${n} ${c.leg}에 다리를 다쳐 못 움직이는 구조대상자 있음.`, `${n} ${c.leg}에 다리를 다친 사람이 있다는 신고도 있음.`);
    if (c.up) add('up', `여기 ${NAME[c.up]}인데요, 아래층에서 연기가 계속 올라와요! 계단으로 못 내려가겠어요!`, `불난 층 위 ${NAME[c.up]}에도 고립된 구조대상자 있음.`, `${NAME[c.up]}에서도 못 내려오고 있다는 신고가 있음.`);
    add('origin', `${n} ${c.room}인데요, ${why(c.room)} 저는 나왔는데 안에 사람이 더 있어요!`, `불은 ${c.room}에서 시작됐다고 함. 다 대피하지 못한 것으로 추정됨.`, `${n} ${c.room}에서 불이 시작됐다는 신고도 있음.`);
    add('door', `화재경보가 울려서 와 봤는데요, ${n} ${c.room} 문틈으로 연기가 나와요! 문이 뜨거워서 못 열겠어요!`, `${c.room} 문이 뜨겁다고 함. 문 열 때 주의 바람.`, `${n} ${c.room} 문이 뜨겁다는 신고도 있음.`);
    add('street', c.ff ? `지나가다 봤는데요, ${c.name} ${n}에서 시커먼 연기가 나와요! 사람들이 막 뛰어나와요!` : `지나가다 봤는데요, ${c.name} 지하 계단에서 시커먼 연기가 올라와요! 사람들이 막 뛰어나와요!`, '지나가던 사람의 신고로, 안에 몇 명이 남았는지는 확인 안 됨.', '');
    return l;
  };
  // 한 판의 지령: { id, lines(소방서에서 나오는 말, duty.js의 CALLS 꼴), same(출동 중 상황실 무전) }. raw는 이미 층과 주소를 넣은 말이라 talk.js로 바꾸지 않는다
  D.callPlan = function (seed, id) {
    const c = D.sceneOf(seed, id), P = D.place(id), R = D.rng(seed * 13 + 77), l = D.callsFor(c), k = Math.floor(R() * (l.length + 1)), q = l[k], rest = l.filter((o) => o !== q && o.same && !(q && /origin|door/.test(q.id) && /origin|door/.test(o.id))), o = rest[Math.floor(R() * rest.length)], old = D.CALLS;
    const quiet = (who, text, voice) => ({ raw: true, mute: !(D.clipOf && D.clipOf(who, text, voice)) }), lines = !q ? old /* 처음부터 있던, 녹음된 신고도 하나로 남긴다 */ : [old[0], [old[1][0], '신고자', q.tel, 'caller', quiet('신고자', q.tel, 'caller')], [old[2][0], '상황실', `다시 알립니다. ${P.addr}, ${P.name} ${NAME[c.ff]} 화재. ${q.post}`, 'radio']]; if (q) lines[2][4] = quiet('상황실', lines[2][2], 'radio');
    const same = `${P.name} 화재, 동일 신고 다수 접수 중.${o ? ' ' + o.same : ''}`; return { id: q ? q.id : 'old', scene: c, lines, same, more: quiet('상황실', same, 'radio') };
  };
})(globalThis.D = globalThis.D || {});
