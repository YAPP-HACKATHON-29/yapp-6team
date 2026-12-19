// PUT /api/snowmen/{id}/instagram  { instagram }  인스타그램 아이디 저장 (X-Owner-Token 필요). 서로 마음을 보낸 상대에게만 보인다
import { setInstagram } from '../../../lib/snowman/hearts.js';
import { handle, json, readBody, snowmanIdFrom } from '../../../lib/snowman/http.js';

export const PUT = handle(async (request) =>
  json(await setInstagram(snowmanIdFrom(request), request.headers.get('x-owner-token'), await readBody(request))));
