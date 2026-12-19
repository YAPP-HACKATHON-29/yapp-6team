// GET /api/auth/kakao  카카오 동의 화면으로 보낸다. 키가 없으면 첫 화면으로 돌아간다 (다른 기능엔 영향 없음).
import { authorizeUrl, kakaoEnabled } from '../../../lib/auth/kakao.js';
import { STATE_COOKIE, cookie, randomToken, redirect } from '../../../lib/auth/session.js';

export async function GET(request: Request): Promise<Response> {
  if (!kakaoEnabled()) return redirect('/?login=unavailable');
  const state = randomToken();
  return redirect(authorizeUrl(request, state), [cookie(STATE_COOKIE, state, 600)]);
}
