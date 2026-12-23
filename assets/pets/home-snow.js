// 홈 화면 눈 놀이 (겨울 12~2월만): 맨 위 칸(이벤트 띠, 없으면 검색창) 윗면에 눈이 쌓인다.
// 마우스·손가락으로 밀면 눈덩이가 뭉쳐 커지고, 집어서 더 큰 눈덩이 위에 놓으면 눈사람이 된다.
// 눈덩이를 집어 끌면 닿는 눈을 파내며 커진다. 눈사람은 들어 올리면 무너져 눈더미가 된다.
// 눈덩이는 손에 붙지 않고 무게만큼 늦게 따라온다 (drag의 수치는 Claude 앱의 눈 놀이 영상을 재서 맞춘 것).
// 눈사람은 세 덩이까지 쌓인다 (세 번째를 얹으면 목도리가 생긴다). 네 번째를 얹으면 통째로 부서진다.
// 큰 눈덩이를 작은 것 위에 놓으면 부서져 눈더미가 되고, 다시 밀어 뭉칠 수 있다. 치운 자리에는 눈이 계속 다시 쌓인다.
// 빠르게 부딪히면 굴러온 공과 맞은 덩이가 함께 부서진다. 눈사람은 아랫덩이가 먼저 부서지고 머리가 내려앉아 눈덩이로 남는다.
// 계속 굴려 BIG만큼 커지면 제 무게를 못 이기고 주저앉아 넓은 눈더미가 된다 (크기와 모습은 Claude 앱 영상에서 잰 것).
// 높이 들었다 놓아도 바닥에 닿자마자 무너진다. 살짝 들었다 놓으면 그대로 남는다.
// 가장자리를 넘은 눈덩이는 구르던 속도로 날아가 화면 아래로 사라진다.
// 마우스를 쓰는 PC에서만, 페이지를 열 때마다 일구와 둘 중 하나가 무작위로 나온다 (폰·태블릿은 늘 일구). 고치면 index.html의 ?v= 숫자도 올릴 것 (서비스워커 캐시).
(function initHomeSnow() {
  const stand = document.querySelector(".home-ilgu-stand"), header = document.querySelector(".home-header");
  if (!stand || !header || ![11, 0, 1].includes(new Date().getMonth())) return;
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches || Math.random() < .5) return;
  const pet = document.getElementById("home-ilgu");
  if (pet) pet.style.display = "none";                  // 안 보이면 home-ilgu.js도 저절로 멈춘다

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const COL = 2, MIN_R = 5, MAX_BALLS = 8, FILL = 150, SCOOP = 45, START = 54, PACK = .12, BELOW = 26, STROKE = 36, SAG = 6, SMASH = 640, BIG = 34, DROP = 50;   // 눈 높이 한 칸의 너비(px), 눈덩이 최소 반지름, 최대 개수, 다 덮일 때까지 걸리는 시간(초), 손으로 한 번에 파내는 깊이(px), 처음 쌓여 있는 두께(px), 칸 위로 흘러내리는 깊이, 눈이 뭉치는 비율, 칸 아래로 손이 이만큼 내려가면 놓친 것(px), 새 눈덩이가 뭉치기까지 밀어야 하는 거리(px), 부서지는 충돌 속도(px/초), 이만큼 커지면 저절로 부서지는 반지름(px), 놓은 눈덩이가 이만큼 떨어지면 무너지는 높이(px)
  const cv = document.createElement("canvas"), hit = document.createElement("div"), main = cv.getContext("2d");
  let ctx = main;
  cv.className = "home-snow"; cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:absolute;pointer-events:none;";
  hit.style.cssText = "position:absolute;touch-action:pan-y;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none;";
  stand.prepend(cv, hit);
  const sky = document.createElement("canvas");         // 가장자리를 넘은 눈덩이만 그리는 화면 전체 크기의 판
  sky.setAttribute("aria-hidden", "true"); sky.style.cssText = "position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:40;display:none;";
  document.body.append(sky);

  let W = 0, H = 0, room = 0, maxR = 0, big = 0, deep = 0, open = [];     // room = 머리말 글자에 닿지 않는 높이
  let snow = [], balls = [], flakes = [], bits = [], piles = [], sags = [], calm = 0, carry = 0, held = null, shove = null, eye = null, tug = null, texts = [], last = null, light = false, paper = null;

  // ---- 자리 재기 ----
  function layout() {
    const wrap = stand.parentElement; wrap.style.paddingTop = "";
    let s = stand.getBoundingClientRect(); const hd = header.getBoundingClientRect();
    if (!s.width) return;
    const left = -3, right = s.width + 3;              // 칸 윗변 전체. 모서리를 감싸듯 살짝 튀어나온다
    texts = [];                                        // 머리말 글자 자리 (눈사람 키를 글자 밑으로 맞출 때 쓴다)
    let floor = hd.top;
    for (const el of header.querySelectorAll(".home-badge,.home-title,.home-meta,.home-ga-line,.home-desc,button")) {
      const r = document.createRange(); r.selectNodeContents(el);
      for (const b of [...r.getClientRects(), ...(el.tagName === "BUTTON" ? [el.getBoundingClientRect()] : [])])
        if (b.width && b.right > s.left + left && b.left < s.left + right) { floor = Math.max(floor, b.bottom); texts.push({ l: b.left - s.left - left, r: b.right - s.left - left, b: b.bottom - hd.top }); }
    }
    const w = Math.floor(right - left), n = Math.floor(w / COL);
    // 글자와 칸 사이가 좁으면 칸을 조금 내려 눈이 쌓일 자리를 만든다
    const extra = clamp(Math.ceil(56 - (s.top - floor - 3)), 0, 34);
    if (extra) { wrap.style.paddingTop = parseFloat(getComputedStyle(wrap).paddingTop) + extra + "px"; s = stand.getBoundingClientRect(); }
    room = Math.max(24, Math.min(58, s.top - floor - 3));
    maxR = Math.min(24, (room - 6) / 2); H = Math.max(room, Math.round(s.top - hd.top)); big = Math.min(BIG, H / 2 - 6);
    const title = header.querySelector(".home-title");    // 가만히 두면 눈이 제목까지 덮는다
    deep = clamp(title ? (s.top - title.getBoundingClientRect().top + 6) / .84 : 42, 42, 260);
    open = [...header.querySelectorAll("button")].map(b => b.getBoundingClientRect()).filter(b => b.width)   // 버튼은 덮지 않게 그 둘레만 낮게 쌓인다
      .map(b => ({ x: (b.left + b.right) / 2 - s.left - left, w: b.width / 2 + 8, h: s.top - b.bottom - 8 }));
    if (n !== snow.length) {
      const old = snow;
      snow = Array.from({ length: n }, (_, i) => old.length ? old[Math.floor(i * old.length / n)]
        : 0);
      if (!old.length) for (let i = 0; i < n; i++) snow[i] = cap(i) * Math.min(.9, START / deep);   // 처음부터 눈에 띄게 쌓여 있다 (버전 글자 바로 밑까지)
      for (const b of balls) if (!b.out) b.x = b.x * w / W;
    }
    W = w;
    const k = Math.min(3, devicePixelRatio || 1);
    cv.width = W * k; cv.height = (H + SAG) * k; main.setTransform(k, 0, 0, k, 0, 0);
    Object.assign(cv.style, { left: left + "px", bottom: -SAG + "px", width: W + "px", height: H + SAG + "px" });
    Object.assign(hit.style, { left: left + "px", bottom: "0", width: W + "px", height: room + 2 + "px" });
    const c = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
    const was = light; light = c[0] * .3 + c[1] * .59 + c[2] * .11 > 140;
    if (!paper || was !== light) paper = makePaper();
    for (const b of balls) { if (b.head) fit(b); else b.r = Math.min(b.r, big); if (!b.out) keepIn(b); }
  }

  // ---- 눈과 눈덩이 ----
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const edge = i => { const u = 1 - Math.min(1, Math.min(i + .5, snow.length - i - .5) * COL / Math.max(22, deep * .17)); return Math.pow(1 - u * u, .5); };   // 양 끝은 둥글게 말린다
  const hill = i => { const u = i / snow.length * 6.283; return .92 + .09 * Math.sin(u * 1.6 + 3.4) + .07 * Math.sin(u * 3.7 + 1); };       // 두툼하게, 완만한 언덕이 지게
  const near = i => {                                   // 눈사람 둘레는 덜 쌓여서 파묻히지 않는다
    let m = 1;
    for (const b of balls) if (b.head && !b.air) { const d = clamp((Math.abs(i * COL - b.x) - b.r * .9) / (22 + deep * .25), 0, 1); m = Math.min(m, .2 + .8 * d * d * (3 - 2 * d)); }
    return m;
  };
  const cap = i => {
    let c = Math.min(deep * hill(i), H - 10);
    for (const o of open) c = Math.min(c, Math.max(8, o.h) + Math.max(0, Math.abs(i * COL - o.x) - o.w) * 1.2);
    return c * edge(i) * near(i);
  };
  const tall = (x1, x2) => {                           // 이 구간에서 가장 높은 눈
    let m = 0;
    for (let i = Math.max(0, Math.floor(Math.min(x1, x2) / COL)); i <= Math.min(snow.length - 1, Math.max(x1, x2) / COL); i++) m = Math.max(m, snow[i]);
    return m;
  };
  const high = (b, h) => clamp(h, 0, Math.max(0, H - b.r * 2 - 4));   // 화면 위로 잘려 나가지 않는 높이까지만
  const bed = b => {                                   // 그냥 놓인 눈덩이는 눈 위에 살짝 파묻혀 앉는다
    let sum = 0, n = 0;
    for (let i = Math.max(0, Math.floor((b.x - b.r * .5) / COL)); i <= Math.min(snow.length - 1, (b.x + b.r * .5) / COL); i++) { sum += snow[i]; n++; }
    return n ? high(b, sum / n - 3) : 0;
  };
  const rest = b => H - b.r - ride(b);
  const keepIn = b => { b.x = clamp(b.x, b.r + 1, W - b.r - 1); };
  let trail = [];                                      // 손이 지나온 자리 (최근 0.1초)
  function swing() {                                   // 지금 손의 빠르기(px/초). 멈춰 있었으면 0
    const now = performance.now(), t = trail.filter(q => now - q.t < 100);
    if (t.length < 2 || now - t[t.length - 1].t > 60) return { x: 0, y: 0 };
    const a = t[0], b = t[t.length - 1], d = Math.max(.016, (b.t - a.t) / 1000);
    return { x: (b.x - a.x) / d, y: (b.y - a.y) / d };
  }
  function slip(b) {                                   // 중심이 가장자리를 넘으면 구르던 속도 그대로 튀어 나가 떨어진다
    if (b.out || (b.x >= 0 && b.x <= W)) return;
    const dir = b.x < 0 ? -1 : 1, rolling = b !== held || b.low;
    if (rolling) {
      const v = b === held || b === shove ? swing().x * .9 : 0;
      b.vx = dir * clamp(Math.max(b.vx * dir, v * dir), 70, 1100); b.vy = 0;
      if (b === held) held = last = null;              // 바닥에서 끌다가 넘기면 손에서 빠져나간다 (들고 넘기면 놓을 때까지 매달려 있다)
      if (b === shove) shove = null;
    }
    b.ride = 0; b.out = dir; b.air = true; b.low = false; b.to = null;
  }
  const jut = b => Math.sqrt(Math.max(0, b.r * b.r - Math.max(0, H - b.y) ** 2));   // 칸 모서리에 걸리지 않으려면 떨어져 있어야 하는 거리
  function corner(b) {                                 // 칸 바깥에 있는 눈덩이가 칸을 뚫고 들어오지 못하게 한다
    if (b.y <= H - b.r) return;
    const x = b.out < 0 ? Math.min(b.x, -jut(b)) : Math.max(b.x, W + jut(b));
    if (x !== b.x) { b.x = x; b.vx = b.out * Math.max(b.vx * b.out, 45); }
  }
  // 눈사람은 r(아랫덩이) · mid(가운데, 두 덩이면 0) · head(머리) 크기로 기억한다. full = 글자에 맞춰 줄이기 전 크기
  const midY = b => b.y - b.r - b.mid * .72;
  const headY = b => (b.mid ? midY(b) - b.mid : b.y - b.r) - b.head * .72;
  const mass = b => b.r * b.r + (b.mid || 0) ** 2 + b.head * b.head;
  const parts = b => [[b.x, b.y, b.r], ...(b.mid ? [[b.x + (b.lean || 0) * .5, midY(b), b.mid]] : []), ...(b.head ? [[b.x + (b.lean || 0), headY(b), b.head]] : [])];   // 덩이마다 [x, y, 반지름]
  function fit(b) {                                    // 위에 글자가 있으면 조금 작게. 큰 눈덩이가 갑자기 쪼그라들지 않게 두 덩이는 88px, 세 덩이는 112px까지는 글자를 가려도 봐준다
    const f = b.full, over = texts.filter(t => t.r > b.x - f.r * 1.6 && t.l < b.x + f.r * 1.6).map(t => H - t.b);
    const k = Math.min(1, big / f.r, Math.max(f.mid ? 112 : 88, Math.min(H, ...over) - 7) / (f.r * 2 + (f.mid + f.head) * 1.72));
    b.goal = { r: f.r * k, mid: f.mid * k, head: f.head * k };
  }
  function stack(o, b) {                               // 떨어진 눈덩이 b를 o 위에 얹는다
    const f = o.full;
    if (o.head) {                                      // 머리가 가운데 몸통이 되고 새 덩이가 머리가 된다
      const mid = Math.min(f.head, f.r * .8);
      o.full = { r: f.r, mid, head: clamp(b.r, mid * .6, mid * .78) };
      Object.assign(o, { mid: o.head, midTurn: o.headTurn, midSeed: o.headSeed });
    } else o.full = { r: o.r, mid: 0, head: Math.max(MIN_R * .9, Math.min(b.r, o.r * .94)) };
    Object.assign(o, { head: b.r, headTurn: b.turn, headSeed: b.seed, face: 0, to: null, vx: 0, lean: clamp(b.x - o.x, -o.r, o.r) });   // 얹힌 자리에서 가운데로 미끄러져 자리 잡는다
    fit(o); keepIn(o); o.y = rest(o);
  }
  function puff(x, y, n, k = 1) {
    for (let i = 0; i < n && !reduced; i++) bits.push({ x, y, vx: (Math.random() - .5) * 70 * k, vy: (-20 - Math.random() * 50) * k, r: k > 1 ? 1 + Math.random() * 1.8 : 1.2, life: .5 * k });
  }
  function shatter(x, y, r, vx = 0, share = .3) {       // 덩어리째 깨져 제자리에서 툭 떨어지고, 떨어진 자리에 눈으로 쌓인다
    const n = reduced ? 0 : Math.round(6 + r * .42), area = r * r * 3.14 * share;
    if (!n) { piles.push({ x, sig: r, top: area / (r * 2.5), t: 0 }); return; }
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r * 1.05;
      bits.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 45 + vx * .06 + (Math.random() - .5) * 30, vy: Math.sin(a) * 35 - 15, r: 1.3 + Math.random() ** 2 * r * .17, seed: Math.random() * 6, chunk: true, area: area / n, life: 9 });
    }
  }
  function smash(b, o, dir) {                          // 세게 부딪혔다
    shatter(b.x, b.y, b.r, dir * SMASH); shatter(o.x, o.y, o.r, dir * SMASH);
    if (o.mid) {                                       // 세 덩이면 위의 두 덩이가 내려앉아 작은 눈사람으로 남는다
      const y = midY(o), f = o.full;
      Object.assign(o, { r: o.mid, y, mid: 0, full: { r: f.mid, mid: 0, head: f.head }, turn: o.midTurn || 0, seed: o.midSeed, air: true, vx: 0, vy: 60, to: null }); fit(o);
    } else if (o.head) {                               // 머리는 얼굴을 잃고 내려앉는다
      const y = headY(o);
      Object.assign(o, { r: o.head, y, head: 0, goal: null, full: null, face: 0, lean: 0, turn: o.headTurn || 0, seed: o.headSeed, air: true, vx: 0, vy: 60, to: null });
    } else balls = balls.filter(q => q !== o);
    balls = balls.filter(q => q !== b);
    if (held === b) held = last = null;
    if (tug && tug.b === o) tug = null;
    if (shove === b || shove === o) shove = null;
  }
  // 새로 부딪힌 것이면 처리한다. 부서졌으면 true. 이미 맞닿아 밀고 있는 사이는 다시 부딪힌 것으로 치지 않는다
  function meet(b, o, dir) {
    const now = performance.now(), first = o.by !== b || now - o.byAt > 180, v = (b.vx - (o.vx || 0)) * dir;
    o.by = b; o.byAt = now;
    if (!first) return false;
    if (v > SMASH) { smash(b, o, dir); return true; }
    if (!o.head && v > 220) { o.vx = b.vx * 1.05; o.free = true; o.to = null; }   // 통 맞고 앞으로 굴러간다
    return false;
  }
  function take(x1, x2, least) {                        // 지나간 자리의 눈을 깎고, 깎은 양을 돌려준다
    let sum = 0;
    for (let i = Math.max(0, Math.floor(Math.min(x1, x2) / COL)); i <= Math.min(snow.length - 1, Math.floor(Math.max(x1, x2) / COL)); i++)
      { const keep = Math.max(least, snow[i] - SCOOP); if (snow[i] > keep) { sum += (snow[i] - keep) * COL; snow[i] = keep; } }
    return sum;
  }
  function eat(b, area) {                              // 묻은 눈만큼 커진다
    if (area > 0) { const a = b.r * b.r; b.r = Math.min(big, Math.sqrt(a + area * PACK * Math.max(.14, 1 - a / (maxR * maxR)))); }   // 클수록 더디게 자라지만 멈추지는 않는다
  }
  const ride = b => b.ride || 0;                       // 바닥에서 떠 있는 높이 (눈을 타고 오른 만큼)
  function plow(b, to, y) {                            // 눈덩이를 옮긴다. 2px씩 나눠 가며 닿는 눈을 파내 몸에 붙인다
    const from = b.x, sy = b.y, n = Math.max(1, Math.ceil(Math.max(Math.abs(to - from), Math.abs(y - sy)) / 2));
    let dug = 0;
    for (let s = 1; s <= n; s++) {
      const was = b.x;
      b.x = from + (to - from) * s / n;
      const dir = Math.sign(b.x - was);
      b.y = clamp(sy + (y - sy) * s / n, b.r, H - b.r - ride(b));
      if (dir) for (const o of balls) {                 // 낮게 끌면 앞의 눈덩이를 밀고, 눈사람 앞에서는 멈춘다
        const gap = Math.sqrt(Math.max(0, ((b.r + o.r) * .96) ** 2 - (b.y - o.y) ** 2));   // 크기가 다른 두 공이 맞닿는 거리
        if (o === b || o.air || (o.x - was) * dir <= 0 || (o.x - b.x) * dir > gap || b.y + b.r < o.y) continue;
        if (meet(b, o, dir)) return;
        if (!o.head) roll(o, b.x + dir * gap, [b]);
        if ((o.x - b.x) * dir < gap) b.x = dir > 0 ? Math.max(was, Math.min(b.x, o.x - gap)) : Math.min(was, Math.max(b.x, o.x + gap));
      }
      let area = 0;                                    // 저절로 구르는 공은 눈을 파내지 않고 그 위를 지나간다
      if (b === held || b.to != null) for (let i = Math.max(0, Math.ceil((b.x - b.r) / COL)); i <= Math.min(snow.length - 1, (b.x + b.r) / COL); i++) {
        const d = i * COL - b.x, left = Math.max(1, H - b.y - Math.sqrt(Math.max(0, b.r * b.r - d * d)));
        if (snow[i] > left) { area += (snow[i] - left) * COL; snow[i] = left; }
      }
      const way = b.to != null || b.low ? dir : 0;
      if (way) for (let d = 0; d < b.r + 34; d += COL) {   // 앞쪽 눈은 비스듬히 눌리고, 지나온 바닥은 깨끗이 치워진다
        const i = Math.round((b.x + way * d) / COL), j = Math.round((b.x - way * Math.min(d, b.r)) / COL), slope = ride(b) + 2 + Math.max(0, d - b.r * .5) * .5;
        if (i >= 0 && i < snow.length && snow[i] > slope) { const c = (snow[i] - slope) * .35; area += c * COL; snow[i] -= c; }
        if (j >= 0 && j < snow.length && snow[j] > ride(b) + 1.5) { area += (snow[j] - ride(b) - 1.5) * COL; snow[j] = ride(b) + 1.5; }
      }
      const go = Math.abs(b.x - was) * 45;              // 깊은 눈에서 한꺼번에 불어나지 않고, 얇은 눈에서도 꾸준히 커지게
      eat(b, go ? Math.min(go * Math.pow(area / go, .6), go * 1.2) : area); dug += area;
      b.y = Math.min(b.y, H - b.r - ride(b));
      if (area || b.y > H - b.r - ride(b) - 2) b.turn += (b.x - was) / b.r;   // 바닥이나 눈에 닿아 있을 때만 구른다
    }
    b.load = Math.min(1, dug / 90); slip(b);
  }
  function heft(b, dt) {                               // 무거울수록, 눈을 많이 밀수록 늦게 따라온다. 클수록 눈을 타고 오른다
    b.drag = (b.drag || 0) + ((b.load || 0) - (b.drag || 0)) * Math.min(1, dt * 10); b.load = 0;
    // 밀거나 끌 때는 바닥까지 파고들고 (아직 작으면 눈에 묻히지 않게 떠서), 저절로 구를 때는 눈 위로 올라탄다
    const dig = b === held || b.to != null, goal = dig ? high(b, tall(b.x - b.r - 14, b.x + b.r + 14) + 3 - b.r * 2) : bed(b);
    b.ride = ride(b) + (goal - ride(b)) * Math.min(1, dt * 10);
    return (24 - 5 * b.r / 24) * (1 - .15 * b.drag);
  }
  function spring(b, tx, ty, dt, w, damp) {            // 목표를 용수철처럼 따라가는 위치
    let x = b.x, y = b.y; const n = Math.ceil(dt / .006), h = dt / n;
    for (let k = 0; k < n; k++) {
      b.vx += (w * w * (tx - x) - 2 * damp * w * b.vx) * h; x += b.vx * h;
      b.vy += (w * w * (ty - y) - 2 * damp * w * b.vy) * h; y += b.vy * h;
    }
    return [x, y];
  }
  function moved(b, x, was, dt) {                      // 벽이나 눈사람에 막히면 속도도 죽는다
    if (Math.abs(b.x - x) > .5) { b.vx = (b.x - was) / dt; b.to = null; }
  }
  function drag(b, dt) {                               // 손에 잡힌 눈덩이
    if (b.out) {                                       // 칸 밖에서는 손에 매달려 있다가, 놓으면 떨어진다
      [b.x, b.y] = spring(b, b.tx, b.ty, dt, 16, .8); corner(b);
      if (b.y <= H - b.r && b.x > 0 && b.x < W) b.out = 0;
      return;
    }
    const w = heft(b, dt), floor = H - b.r - ride(b), up = floor - b.ty;
    if (b.low && up > 12 + b.r * .25) b.low = false;     // 살짝 들어서는 바닥에서 안 떨어진다
    else if (!b.low && up < 1 && b.y > floor - 2) b.low = true;
    const was = b.x, tx = b.tx, ty = b.low ? floor : clamp(b.ty, b.r, floor);
    const [x, y] = spring(b, tx, ty, dt, b.low ? w : w * .85, b.low ? 1 : .8);
    plow(b, x, y); moved(b, x, was, dt);
    if (b.y >= H - b.r - ride(b) - .01) b.vy = Math.min(0, b.vy);
  }
  function coast(b, dt) {                              // 밀리거나, 놓은 뒤 남은 힘으로 구르다 멈춘다
    if (b.to == null && (b.x < b.r * .4 || b.x > W - b.r * .4)) b.vx += (b.x < W / 2 ? -1 : 1) * 260 * dt;   // 끝에 걸치면 기우뚱 굴러떨어진다
    else if (b.to == null && Math.abs(b.vx) < 4) { b.vx = 0; b.free = false; b.ride = ride(b) + (bed(b) - ride(b)) * Math.min(1, dt * 4); return; }
    if (b.more > 1) { const m = b.more * Math.min(1, dt * 12); eat(b, m); b.more -= m; }
    const w = heft(b, dt), was = b.x; let x;
    if (b.to != null) { b.vy = 0; [x] = spring(b, b.to, b.y, dt, w, 1); if (Math.abs(b.to - x) < .5) b.to = null; }
    else { const d = Math.sign(b.vx) * b.r; if (tall(b.x + d * .4, b.x + d) > ride(b) + b.r * 1.3) b.free = false;   // 높은 눈벽은 못 오르고 박혀서 멈춘다
      b.vx *= Math.exp(-(b.free ? 1.5 : 24) * dt); if (b.free) b.vx -= Math.sign(b.vx) * Math.min(Math.abs(b.vx), 14 * dt); x = b.x + b.vx * dt; }   // 손에서 벗어난 공은 구르던 힘으로 미끄러지며 천천히 선다
    plow(b, x, rest(b)); moved(b, x, was, dt); b.vy = 0;
  }
  function roll(b, to, seen = []) {                    // 굴리기: 밑의 눈이 붙어 커지고, 앞의 눈덩이도 같이 민다
    const from = b.x, dir = Math.sign(to - from);
    if (!dir) return;
    if (b.head) return;                                 // 눈사람은 밀리지 않는다 (집으려고 다가갈 때 도망가지 않게)
    b.x = to; seen.push(b);
    for (const o of balls) {
      const gap = (b.r + o.r) * .96;
      if (seen.includes(o) || o === held || o.air || (o.x - from) * dir < 0 || (o.x - b.x) * dir > gap) continue;
      roll(o, b.x + dir * gap, seen);
      b.x = dir > 0 ? Math.min(b.x, o.x - gap) : Math.max(b.x, o.x + gap);
    }
    b.turn += (b.x - from) / b.r;
    if (ride(b) < 2) eat(b, take(from, b.x, 1)); slip(b);   // 눈 위에 올라탄 공은 밑을 파내지 않는다
  }
  function letGo() {                                    // 손이 벗어나면 구르던 힘 그대로 놓아준다
    if (pushing() && shove.to != null) { shove.to = null; shove.free = true; }
    if (shove) { mine = shove; mineAt = performance.now(); }
    shove = null;
  }
  const pushing = () => shove && balls.includes(shove) && !shove.air && !shove.head;
  const aim = (b, x) => clamp(x, -b.r * 2, W + b.r * 2);
  let stroke = null, mine = null, mineAt = 0;           // 새로 뭉치려고 미는 중인 손길, 방금 놓친 눈덩이와 그 시각
  function push(x0, x1) {
    const dir = Math.sign(x1 - x0);
    if (!dir || performance.now() < calm) return;
    if (pushing()) {                                    // 눈덩이가 늦게 따라오므로 손이 앞질러도 새로 뭉치지 않고 그 눈덩이를 계속 민다
      const b = shove, ahead = (x1 - b.x) * b.way;
      if (dir === b.way && (b.to != null || ahead < b.r * 3 + 12)) { b.to = aim(b, x1 + dir * b.r); return; }
      if (dir !== b.way && ahead > -b.r * 1.3) {         // 손이 살짝 되돌아온 것. 멈춘 눈덩이의 앞쪽에서 되돌아오면 반대로 민다
        if (b.to == null && ahead > b.r * .5) { b.way = dir; b.to = aim(b, x1 + dir * b.r); }
        return;
      }
      shove = null;
    }
    const b = balls.filter(o => o !== held && !o.air && !o.head && (o.x - x0) * dir > -o.r * .3 && (o.x - x1) * dir < o.r * .9)
      .sort((p, q) => (p.x - q.x) * dir)[0];
    if (b) { shove = b; b.way = dir; b.free = false; b.to = aim(b, x1 + dir * b.r); carry = 0; stroke = null; return; }
    // 손이 잠깐 벗어났다 돌아온 것이면 새로 뭉치지 않고 굴리던 눈덩이를 이어서 민다
    if (mine && balls.includes(mine) && !mine.air && !mine.head && mine !== held && performance.now() - mineAt < 900 && dir === mine.way && Math.abs(x1 - mine.x) < mine.r * 3 + 90) {
      shove = mine; mine = null; shove.free = false; shove.to = aim(shove, x1 + dir * shove.r); carry = 0; stroke = null; return;
    }
    // 손이 조금 떨리거나 되돌아온 것은 무시하고, 한 방향으로 충분히 밀었을 때만 뭉친다
    if (!stroke) stroke = { dir, from: x0, far: x0 };
    if ((x1 - stroke.far) * stroke.dir > 0) stroke.far = x1;
    else if ((stroke.far - x1) * stroke.dir > 12) { stroke = { dir, from: stroke.far, far: x1 }; carry = 0; }
    carry += take(x0, x1, 1.5);
    if (dir !== stroke.dir || (stroke.far - stroke.from) * dir < STROKE || tall(x1, x1 + dir * 10) < 5) return;   // 방금 치워 얇은 자리에서도 뭉치지 않는다
    // 바로 앞에 눈덩이가 있으면 틈새에 새로 뭉치지 않고 그 눈덩이에 닿을 때까지 기다린다
    if (carry > 150 && !balls.some(o => o !== held && !o.air && (o.x - x1) * dir > -o.r && (o.x - x1) * dir < o.r + 26)) {
      if (balls.filter(b => !b.out).length >= MAX_BALLS) {                 // 너무 많으면 가장 오래된 것부터 (눈사람은 나중에) 눈더미로 돌아간다
        const o = balls.find(b => !b.head && !b.out && b !== held) || balls.find(b => !b.out && b !== held);
        crumble(o.x, mass(o)); balls.splice(balls.indexOf(o), 1);
      }
      const r = 3, n = { x: x1 + dir * r * .5, r, y: 0, ride: Math.max(0, tall(x1, x1 + dir * 20) + 2 - r * 2), vx: 0, vy: 0, turn: 0, mid: 0, head: 0, face: 0, air: false, seed: Math.random() * 6 };
      keepIn(n); n.y = rest(n); n.more = carry; balls.push(n); carry = 0; stroke = null; shove = n;   // 모은 눈은 곧바로 붙으며 불룩 커진다
      n.way = dir; n.to = aim(n, x1 + dir * r);
    }
  }
  function crumble(x, rr) {                            // 부서져 눈더미가 된다 (rr = 반지름 제곱의 합)
    const sig = 7 + Math.sqrt(rr) * .5;
    piles.push({ x, sig, top: rr * 3.14 / (sig * 2.5), t: 0 }); shatter(x, H - Math.sqrt(rr) * .8, Math.sqrt(rr) * .8, 0, 0);
  }
  function burst(b) {                                  // 너무 커졌다: 납작하게 주저앉아 넓은 눈더미가 되고, 양옆으로 조각이 튄다
    const sig = b.r * 1.2, top = b.r * b.r * 3.14 / (sig * 2.5);
    piles.push({ x: b.x, sig, top, t: 0 });
    if (!reduced) {
      sags.push({ x: b.x, base: ride(b), r: b.r, top, turn: b.turn, seed: b.seed, t: 0 });
      for (const d of [-1, 1]) for (let i = 0; i < 12; i++) bits.push({ x: b.x + d * (b.r + 6 + Math.random() * 12), y: b.y + (Math.random() - .5) * 18, vx: d * (50 + Math.random() * 130), vy: -60 - Math.random() * 110, r: 1 + Math.random() ** 2 * 2.4, seed: Math.random() * 6, chunk: true, area: 4, life: 9 });
    }
    balls = balls.filter(o => o !== b);
    if (held === b) held = null;
    if (shove === b) shove = null;
    if (mine === b) mine = null;
    last = stroke = null; carry = 0; calm = performance.now() + 500;   // 부서지자마자 손이 스쳐 새로 뭉치지 않게 잠깐 쉰다
  }
  function splat(b) {                                  // 높은 데서 떨어졌다: 닿자마자 폭삭 무너져 낮은 눈더미가 되고, 조각은 그 위로 흩어졌다 내려앉는다
    const top = b.r * .75;
    b.y = rest(b); piles.push({ x: b.x, sig: b.r * .9, top, t: 0, time: .07 });
    if (!reduced) {
      sags.push({ x: b.x, base: ride(b), r: b.r, top, turn: b.turn, seed: b.seed, t: 0, time: .1 });
      for (let i = 0; i < 14; i++) { const a = Math.random() * 6.283, d = b.r * (.4 + Math.random() * .5); bits.push({ x: b.x + Math.cos(a) * d, y: b.y - b.r * .3 + Math.sin(a) * d * .7, vx: Math.cos(a) * 40, vy: -70 - Math.random() * 60, r: 1 + Math.random() ** 2 * 2, seed: Math.random() * 6, chunk: true, area: 3, life: 9 }); }
    }
    balls = balls.filter(o => o !== b);
    if (mine === b) mine = null;
  }
  function land(b) {
    const y = rest(b), hard = b.from != null && !b.head && y - b.from > Math.max(14, Math.min(DROP, (y - b.r) * .6)) && b.vy > Math.abs(b.vx);   // 눈이 깊어 높이 못 들 때는 기준도 낮아진다. 옆으로 세게 던진 것은 부서지지 않고 굴러간다
    b.from = null;
    if (hard) { splat(b); return; }
    if (b.vy > 200) puff(b.x, H - 3, 6);   // 높은 데서 떨어질 때만
    b.vx *= b.vy > 90 ? .6 : 1; b.air = false; b.free = Math.abs(b.vx) > 20; b.vy = 0; b.y = rest(b);
    for (let k = 0; k < 8; k++) for (const o of balls) {   // 겹친 자리에 떨어지면 옆으로 비켜선다
      const gap = b.r + o.r;
      if (o === b || o.air || Math.abs(o.x - b.x) >= gap) continue;
      const dir = o.x > b.x || (o.x === b.x && o.x < W / 2) ? 1 : -1;
      const x = o.x - dir * gap;
      b.x = x < b.r + 1 || x > W - b.r - 1 ? o.x + dir * gap : x;
      keepIn(b);
    }
  }
  function tumble(b, dt) {                             // 칸 밖: 화면 아래로 사라진다
    b.vy += 1750 * dt; b.y += b.vy * dt; b.x += b.vx * dt; corner(b);
    b.turn += (b.vx / b.r) * dt;
    const bottom = innerHeight - cv.getBoundingClientRect().top;
    if (b.y - b.r > bottom) balls.splice(balls.indexOf(b), 1);
  }
  function fall(b, dt) {
    if (b.out) { tumble(b, dt); return; }
    const hitBall = Math.abs(b.vx) > SMASH && balls.find(o => o !== b && !o.air && (o.x - b.x) * b.vx > 0 && parts(o).some(([x, y, q]) => Math.hypot(x - b.x, y - b.y) < (b.r + q) * .96));
    if (hitBall) { smash(b, hitBall, Math.sign(b.vx)); return; }                 // 던진 공에 맞아도 부서진다
    b.vy += 1600 * dt; b.y += b.vy * dt; if (b.from != null) b.from = Math.min(b.from, b.y);   // 가장 높았던 자리
    b.vx *= Math.exp(-(Math.abs(b.vx) > 350 ? 1.2 : 5) * dt); b.x += b.vx * dt; slip(b); if (b.out) return;   // 세게 던지면 멀리 날아간다
    b.ride = bed(b);
    if (!b.head) for (const o of [...balls]) {           // 눈사람 위로 떨어졌다
      if (!o.head || o.air || o === b) continue;
      const hx = o.x + (o.lean || 0), y = headY(o);
      if (Math.abs(b.x - hx) < (o.head + b.r) * .6 && b.y < y) {
        if (b.y < y - o.head - b.r * .7) continue;
        if (o.mid) {                                     // 네 번째는 못 버티고 모두 부서진다
          parts(o).forEach(([x, y, q]) => shatter(x, y, q, 0, .5)); shatter(b.x, b.y, b.r, 0, .5);
          balls = balls.filter(q => q !== o && q !== b); if (tug && tug.b === o) tug = null;
        } else { stack(o, b); balls.splice(balls.indexOf(b), 1); }
        return;
      }
      for (const [x, y, q] of parts(o)) {                // 옆으로 빗나가면 몸을 타고 바깥으로 미끄러진다
        const gap = Math.sqrt(Math.max(0, ((b.r + q) * .96) ** 2 - (b.y - y) ** 2));
        if (Math.abs(b.x - x) < gap) b.x = x + (b.x < x ? -gap : gap);
      }
      slip(b); if (b.out) return;
    }
    const under = b.head ? null : balls.find(o => o !== b && !o.air && !o.head && Math.abs(o.x - b.x) < o.r * .95 && b.y < o.y);
    if (under && b.y >= under.y - under.r - b.r * .7) {
      if (b.r > under.r * 1.08) {                          // 큰 것을 작은 것 위에 놓으면 무게를 못 이기고 부서진다
        crumble(under.x, b.r * b.r + under.r * under.r);
        balls = balls.filter(o => o !== b && o !== under);
        return;
      }
      stack(under, b); balls.splice(balls.indexOf(b), 1);   // 비슷하거나 작으면 눈사람 완성
    } else if (b.y >= rest(b)) land(b);
  }

  // ---- 마우스·손가락 ----
  const at = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  // 손가락은 마우스보다 넉넉하게(12px) 잡히고, 여러 개가 걸리면 가장 가까운 것을 집는다
  const grabbed = (p, touch) => {
    const more = touch ? 12 : 4, far = b => Math.min(...parts(b).map(([x, y, q]) => Math.hypot(p.x - x, p.y - y) - q));
    return balls.filter(b => far(b) < more).sort((a, b) => far(a) - far(b))[0];
  };
  const home = stand.closest(".screen"), covered = e => !!home && !home.contains(e.target);   // 업데이트 소식 같은 창이 홈 화면을 덮고 있으면 눈을 건드리지 않는다
  const blocked = e => e.target !== hit && (!raf || covered(e) || !(e.target instanceof Element) || !!e.target.closest("button,a,input,textarea,select,[role=button]"));
  document.addEventListener("pointerdown", e => {       // 두꺼운 눈 위의 눈덩이는 hit보다 높이 있어서 화면 전체에서 받는다 (버튼은 그대로 눌린다)
    if (e.button || blocked(e)) return;
    const p = at(e), b = grabbed(p, e.pointerType === "touch");
    last = p;
    if (!b) return;
    if (b.head) { tug = { b, x: p.x, y: p.y, id: e.pointerId }; return; }
    held = b; b.air = true; b.out = 0; b.vx = b.vy = 0; b.to = null; b.free = false; b.from = null; b.low = true; b.dx = b.x - p.x; b.dy = b.y - p.y; b.tx = b.x; b.ty = b.y; b.id = e.pointerId; shove = null;
  });
  document.addEventListener("mousedown", e => { if (held || tug) e.preventDefault(); });   // 끄는 동안 글자가 선택되지 않게
  function pull(p) {                                    // 눈사람을 당기면 머리가 기우뚱하다가, 더 당기면 무너진다
    const b = tug.b, dx = p.x - tug.x, far = Math.hypot(dx, p.y - tug.y);
    b.lean = clamp(dx * .6, -b.head * .5, b.head * .5);
    if (far < 9) return;
    crumble(b.x, mass(b)); balls = balls.filter(o => o !== b);
    tug = last = null;
  }
  // 눈덩이를 집었을 때만 화면 스크롤을 막는다
  hit.addEventListener("touchstart", e => { if (held || grabbed(at(e.touches[0]), true)) e.preventDefault(); }, { passive: false });
  document.addEventListener("pointermove", e => {
    if (!raf) return;
    const p = at(e);
    eye = p;
    trail.push({ t: performance.now(), x: p.x, y: p.y }); if (trail.length > 12) trail.shift();
    if (held) {
      if (e.pointerId !== held.id) return;
      held.tx = p.x + held.dx; held.ty = p.y + held.dy;      // 실제 이동은 drag가 한다
      return;
    }
    if (tug) { if (e.pointerId === tug.id) pull(p); return; }
    const i = clamp(Math.floor(p.x / COL), 0, snow.length - 1);
    // 시작은 눈에 닿아야 하지만, 굴리기(뭉치기) 시작하면 손이 꽤 위나 아래로 벗어나도 놓치지 않는다
    const loose = pushing() ? shove.r * 2 + ride(shove) + 34 : carry > 0 ? 34 : 0;
    const near = !covered(e) && p.x > -10 && p.x < W + 10 && p.y < H + (pushing() || carry > 0 ? BELOW : 12) && p.y > H - Math.max(snow[i] + 5, loose, ...balls.filter(b => Math.abs(b.x - p.x) < b.r + 6).map(b => b.r * 1.4 + ride(b)));
    if (near && last) push(last.x, p.x);
    if (!near) { carry = 0; stroke = null; letGo(); }
    last = near ? p : null;
    document.body.style.cursor = near || grabbed(p) ? "grab" : "";
  }, { passive: true });
  const drop = e => {
    if (tug && e.pointerId === tug.id) tug = null;
    if (held && e.pointerId === held.id) { 
      const v = swing(), fast = !held.low && Math.hypot(v.x, v.y) > 350;   // 휙 던지면 손의 빠르기를 이어받고, 살며시 놓으면 그 자리에 떨어진다
      held.vx = fast ? clamp(v.x * .9, -1100, 1100) : clamp(held.vx, -320, 320);
      held.vy = fast ? clamp(v.y * .9, -600, 600) : Math.max(held.vy, -60);
      held.free = held.low; held.from = held.low ? null : held.y; held = null; last = at(e); carry = 0; stroke = null; }

    if (e.pointerType !== "mouse") last = null;
  };
  document.addEventListener("pointerup", drop);
  document.addEventListener("pointercancel", drop);

  // ---- 그리기 ----
  // 종이 결 같은 눈: 흰색 두 가지가 알갱이로 섞이고, 군데군데 회색이 뭉친다
  function makePaper() {
    const w = 320, h = 128, t = document.createElement("canvas"); t.width = w; t.height = h;
    const g = t.getContext("2d"), d = g.createImageData(w, h), T = 6.283;
    const a = light ? [255, 255, 255] : [233, 233, 231], b = light ? [232, 239, 247] : [221, 221, 223];
    const noise = Float32Array.from({ length: w * h }, Math.random);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const at = (i, j) => noise[((y + j) % h) * w + (x + i) % w];
      const grain = (at(0, 0) * 2 + at(1, 0) + at(0, 1)) / 4;
      const patch = .42 + .26 * Math.sin(x / w * T * 2 + 1.5 * Math.sin(y / h * T)) + .16 * Math.sin(x / w * T * 5 + y / h * T);
      const m = clamp((patch - grain) * 5 + .3, 0, 1), o = (y * w + x) * 4;
      for (let k = 0; k < 3; k++) d.data[o + k] = a[k] + (b[k] - a[k]) * m;
      d.data[o + 3] = 255;
    }
    g.putImageData(d, 0, 0);
    return ctx.createPattern(t, "repeat");
  }
  const rim = () => light ? "#8ba6c4" : "rgba(120,122,128,.3)";
  const lump = (i, r, seed) => {
    const a = i / 28 * 6.2832, q = r * (.95 + .03 * Math.sin(a * 2 + seed * 3) + .035 * Math.sin(a * 3 + seed) + .018 * Math.sin(a * 5 + seed * 2));
    return [Math.cos(a) * q, Math.sin(a) * q];
  };
  function circle(x, y, r, turn = 0, seed = 0) {        // 손으로 뭉친 것처럼 살짝 울퉁불퉁한 덩이
    ctx.save(); ctx.translate(x, y); ctx.rotate(turn); ctx.beginPath();
    for (let i = 0; i <= 28; i++) ctx.lineTo(...lump(i, r, seed));
    ctx.closePath(); ctx.fillStyle = paper; ctx.fill();
    ctx.save(); ctx.clip();
    for (const [a, d, q] of [[.4, .75, .6], [2.9, .8, .45]]) {   // 같이 도는 흐릿한 그늘
      const x = Math.cos(a + seed) * d * r, y = Math.sin(a + seed) * d * r, c = light ? "90,125,165" : "110,118,132", g = ctx.createRadialGradient(x, y, 0, x, y, q * r);
      g.addColorStop(0, `rgba(${c},.24)`); g.addColorStop(1, `rgba(${c},0)`); dot(x, y, q * r, g);
    }
    ctx.restore();
    ctx.beginPath();
    for (let i = 0; i <= 28; i++) ctx.lineTo(...lump(i, r, seed));
    ctx.closePath(); ctx.rotate(-turn);
    const g = ctx.createRadialGradient(-r * .3, -r * .35, r * .5, 0, 0, r * 1.05);   // 오른쪽 아래 그늘
    g.addColorStop(0, "rgba(110,118,132,0)"); g.addColorStop(1, light ? "rgba(90,125,165,.3)" : "rgba(110,118,132,.38)");
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = rim(); ctx.lineWidth = .8; ctx.stroke(); ctx.restore();
  }
  function line(c, w, ...pts) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = "round"; ctx.beginPath();
    pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  }
  function dot(x, y, r, c) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); }
  function flake(p) {                                   // 파편 한 조각 (각지고 울퉁불퉁하게). 파편이 아니면 false
    if (!p.chunk) return false;
    ctx.beginPath();
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + p.seed, q = p.r * (.92 + .16 * Math.sin(i * 2.4 + p.seed * 5)); ctx.lineTo(p.x + Math.cos(a) * q * 1.15, p.y + Math.sin(a) * q); }
    ctx.closePath(); ctx.fillStyle = light ? "#fff" : "#e8e8e6"; ctx.fill();
    if (light) { ctx.strokeStyle = rim(); ctx.lineWidth = .7; ctx.stroke(); }
    return true;
  }
  function scarf(x, y, r, a) {                          // 세 덩이 눈사람의 목도리: 목을 두르고 한쪽 끝이 늘어진다
    if (!a) return;
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.lineJoin = "round";
    ctx.fillStyle = "#c95a3f"; ctx.beginPath(); ctx.moveTo(r * .12, r * .85); ctx.lineTo(r * .66, r * .8); ctx.lineTo(r * .8, r * 1.95); ctx.lineTo(r * .3, r * 2.02); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#dc6b4d"; ctx.beginPath(); ctx.moveTo(-r * .86, r * .5); ctx.quadraticCurveTo(0, r * .98, r * .86, r * .48);
    ctx.lineTo(r * .9, r * .9); ctx.quadraticCurveTo(0, r * 1.42, -r * .88, r * .94); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function drawBall(b) {
    if (b.head) {                                       // 팔 → 몸통 → 머리 → 얼굴 순서로 나타난다
      const f = reduced ? 1 : b.face, arm = clamp((f - .6) / .4, 0, 1), r = b.head, hx = b.x + (b.lean || 0), y = headY(b) + Math.abs(b.lean || 0) * .3;
      const three = b.mid > 0, R = three ? b.mid : b.r, ax = three ? b.x + (b.lean || 0) * .5 : b.x, ay = three ? midY(b) : b.y, twig = light ? "#5b5a52" : "#45443c", at = (d, u, v) => [ax + d * R * (.86 + (u - .86) * arm), ay - R * (.23 + (v - .23) * arm)];
      if (arm) for (const d of [-1, 1]) {               // 끝이 갈라진 나뭇가지 팔
        line(twig, Math.max(1.5, R * .1), at(d, .86, .23), at(d, 1.22, .46), at(d, 1.4, .59));
        line(twig, Math.max(1.5, R * .1), at(d, 1.22, .46), at(d, 1.24, .68));
      }
      circle(b.x, b.y, b.r, b.turn, b.seed); if (three) circle(ax, ay, R, b.midTurn, b.midSeed);
      circle(hx, y, r, b.headTurn, b.headSeed); if (three) scarf(hx, y, r, clamp(f / .3, 0, 1));
      const g = b.gaze || 0, u = b.nod || 0, fx = hx + g * r * .2, fy = y + u * r * (u < 0 ? .42 : .2), pop = clamp((f - .15) / .3, 0, 1);   // 얼굴은 마우스가 있는 쪽을 본다
      if (pop) {
        for (const d of [-1, 1]) dot(fx + d * r * .32, fy - r * .19, Math.max(.9, r * .1) * pop, twig);
        const nx = g * r * .55 * pop, ny = u * r * (.21 + (u < 0 ? .2 * Math.max(0, 1 - Math.abs(g) * 2.5) : 0)) * pop, w = r * .11 * pop, a = Math.atan2(ny, nx), len = Math.hypot(nx, ny);   // 당근 코: 보는 쪽으로 뻗는다 (눈에 닿지 않게 위아래로는 덜 기운다)
        ctx.save(); ctx.translate(fx, fy + r * .2); ctx.rotate(a); ctx.beginPath();
        ctx.arc(0, 0, w, 1.57, 4.71); ctx.lineTo(len, -w * .5); ctx.arc(len, 0, w * .5, -1.57, 1.57); ctx.closePath();
        ctx.fillStyle = "#e07b53"; ctx.fill(); if (len < w) dot(0, 0, w, "#e07b53"); ctx.restore();
      }
      return;
    }
    circle(b.x, b.y, b.r, b.turn, b.seed);
  }
  function draw() {
    ctx.clearRect(0, 0, W, H + SAG);
    for (const f of flakes) dot(f.x, f.y, f.r, light ? "#9fb9d6" : "#e8eef5");
    const y = i => H - snow[clamp(i, 0, snow.length - 1)], n = snow.length;
    const low = i => {                                  // 아랫면: 두꺼울수록 칸 위로 물결치며 흘러내린다
      const k = Math.min(1, snow[clamp(i, 0, n - 1)] / 16), u = i / n * 6.283;
      return H + 1 + k * (SAG - 3) * (.5 + .3 * Math.sin(u * 2.3 + 2.2) + .2 * Math.sin(u * 4.1));
    };
    ctx.beginPath(); ctx.moveTo(1, low(0));
    for (let i = 0; i < n; i++) ctx.lineTo(i * COL + 1, i < 6 || i > n - 7 ? y(i) : (y(i - 2) + y(i - 1) + y(i) + y(i + 1) + y(i + 2)) / 5);
    for (let i = n - 1; i >= 0; i -= 3) ctx.lineTo(i * COL + 1, low(i));
    ctx.closePath(); ctx.fillStyle = paper; ctx.fill();
    if (light) { ctx.strokeStyle = rim(); ctx.lineWidth = 1; ctx.stroke(); }
    const over = b => !!b.out || b.x < b.r * 1.7 || b.x > W - b.r * 1.7, far = [...balls, ...bits.filter(p => p.out)].some(o => o.out || (o.seed != null && over(o)));
    const paint = away => {
      for (const b of balls) if (b !== held && over(b) === away) drawBall(b);
      if (held && over(held) === away) drawBall(held);
      for (const p of bits) if (!!p.out === away && !flake(p)) dot(p.x, p.y, p.r, light ? "#9fb9d6" : "#ffffff");
    };
    for (const q of sags) {                             // 주저앉는 눈덩이: 아래는 묻히고 옆으로 퍼지며 눈더미에 섞인다
      const e = q.t * (2 - q.t), base = H - q.base, h = q.r + (q.top - q.r) * e;
      ctx.save(); ctx.beginPath(); ctx.rect(-60, 0, W + 120, base); ctx.clip(); ctx.globalAlpha = clamp((.85 - q.t) / .5, 0, 1);
      ctx.translate(q.x, base - q.r * (1 - e)); ctx.scale(1 + .6 * e, h / q.r); circle(0, 0, q.r, q.turn, q.seed); ctx.restore();
    }
    paint(false);
    if (!far) { sky.style.display = "none"; return; }
    const k = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * k), h = Math.round(innerHeight * k), at = cv.getBoundingClientRect();
    if (sky.width !== w || sky.height !== h) { sky.width = w; sky.height = h; }
    sky.style.display = "block"; ctx = sky.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, w, h); ctx.setTransform(k, 0, 0, k, at.left * k, at.top * k);
    paint(true);
    ctx.setTransform(k, 0, 0, k, 0, 0); ctx.globalCompositeOperation = "destination-out";   // 맨 아래에서 흐려지며 사라진다
    const fade = ctx.createLinearGradient(0, innerHeight - 56, 0, innerHeight); fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(1, "#000");
    ctx.fillStyle = fade; ctx.fillRect(0, innerHeight - 56, innerWidth, 56); ctx.globalCompositeOperation = "source-over"; ctx = main;
  }

  function step(dt) {
    if (!reduced && flakes.length < W / 13 && Math.random() < dt * W / 30)
      flakes.push({ x: Math.random() * W, y: -2, r: .7 + Math.random() * .9, v: 14 + Math.random() * 16, p: Math.random() * 6 });
    flakes = flakes.filter(f => {
      f.y += f.v * dt; f.p += dt; f.x += Math.sin(f.p) * 6 * dt;
      const i = Math.floor(f.x / COL);
      if (i < 0 || i >= snow.length) return false;
      if (f.y < H - snow[i]) return true;
      return false;
    });
    const n = snow.length;
    for (let i = 0; i < n; i++) {                       // 내리는 눈이 고르게 쌓인다. 얕을수록 빨리, 다 차면 멈춘다
      const c = cap(i);
      if (snow[i] < c) snow[i] = Math.min(c, snow[i] + deep * 1.4 / FILL * dt * (.4 + .6 * (1 - snow[i] / c)));
    }
    for (const p of piles) {                            // 부서진 눈더미가 순식간에 솟는다
      const d = Math.min(dt / (p.time || .18), 1 - p.t); p.t += d;
      for (let i = 0; i < n; i++) snow[i] += p.top * d * Math.exp(-(((i * COL - p.x) / p.sig) ** 2) / 2);
    }
    piles = piles.filter(p => p.t < .999);
    for (const q of sags) q.t += dt / (q.time || .24);
    sags = sags.filter(q => q.t < 1);
    for (let i = 0; i < n - 1; i++) {                   // 너무 가파른 벽만 무너져 내린다
      const d = snow[i] - snow[i + 1], over = Math.abs(d) - 3.4;
      if (over > 0) { const m = Math.sign(d) * over * Math.min(.4, dt * 8); snow[i] -= m; snow[i + 1] += m; }
    }
    for (const b of balls) if (b.head && !b.air)        // 눈사람 밑의 눈은 눌린다
      for (let i = Math.max(0, Math.floor((b.x - b.r * .8) / COL)); i < Math.min(n, (b.x + b.r * .8) / COL); i++)
        if (snow[i] > 7) snow[i] -= (snow[i] - 7) * Math.min(1, dt * 8);
    if (balls.some(b => b.head)) for (let i = 0; i < n; i++) { const m = near(i); if (m < 1 && snow[i] > cap(i)) snow[i] -= (snow[i] - cap(i)) * Math.min(1, dt * 3); }
    for (let i = 0; i < n; i++) snow[i] = Math.min(snow[i], Math.max(room * .9, Math.min(deep * 1.1, H - 10)) * edge(i));
    if (held) drag(held, dt);
    for (const b of [...balls]) {
      if (!balls.includes(b)) continue;                 // 앞 차례에서 부서졌다
      if (b !== held && !b.air && !b.head) coast(b, dt);
      if (b !== held && b.air) fall(b, dt); else if (b !== held) b.y = rest(b);
      if (!b.head && (b === held ? b.low : !b.air) && !b.out && b.r >= big - .05) { burst(b); continue; }
      if (b.head) {
        b.ride = ride(b) + (bed(b) - ride(b)) * Math.min(1, dt * 6);
        b.face = Math.min(1, b.face + dt * 2.4);
        if (!tug || tug.b !== b) b.lean = (b.lean || 0) * Math.exp(-14 * dt);
        const dx = eye ? eye.x - b.x : 60, dy = eye ? eye.y - headY(b) : 0, dist = Math.hypot(dx, dy) || 1, far = dist / (1 - Math.exp(-dist / 12)), turn = Math.min(1, dt * 7);   // 얼굴이 위아래까지 마우스를 따라간다. 20px만 떨어져도 거의 다 돌아본다
        b.gaze = (b.gaze || 0) + (dx / far - (b.gaze || 0)) * turn; b.nod = (b.nod || 0) + (dy / far - (b.nod || 0)) * turn;
        if (b.goal) { const k = Math.min(1, dt * 9); b.r += (b.goal.r - b.r) * k; b.mid += (b.goal.mid - b.mid) * k; b.head += (b.goal.head - b.head) * k; }   // 꾹 눌리며 자리 잡는다
      }
    }
    for (const p of bits) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.chunk ? 900 : 220) * dt; p.life -= dt;
      if (!p.chunk) continue;
      if (p.x < 0 || p.x > W) { p.out = true; if (p.y > innerHeight - cv.getBoundingClientRect().top) p.life = 0; continue; }
      const i = clamp(Math.floor(p.x / COL), 0, n - 1);
      if (!p.out && p.y > H - snow[i] - p.r * .5) {      // 떨어진 자리에 쌓인다
        p.life = 0;
        for (let j = -18; j <= 18; j++) if (i + j >= 0 && i + j < n) snow[i + j] += p.area / COL * Math.exp(-j * j / 72) / 15.04;
      }
    }
    bits = bits.filter(p => p.life > 0 && (p.out || p.chunk || p.y < H));
  }

  // 홈 화면에서 보일 때만 움직인다 (배터리 절약)
  let raf = 0, prev = 0;
  function loop(ts) {
    const dt = Math.min(.05, (ts - prev) / 1000 || 0);
    raf = requestAnimationFrame(loop);
    if (dt < .03 && !held && !last && !bits.length && !sags.length && !balls.some(b => b.air || b.vx || b.to != null)) return;   // 만지지 않을 때는 초당 약 30장
    prev = ts; step(dt); draw();
  }
  layout();
  new ResizeObserver(layout).observe(stand.parentElement);
  new ResizeObserver(layout).observe(header);
  new MutationObserver(layout).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-mode"] });
  new IntersectionObserver(es => {
    cancelAnimationFrame(raf); raf = 0; held = shove = tug = last = null;
    balls = balls.filter(b => !b.out); bits = []; sags = []; sky.style.display = "none";
    if (es[es.length - 1].isIntersecting) { layout(); prev = performance.now(); raf = requestAnimationFrame(loop); }
  }).observe(hit);
})();
