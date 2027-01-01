// 핵심 법령에 넣어 둔 원문이 법제처 현행과 같은 판인지 확인: node tests/law-check.js
const fs = require("fs");
const path = require("path");

const app = fs.readFileSync(path.join(__dirname, "..", "app.js"), "utf8");
const block = /const KEY_LAW_SRC = (\{[\s\S]*?\n\});/.exec(app);
if (!block) throw new Error("app.js에서 KEY_LAW_SRC를 찾지 못했습니다.");
const sources = new Function("return " + block[1])();

(async () => {
  let changed = 0;
  for (const s of Object.values(sources)) {
    const url = "https://www.law.go.kr/법령/" + s.name.replace(/ /g, "");
    const html = await (await fetch(encodeURI(url))).text();
    const seq = (/id="lsiSeq" value="(\d+)"/.exec(html) || [])[1];
    const day = (/name="efYd" value="(\d{8})"/.exec(html) || [])[1];
    if (!seq || !day) throw new Error(s.name + ": 법제처 응답에서 시행일을 읽지 못했습니다.");
    const eff = `${day.slice(0, 4)}. ${+day.slice(4, 6)}. ${+day.slice(6)}.`;
    const same = seq === s.seq && (eff === s.eff || eff === s.next); // next: 같은 판에서 나중에 시행되는 날
    if (!same) changed++;
    console.log(`${same ? "같음" : "바뀜"}  ${s.name}  앱 ${s.eff} / 법제처 ${eff}`);
  }
  if (changed) process.exitCode = 1;
})().catch((e) => { console.error(e.message); process.exitCode = 2; });
