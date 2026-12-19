// 3번: POST /api/snowmen  프로필로 눈사람 만들기 (AI). ownerToken 은 이 응답에서 한 번만 준다.
import { handle, json, readBody } from '../../lib/snowman/http.js';
import { createSnowman } from '../../lib/snowman/service.js';

export const POST = handle(async (request) => json(await createSnowman(await readBody(request)), 201));
