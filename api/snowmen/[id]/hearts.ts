// POST /api/snowmen/{id}/hearts  { toSnowmanId }  마음 보내기 → { matched, instagram? }  (X-Owner-Token 필요)
// GET  /api/snowmen/{id}/hearts                   받은 마음·보낸 마음 (알림함). 서로 보냈을 때만 instagram 이 있다
import { listHearts, sendHeart } from '../../../lib/snowman/hearts.js';
import { handle, json, readBody, snowmanIdFrom } from '../../../lib/snowman/http.js';

export const POST = handle(async (request) =>
  json(await sendHeart(snowmanIdFrom(request), request.headers.get('x-owner-token'), await readBody(request))));

export const GET = handle(async (request) =>
  json(await listHearts(snowmanIdFrom(request), request.headers.get('x-owner-token'))));
