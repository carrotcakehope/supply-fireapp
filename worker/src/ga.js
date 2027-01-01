// 개발자 모드용: 구글 애널리틱스(GA4) 어제 활성 사용자 수
// - 키: GA_SA_KEY (구글 클라우드 서비스 계정 키 JSON 전체를 secret으로 등록)
//   그 서비스 계정 이메일을 GA 속성에 "뷰어"로 추가해 둬야 읽을 수 있다.
// - 응답: { date: "YYYY-MM-DD"(어제, 한국 시각), activeUsers: 앱 사용자 수, gameUsers: 화재출동 게임 사용자 수(못 읽으면 null) }
// - 게임은 앱과 섞이지 않게 따로 만든 속성이라, 서비스 계정을 그 속성에도 "뷰어"로 추가해야 한다.
// - 어제 숫자는 새벽엔 아직 집계 중일 수 있어 3시간마다 새로 묻고, 그 사이엔 KV 저장본을 쓴다.

const GA_PROPERTY = "535179439";
const GA_GAME_PROPERTY = "572178903"; // 화재출동 게임
const GA_KEY = "ga:yesterday2";
const GA_FRESH_MS = 3 * 3600 * 1000;
const GA_RETRY_MS = 10 * 60 * 1000; // 게임 수를 못 읽었을 때는 10분 뒤에 다시 묻는다

export async function handleGaUsers(env, ctx) {
  const kv = env.FEEDBACK_KV;
  const date = kstYesterday();
  let saved = null;
  if (kv) {
    try { saved = await kv.get(GA_KEY, "json"); } catch {}
  }
  if (saved && saved.data.date === date && Date.now() - saved.savedAt < (saved.data.gameUsers === null ? GA_RETRY_MS : GA_FRESH_MS)) return saved.data;
  let data;
  try {
    if (!env.GA_SA_KEY) throw new Error("GA_SA_KEY가 등록되지 않음");
    const token = await googleAccessToken(JSON.parse(env.GA_SA_KEY));
    const [activeUsers, gameUsers] = await Promise.all([
      fetchActiveUsers(token, GA_PROPERTY, date),
      fetchActiveUsers(token, GA_GAME_PROPERTY, date).catch((e) => { console.log("게임 사용자 수 실패:", e.message); return null; }),
    ]);
    data = { date, activeUsers, gameUsers };
  } catch (e) {
    if (saved && saved.data.date === date) return saved.data;
    throw e;
  }
  if (kv) {
    const save = kv.put(GA_KEY, JSON.stringify({ data, savedAt: Date.now() }), { expirationTtl: 2 * 86400 }).catch(() => {});
    if (ctx && ctx.waitUntil) ctx.waitUntil(save);
  }
  return data;
}

// 한국 시각 09시에 날짜가 넘어간다: 09시 전엔 그저께, 09시부터 어제.
// (KST 09:00 = UTC 00:00 이라 UTC 날짜 - 1일과 같다. 새벽엔 GA 집계가 덜 끝나서 이렇게 늦춤)
function kstYesterday() {
  const d = new Date(Date.now() - 86400 * 1000);
  return d.toISOString().slice(0, 10);
}

async function fetchActiveUsers(token, property, date) {
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    // 날짜를 직접 지정 (GA 속성 시간대 기준 그 날짜)
    body: JSON.stringify({ dateRanges: [{ startDate: date, endDate: date }], metrics: [{ name: "activeUsers" }] }),
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`GA 오류 ${res.status}: ${body?.error?.message || ""}`.slice(0, 200));
  return Number(body?.rows?.[0]?.metricValues?.[0]?.value || 0);
}

// 서비스 계정 키로 구글 접근 토큰 받기 (JWT를 RS256으로 서명해 교환)
async function googleAccessToken(sa) {
  const now = Math.floor(Date.now() / 1000);
  const b64url = (s) => btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const pem = String(sa.private_key || "").replace(/-----[^-]+-----/g, "").replace(/\s+/g, "");
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey("pkcs8", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${header}.${claims}`));
  const jwt = `${header}.${claims}.${b64url(String.fromCharCode(...new Uint8Array(sig)))}`;
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: jwt }),
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.access_token) throw new Error(`구글 인증 실패 ${res.status}: ${body.error_description || body.error || ""}`);
  return body.access_token;
}
