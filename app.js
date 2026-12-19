/* =====================================================================
   설정: Supabase 프로젝트 값을 넣으면 실제 DB 로 동작합니다.
   (Supabase 대시보드 > Project Settings > API 의 Project URL, Publishable key — 공개용, 예전 이름 anon key)
   anon key 는 공개용 키입니다. 데이터 보호는 Supabase RLS 정책이 담당합니다.
   비워 두면 데모 모드(브라우저 안에서만 동작)로 뜹니다.
   ===================================================================== */
const CONFIG = {
  SUPABASE_URL: 'https://uzgkxhtavdzwvxyeqyjg.supabase.co',
  SUPABASE_ANON_KEY: 'sb_publishable_7x57ZLanxzwpXyKkx8cZSw_OY_AtY0z',
};
const DEMO = !CONFIG.SUPABASE_URL || !CONFIG.SUPABASE_ANON_KEY;

/* ---------- 유틸 ---------- */
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- API: Supabase 구현 ---------- */
function createSupabaseApi() {
  const sb = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  return {
    mode: 'supabase',
    sb,
    // 연결 확인: profiles 테이블을 한 줄 읽어 본다 (supabase/2026-12-19-init.sql)
    async ping() {
      const { error } = await sb.from('profiles').select('id').limit(1);
      if (error) throw error;
      return true;
    },
  };
}

/* ---------- API: 데모 구현 (백엔드 기능을 더할 때 양쪽에 같은 메서드를 만든다) ---------- */
function createDemoApi() {
  return {
    mode: 'demo',
    async ping() { return true; },
  };
}

/* ---------- state / 화면 ---------- */
const state = { api: null, db: null, server: null };

function statusHtml(label, s) {
  const text = s === null ? '확인 중…' : s.ok ? '연결됨' : `실패: ${esc(s.msg)}`;
  const cls = s === null ? '' : s.ok ? 'ok' : 'bad';
  return `<div class="row"><span>${label}</span><span class="${cls}">${text}</span></div>`;
}

function render() {
  $('#main').innerHTML = `
    <h1>yapp-6team</h1>
    <p class="sub">${DEMO ? '데모 모드예요. app.js 의 CONFIG 에 Supabase 값을 넣어 주세요.' : 'Supabase 에 연결된 모드예요.'}</p>
    <section class="card">
      ${statusHtml('Supabase (브라우저, anon key)', state.db)}
      ${statusHtml('Vercel 서버 함수 (/api/health)', state.server)}
    </section>`;
}

/* ---------- boot ---------- */
async function boot() {
  state.api = DEMO ? createDemoApi() : createSupabaseApi();
  render();

  state.api.ping()
    .then(() => { state.db = { ok: true }; })
    .catch((e) => { state.db = { ok: false, msg: e?.message || String(e) }; })
    .finally(render);

  fetch('/api/health')
    .then(async (r) => {
      const body = await r.json().catch(() => ({}));
      state.server = r.ok && body.ok ? { ok: true } : { ok: false, msg: body.error || `HTTP ${r.status}` };
    })
    .catch(() => { state.server = { ok: false, msg: '서버 함수에 닿지 못했어요 (로컬 정적 서버에서는 정상)' }; })
    .finally(render);
}

boot();
