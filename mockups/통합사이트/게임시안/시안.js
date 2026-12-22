// 게임 시안 공통 도구
const $ = (i) => document.getElementById(i);
const INK = '#191919';
const say = (t) => { $('msg').textContent = t; };
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const brush = (c) => (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
// 시작, 결과 안내 화면
function cover(title, text, btn, fn) {
  $('c-title').textContent = title;
  $('c-text').textContent = text;
  $('start').textContent = btn;
  $('cover').hidden = false;
  $('start').onclick = () => { $('cover').hidden = true; fn(); };
}
// 매 화면마다 fn(지난 초)를 부른다. fn이 false를 돌려주면 멈춘다.
function run(fn) {
  let last = performance.now();
  const f = (t) => { const dt = Math.min(0.1, Math.max(0, (t - last) / 1000)); last = t; if (fn(dt) !== false) requestAnimationFrame(f); };
  requestAnimationFrame(f);
}
