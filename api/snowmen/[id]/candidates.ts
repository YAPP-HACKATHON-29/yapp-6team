// 6번: POST /api/snowmen/{id}/candidates  후보 3명과 먼저 대화해 보고 데려오기 (AI, X-Owner-Token 필요)
import { handle, json, snowmanIdFrom } from '../../../lib/snowman/http.js';
import { findCandidates } from '../../../lib/snowman/service.js';

export const POST = handle(async (request) =>
  json(await findCandidates(snowmanIdFrom(request), request.headers.get('x-owner-token'))));
