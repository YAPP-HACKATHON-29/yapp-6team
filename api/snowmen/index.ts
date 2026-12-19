// 3번: POST /api/snowmen  프로필로 눈사람 만들기 (AI). ownerToken 은 이 응답에서 한 번만 준다.
// 카카오 로그인 상태면 눈사람을 계정에 연결한다 (선택 기능).
import { sessionUserId } from '../../lib/auth/session.js';
import { handle, json, readBody } from '../../lib/snowman/http.js';
import { createSnowman } from '../../lib/snowman/service.js';

export const POST = handle(async (request) =>
  json(await createSnowman(await readBody(request), await sessionUserId(request)), 201));
