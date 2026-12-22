/* 웹배포.bat 마지막 단계: 올린 버전이 실제 사이트에 나올 때까지 기다렸다가 결과를 알려 준다.
   사이트 화면이 아니라 sw.js 파일의 버전 번호만 받아 보므로 방문 통계(GA)에 안 잡힌다.
   끝날 때 코드: 0 반영됨, 1 GitHub 배포 실패, 2 시간 안에 확인 못 함 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const SITE = process.env.CHECK_SITE || 'https://fire-assistant.github.io/app';
const API = process.env.CHECK_API || 'https://api.github.com/repos/fire-assistant/app';
const STEP = Number(process.env.CHECK_STEP_MS || 10000);
const LIMIT = Number(process.env.CHECK_LIMIT_MS || 25 * 60 * 1000);

const root = path.join(__dirname, '..');
const versionOf = (text) => Number((text.match(/fireapp-v(\d+)/) || [])[1] || 0);
const want = versionOf(fs.readFileSync(path.join(root, 'docs', 'sw.js'), 'utf8'));
const sha = execSync('git rev-parse HEAD', { cwd: root }).toString().trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url) {
  const res = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(res.status);
  return res;
}

(async () => {
  const start = Date.now();
  const clock = () => {
    const s = Math.round((Date.now() - start) / 1000);
    return s < 60 ? s + '초' : Math.floor(s / 60) + '분 ' + (s % 60) + '초';
  };
  let toldSlow = false;
  for (let i = 0; Date.now() - start < LIMIT; i++) {
    try {
      const live = versionOf(await (await get(SITE + '/sw.js?t=' + Date.now())).text());
      if (live >= want) {
        console.log(`\n  [완료] 사이트에 반영됐습니다 (v${live}, ${clock()} 걸림)`);
        return 0;
      }
    } catch { /* 잠깐 끊겨도 다음 차례에 다시 본다 */ }

    // GitHub 배포 상태는 30초마다만 본다 (로그인 없이 시간당 60번 제한)
    if (i % 3 === 2) {
      try {
        const run = (await (await get(API + '/actions/runs?head_sha=' + sha)).json()).workflow_runs
          .find((r) => r.name === 'Deploy Pages');
        if (run && run.status === 'completed' && run.conclusion !== 'success') {
          console.log(`\n  [실패] GitHub이 사이트에 올리지 못했습니다 (${run.conclusion}, ${clock()})`);
          console.log('  코드는 저장소에 안전하게 올라가 있습니다. 웹배포를 한 번 더 실행해 주세요.');
          console.log('  자세히: ' + run.html_url);
          return 1;
        }
      } catch { /* 상태를 못 봐도 사이트 확인은 계속한다 */ }
    }

    if (!toldSlow && Date.now() - start > 2.5 * 60 * 1000) {
      toldSlow = true;
      console.log('\n  평소보다 오래 걸립니다. 앞 배포가 끼어 GitHub이 자동으로 다시 시도하는 중일 수 있습니다.');
      console.log('  지금 웹배포를 또 실행하지 마세요 (처음부터 다시 시작됩니다). 이 창은 닫아도 배포는 계속됩니다.');
    }
    process.stdout.write(`\r  반영 기다리는 중... ${clock()}   `);
    await sleep(STEP);
  }
  console.log(`\n  [확인 못 함] ${clock()} 동안 새 버전(v${want})이 안 보입니다. 인터넷 연결을 확인하고 사이트를 직접 열어 봐 주세요.`);
  return 2;
})().then((code) => { process.exitCode = code; });
