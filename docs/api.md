# API와 데이터 계약

규칙과 담당은 [CLAUDE.md](../CLAUDE.md)에 있다. 이 문서는 API와 데이터 모양의 상세 계약이다.

## 공통 규칙

- Base URL `/api`, 요청·응답 JSON UTF-8
- 로그인 없음. 눈사람 생성 시 `ownerToken`(UUID)을 한 번만 응답하고, 주인 전용 요청은 헤더 `X-Owner-Token` 으로 확인
- 에러 형식: `{ "code": "NOT_FOUND", "message": "눈사람을 찾을 수 없어요" }`
  - 400 BAD_REQUEST: 필수값 누락, 프로필 20자 미만, 성별 조건 불일치
  - 403 FORBIDDEN: 토큰 없음/불일치
  - 404 NOT_FOUND: id나 짝 코드 없음
  - 409 CONFLICT: 이미 선택한 데이트에 다시 선택
- id 형식: 접두사 + 무작위 8자리 (`sm_`, `dt_`)
- 조회 응답에는 `ownerToken` 을 절대 넣지 않는다
- DB 컬럼은 snake_case(`owner_token`, `target_gender`, `pair_code`, `is_demo`, `created_at`), API 응답은 camelCase

## API 목록

| # | 메서드 | 경로 | 하는 일 | 토큰 | 파일 |
| --- | --- | --- | --- | --- | --- |
| 2 | GET | `/api/prompt` | (보류) 프론트가 `PROMPT` 상수(질문 8개)를 직접 씀 | | `api/prompt.ts` |
| 3 | POST | `/api/snowmen` | 프로필로 눈사람 만들기 (AI) | | `api/snowmen/index.ts` |
| 4 | GET | `/api/snowmen/{id}` | 눈사람 조회 | | `api/snowmen/[id].ts` |
| 5 | PATCH | `/api/snowmen/{id}` | 요약 고치기, 숨길 항목 지정 | O | `api/snowmen/[id].ts` |
| 6 | POST | `/api/snowmen/{id}/candidates` | 후보 3명 데려오기 (AI) | O | `api/snowmen/[id]/candidates.ts` |
| 6-1 | PUT | `/api/snowmen/{id}/instagram` | 인스타그램 아이디 저장 | O | `api/snowmen/[id]/instagram.ts` |
| 6-2 | POST | `/api/snowmen/{id}/hearts` | 마음 보내기 `{ toSnowmanId }` → `{ matched, instagram? }` | O | `api/snowmen/[id]/hearts.ts` |
| 6-3 | GET | `/api/snowmen/{id}/hearts` | 받은 마음·보낸 마음 (알림함) | O | `api/snowmen/[id]/hearts.ts` |
| 7 | POST | `/api/dates` | 데이트 시뮬레이션 (AI) | O | `api/dates/index.ts` |
| 8 | GET | `/api/dates/{id}` | 데이트 결과와 상태 | | `api/dates/[id].ts` |
| 9 | POST | `/api/dates/{id}/decision` | 만나 볼래요 / 괜찮아요 | O | `api/dates/[id]/decision.ts` |
| 10 | GET | `/api/dates/{id}/messages?after=` | 메시지 폴링 | O | `api/dates/[id]/messages.ts` |
| 11 | POST | `/api/dates/{id}/messages` | 메시지 보내기 | O | `api/dates/[id]/messages.ts` |

## Snowman

`id, ownerToken, nickname(최대 12자), gender(M|F), targetGender(M|F|ANY), pairCode(4자리, 유니크), isDemo, persona, createdAt`

테이블: `supabase/2026-12-19-02-snowmen.sql`

## Persona

```json
{
  "oneLiner": "귤과 이불을 사랑하는 집순이",
  "interests": ["귤", "보드게임"],
  "weekend": "집에서 드라마 몰아보기",
  "talkStyle": "리액션 크고 이모티콘 많이 씀",
  "likeTopics": ["음식"],
  "avoidTopics": ["정치"],
  "loveValue": "연락 자주 하는 것",
  "notMatch": "약속 자주 바꾸는 사람",
  "christmasWish": "따뜻한 데서 케이크 먹기",
  "color": "yellow",
  "reason": "새로운 걸 좋아하고 사람을 만나며 힘을 얻는 편이에요.",
  "hidden": [],
  "piiWarnings": ["전화번호"]
}
```

