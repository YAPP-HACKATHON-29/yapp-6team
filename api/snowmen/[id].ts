// 4번: GET   /api/snowmen/{id}  눈사람 조회 (주인이 아니면 숨긴 항목은 빈 값)
// 5번: PATCH /api/snowmen/{id}  요약 고치기, 숨길 항목 지정 (X-Owner-Token 필요)
import { handle, json, readBody, snowmanIdFrom } from '../../lib/snowman/http.js';
import { getSnowman, patchSnowman } from '../../lib/snowman/service.js';

export const GET = handle(async (request) =>
  json(await getSnowman(snowmanIdFrom(request), request.headers.get('x-owner-token'))));

export const PATCH = handle(async (request) =>
  json(await patchSnowman(snowmanIdFrom(request), request.headers.get('x-owner-token'), await readBody(request))));
