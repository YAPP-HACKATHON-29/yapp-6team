/* =====================================================================
   배포·환경 변수 확인용. GET /api/health
   Vercel 환경 변수 SUPABASE_URL, SUPABASE_ANON_KEY 가 필요하다.
   (SUPABASE_SERVICE_ROLE_KEY 는 있는지만 알려 주고 값은 절대 내보내지 않는다.)
   ===================================================================== */
const { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } = process.env;

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET 만 받아요.' });

  const env = {
    SUPABASE_URL: Boolean(SUPABASE_URL),
    SUPABASE_ANON_KEY: Boolean(SUPABASE_ANON_KEY),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(SUPABASE_SERVICE_ROLE_KEY),
  };
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return res.status(503).json({ ok: false, env, error: 'Vercel 환경 변수 SUPABASE_URL, SUPABASE_ANON_KEY 가 없어요.' });
  }

  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_ANON_KEY } });
    if (!r.ok) return res.status(502).json({ ok: false, env, error: `Supabase 응답 ${r.status}` });
    return res.status(200).json({ ok: true, env });
  } catch (e) {
    return res.status(502).json({ ok: false, env, error: 'Supabase 에 닿지 못했어요.' });
  }
}