- `color`: 눈사람 색. `blue | yellow | pink | green | red | purple` 중 하나 (프론트 `CHARACTERS` 와 같음). AI가 성격에 맞게 고르고, 이상한 값이면 `red`
- `reason`: "산타가 본 주인님". 색을 고른 이유 한 문장 (40자 이내)

- `hidden` 에 든 필드는 AI 프롬프트에 넣지 않고, 남의 눈사람 조회 시 빈 값으로 응답
- 프로필은 AI에 보내기 전에 정규식으로 전화번호·이메일을 지우고 `piiWarnings` 에 기록
- AI에게도 실명, 연락처, 사는 곳, 학교·회사 이름, 건강 정보를 빼라고 지시

## 3번 요청

```json
{ "nickname": "귤까는눈사람", "gender": "F", "targetGender": "M", "profileText": "...", "answers": null }
```

- `profileText` 는 프론트 `PROMPT` 에 대한 답("1. 한 줄 소개: ..." 형식). 20자 미만이면 400
- `answers` 는 보류 (프론트에 질문 화면이 없음)
- `nickname` 은 생략 가능. 생략하면 서버가 색 키워드로 짓는다 (예: `엔프피눈사람`)
- `gender`, `targetGender`: (합의 필요) 프론트에 성별 입력이 아직 없다. 프론트에 선택을 추가하는 것을 권장. 어렵다면 생략 시 처리 방식을 정한다

응답 (201):

```json
{
  "id": "sm_a1b2c3d4",
  "ownerToken": "2f6c...uuid",
  "nickname": "엔프피눈사람",
  "gender": "F",
  "targetGender": "M",
  "pairCode": "4821",
  "persona": { "...": "Persona 전체" }
}
```

`ownerToken` 은 이 응답에서 한 번만 준다. 4번 조회 응답은 같은 모양에서 `ownerToken` 만 빠지고, 남의 눈사람이면 persona의 숨긴 항목이 빈 값이다.

## 5번 요청 (요약 고치기)

```json
{ "persona": { "oneLiner": "...", "interests": ["..."] }, "hidden": ["loveValue"] }
```

보낸 필드만 바꾼다. `color`, `reason`, `piiWarnings` 는 바꿀 수 없다. 응답은 4번과 같은 모양.

## 6번 응답 (후보)

```json
{
  "candidates": [
    {
      "partnerId": "sm_demo0003",
      "partnerNickname": "카페투어눈사람",
      "partnerOneLiner": "크리스마스 한정 메뉴는 다 먹어봐야 함",
      "partnerColor": "green",
      "tags": ["카페 투어", "디저트"],
      "lines": [ { "speaker": "me", "text": "혹시 귤 좋아하세요?" } ],
      "chemistry": 86,
      "comment": "귤 얘기로 10분 순삭"
    }
  ],
  "recommendedId": "sm_demo0003",
  "search": {
    "scanned": 38,
    "matched": 21,
    "byAi": true,
    "shortlist": [
      { "nickname": "카페투어눈사람", "color": "green", "score": 84, "reason": "둘 다 디저트 탐방파", "picked": true },
      { "nickname": "캠핑하는눈사람", "color": "blue", "score": 52, "reason": "주말 리듬이 정반대", "picked": false }
    ]
  }
}
```

