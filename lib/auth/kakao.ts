/**
 * 카카오 로그인 (REST API, 의존성 없음).
 * 필요한 환경 변수: KAKAO_REST_API_KEY, SESSION_SECRET
 * 선택: KAKAO_CLIENT_SECRET (콘솔에서 Client Secret 을 켰을 때), KAKAO_REDIRECT_URI (없으면 요청 주소로 만든다)
 * 카카오 개발자 콘솔에 Redirect URI 로 https://<배포 주소>/api/auth/kakao/callback 을 등록해야 한다.
 */
import { envValue, sessionSecret } from './session.js';

const AUTHORIZE_URL = 'https://kauth.kakao.com/oauth/authorize';
const TOKEN_URL = 'https://kauth.kakao.com/oauth/token';
const ME_URL = 'https://kapi.kakao.com/v2/user/me';

export interface KakaoProfile {
  kakaoId: string;
  nickname: string;
}

export function kakaoEnabled(): boolean {
  return envValue('KAKAO_REST_API_KEY') !== '' && sessionSecret() !== '';
}

export function redirectUri(request: Request): string {
  return envValue('KAKAO_REDIRECT_URI') || `${new URL(request.url).origin}/api/auth/kakao/callback`;
}

export function authorizeUrl(request: Request, state: string): string {
  const q = new URLSearchParams({
    client_id: envValue('KAKAO_REST_API_KEY'),
    redirect_uri: redirectUri(request),
    response_type: 'code',
    state,
  });
  return `${AUTHORIZE_URL}?${q}`;
}

/** 인가 코드를 액세스 토큰으로 바꾸고 사용자 정보를 가져온다. 실패하면 예외. */
export async function fetchKakaoProfile(request: Request, code: string): Promise<KakaoProfile> {
  const form = new URLSearchParams({
    grant_type: 'authorization_code',
    client_id: envValue('KAKAO_REST_API_KEY'),
    redirect_uri: redirectUri(request),
    code,
  });
  const secret = envValue('KAKAO_CLIENT_SECRET');
  if (secret) form.set('client_secret', secret);

  const tokenRes = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' },
    body: form,
    signal: AbortSignal.timeout(10_000),
  });
  if (!tokenRes.ok) throw new Error(`카카오 토큰 ${tokenRes.status}: ${(await tokenRes.text()).slice(0, 200)}`);
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) throw new Error('카카오 토큰 응답에 access_token 이 없음');

  const meRes = await fetch(ME_URL, {
    headers: { Authorization: `Bearer ${access_token}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!meRes.ok) throw new Error(`카카오 사용자 정보 ${meRes.status}`);
  const me = (await meRes.json()) as {
    id?: number | string;
    properties?: { nickname?: string };
    kakao_account?: { profile?: { nickname?: string } };
  };
  if (me.id == null) throw new Error('카카오 사용자 id 가 없음');
  const nickname = me.kakao_account?.profile?.nickname ?? me.properties?.nickname ?? '';
  return { kakaoId: String(me.id), nickname: Array.from(nickname).slice(0, 20).join('') };
}
