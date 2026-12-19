// GET /api/auth/me  로그인 상태와 내 눈사람. 로그인한 주인에게만 ownerToken 을 돌려준다 (다른 기기에서 이어 보기).
import { latestSnowmanOf, findUser } from '../../lib/auth/users.js';
import { sessionUserId } from '../../lib/auth/session.js';
import { handle, json } from '../../lib/snowman/http.js';

export const GET = handle(async (request) => {
  const uid = await sessionUserId(request);
  const user = uid ? await findUser(uid) : null;
  if (!user) return json({ loggedIn: false, user: null, snowman: null });
  const s = await latestSnowmanOf(user.id);
  return json({
    loggedIn: true,
    user: { nickname: user.nickname },
    snowman: s ? { id: s.id, ownerToken: s.owner_token, nickname: s.nickname } : null,
  });
});