- `lines` 는 6줄, me/partner 번갈아. `chemistry` 0~100. 케미 높은 순으로 정렬
- `tags` 는 상대의 공개된 `interests` 앞 2개
- AI를 부르므로 한 번 받은 결과를 프론트가 재사용한다 (홈의 대화와 후보 화면이 같은 응답을 씀)
- 후보: 자기 자신 제외, `canMatch` 만족, 닉네임·색이 같은 중복 제외. 시연용 눈사람도 함께 평가하고 케미 점수가 높은 3명 (같은 점수면 오늘 만든 눈사람 먼저)
- 고르는 법 (사람이 많아도 AI 호출 수 고정):
  1. 규칙 점수(`ruleChemistry`, AI 없음)로 상위 20명
  2. 그 20명을 `rankCandidates` AI **한 번**으로 평가 (최종 = AI 70% + 규칙 30%). 실패하면 규칙 점수. 후보가 3명 이하면 생략
  3. 점수 상위 3명과 실제 대화 (`chat` 3번 동시)
- `search`: 탐색 과정. `scanned` 둘러본 수(최근 100명까지), `matched` 조건이 맞는 수, `shortlist` 평가한 후보(점수 높은 순, `picked` 가 대화한 3명). 화면 연출용이며 상대 id 는 넣지 않는다
- 자동으로 다음 단계로 넘어가지 않는다 (주인이 고른다)

## 인스타그램과 마음 보내기 (6-1~6-3)

- 인스타그램 아이디는 `snowmen.instagram` 에 저장하고, **서로 마음을 보낸(matched) 상대에게만** 준다. 4번 조회·6번 후보 응답에는 넣지 않는다
- 마음은 `hearts(from_id, to_id)`. 양쪽이 모두 보내면 연결. 받은 마음을 "수락"하는 것은 상대에게 마음을 돌려보내는 것과 같다
- 시연용 눈사람은 주인이 없어서 마음을 받으면 바로 돌려준다 (인스타그램은 `snowman.demo.xmas`, 팀 계정으로 바꿔 쓸 것)
- 6-3 응답: `{ "received": [HeartView], "sent": [HeartView] }`, `HeartView = { snowmanId, nickname, color, matched, instagram?, createdAt }`
- 테이블: `supabase/2026-12-19-06-hearts.sql`

## DateResult (7번에서 사용, date 쪽이 저장)

```json
{
  "chemistry": 82,
  "scenes": [
    { "scene": "tree",   "mood": 1,  "event": "설렘", "speaker": "b", "line": "어? 목도리 색 같네요" },
    { "scene": "cafe",   "mood": -1, "event": "위기", "speaker": "a", "line": "민트초코는 치약 맛인데..." },
    { "scene": "market", "mood": 2,  "event": "설렘", "speaker": "b", "line": "이 오너먼트 당신 닮았어요" },
    { "scene": "dinner", "mood": 0,  "event": null,   "speaker": "a", "line": "더치페이 할까요?" },
    { "scene": "walk",   "mood": 2,  "event": "설렘", "speaker": "b", "line": "다음엔 주인들이 와도 될 것 같아요" }
  ],
  "crisis": {
    "scene": "cafe",
    "cause": "카페 메뉴 앞에서 민트초코 취향이 정반대로 갈림",
    "a": "민트초코는 치약 맛 아니에요...?",
    "b": "한 입만 먹어 봐요, 생각이 바뀔걸요?",
    "result": "각자 메뉴 시키고 한 입씩 바꿔 먹기로 함"
  },
  "summary": {
    "heart": ["트리 앞에서 같은 목도리 색"],
    "crisis": ["카페에서 민트초코 논쟁"],
    "tip": "첫 데이트는 카페 메뉴를 각자 고르세요"
  }
}
```

보정 규칙 (`lib/ai/parser.ts`):
- `scenes` 는 정확히 5개, 순서 `tree, cafe, market, dinner, walk`. 빠진 장면은 기본 대사로 채움
- `mood` 는 -2~2, `chemistry` 는 0~100으로 자름
- `event` 는 `설렘`, `위기`, `null` 중 하나. 그 외 값은 null
- `line` 은 40자 이내로 자름
- 위기 장면은 **정확히 1개**. `crisis.scene` 장면이 위기(mood 음수)가 되고, 다른 장면의 `위기` 표시는 null 로 바꿈
- `crisis`: 위기의 근거(`cause`, 두 사람 프로필의 어떤 차이가 부딪쳤는지), 각자의 대처 대사(`a`, `b`), 결과(`result`).
  근거나 대처가 비면 재요청하고, 두 번 실패하면 기본 결과(민트초코 위기)
