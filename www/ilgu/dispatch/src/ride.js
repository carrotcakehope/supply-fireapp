// 소방서에서 현장까지: 조작, 소리, 화면 글자, 결과. 규칙은 station.js와 game.js, 그림은 town.js
(function (D) {
  'use strict';
  const $ = (id) => document.getElementById(id), V = D.town, R = D.ride = { G: null, from: 'station', over: false }, KEYS = ['x', 'y', 'step', 'wheel', 'zf', 'zr', 'gf', 'gr']; let acc = 0, past = [], todo = '', tap = {}, pick = 0, navT = 0, endT = 0;
  R.live = () => !!R.G && !R.over;
  // 지령 글은 3층으로 쓰여 있다. 이번 판에 불난 층으로 바꿔 읽는다
  const FL = () => globalThis.G.FLOOR_NAME[D.fireFloor(R.G.seed, R.id)], local = (s) => D.line(s, D.fireFloor(R.G.seed, R.id), R.id);
  const ADDR0 = D.ADDRESS; R.id = 'villa';
  // id는 도착지. 운전 규칙은 trip.js
  R.start = function (seed, from, id) {
    R.id = id || 'villa'; const P = D.place(R.id); D.ADDRESS = P.wrong ? [P.addr + ' ' + P.name, ...P.wrong] : ADDR0; $('paperA').textContent = P.addr;
    const G = R.G = D.newGame(seed || (Date.now() % 100000), R.id); G.ease = D.guide.read('arrived') === '1' ? 1 : 0.5; /* 한 번 도착해 볼 때까지는 부딪혀도 절반만 늦어진다 (2026-12-27) */ const redo = R.redo; R.redo = null; R.from = from || 'station'; R.over = false; acc = 0; past = []; todo = ''; D.guide.clear(); tap = {}; pick = 0; endT = 0; $('paperF').textContent = P.name + ' ' + FL(); $('paperN').textContent = `제 ${D.when(G.seed).no}-${String(G.seed % 1000).padStart(3, '0')}호`; $('paperT').textContent = D.when(G.seed).at; sketch(G, P); $('says').textContent = ''; shutAll(); $('tName').className = ''; V.start(); D.sound.hushVoice(); D.sound.init(); D.sound.shutter(false); if (R.from === 'station') G.radio = 1; /* 주소와 층을 알려 주는 첫 무전은 운전부터 시작할 때만. 소방서에서는 벨과 지령이 먼저다 */ D.step(G, { gas: 0, brake: 1, steer: 0 }, 1e-4); G.time = 0;
    G.news = D.callPlan(G.seed, R.id); /* G.call은 출구 신호등을 켜는 표시라 따로 둔다 */ if (redo) { Object.assign(G, redo); if (R.from === 'station') G.radio = 1; } else if (R.from === 'station') { G.S = D.newStation(G.seed, D.nextPlan(G.seed), D.nextStart(G.seed)); G.S.calls = G.news.lines; G.S.nth = D.app.day ? D.app.day.n : 0; /* 오늘 몇 번째 출동인지(0부터) */ G.radio = 1; /* 소방서에서 이미 두 번 들은 말이라 차에서 또 하지 않는다 */ /* 출동마다 직원들이 하던 일이 다르다 */ G.truck.siren = false; } mode(); V.draw(G, 0); hud(0);
  };
  // 앞 출동에서 뜬 창을 모두 닫는다. 퍼짐과 주차 안내는 운전 중에만 켜고 꺼서, 퍼진 뒤 다시 시작하면 차고까지 따라왔다 (2026-12-31, 사용자가 찾음)
  const shutAll = () => { ['ask', 'wait', 'paper', 'broke', 'park'].forEach((id) => { $(id).hidden = true; }); calm(); };
  R.stop = () => { R.G = null; R.over = false; D.sound.shutter(false); shutAll(); document.body.classList.remove('walk', 'drive'); };
  const mode = () => { const S = R.G.S; document.body.className = 'play ' + (S && S.state === 'walk' ? 'walk' : 'drive') + (S && S.state !== 'walk' ? ' sit' : '') + (R.G.state === 'done' ? ' come' : ''); };

  // ---- 한 순간
  R.input = (k, aim) => { const on = (...l) => l.some((q) => k[q]) ? 1 : 0, S = R.G.S; if (S) return { x: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'), y: on('KeyS', 'ArrowDown') - on('KeyW', 'ArrowUp'), aim, use: !!(k.KeyE || k.Mouse), pick: on('Digit1', 'Numpad1') ? 1 : on('Digit2', 'Numpad2') ? 2 : on('Digit3', 'Numpad3') ? 3 : 0 }; return { gas: on('KeyW', 'ArrowUp'), brake: on('KeyS', 'ArrowDown'), blast: !!k.Space, steer: on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft') }; };
  // 걷는 쪽은 화면 기준. 몸은 걷는 쪽으로 돌고, 서 있으면 마우스를 본다. 옷이나 문 앞에서는 저절로 그쪽을 본다
  function walk(S, i, dt) {
    const p = S.me; if (i.go !== undefined) return i; const mv = i.x || i.y; let want = mv ? Math.atan2(i.y, i.x) : i.aim; const M = D.STATION.items; if (i.use || !mv) { let best = null, bd = 1.3; for (const id in M) { if (S.has[id] || id === 'coat' && !S.has.pants || id === 'helmet' && !S.has.coat || id === 'sheet' && !D.sheetReady(S) || S.t < 0) continue; const d = Math.hypot(M[id].x - p.x, M[id].y - p.y); if (d < bd) { bd = d; best = M[id]; } } if (best) want = Math.atan2(best.y - p.y, best.x - p.x); }
    if (want !== null && want !== undefined) p.a = D.angle(p.a + D.clamp(D.angle(want - p.a) * 13, -11, 11) * dt); const c = Math.cos(p.a), s = Math.sin(p.a), l = Math.hypot(i.x, i.y) || 1, x = i.x / l, y = i.y / l; let go = x * c + y * s, side = -x * s + y * c; return { go, side: side / 0.8, turn: 0, use: i.use, pick: i.pick };
  }
  function remember() { const G = R.G, S = G.S, all = [G.truck].concat(G.F.cars, G.F.peds, S ? [S.me, ...S.crew, ...S.aid] : []); past = all.map((o) => ({ o, a: o.a, v: KEYS.map((k) => o[k]) })); }
  R.advance = function (sec, inp) {
    const G = R.G; acc += Math.min(sec, 0.1); while (acc >= 1 / 60) { acc -= 1 / 60; remember(); if (G.S) { const q = Object.assign({}, inp); if (pick) { q.pick = pick; pick = 0; } inside(G, G.S, q, 1 / 60); /* 차고를 막 나섰으면 이 장면은 여기까지. inp는 걸을 때의 조작이라 가속 값이 없어서, 남은 계산에 쓰면 차 속도가 숫자가 아니게 되고 화면이 멈춘다. 느린 컴퓨터에서만 나던 버그 (2026-12-28) */ if (!G.S) { acc = 0; break; } } else { if (G.state === 'drive') D.step(G, Object.assign({}, inp, tap), 1 / 60); else if (G.state === 'done') { D.stepTraffic(G.F, G, 1 / 60); if (G.alight) G.alight += 1 / 60; } /* 도착 보고를 하는 동안에도 길은 살아 있다 */ tap = {}; } } events(G);
    if (endT > 0 && (endT -= sec) <= 0) { endT = 0; result(); }
  };
  // 지령서 아래 약도: 도착지 둘레의 길과 가는 길. 흑백 프린터로 찍은 것처럼 회색으로만 그린다
  function sketch(G, P) {
    const cv = $('paperM'), g = cv.getContext('2d'), C = G.city, [gx, gy] = C.goal || [(D.PARK[0] + D.PARK[2]) / 2, (D.PARK[1] + D.PARK[3]) / 2], z = 1.6, q = C.route.pose(Math.max(0, C.route.len - 40)), X = (x) => cv.width * 0.58 + (x - (gx + q.x) / 2) * z, Y = (y) => cv.height / 2 + (y - (gy + q.y) / 2) * z; g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#dedfdf'; g.strokeStyle = '#a9abae'; g.lineWidth = 1.5;
    C.solids.forEach((o) => { if (o.kind !== 'house' && o.kind !== 'target') return; const b = o.b; g.fillStyle = o === C.target ? '#26282c' : '#e2e3e3'; g.fillRect(X(b[0]), Y(b[1]), (b[2] - b[0]) * z, (b[3] - b[1]) * z); g.strokeRect(X(b[0]), Y(b[1]), (b[2] - b[0]) * z, (b[3] - b[1]) * z); });
    g.strokeStyle = '#3a3c41'; g.lineWidth = 5; g.lineJoin = 'round'; g.setLineDash([11, 7]); g.beginPath(); C.route.pts.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); g.setLineDash([]); g.fillStyle = '#fff'; g.strokeStyle = '#111'; g.lineWidth = 4; g.beginPath(); g.arc(X(gx), Y(gy), 9, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#111'; g.beginPath(); g.arc(X(gx), Y(gy), 3.5, 0, 7); g.fill();
    g.font = '800 21px "Malgun Gothic", sans-serif'; g.textBaseline = 'top'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText(P.name, 9, 8); g.fillText(P.name, 9, 8);
  }
  function inside(G, S, inp, dt) {
    G.call = S.pressed; D.stepTraffic(G.F, G, dt); D.stepStation(S, S.state === 'walk' ? walk(S, inp, dt) : Object.assign({ go: 0, side: 0, turn: 0, use: false }, { pick: inp.pick }), dt); const ev = S.ev; S.ev = [];
    for (const e of ev) {
      if (e.n === 'say') { if (!e.raw) e.text = local(e.text); if (!e.text) continue; const h = S.has, t = e.text; if (e.who === '팀장') e.ok = () => (/방화복/.test(t) ? !(h.pants && h.coat && h.helmet) : /지령서 없어/.test(t) ? !!S.asked : /뛰어|운전석!|서둘러!$|빨리!$/.test(t) && !/완료/.test(t) ? S.state === 'walk' : true); /* 벌써 한 일을 재촉하지 않는다 */ if (e.who === '팀장') e.show = () => { V.talk(() => { const m = S.crew[0]; return m.stage === 'in' || !G.S ? cabSeat(G) : m; }, e.text, '팀장', 60); return () => { V.talks = V.talks.filter((q) => q.who !== '팀장'); }; }; D.app.say(e); }
      else if (e.n === 'chat') { const m = e.m, there = () => { if (m.stage === 'in' || !G.S) return null; const [x, y] = V.toScreen(m.x, m.y); return x > 0 && y > 0 && x < innerWidth && y < innerHeight ? m : null; }; if (there()) V.talk(there, local(e.text), e.who, 1.3 + e.text.length * 0.07); } // 화면 밖에 있는 사람 말은 안 띄운다
      else if (e.n === 'think') V.talk(() => (G.S && S.state === 'walk' ? S.me : null), e.text, '나 (주임)', 3.5); // 내 혼잣말. 소리 없이 말풍선만
      else if (e.n === 'deny') { const m = S.crew[0]; V.talk(() => (m.stage === 'in' || !G.S ? cabSeat(G) : m), e.text, '팀장', 3); } // 소리 없이 말풍선으로 바로 뜬다
      else if (e.n === 'shoe') D.sound.cloth('pants'); else if (e.n === 'alarm') { D.sound.bell(); D.app.note('출동벨', '화재출동', true); } else if (e.n === 'foot') D.sound.foot(e.run, S.me.y < 36); else if (e.n === 'print') D.sound.print(); else if (e.n === 'take') { if (e.id === 'sheet') D.sound.paper(); else if (e.id !== 'door') D.sound.cloth(e.id); } else if (e.n === 'press') D.sound.click(); else if (e.n === 'board') D.sound.door();
      else if (e.n === 'got') { if (e.id === 'door') { D.sound.door(); mode(); } else if (e.id === 'sheet') $('paper').hidden = false; } else if (e.n === 'engine') { D.sound.start(); G.lights = true; G.hush = true; G.truck.siren = true; if (!S.has.sheet) ask(S); } else if (e.n === 'go') { leave(G, S); return; }
    }
    if (S.state === 'seat' && !S.asked) $('ask').hidden = true;
  }
  const cabSeat = (G) => { const t = G.truck; return { x: t.x + Math.cos(t.a) * 4.9, y: t.y + Math.sin(t.a) * 4.9 }; };
  function ask(S) { $('ask').innerHTML = '<b>내비에 넣을 주소</b>' + S.order.map((k, i) => `<button data-k="${i + 1}"><kbd>${i + 1}</kbd>${D.ADDRESS[k]}</button>`).join(''); $('ask').hidden = false; $('ask').querySelectorAll('button').forEach((b) => { b.onclick = () => { pick = +b.dataset.k; }; }); }
  function leave(G, S) { G.turnout = S.t; G.missed = S.missed; G.noSheet = S.has.sheet === 'told'; G.pre = D.clamp(S.t, 0, 150); G.was = S; /* 떠난 뒤 차고에 남은 것을 그릴 때 쓴다 */ G.S = null; G.hush = false; G.time = 0; G.radio = 1; G.moved = false; D.sound.shutter(false); $('ask').hidden = $('wait').hidden = $('paper').hidden = true; mode(); G.ev.push({ n: 'say', who: '상황실', text: '하나펌프, 출동 확인. 골든타임 5분 안에 도착 바랍니다.', voice: 'radio' }); /* 전에는 2분이었는데 골든타임과 안 맞았다 (2026-12-31, 사용자가 찾음) */ }
  // 뒷자리 대원 말풍선: 때가 되면 하나씩 띄운다. 멈추거나 끝나면 버린다
  function rears(G) { const l = G.rears; if (!l || !l.length) return; if (G.S || G.state !== 'drive') { l.length = 0; return; } while (l.length && G.time >= l[0].at) { const q = l.shift(); V.talk(() => (G.state === 'drive' ? D.rearSeat(G.truck, q.side) : null), q.text, q.who); } }
  // 하던 말과 기다리던 말을 모두 버린다
  function still(G) { D.app.turns.clear(); D.sound.hushVoice(); $('says').textContent = ''; if (G.rears) G.rears.length = 0; V.talks = []; }
  function events(G) {
    if (G.body && G.body.dead && !G.quit) { G.quit = true; still(G); } rears(G); const ev = G.ev; G.ev = []; ev.forEach((e) => { if (e.n === 'say' && !D.stillSay(G, e)) return; const dead = G.body && G.body.dead; if (!dead && (e.n === 'hit' || e.n === 'bump')) { const l = D.rearSay(G, e); if (l.length) G.rears = l; }
      if (e.n === 'honk') D.sound.horn(); else if (e.n === 'say') { if (!e.raw) e.text = local(e.text); if (!e.text) return; if (e.quiet && !D.clipOf(e.who, e.text, e.voice)) e.mute = true; /* 아직 녹음이 없는 말은 기계음 대신 글자만 */ D.app.say(e); } else if (e.n === 'hit') { D.sound.hit(e.grade); V.shake = Math.max(V.shake, e.grade === 1 ? 0.45 : 1); if (e.grade === 1 && e.head && !dead) D.app.say({ who: '조수석', text: `${e.what}에 긁혔다!`, mute: true }); } else if (e.n === 'bump') { D.sound.bump(e.hard); if (e.hard > 0.15) V.shake = Math.max(V.shake, 0.2 + e.hard * 0.45); } else if (e.n === 'siren') D.sound.click(); else if (e.n === 'end') { if (G.state === 'done') { come(G); return; } if (!dead) still(G); R.over = true; endT = dead ? 0.1 : 0.9; }
    });
  }
  // 도착 보고: 팀장이 차 안에서 한마디씩 외치고, "전원 하차!"가 끝나면 결과창이 뜬다.
  function come(G) {
    const l = D.comeTalk(D.spent(G), D.fireFloor(G.seed, R.id), FL()); G.truck.v = 0; G.truck.siren = false; mode(); $('says').textContent = ''; D.app.turns.clear(); D.sound.hushVoice(); D.sound.radio(); endT = 14; // 말이 어쩌다 안 끝나도 결과창은 뜬다
    l.forEach((text, i) => D.app.say({ who: '팀장', text, voice: 'mate', mute: !D.clipOf('팀장', text, 'mate') /* 녹음이 없으면 기계음 대신 글자만 */, wait: 14, show: () => { if (i === 2) { D.sound.door(); G.alight = 0.001; } V.talk(() => cabSeat(G), text, '팀장', 60, true); return () => { V.talks = V.talks.filter((q) => q.who !== '팀장'); }; }, done: () => { if (i === 2 && R.G === G && !R.over) endT = Math.max(0.7, D.OFFTIME - G.alight); /* 다섯이 다 내려선 모습을 잠깐 보여 주고 */ } }));
  }
  // 운전부터 다시: 소방서에서 준비한 시간과 지령서는 그대로 두고 차고를 나서는 순간으로 돌아간다 (2026-12-28, 사용자가 정함)
  // 출동한 시각: 하룻밤에 세 번 나가므로 밤 10시, 새벽 2시, 새벽 5시쯤이다. 분은 판마다 다르고, 같은 판을 다시 하면 그대로다 (2026-12-28, 사용자가 정함)
  const HOURS = [22, 2, 5]; D.when = (seed, n) => { const k = Math.min(HOURS.length - 1, n === undefined ? (D.app.day ? D.app.day.n : 0) : n), h = HOURS[k], m = 3 + (Math.imul((seed | 0) + k * 7919, 2654435761) >>> 8) % 40, two = (v) => String(v).padStart(2, '0'); return { say: `${h >= 21 ? '밤' : '새벽'} ${h % 12}시 ${m}분`, at: `${two(h)}:${two(m)}`, no: two(h) + two(m) }; };
  R.again = () => { const G = R.G; if (G && !G.S) R.redo = { turnout: G.turnout, missed: G.missed, noSheet: G.noSheet, pre: G.pre, was: G.was }; return [G.seed, R.from, R.id]; };
  R.key = function (code) { const G = R.G; if (!G || R.over) return; if (code === 'Space' && G.S) D.ringNow(G.S); if (code === 'KeyF' && !G.S) tap.siren = true; if (code === 'KeyR') { /* 소방서부터 한 판은 잃는 것이 많아서 3초 안에 한 번 더 눌러야 처음으로 간다 (2026-12-27) */ if (!(G.S && G.S.t < 0) && !(againT > 0)) { againT = 3; $('again').lastChild.textContent = `한 번 더 누르면 ${G.S ? '소방서' : '운전'}부터 다시 시작한다`; $('again').hidden = false; D.sound.click(); } else R.start(...R.again()); } };
  let againT = 0; const calm = () => { againT = 0; $('again').hidden = true; };

  // ---- 화면 글자
  function hud(dt) {
    const to = R.G.S && V.goal(R.G.S); if (to) D.guide.edge(...V.toScreen(to[0], to[1]), to[2]); else D.guide.edge();
    if (againT > 0 && (againT -= dt) <= 0) calm();
    const G = R.G, S = G.S; if (S) {
      const l = D.stationTodo(S), key = JSON.stringify(l); if (key !== todo) { todo = key; const cur = l.findIndex((q) => !q[1] && !q[3]); D.guide.steps($('todo'), l, cur); }
      $('todo').hidden = S.t < 0 || S.state !== 'walk'; const busy = D.busyOf(S), q = busy || S.state === 'walk' && D.itemOf(S); $('use').hidden = !q; $('use').classList.toggle('joint', !!busy); if (q) { $('useText').textContent = q.name; $('useBar').style.width = Math.min(100, (busy ? busy.k : S.hold / q.hold) * 100) + '%'; }
      const w = S.state === 'seat' && S.seat > 1.4 && !S.asked; $('wait').hidden = !w; if (w) $('wait').textContent = S.delay ? '상황실에 주소 다시 확인 중' : !S.all ? '동료 탑승을 기다리는 중' : '셔터가 열리는 중';
      const t = Math.max(0, S.t); $('tName').textContent = S.t < 0 ? `${D.when(R.G.seed).say}, 출동 대기 중` : '지령 뒤 지난 시간'; $('clock').textContent = S.t < 0 ? '' : D.clock(D.shown(t)); $('goal').textContent = D.resting(S) ? '스페이스바: 바로 벨 울리기' : `목표 ${D.clock(D.shown(D.TURNOUT))} 안에 차고 출발`; $('timeFill').style.width = Math.min(100, t / D.TURNOUT * 100) + '%'; $('time').className = t > D.TURNOUT ? 'gauge bad' : t > D.TURNOUT - 8 ? 'gauge mid' : 'gauge';
    } else {
      $('todo').hidden = $('use').hidden = true; const t = G.truck; const T = D.spent(G), plus = G.plus && G.time - G.plusAt < 2.5; $('tName').textContent = plus ? `${Math.round(D.shown(G.plus))}초 늦어짐` : '출동 시간'; $('tName').className = plus ? 'plus' : ''; $('clock').textContent = D.clock(D.shown(T)); $('goal').textContent = T <= D.EARLY ? '3분 안이면 불이 거의 없음' : T < D.LATE ? '불길이 커지는 중, 4분 30초면 다 번짐' : T <= D.GOAL ? '불이 다 번졌다. 골든타임 5분' : `골든타임을 넘겼다. ${D.clock(D.shown(D.LIMIT - T))} 남음`; $('timeFill').style.width = Math.min(100, T / D.LIMIT * 100) + '%'; $('time').className = T > D.GOAL ? 'gauge bad' : T > D.EARLY ? 'gauge mid' : 'gauge';
      $('speed').textContent = Math.round(Math.abs(t.v) * 3.6); $('gear').textContent = (t.rev ? 'R' : 'D') + (G.slope > 0.03 ? ' 오르막' : ''); $('gear').className = t.rev ? 'rev' : ''; D.showBody(G); $('k-blast').className = t.blast ? 'on' : G.stuck > 1 && !G.body.dead ? 'ask' : ''; $('k-siren').className = t.siren ? 'on' : '';
      const dead = G.body ? G.body.dead : 0; $('broke').hidden = !(dead > D.BROKE.show); const q = G.state === 'drive' && !dead && G.park; $('park').hidden = !q; if (q) { $('parkText').textContent = q.text; $('park').className = q.ok ? 'ok' : ''; }
    }
    if ((navT -= dt) <= 0 && (!S || S.state !== 'walk')) { navT = 0.05; D.drawNav($('nav'), G); }
  }
  R.draw = function (dt) {
    const G = R.G, k = D.clamp(acc * 60, 0, 1), now = past.map(({ o, a, v }) => { const keep = { o, a: o.a, v: KEYS.map((q) => o[q]) }; if (Math.abs(o.x - v[0]) + Math.abs(o.y - v[1]) < 2) { KEYS.forEach((q, i) => { if (typeof v[i] === 'number' && typeof o[q] === 'number') o[q] = D.lerp(v[i], o[q], k); }); o.a = a + D.angle(o.a - a) * k; } return keep; });
    V.draw(G, dt); now.forEach(({ o, a, v }) => { o.a = a; KEYS.forEach((q, i) => { if (v[i] !== undefined) o[q] = v[i]; }); }); hud(dt);
  };
  R.sound = function (dt, live) { const G = R.G; D.sound.update(G, dt, live && !!G && (!G.S || !!G.lights)); D.sound.shutter(live && !!G && !!G.S && G.S.pressed && G.S.shutter < 1); };

  // 화면에 적는 초: 60초가 넘으면 분으로도 적는다
  const sec = (t) => { const s = Math.round(D.shown(t)); return s < 60 ? `${s}초` : `${Math.floor(s / 60)}분${s % 60 ? ` ${s % 60}초` : ''}`; };
  // ---- 도착
  function result() {
    D.app.turns.clear(); /* 결과 창 위로 운전 중에 하던 말이 나오지 않게 */ R.over = true; const G = R.G, ok = G.state === 'done', t = G.time, T = D.spent(G), hard = G.hits.filter((h) => h.grade > 1).length, soft = G.hits.length - hard, what = () => { const m = {}; G.hits.forEach((h) => { m[h.what] = (m[h.what] || 0) + 1; }); return Object.entries(m).map(([k, v]) => `${k} ${v}번`).join(', '); }, late = Math.floor(G.turnout || 0) - D.TURNOUT /* 화면의 초와 맞게 버린다 */, SCR = $('screen');
    const P = D.place(R.id), ff = D.fireFloor(G.seed, R.id), n = FL(), fire = D.fireWord(T, n), notes = [];
    if (G.turnout) notes.push(late <= 0 ? ['good', `지령을 받고 ${sec(G.turnout)} 만에 출발했다.`] : ['bad', `차고에서 목표보다 ${sec(late)} 늦게 출발했다.`]); if (G.missed) notes.push(['bad', '주소를 몰라 상황실에 다시 물었다. 지령서를 챙기면 바로 알 수 있다.']); if (G.thumps) notes.push(['bad', `방지턱을 ${G.thumps}번 너무 빠르게 넘었다. 방지턱 앞에서는 속도를 줄인다.`]); if (G.extra) notes.push(['bad', `충돌 때문에 ${sec(G.extra)} 늦어졌다(${what()}).${G.ease < 1 ? ' 첫 운전이라 늦은 시간은 절반만 더했다.' : ''}`]); const hp = Math.ceil(G.body.hp); if (hp < 100) notes.push([hp > 75 ? 'good' : 'bad', `소방차 파손: ${D.bodyWord(G.body)}.`]); if (ok && !G.hits.length) notes.push(['good', '한 번도 부딪히지 않고 안전하게 도착했다.']); if (!ok) notes.push(['bad', `${G.why}. 현장까지 ${Math.round(G.left || 0)}m가 남아 있었다.`]);
    if (ok) D.guide.save('arrived', '1');
    document.body.className = ''; $('hud').hidden = true; D.sound.hushVoice(); SCR.hidden = false; SCR.className = '';
    SCR.innerHTML = `<div class="sheet"><div class="head"><div><h2>${ok ? '현장에 도착했다' : '출동 실패'}</h2><p class="sub">${ok ? `${P.addr} ${P.name}. ${fire}` : G.why}</p></div><div class="stamp${ok && T <= D.GOAL ? ' good' : ''}">${!ok ? '도착<br>못 함' : T <= D.GOAL ? '골든타임<br>도착' : '골든타임<br>넘김'}</div></div>
      <div class="facts six"><div><small>${G.turnout ? `출동 준비 (목표 ${D.clock(D.shown(D.TURNOUT))})` : '출동 준비 (건너뜀)'}</small><b>${D.clock(D.shown(G.pre))}</b></div><div><small>운전 시간</small><b>${D.clock(D.shown(T - G.pre))}</b></div><div><small>도착까지 걸린 시간 (골든타임 ${D.clock(D.shown(D.GOAL))})</small><b>${D.clock(D.shown(T))}</b></div><div><small>충돌</small><b>${[soft && `가볍게 ${soft}번`, hard && `크게 ${hard}번`].filter(Boolean).join(', ') || '없음'}</b></div><div><small>방지턱</small><b>${G.thumps ? `${G.thumps}번 과속` : G.humps ? '속도를 줄여서 넘음' : '지나지 않음'}</b></div><div><small>소방차 내구도</small><b>100 중 ${hp}</b></div></div>
      <div class="look one"><ul>${notes.map(([k, s]) => `<li class="${k}">${s}</li>`).join('')}</ul></div><div class="row">${ok ? '<button class="btn red" id="in">건물 진입</button>' : ''}<button class="btn${ok ? '' : ' red'}" id="new">새로운 출동</button>${ok ? '' : '<button class="btn" id="skip">화재진압부터 하기</button>'}<button class="btn" id="re">같은 길 다시 운전</button><button class="btn" id="home">처음 화면</button></div><button class="link" data-mail>의견이나 버그 문의하기</button></div>`;
    const from = R.from, seed = G.seed, id = R.id; $('new').onclick = () => D.app.ride(0, from, D.app.spot(id)); $('re').onclick = () => D.app.ride(...R.again()); $('home').onclick = D.app.title; if (ok) { $('in').onclick = () => D.app.start({ seed, late: T, came: true, place: id }); $('in').focus(); } else { $('new').focus(); $('skip').onclick = () => D.app.start({ seed, late: Math.max(200, T), came: true, place: id }); /* 못 도착했으니 가장 늦게 온 판으로 친다 */ }
  }
  R.result = result;
})(globalThis.D = globalThis.D || {});
