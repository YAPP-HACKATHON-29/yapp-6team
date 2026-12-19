// POST /api/auth/link  { snowmanId } + X-Owner-Token  로그인 전에 만든 눈사람을 내 계정에 연결한다.
import { sessionUserId } from '../../lib/auth/session.js';
import { linkSnowman } from '../../lib/auth/users.js';
import { findSnowman } from '../../lib/snowman/db.js';
import { ApiError, handle, json, readBody } from '../../lib/snowman/http.js';

export const POST = handle(async (request) => {
  const uid = await sessionUserId(request);
  if (!uid) throw new ApiError('FORBIDDEN', '카카오 로그인이 필요해요');
  const { snowmanId } = await readBody(request);
  const row = typeof snowmanId === 'string' ? await findSnowman(snowmanId) : null;
  if (!row) throw new ApiError('NOT_FOUND', '눈사람을 찾을 수 없어요');
  if (request.headers.get('x-owner-token') !== row.owner_token) throw new ApiError('FORBIDDEN', '주인만 할 수 있어요');
  await linkSnowman(row, uid);
  return json({ ok: true });
});