- 장면마다 `desc`: 그 장면에서 일어난 일 한 문장 (30자 이내). 예: `"같은 오너먼트를 동시에 집었어요"`. 빠지면 장면별 일반 문장으로 채움

### 7번 요청·응답

- 요청: `POST /api/dates`, 헤더 `X-Owner-Token`, 본문 `{ "snowmanId": "내 눈사람", "partnerId": "상대 눈사람" }` (`candidateId` 도 받음)
- 응답: `{ "dateId": "dt_xxxxxxxx" 또는 null, "snowmanId", "partnerId", ...DateResult }`. `a` 는 신청한 내 눈사람, `b` 는 상대
- 저장: `dates` 테이블(`supabase/2026-12-19-05-dates.sql`). 저장이 실패해도 결과는 돌려주고 `dateId` 가 null
- 에러: 토큰 틀림 403, 눈사람 없음 404, 자기 자신·필드 없음 400
- 8~11번(결과 조회, 결정, 메시지)은 아직 없음

## Greetings

`{ "a": "첫인사 초안", "b": "첫인사 초안" }` — 데이트 summary의 설렘 포인트를 언급하는 한두 문장.

## 프론트 연동 (`frontend/src/api/client.ts`)

화면은 그대로 두고 `client.ts` 에서만 아래처럼 바꿔 쓴다.

- **더미 데이터 스위치:** 프론트와 API가 같은 주소라 `BASE` 는 빈 값이 정상이다. `useMock = !BASE` 대신 `VITE_USE_MOCK === 'true'` 일 때만 더미 데이터를 쓴다
- **id와 토큰:** 3번 응답의 `id`, `ownerToken` 을 `localStorage` 에 저장하고, 주인 전용 요청에 `X-Owner-Token` 헤더로 보낸다. `/me` 경로는 쓰지 않는다
- **에러:** 응답 본문의 `message` 를 토스트에 그대로 보여 줘도 된다

| 프론트 함수 | 부를 API | 바꿀 것 |
| --- | --- | --- |
| `createAssistant(profileText)` | 3번 `POST /api/snowmen` | `{ name: nickname, color: persona.color, reason: persona.reason, traits }` 로 바꿈 (traits는 아래 표) |
| `saveTraits(assistant, traits)` | 5번 `PATCH /api/snowmen/{id}` | traits를 persona 필드로 되돌려 보냄 |
| `getLiveChat()` | 6번 `POST /api/snowmen/{id}/candidates` | `recommendedId` 후보의 `lines` 를 `{ from: speaker === 'me' ? 'me' : 'other', text }` 로. 결과는 캐시해서 `getCandidates` 와 같이 씀 |
| `getCandidates()` | (위 캐시) | `{ id: partnerId, assistantName: partnerNickname, color: partnerColor, chemistry, tags, comment }` |
| `simulateDate(candidate)` | 7번 `POST /api/dates` | `chemistry`, `heart: summary.heart[0]`, `crisis: summary.crisis[0]`, scenes는 아래 표 |

traits ↔ persona (프론트 `TRAIT_LABELS` 순서):

| 라벨 | persona |
| --- | --- |
| 한 줄 소개 | `oneLiner` |
| 요즘 빠져 있는 것 | `interests` (쉼표로 이음/나눔) |
| 쉬는 날 보내는 법 | `weekend` |
| 말투와 대화 스타일 | `talkStyle` |
| 좋아하는 주제와 피하고 싶은 주제 | `likeTopics` + `avoidTopics` (`"음식, 여행 / 정치"` 처럼 `/` 로 구분) |
| 연애할 때 중요하게 여기는 것 | `loveValue` |
| 잘 안 맞는 사람 | `notMatch` |
| 크리스마스 계획 | `christmasWish` |

데이트 장면:

| 백엔드 | 프론트 `DateScene` |
| --- | --- |
| `scene`: tree, cafe, market, dinner, walk | `scene`: 트리 앞에서 만남, 카페, 크리스마스 마켓, 저녁, 눈길 산책 |
| `mood` > 0 / < 0 / 0 | `mood`: `heart` / `crisis` / `calm` |
| `desc` | `event` |
| `line` | `line` |

