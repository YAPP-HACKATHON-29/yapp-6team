// GET /api/auth/kakao/callback  카카오가 돌려보내는 곳. 사용자를 저장하고 세션 쿠키를 심은 뒤 첫 화면으로 보낸다.
// 어떤 경우에도 에러 페이지 대신 /?login=ok|cancel|fail 로 돌려보낸다.
import { fetchKakaoProfile, kakaoEnabled } from '../../../lib/auth/kakao.js';
import { STATE_COOKIE, clearCookie, readCookie, redirect, sessionCookie, signSession } from '../../../lib/auth/session.js';
import { upsertKakaoUser } from '../../../lib/auth/users.js';

export async function GET(request: Request): Promise<Response> {
  const q = new URL(request.url).searchParams;
  const done = (result: string, cookies: string[] = []) => redirect(`/?login=${result}`, [clearCookie(STATE_COOKIE), ...cookies]);
  if (!kakaoEnabled()) return done('unavailable');
  if (q.get('error')) return done('cancel');
  const code = q.get('code');
  const state = q.get('state');
  if (!code || !state || state !== readCookie(request, STATE_COOKIE)) return done('fail');
  try {
    const user = await upsertKakaoUser(await fetchKakaoProfile(request, code));
    return done('ok', [sessionCookie(await signSession(user.id))]);
  } catch (e) {
    console.error('[auth] 카카오 로그인 실패', e);
    return done('fail');
  }
}
