// POST /api/auth/logout  세션 쿠키를 지운다.
import { SESSION_COOKIE, clearCookie } from '../../lib/auth/session.js';

export async function POST(): Promise<Response> {
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Set-Cookie': clearCookie(SESSION_COOKIE) },
  });
}