## 카카오 로그인 (선택 기능)

로그인하지 않아도 모든 기능이 `ownerToken` 으로 동작한다. 로그인하면 눈사람을 계정에 연결해 다른 기기에서 이어 쓸 수 있다.

| 메서드 | 경로 | 하는 일 |
| --- | --- | --- |
| GET | `/api/auth/kakao` | 카카오 동의 화면으로 이동 (state 쿠키) |
| GET | `/api/auth/kakao/callback` | 사용자 저장, 세션 쿠키(`sd_session`, HttpOnly, 30일) 심고 `/?login=ok·cancel·fail·unavailable` 로 이동 |
| GET | `/api/auth/me` | `{ loggedIn, user: { nickname }, snowman: { id, ownerToken, nickname } }` — 로그인한 주인에게만 ownerToken 을 준다 |
| POST | `/api/auth/link` | `{ snowmanId }` + `X-Owner-Token`. 로그인 전에 만든 눈사람을 계정에 연결. 다른 계정에 이미 연결됐으면 409 |
| POST | `/api/auth/logout` | 세션 쿠키 삭제 |

- 3번 생성 때 로그인 상태면 자동으로 연결된다
- 환경 변수: `KAKAO_REST_API_KEY`, `SESSION_SECRET`(필수), `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI`(선택). 키가 없으면 로그인만 꺼진다
- 카카오 개발자 콘솔: Redirect URI 에 `https://<배포 주소>/api/auth/kakao/callback` 등록, 동의 항목 `닉네임`
- 테이블: `supabase/2026-12-19-04-users.sql` (`users`, `snowmen.user_id`)
- 프론트: `client.ts` 의 `KAKAO_LOGIN_URL`, `restoreLogin()`, `linkSnowmanToKakao()`, `logout()`

## 성별 매칭

```ts
const wants = (from: Snowman, to: Snowman) => from.targetGender === 'ANY' || from.targetGender === to.gender;
const canMatch = (a: Snowman, b: Snowman) => wants(a, b) && wants(b, a);
```

- 후보 선정과 `partnerId` 로 만든 데이트에 적용
- `partnerCode`(짝 코드)로 만든 데이트에는 적용하지 않음 (시연용 예외)

## 시연용 눈사람 (`lib/snowman` 에서 시드)

서버리스라 "서버 시작"이 없다. 후보 찾기(6번)처럼 필요한 요청에서 없으면 넣는다 (`on conflict do nothing` 으로 중복 삽입 금지). 페르소나는 고정값이라 AI 없이 동작.

| id | 성별 | 닉네임 | 한 줄 소개 | 짝 코드 |
| --- | --- | --- | --- | --- |
| sm_demo0001 | M | 스키타는눈사람 | 겨울엔 무조건 스키장 야간 개장 | 1001 |
| sm_demo0002 | M | 게임하는눈사람 | 이브에도 랭크 게임, 대신 케이크는 먹음 | 1002 |
| sm_demo0003 | M | 카페투어눈사람 | 크리스마스 한정 메뉴는 다 먹어봐야 함 | 1003 |
| sm_demo0004 | M | 러닝하는눈사람 | 산타런 완주가 올해 목표 | 1004 |
| sm_demo0005 | F | 귤까는눈사람 | 이불 밖은 위험해, 귤 한 박스면 행복 | 1005 |
| sm_demo0006 | F | 베이킹눈사람 | 슈톨렌 직접 굽는 중, 민트초코 극혐 | 1006 |
| sm_demo0007 | F | 전시보는눈사람 | 연말엔 미술관 투어와 일루미네이션 | 1007 |
| sm_demo0008 | F | 캠핑하는눈사람 | 눈 오는 날 캠핑이 로망 | 1008 |

모두 `targetGender` 는 상대 성별. 일반 사용자 짝 코드는 1000~9999 중 겹치지 않게 뽑고 1001~1008은 피한다.
