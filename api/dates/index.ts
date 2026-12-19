// 7번: POST /api/dates  { snowmanId, partnerId }  두 눈사람의 크리스마스 데이트 시뮬레이션 (AI, X-Owner-Token 필요)
import { createDate } from '../../lib/date/service.js';
import { handle, json, readBody } from '../../lib/snowman/http.js';

export const POST = handle(async (request) =>
  json(await createDate(request.headers.get('x-owner-token'), await readBody(request))));
