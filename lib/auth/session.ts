/**
 * 로그인 세션: { uid, exp } 를 HMAC-SHA256 으로 서명해 HttpOnly 쿠키에 담는다. 의존성 없이 WebCrypto 만 쓴다.
 * SESSION_SECRET 이 없으면 로그인 기능만 꺼지고 나머지 API 는 그대로 동작한다.
 */

export const SESSION_COOKIE = 'sd_session';
export const STATE_COOKIE = 'sd_kakao_state';
const MAX_AGE = 60 * 60 * 24 * 30; // 30일

function envValue(name: string): string {
  const e = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
  return (e[name] ?? '').trim();
}

export function sessionSecret(): string {
  return envValue('SESSION_SECRET');
}

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmac(secret: string, data: string): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(data)));
}

/** 길이와 내용을 상수 시간에 비교한다. */
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export async function signSession(uid: string): Promise<string> {
  const secret = sessionSecret();
  if (!secret) throw new Error('SESSION_SECRET 없음');
  const payload = b64url(enc.encode(JSON.stringify({ uid, exp: Math.floor(Date.now() / 1000) + MAX_AGE })));
  return `${payload}.${b64url(await hmac(secret, payload))}`;
}

/** 쿠키의 세션을 확인해 사용자 id 를 돌려준다. 없거나 위조·만료면 null. 예외를 던지지 않는다. */
export async function sessionUserId(request: Request): Promise<string | null> {
  try {
    const secret = sessionSecret();
    const token = readCookie(request, SESSION_COOKIE);
    if (!secret || !token) return null;
    const [payload, sig] = token.split('.');
    if (!payload || !sig) return null;
    if (!sameBytes(fromB64url(sig), await hmac(secret, payload))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { uid?: unknown; exp?: unknown };
    if (typeof data.uid !== 'string' || typeof data.exp !== 'number' || data.exp < Date.now() / 1000) return null;
    return data.uid;
  } catch {
    return null;
  }
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export function cookie(name: string, value: string, maxAge: number): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export const sessionCookie = (token: string) => cookie(SESSION_COOKIE, token, MAX_AGE);
export const clearCookie = (name: string) => cookie(name, '', 0);

export function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, 'Cache-Control': 'no-store' });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

export function randomToken(bytes = 16): string {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export { envValue };
