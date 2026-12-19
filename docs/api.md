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
| 2 | GET | `/api/prompt` | 복사용 프롬프트와 질문 5개 | | `api/prompt.ts` |
| 3 | POST | `/api/snowmen` | 프로필로 눈사람 만들기 (AI) | | `api/snowmen/index.ts` |
| 4 | GET | `/api/snowmen/{id}` | 눈사람 조회 | | `api/snowmen/[id].ts` |
| 5 | PATCH | `/api/snowmen/{id}` | 요약 고치기, 숨길 항목 지정 | O | `api/snowmen/[id].ts` |
| 6 | POST | `/api/snowmen/{id}/candidates` | 후보 3명 데려오기 (AI) | O | `api/snowmen/[id]/candidates.ts` |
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
  "hidden": [],
  "piiWarnings": ["전화번호"]
}
```

- `hidden` 에 든 필드는 AI 프롬프트에 넣지 않고, 남의 눈사람 조회 시 빈 값으로 응답
- 프로필은 AI에 보내기 전에 정규식으로 전화번호·이메일을 지우고 `piiWarnings` 에 기록
- AI에게도 실명, 연락처, 사는 곳, 학교·회사 이름, 건강 정보를 빼라고 지시

## 3번 요청

```json
{ "nickname": "귤까는눈사람", "gender": "F", "targetGender": "M", "profileText": "...", "answers": null }
```

`profileText` 와 `answers`(문자열 5개) 중 하나만 온다. `answers` 면 질문과 합쳐 profileText처럼 처리한다.

## 6번 응답 (후보)

```json
{
  "candidates": [
    {
      "partnerId": "sm_demo0003",
      "partnerNickname": "카페투어눈사람",
      "partnerOneLiner": "크리스마스 한정 메뉴는 다 먹어봐야 함",
      "lines": [ { "speaker": "me", "text": "혹시 귤 좋아하세요?" } ],
      "chemistry": 86,
      "comment": "귤 얘기로 10분 순삭"
    }
  ],
  "recommendedId": "sm_demo0003"
}
```

- `lines` 는 6줄, me/partner 번갈아. `chemistry` 0~100. 케미 높은 순으로 정렬
- 후보: 자기 자신 제외, `canMatch` 만족, 오늘 만든 눈사람 먼저, 부족하면 시연용으로 채워 최대 3명
- 자동으로 다음 단계로 넘어가지 않는다 (주인이 고른다)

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
- 위기 장면이 최소 1개 있도록 프롬프트에 지시 (시연의 웃음 포인트)

## Greetings

`{ "a": "첫인사 초안", "b": "첫인사 초안" }` — 데이트 summary의 설렘 포인트를 언급하는 한두 문장.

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
