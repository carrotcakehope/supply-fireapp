// 조작법, 환경설정, 게임 안 조작 안내. 규칙은 건드리지 않고 상태를 읽기만 한다
(function (D) {
  'use strict';
  const U = D.guide = {}, read = (k) => { try { return localStorage.getItem('dispatch.' + k); } catch (e) { return null; } }, save = (k, v) => { try { if (v === null) localStorage.removeItem('dispatch.' + k); else localStorage.setItem('dispatch.' + k, v); } catch (e) { /* 저장 못 해도 그대로 쓴다 */ } };
  U.read = read; U.save = save;
  const key = (t) => `<b class="g-key">${t}</b>`, wide = (t) => `<b class="g-key wide">${t}</b>`, mouse = (s) => `<i class="g-mouse ${s}"></i>`;
  const WASD = `<span class="g-pad">${['W', 'A', 'S', 'D'].map(key).join('')}</span>`;

  // ---- 조작법: [키, 하는 일, 덧붙이는 말]
  const PAGES = {
    walk: ['소방서', [[WASD, '뛰기', 'W 위, S 아래, A 왼쪽, D 오른쪽'], [key('E'), '입기, 챙기기, 타기', '글자가 뜨면 꾹 누른다'], [key('Space'), '바로 벨 울리기', '출동 대기 중에만']]],
    drive: ['운전', [[key('W') + key('S'), '가속, 브레이크', '멈춘 뒤 S는 후진'], [key('A') + key('D'), '좌우', ''], [wide('스페이스바'), '모터사이렌', '누르는 동안 앞차가 비켜 준다'], [key('F'), '전자사이렌', '']]],
    floor: ['건물 안', [[WASD, '걷기', '보는 쪽은 마우스'], [key('E'), '문, 창문, 사람, 면체', '글자가 뜨면 꾹 누른다'], [mouse('l'), '직사', '멀리 닿는다. 불 밑동에 끊어 쏜다'], [mouse('r'), '분무', '가까이. 짧게 쏘면 연기가 뜨고, 오래 쏘면 내려앉는다'], [key('Shift'), '낮추기', '한 번 누르면 낮추고, 다시 누르면 일어선다. 사람은 낮춰야 잘 보인다'], [key('R'), '관창 내려놓기, 다시 잡기', ''], [key('Q'), '무전하기', '숫자로 골라 대원을 부르거나 후착대를 재촉한다']]],
  };
  const COMMON = `<p class="g-foot">${key('Esc')} 멈춤 ${key('N')} 소리 켜고 끄기</p>`, rows = (p) => `<div class="g-rows">${PAGES[p][1].map(([k, t, s]) => `<div><span>${k}</span><p><b>${t}</b>${s ? `<small>${s}</small>` : ''}</p></div>`).join('')}</div>`;
  U.rows = (p) => rows(p) + COMMON;

  // ---- 키보드 그림: 쓰는 키만 색칠하고 하는 일을 키 위에 적는다. 운전과 화재진압을 처음 시작할 때 시간을 멈추고 한 번 띄운다(조작법에서 다시 볼 수 있다)
  // [글자, 너비]. 오른쪽 끝은 줄마다 가지런히 맞춘다
  const BOARD = [[['Esc', 1.6], ...'123456', ['7', 0.8]], [['Tab', 1.6], ...'QWERTY', ['U', 0.8]], [['Caps', 1.85], ...'ASDFGH', ['', 0.55]], [['Shift', 2.3], ...'ZXCVBN'], [['Ctrl', 1.35], ['', 1.1], ['Alt', 1.2], ['스페이스바', 4.75]]];
  // 키: [하는 일, 갈래(go 움직이기, do 하는 일, etc 나머지)]
  const USED = {
    drive: () => ({ W: ['가속', 'go'], A: ['왼쪽', 'go'], S: ['브레이크', 'go'], D: ['오른쪽', 'go'], 스페이스바: ['모터사이렌 (누르고 있기)', 'do'], F: ['사이렌', 'do'], N: ['소리', 'etc'], Esc: ['멈춤', 'etc'] }),
    floor: () => ({ W: ['위로', 'go'], A: ['왼쪽', 'go'], S: ['아래로', 'go'], D: ['오른쪽', 'go'], Shift: ['앉기/일어서기', 'go'], E: ['문, 사람', 'do'], R: ['관창', 'do'], Q: ['대원', 'do'], N: ['소리', 'etc'], Esc: ['멈춤', 'etc'] }),
  };
  const TIP = { drive: '모터사이렌을 누르고 있으면 앞차가 비켜 준다. 멈춘 뒤 S를 누르면 후진한다.', floor: 'E는 화면에 글자가 뜨면 꾹 누른다. 불은 밑동을 겨누고 끊어 쏜다.' };
  const MOUSE = '<div class="g-big"><svg viewBox="0 0 100 150" aria-hidden="true"><path class="l" d="M48 4v58H4V50A46 46 0 0 1 48 4z"/><path class="r" d="M52 4v58h44V50A46 46 0 0 0 52 4z"/><path class="b" d="M4 66h92v34a46 46 0 0 1-92 0z"/></svg><p><b class="l">왼쪽 단추</b>직사, 멀리</p><p><b class="r">오른쪽 단추</b>분무, 가까이</p><p><b>움직이기</b>보는 쪽</p></div>';
  U.board = (p) => { const u = USED[p](); return `<div class="g-board"><div class="g-keys">${BOARD.map((l) => `<div>${l.map((q) => { const [t, n] = Array.isArray(q) ? q : [q, 1], m = u[t]; return `<span style="--w:${n}"${m ? ` class="${m[1]}"` : ''}>${t}${m ? `<small>${m[0]}</small>` : ''}</span>`; }).join('')}</div>`).join('')}</div>${p === 'floor' ? MOUSE : ''}</div><p class="g-tip">${TIP[p]} WASD 대신 화살표 키도 된다.</p>`; };
  const seen = {}; U.fresh = (p) => U.on && !!USED[p] && !seen[p] && read('keys.' + p) !== '1';
  // 처음 한 번 띄우는 창의 속. 띄운 것으로 적어 둔다
  U.first = (p) => { undo = null; seen[p] = 1; save('keys.' + p, '1'); return `<h2>${p === 'drive' ? '운전 키' : '화재진압 키'}</h2><p class="g-sub">시간은 멈춰 있다. 다 봤으면 시작을 누른다.</p>${U.board(p)}`; };
  U.how = function (box, at) { // 탭 세 개. at은 처음에 펼칠 곳
    let pic = false; const show = (p, focus) => { box.innerHTML = `<div class="g-tabs">${Object.keys(PAGES).map((q) => `<button type="button" data-p="${q}" aria-pressed="${q === p}">${PAGES[q][0]}</button>`).join('')}</div>${USED[p] ? `<button type="button" class="g-swap">${pic ? '설명으로 보기' : '키보드 그림으로 보기'}</button>` : ''}${pic && USED[p] ? U.board(p) : rows(p) + COMMON}${TOURS[p] ? `<button type="button" class="g-swap" id="g-tour">${p === 'drive' ? '운전' : '화점층'} 안내 그림으로 보기</button>` : ''}`; const host = box.closest('.sheet'); if (host) host.classList.remove('touring'); /* 안내 그림을 보는 동안은 창의 제목과 단추 줄을 감춘다. 단추가 두 줄로 겹쳐 보이지 않게 */ if (TOURS[p]) box.querySelector('#g-tour').onclick = () => { if (host) host.classList.add('touring'); U.tour(box, () => show(p, true), '조작법으로', p, '닫기'); }; const sw = box.querySelector('.g-swap'); if (sw) sw.onclick = () => { pic = !pic; show(p); box.querySelector('.g-swap').focus(); }; box.querySelectorAll('[data-p]').forEach((b) => { b.onclick = () => show(b.dataset.p, true); if (focus && b.dataset.p === p) b.focus(); }); }; show(at || 'walk');
  };

  // ---- 할 일: 다 늘어놓지 않고 지금 할 것 하나만 크게 보여 준다. 끝내면 줄을 긋고 잠깐 뒤에 다음 것으로 바뀐다
  // l: [글, 끝났는지, 덧붙임, 머리글인지, 어떻게, 그림], cur: 지금 할 것, foot: 아래에 작게 적을 것
  const PIC = { fire: ['assets/fx/fire1.webp', '불'], man: ['assets/new/carry.webp', '사람을 업고 나가는 대원'] }, pic = (k) => (PIC[k] ? `<img class="${k}" src="${PIC[k][0]}" alt="${PIC[k][1]}">` : '');
  // 어려운 말은 그 일을 한 번 해낼 때까지 할 일 아래에 한 줄로 풀어 준다: [할 일의 첫머리, [말, 뜻]...]
  const MEAN = [['지령서', ['지령서', '불난 곳의 주소와 층이 적힌 종이']], ['정문 앞에서 면체', ['면체', '연기를 막고 숨 쉬게 해 주는 마스크'], ['관창', '호스 끝에서 물을 쏘는 부분']], ['여유 수관', ['수관', '물이 지나는 호스'], ['계단참', '계단 끝의 평평한 자리']], ['불길 잡기', ['직사', '곧게 멀리 쏘는 물'], ['분무', '넓게 퍼지는 물']]];
  const words = () => { try { return JSON.parse(read('words')) || []; } catch (e) { return []; } }, mean = (s) => MEAN.find((m) => s && s.startsWith(m[0]));
  let step = null; U.steps = function (box, l, cur, foot) {
    if (cur < 0) { if (step !== '') { step = ''; box.innerHTML = '<li class="head">할 일을 다 했다</li>'; } return; } const q = l[cur]; let h = cur; while (h >= 0 && !l[h][3]) h--; let n = 0, k = 1; if (h >= 0) for (let i = h + 1; i < l.length && !l[i][3]; i++) { n++; if (l[i][1]) k++; }
    if (step !== q[0]) { const was = step && l.find((r) => r[0] === step && r[1]), old = was && mean(was[0]); if (old && !words().includes(old[0])) save('words', JSON.stringify([...words(), old[0]])); step = q[0]; const m = U.on && mean(step), tell = m && !words().includes(m[0]) ? m.slice(1) : []; box.innerHTML = `<li class="head"></li>${was ? `<li class="was">${was[0]}</li>` : ''}<li class="cur">${pic(q[5])}<span><b>${q[0]}</b><small></small><i></i></span></li>${tell.length ? `<li class="mean">${tell.map(([w, s]) => `<b>${w}</b> ${s}`).join('<br>')}</li>` : ''}<li class="foot"></li><li class="people"></li><li class="floors"></li>`; }
    const put = (s, t) => { const e = box.querySelector(s); if (e.textContent !== t) e.textContent = t; }; put('.head', h < 0 ? '지금 할 일' : `${l[h][0]} (${n}단계 중 ${k}단계)`); put('.cur small', q[2] || ''); put('.cur i', q[4] || ''); put('.foot', (foot || []).join('\n'));
  };
  // 층마다 수색 끝난 곳과 남은 곳 (D.floorLook)
  U.floors = function (box, l) { const e = box.querySelector('.floors'); if (!e) return; const h = l.length ? '<em>층별 수색</em>' + l.map((q) => `<span class="${q.done ? 'ok' : ''}${q.here ? ' here' : ''}"><b>${q.name}</b>${q.done ? '수색 완료' : q.why || `남은 방 ${q.rest}곳`}</span>`).join('') : ''; if (e.now !== h) { e.now = h; e.innerHTML = h; } };
  // 구조 인원: 사람 그림 하나가 한 명. 데리고 나오면 초록, 대원이 옮기는 중이면 주황으로 차고, 아직 안에 있으면 테두리만 남는다 (D.headcount)
  const MAN = '<svg viewBox="0 0 24 40" aria-hidden="true"><circle cx="12" cy="5.5" r="4"/><path d="M9 11h6c1.6 0 2.6.7 3.4 2l3.3 6.6a1.7 1.7 0 0 1-3 1.5L16 17v19.2a1.8 1.8 0 0 1-3.6 0V26h-.8v10.200a1.8 1.8 0 0 1-3.6 0V17l-2.700 4.100a1.700 1.700 0 0 1-3-1.500L5.600 13c.8-1.300 1.800-2 3.400-2z"/></svg>';
  U.people = function (box, q) { const e = box.querySelector('.people'); if (!e) return; const h = !q || !q.out && !q.move && q.left < 0 ? '' : `<em>구조한 사람 ${q.out}명${q.move ? `, <u>옮기는 중 ${q.move}명</u>` : ''}${q.left < 0 ? '' : q.left ? `, 남은 사람 ${q.left}명` : q.move ? '' : ', 모두 구조'}</em><span class="men">${`<i class="in">${MAN}</i>`.repeat(q.out)}${`<i class="go">${MAN}</i>`.repeat(q.move)}${`<i>${MAN}</i>`.repeat(Math.max(0, q.left))}</span>`; if (e.now !== h) { e.now = h; e.innerHTML = h; } };
  U.clear = () => { step = null; };
  // 갈 곳(화면 자리 x, y)이 화면 밖이면 그쪽 가장자리에 화살표를 띄운다. x가 없으면 지운다
  let way = null; U.edge = function (x, y, name) {
    const w = window.innerWidth, h = window.innerHeight, box = ['body', 'trip', 'todo'].map((k) => document.getElementById(k).getBoundingClientRect()).filter((r) => r.width), under = (X, Y, m) => box.find((r) => X > r.left - m && X < r.right + m && Y > r.top - m && Y < r.bottom + m), off = x !== undefined && (x < 24 || y < 24 || x > w - 24 || y > h - 24 || !!under(x, y, 0)); if (!off) { if (way) way.hidden = true; return; }
    if (!way) { way = document.createElement('div'); way.id = 'way'; way.innerHTML = '<i></i><b></b>'; document.getElementById('hud').append(way); }
    const X = Math.max(90, Math.min(w - 90, x)); let Y = Math.max(130, Math.min(h - 130, y)); if (X < 470) Y = Math.min(h - 230, Y); const r = under(X, Y, 45); if (r) Y = r.bottom + 45; // 정보 칸 밑에 깔린 곳도 화면 밖으로 치고, 화살표는 그 칸 아래에 둔다. 왼쪽 아래 안내와도 겹치지 않게
    way.hidden = false; way.style.left = X + 'px'; way.style.top = Y + 'px'; way.firstChild.style.transform = `rotate(${Math.atan2(y - Y, x - X)}rad)`; if (way.lastChild.textContent !== name) way.lastChild.textContent = name;
  };
  // 건물에 들어가기 전에 목표를 그림으로 잠깐 보여 준다. 시간은 멈추지 않는다
  U.goal2 = (n) => `<h2>못 나온 사람 ${n}명을 구해라</h2><div><figure>${pic('man')}<figcaption><b>사람 구하기</b>건물 안 구조대상자 ${n}명</figcaption></figure></div>`; // 완진하고 인원을 확인한 뒤
  U.goal = (where) => `<h2>불을 끄고 사람을 구출해라</h2><div><figure>${pic('fire')}<figcaption><b>불 끄기</b>${where}</figcaption></figure><figure>${pic('man')}<figcaption><b>사람 구하기</b>임시응급의료소까지</figcaption></figure></div>`;

  // ---- 화점층 안내: 화점층에 처음 들어설 때 시간을 멈추고 그림으로 알려 준다. 그림은 이 게임 화면을 잘라 둔 것이다(assets/guide)
  // [제목, [[그림, 그림 설명, 넓은 그림이면 그 위에 붙일 이름표 [글, 왼쪽%, 위%]]], 설명]
  const shot = (n) => `assets/guide/${n}.jpg`, TOUR = [
    ['불을 찾아 끈다', [['assets/fx/fire1.webp', '이 불을 찾는다'], [shot('jet'), `${mouse('l')} 직사`]], '왼쪽 단추로 <b>불 밑동</b>을 겨누고 끊어 쏜다. 불길을 다 끄면 빨간 <b>잔화</b>가 남는다. 거기에 다시 물을 뿌려 불빛이 다 꺼져야 완진이다.'],
    ['분무로 연기층을 안정시킨다', [[shot('fog'), `${mouse('r')} 분무`]], '오른쪽 단추로 <b>짧게</b> 쏘면 연기층이 떠서 앞이 보인다. 계속 쏘면 거꾸로 연기가 내려앉는다.'],
    ['안 보이면 낮춘다', [[shot('stand'), '서 있을 때'], [shot('low'), `${key('Shift')} 낮췄을 때`]], `연기는 위에서부터 찬다. <b>기어가면</b> 연기 밑으로 앞이 보이고 덜 뜨겁다. ${key('Shift')}를 <b>한 번 누르면 앉고, 다시 누르면 일어선다.</b> 누르고 있지 않아도 된다.`],
    ['불이 가까우면 이렇게 보인다', [[shot('glow'), '', [['붉은 불빛', 9, 78], ['밀려오는 연기', 42, 78]]]], '<b>붉은 불빛</b>이 비치고, <b>연기</b>가 짙게 밀려오고, <b>타는 소리</b>가 커지는 쪽에 불이 있다.'],
    ['문은 온도부터 본다', [[shot('door'), '뜨거운 문'], [shot('open'), '열면 화염이 나온다']], `문 앞에서 ${key('E')}를 꾹 누르면 손을 대 본다. <b>뜨거우면 바로 안쪽이 불이다.</b> 문 옆에 낮게 붙어 화염이 지나간 뒤 들어간다.`],
    ['공기가 떨어지면 나온다', [[shot('air'), '왼쪽 위 공기 경고'], [shot('tank'), '1층 정문 밖 공기용기']], '2분 남으면 경보가 울리고 왼쪽 위가 <b>빨갛게</b> 바뀐다. 1층 정문 밖에서 공기용기를 갈고 <b>다시 들어간다.</b>'],
    ['구조대상자는 벽을 짚고, 낮춰서 찾는다', [[shot('stand'), '연기 속에 서 있으면 발에 걸려야 안다'], [shot('low'), `${key('Shift')} 낮추면 조금 떨어져도 보인다`]], `<b>벽을 짚고 한 방향으로</b> 쭉 돌면 빠뜨리는 곳이 없다. 연기 속을 서서 가면 발에 걸린 것을 ${key('E')}로 확인해야 사람인지 안다. <b>낮춰야</b> 못 보고 지나치지 않는다.`],
    ['쓰러진 사람을 구한다', [[shot('down'), '쓰러진 사람'], ['assets/new/carry.webp', '구급대까지 옮긴다', null, 'man']], `가까이 가서 구조 버튼 ${key('E')}를 꾹 누른다. 불을 끄는 동안에는 <b>진압대원 3과 진압대원 4</b>에게 맡기고, 다 끄면 직접 정문 밖 구급대까지 옮긴다. 옮길수록 <b>체력</b>이 줄고, 바닥나면 밖에서 30초쯤 쉬어야 다시 들어간다. ${key('Q')} 무전으로 다른 대원에게 <b>대신 옮겨 달라고</b> 하면 나는 계속 검색할 수 있다.`],
  ];
  // 운전 안내: 운전을 처음 시작할 때 나온다. 첫 장은 키보드 그림이다 (2026-12-30, 사용자가 정함)
  const DRIVE = [
    ['이 키로 운전한다', 'keys', '시간은 멈춰 있다. 멈춘 뒤 <b>S</b>를 누르면 후진한다. WASD 대신 화살표 키도 된다.'],
    ['길은 내비가 알려 준다', [[shot('nav'), '오른쪽 위 내비'], [shot('road'), '화면 위쪽이 가는 방향']], '<b>초록 선</b>을 따라간다. 위에 적힌 거리만큼 가면 화살표 쪽으로 꺾는다.'],
    ['길이 막히면 모터사이렌', [[shot('block'), `${key('F')} 전자사이렌`], [shot('horn'), `${wide('스페이스바')} 모터사이렌`]], '전자사이렌은 켜 두고 달린다. 앞이 막히면 스페이스바를 <b>누르고 있는다.</b> 앞차가 옆으로 비켜 준다.'],
    ['그래도 안 비키면 중앙선을 넘는다', [[shot('cross'), '', [['반대 차로', 41, 6], ['막힌 우리 차로', 74, 6]]]], '사이렌을 켜고 <b>반대 차로로 막힌 데만 지나가는 것</b>도 방법이다. 마주 오는 차를 조심하고, 지나면 바로 우리 차로로 돌아온다.'],
    ['방지턱 앞에서는 속도를 줄인다', [[shot('hump'), '', [['방지턱', 50, 8]]]], '빠르게 넘으면 차가 튀어 오르고 <b>차 밑이 상한다.</b> 뒤에 탄 대원들도 놀란다.'],
    ['부딪히면 늦어진다', [[shot('dash'), '왼쪽 위 출동 시간과 소방차 내구도'], [shot('crash'), '다른 차와 부딪힘']], '부딪히면 <b>출동 시간이 늘고 내구도가 깎인다.</b> 내구도가 다 떨어지면 더 못 간다. <b>사람을 치면</b> 그 자리에서 출동이 끝난다.'],
    ['노란 칸 안에 세우면 도착', [[shot('park'), '']], '차를 <b>노란 칸 안에</b> 다 넣고 멈춘다. 지나쳤으면 S로 후진한다.'],
  ];
  const TOURS = { floor: ['tour', TOUR], drive: ['tour.drive', DRIVE] };
  U.tourFresh = (p) => { const k = TOURS[p || 'floor'][0]; return U.on && !seen[k] && read(k) !== '1'; };
  // done: 다 보거나 닫을 때. last: 마지막 단추에 적을 말. close: 오른쪽 위에서 바로 닫는 단추에 적을 말
  // 빨간 단추는 하나만 둔다. 이전은 늘 왼쪽 아래, 다음은 늘 오른쪽 아래라 장을 넘겨도 단추가 안 움직인다 (2026-12-30, 사용자가 정함)
  U.tour = function (box, done, last, p, close) {
    const [k0, L] = TOURS[p || 'floor']; seen[k0] = 1; save(k0, '1'); let i = 0; L.forEach((q) => { if (Array.isArray(q[1])) q[1].forEach((f) => { new Image().src = f[0]; }); });
    const fig = ([src, cap, tags, c]) => `<figure><div><img class="${c || ''}" src="${src}" alt="">${(tags || []).map(([s, x, y]) => `<em style="left:${x}%;top:${y}%">${s}</em>`).join('')}</div>${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
    const show = () => { const [t, figs, text] = L[i], end = i === L.length - 1;
      box.innerHTML = `<div class="g-tour"><p class="g-count">${L.map((q, k) => `<i class="${k === i ? 'on' : k < i ? 'was' : ''}"></i>`).join('')}<span>${i + 1} / ${L.length}</span><button type="button" class="g-skip" data-t="skip">${close || '건너뛰기'}</button></p><h2>${t}</h2><div class="g-page">${figs === 'keys' ? U.board(p) : `<div class="g-figs${figs.length < 2 ? ' one' : ''}">${figs.map(fig).join('')}</div>`}<p class="g-say">${text}</p></div><div class="g-nav"><button type="button" class="btn" data-t="prev"${i ? '' : ' disabled'}>이전</button><button type="button" class="btn red" data-t="next">${end ? last : '다음'}</button></div></div>`;
      box.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { const w = b.dataset.t; if (w === 'skip' || w === 'next' && end) { done(); return; } i += w === 'next' ? 1 : -1; show(); }; }); box.querySelector('[data-t="next"]').focus(); }; show();
  };

  // ---- 환경설정
  U.on = read('coach') !== '0';
  // 안내 처음부터 다시 보기: 한 번 더 누르면 본 기록을 그대로 되살려 취소한다. 게임을 시작하면 취소할 수 없다 (2026-12-28, 사용자가 찾음)
  let undo = null; U.again = () => { if (undo) { undo(); undo = null; return; } const names = ['learn', 'words', 'tour', 'tour.drive', 'coach', ...Object.keys(USED).map((p) => 'keys.' + p)], old = names.map((n) => [n, read(n)]), was = [U.on, known, Object.assign({}, seen)]; U.reset(); U.on = true; save('coach', '1'); undo = () => { old.forEach(([n, v]) => save(n, v)); U.on = was[0]; known = was[1]; Object.assign(seen, was[2]); if (!U.on) hide(); }; }; U.undoing = () => !!undo;
  U.settings = function (box, changed) {
    const pick = (name, id, now, list, more) => `<div class="g-set" role="group" aria-label="${name}"><b>${name}</b><span>${list.map(([v, t]) => `<button type="button" data-s="${id}" data-v="${v}" aria-pressed="${v === now}">${t}</button>`).join('')}</span><small>${more}</small></div>`;
    box.innerHTML = pick('소리', 'snd', D.sound.on ? '1' : '0', [['1', '켜기'], ['0', '끄기']], '게임 안에서는 N으로도 바꾼다') + pick('조작 안내', 'coach', U.on ? '1' : '0', [['1', '켜기'], ['0', '끄기']], '게임 안에서 필요한 키를 그때그때 알려 준다') + `<div class="g-set"><b></b><span><button type="button" data-s="again" aria-pressed="${!!undo}">${undo ? '처음부터 다시 보여 준다' : '안내 처음부터 다시 보기'}</button></span></div>` + pick('화면 품질', 'look', D.quality.low ? 'low' : 'high', [['low', '저사양'], ['high', '높음']], '컴퓨터 성능이 좋으면 높음. 버벅이면 저사양');
    box.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => {
      const s = b.dataset.s, v = b.dataset.v; if (s === 'snd' && (v === '1') !== D.sound.on) D.sound.toggle(); if (s === 'coach') { U.on = v === '1'; save('coach', v); if (!U.on) hide(); } if (s === 'look') D.quality.set(v === 'low'); if (s === 'coach') undo = null; if (s === 'again') U.again();
      if (changed) changed(); U.settings(box, changed); const q = box.querySelector(`[data-s="${s}"]${v ? `[data-v="${v}"]` : ''}`); q.focus();
    }; });
  };

  // ---- 게임 안 안내: 필요한 때에 한 가지씩 띄우고, 해 보면 사라진다. 한번 해 본 것은 이 브라우저에 적어 두고 다시 띄우지 않는다
  let known = {}, skip = {}, cur = null, hold = 0, shown = 0, rest = 0, scan = 0, went = 0, last = null, area = '', fire = false, el = null; try { (JSON.parse(read('learn')) || []).forEach((k) => { known[k] = 1; }); } catch (e) { /* 깨진 기록은 버린다 */ }
  U.reset = () => { known = {}; skip = {}; save('learn', null); save('words', null); Object.values(TOURS).forEach(([k]) => { seen[k] = 0; save(k, null); }); Object.keys(USED).forEach((p) => { seen[p] = 0; save('keys.' + p, null); }); hide(); }; U.known = () => Object.keys(known); U.now = () => cur && cur.id;
  function hide() { cur = null; hold = shown = 0; if (el) el.hidden = true; }
  U.start = () => { undo = null; skip = {}; rest = 0.8; went = 0; last = null; hide(); };
  const nearFire = (Z) => { const p = Z.me, W = globalThis.G.W, H = globalThis.G.H, F = Z.fireL.fire, px = Math.floor(p.x), py = Math.floor(p.y); if (p.f !== Z.ff) return false; for (let y = Math.max(0, py - 7); y <= Math.min(H - 1, py + 7); y++) for (let x = Math.max(0, px - 7); x <= Math.min(W - 1, px + 7); x++) { if (F[y * W + x] < 0.2) continue; const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y); if (d > 7) continue; let ok = true; for (let i = 1; i < d * 2 && ok; i++) ok = !!Z.open[Math.floor(p.y + (y + 0.5 - p.y) * i / d / 2) * W + Math.floor(p.x + (x + 0.5 - p.x) * i / d / 2)]; if (ok) return true; } return false; };
  const E = { id: 'hold', k: key('E'), t: '꾹 누르고 있기', s: '아래에 글자가 뜨면 E로 한다' }, tg = (Z) => (Z.target ? Z.target.id : ''), usable = (Z) => !!Z.target && !Z.target.none;
  // when: 띄울 때, did: 하고 있는지(sec초 동안 하면 배운 것으로 친다)
  const STEPS = {
    walk: [Object.assign({ when: (S) => !!S.target, did: (S, k) => !!S.target && !!(k.KeyE || k.Mouse), sec: 0.4 }, E), { id: 'run', k: WASD, t: '뛰기', s: 'W 위, S 아래, A 왼쪽, D 오른쪽<br>벨이 울리면 네모 표시로 간다', when: () => true, did: () => went > 3, sec: 0 }],
    drive: [{ id: 'gas', k: key('W'), t: '가속', s: '', when: () => true, did: (G) => G.truck.v > 4, sec: 0 }, { id: 'steer', k: key('A') + key('D'), t: '좌우', s: '', when: () => true, did: (G, k) => !!(k.KeyA || k.KeyD || k.ArrowLeft || k.ArrowRight), sec: 0.35 }, { id: 'brake', k: key('S'), t: '브레이크', s: '멈춘 뒤 다시 누르면 후진', when: (G) => G.truck.v > 8, did: (G, k) => !!(k.KeyS || k.ArrowDown), sec: 0.25 }, { id: 'blast', k: wide('스페이스바'), t: '모터사이렌', s: '누르고 있으면 앞차가 비켜 준다', when: (G) => G.stuck > 0.6 || G.time > 14, did: (G) => !!G.truck.blast, sec: 0.6 }],
    floor: [{ id: 'send', k: key('E'), t: '진압 3, 4에게 맡기기', s: '가까이 가서 꾹 누르면 데리고 나간다', when: (Z) => tg(Z) === 'send', did: (Z, k) => tg(Z) === 'send' && !!k.KeyE, sec: 0.6 }, { id: 'give', k: key('E'), t: '지나가는 대원에게 인계하기', s: '사람을 맡기고 나는 더 찾는다', when: (Z) => tg(Z) === 'give', did: (Z, k) => tg(Z) === 'give' && !!k.KeyE, sec: 0.4 }, { id: 'call', k: key('Q'), t: '무전하기', s: '1을 누르면 이 사람을 데려갈 대원이 온다', when: (Z) => tg(Z) === 'full', did: (Z, k) => !!k.KeyQ, sec: 0 }, { id: 'help', k: key('Q'), t: '무전하기', s: '숫자로 골라 대원을 부르거나 후착대를 재촉한다', when: (Z) => Z.hands === 'free' && !Z.help && (!!Z.me.load || !!Z.done), did: (Z, k) => !!k.KeyQ || !!Z.help, sec: 0 }, { id: 'pass', k: key('R'), t: '관창 내려놓기', s: '불을 다 껐으면 놓고 사람을 찾는다', when: (Z) => !!Z.done && Z.hands === 'hose', did: (Z, k) => !!Z.done && Z.hands !== 'hose', sec: 0 },
      Object.assign({ when: usable, did: (Z, k) => usable(Z) && !!k.KeyE, sec: 0.4 }, E), { id: 'move', k: WASD + mouse(''), t: '걷기, 둘러보기', s: 'W 위, S 아래<br>A 왼쪽, D 오른쪽<br>보는 쪽은 마우스', when: () => true, did: () => went > 1.6, sec: 0 },
      { id: 'jet', k: mouse('l'), t: '직사로 불 끄기', s: '불 밑동을 겨누고 끊어 쏜다', when: (Z) => !!Z.wet && Z.hands === 'hose' && fire, did: (Z) => Z.spray === 1, sec: 0.6 }, { id: 'fog', k: mouse('r'), t: '분무로 식히기', s: '가까운 열과 연기를 밀어낸다', when: (Z) => !!known.jet && !!Z.wet && Z.hands === 'hose' && fire, did: (Z) => Z.spray === 2, sec: 0.6 },
      { id: 'low', k: key('Shift'), t: '낮추기', s: '연기 밑은 덜 뜨겁고 더 보인다', when: (Z) => { const p = Z.me; return !p.crouch && !p.load && !p.aid && !p.stair && (p.smoke > 0.25 || p.skin > 0.2); }, did: (Z) => !!Z.me.crouch, sec: 0.7 }],
  };
  function draw() { if (!el) { el = document.createElement('div'); el.id = 'coach'; document.getElementById('hud').append(el); } el.className = ''; el.innerHTML = `<span>${cur.k}</span><p><b>${cur.t}</b>${cur.s ? `<small>${cur.s}</small>` : ''}</p>`; const right = area === 'walk' && !!last && last[0] < -5; el.style.left = right ? 'auto' : ''; el.style.right = right ? '16px' : ''; /* 체력단련실에서 시작하면 왼쪽 아래 안내에 내가 가려진다 */ el.hidden = false; }
  // o는 그 자리의 상태(소방서 S, 운전 G, 건물 Z), me는 걷는 사람, k는 눌린 키
  U.tick = function (at, o, me, k, dt) {
    if (at !== area) { area = at; U.start(); } if (!U.on) return; if (at === 'drive' && o.body && o.body.dead) { if (cur) hide(); return; } /* 퍼진 차에는 운전법을 알려 주지 않는다 */ if (me) { if (last) { const d = Math.hypot(me.x - last[0], me.y - last[1]); if (d < 1) went += d; } last = [me.x, me.y]; }
    if (at === 'floor' && (scan -= dt) <= 0) { scan = 0.25; fire = nearFire(o); }
    // 띄우기 전에 스스로 한 것도 배운 것으로 친다
    if (cur && cur.ok) { if ((rest -= dt) <= 0) { hide(); rest = 0.5; } return; }
    if (cur) {
      shown += dt; if (cur.did(o, k)) { hold += dt; if (hold >= cur.sec) { known[cur.id] = 1; save('learn', JSON.stringify(U.known())); cur = Object.assign({}, cur, { ok: 1 }); el.className = 'ok'; rest = 0.8; return; } }
      if (shown > 16) { skip[cur.id] = 1; hide(); rest = 1; } else if (!cur.when(o)) { if ((rest -= dt) < -1.5) { hide(); rest = 0.3; } } else rest = 0;
      const up = cur && STEPS[at].findIndex((q) => q.id === cur.id), q = cur && at === 'floor' && STEPS[at].slice(0, Math.min(up, 3)).find((s) => !known[s.id] && !skip[s.id] && s.when(o)); if (q) { cur = q; hold = shown = rest = 0; draw(); } return;
    }
    if ((rest -= dt) > 0) return; const q = STEPS[at].find((s) => !known[s.id] && !skip[s.id] && s.when(o)); if (q) { cur = q; hold = shown = rest = 0; draw(); }
  };
})(globalThis.D = globalThis.D || {});
