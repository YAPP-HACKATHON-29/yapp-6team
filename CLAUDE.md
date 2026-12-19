# 눈사람 대리 데이트 (YAPP × goorm 얍커톤 2026)

주제는 **크리스마스 + 솔로**. 솔로가 평소 쓰는 AI에게 받은 자기소개로 "눈사람"(나를 잘 아는 AI 에이전트)을 만들면, 눈사람이 조건에 맞는 후보 3명과 먼저 대화해 보고 데려온다. 주인이 한 명을 고르면 두 눈사람이 크리스마스 데이트(데이트 시뮬레이션)를 미리 다녀오고, 결과와 점수를 보고 두 주인이 모두 원하면 연결된다.

- 마감: 오늘 17:00 제출. 16:40까지 배포 URL이 다른 기기에서 열려야 한다.
- 목표: 기능 수보다 **시연이 끊기지 않는 것**. AI가 실패해도 기본 결과로 응답한다.
- 상세 계약(API, 데이터 모양, 보정 규칙, 시연용 눈사람): [docs/api.md](docs/api.md)

## 심사 기준과 이 문서의 규칙

| 심사 기준 | 우리가 보여줄 것 | 지킬 규칙 |
| --- | --- | --- |
| 주제 적합성 | 크리스마스와 솔로가 화면 문구, 프롬프트, 기본 결과에 드러남 | [서비스 톤](#서비스-톤) |
| 아이디어 독창성 | 나를 아는 AI끼리 대신 데이트해 보는 경험, 위기 장면의 웃음 | [서비스 톤](#서비스-톤) |
| 구현 완성도 | 핵심 흐름이 AI 실패에도 끊기지 않음 | [시연 안정성](#시연-안정성), [완료 기준](#완료-기준) |
| AI 활용 | 서비스 안의 AI 설계 + AI로 개발한 과정의 기록 | [AI 활용 기록](#ai-활용-기록) |

사업성은 본선 기준이라 지금은 다루지 않는다.

## 서비스 톤

AI 프롬프트(`lib/ai/prompts.ts`), 기본 결과(`lib/ai/fallbacks.ts`), 화면 문구에 모두 적용한다.

- **눈사람 캐릭터 말투:** 눈사람이 주인을 대신해 다녀와서 이야기를 들려주는 1인칭 시점. 귀엽고 다정하게.
- **솔로 자조 유머:** "올해도 솔로?" 같은 가벼운 공감 웃음. 사용자를 깎아내리거나 외모·조건을 평가하지 않는다.
- **위기 장면으로 웃기기:** 데이트마다 취향이 부딪치는 위기 장면이 최소 1개. 민트초코 논쟁처럼 귀엽고 웃긴 수준으로.
- **부담 없는 설렘:** 느끼한 멘트, 신체 접촉, 결혼·조건 이야기는 쓰지 않는다.
- **크리스마스 소재:** 트리, 크리스마스 마켓, 눈, 케이크, 목도리, 일루미네이션.

## 구조

- **TypeScript + Vercel Functions (Node 26)**. 프론트(`frontend/`, Vite + React)와 한 Vercel 프로젝트로 함께 배포된다. 같은 주소라 CORS가 필요 없다.
- `api/` 파일 하나 = 경로 하나 (`api/snowmen/[id].ts` → `/api/snowmen/:id`). `api/` 는 요청 검증과 응답만, 로직은 `lib/` 에 둔다.
- ESM(`NodeNext`)이라 상대 경로 import 는 **`.js` 확장자**로 쓴다: `import { getAiService } from '../ai/index.js'`
- DB: Supabase Postgres를 REST(PostgREST)로 `fetch` 호출. 서버 함수만 `SUPABASE_SERVICE_ROLE_KEY` 를 쓴다. 테이블은 RLS를 켜고 정책을 두지 않는다 (anon 키로 접근 불가).
- 스키마: `supabase/` 에 순번 붙인 SQL 파일로 추가하고, 이미 실행한 파일은 고치지 않는다. 구조가 있는 값은 `jsonb`.
- LLM: OpenAI 호환 Chat Completions API를 `fetch` 로 직접 호출 (기본 Gemini). 라이브러리는 쓰지 않는다.
- 환경 변수는 Vercel에만 넣고 코드에 값을 쓰지 않는다: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `LLM_API_KEY`(없으면 기본 결과), `LLM_BASE_URL`, `LLM_MODEL`, `LLM_FALLBACK_MODEL`
  - 카카오 로그인(선택): `KAKAO_REST_API_KEY`, `SESSION_SECRET`, `KAKAO_CLIENT_SECRET`, `KAKAO_REDIRECT_URI`. 없으면 로그인만 꺼진다
- 런타임 의존성 없음. **새 의존성은 먼저 물어볼 것.**

## 담당과 수정 범위

백엔드 두 명이 동시에 AI로 코드를 만든다. **담당 폴더 밖의 파일은 수정하지 않는다.** 바꿔야 하면 무엇을 왜 바꿔야 하는지 알려 준다.

| 폴더 / 파일 | 담당 | API |
| --- | --- | --- |
| `lib/ai/` | LEEJaeHyeok97 | (내부) LLM 호출, 프롬프트, 기본 결과 |
| `lib/snowman/`, `api/prompt.ts`, `api/snowmen/**` | LEEJaeHyeok97 | 2~6번 |
| `lib/auth/`, `api/auth/**` | LEEJaeHyeok97 | 카카오 로그인 (선택 기능) |
| `lib/date/`, `api/dates/**` | yeonu | 7~11번 |
| `lib/common/`, `vercel.json`, `tsconfig.json`, `package.json`, `api/health.js` | yeonu | 에러 응답, 공통 유틸, 배포 |
| `supabase/` | 각자 자기 테이블 파일만 | |
| `frontend/` | 프론트 | 세부 규칙은 `frontend/CLAUDE.md` |
| `CLAUDE.md`, `docs/api.md` | 공용 | 바꾸기 전에 상대에게 알린다 |

## AiService 계약 (`lib/ai`)

다른 모듈은 `lib/ai/index.ts` 에서만 import 한다. **시그니처를 바꾸지 않는다.**

```ts
interface AiService {
  createPersona(profileText: string): Promise<Persona>;                         // 3번
  chat(me: Persona, partner: Persona): Promise<CandidateChat>;                  // 6번
  simulateDate(a: Persona, b: Persona): Promise<DateResult>;                    // 7번
  greetings(a: Persona, b: Persona, summary: DateSummary): Promise<Greetings>;  // 9번
}
// 사용: const ai = getAiService();
```

- **Promise가 reject 되지 않는다.** 키 없음, 호출 실패, JSON 파싱 2번 실패면 기본 결과를 돌려준다.
- 대화와 데이트는 한 번의 호출로 전체를 생성한다. 후보 3명은 `Promise.all` 로 동시에. 호출당 20초, 타임아웃은 재시도하지 않는다.
- DB에서 읽은 persona는 `toPersona(row.persona)`, 남의 눈사람 조회에는 `visibleOnly(persona)`.

## 시연 안정성

- 핵심 흐름(3 → 6 → 7 → 8 → 9)이 끊기지 않는 것이 어떤 기능 추가보다 우선한다.
- 반쯤 된 기능은 화면과 API에 노출하지 않는다.
- 시간이 부족하면 우선순위: 3번 생성 → 7번 데이트 → 6번 후보 → 5번 수정.
- (합의 필요) 시연용 눈사람과의 데이트는 상대 주인 없이도 "연결"까지 진행돼야 한다. 방식은 date 담당이 정한다.
- 16:10 이후에는 새 기능을 넣지 않고 버그 수정과 리허설만 한다.

## 완료 기준

"다 됐다"고 말하기 전에:

- 타입 검사 통과: `frontend/node_modules/.bin/tsc -p tsconfig.json` (루트에 typescript 를 따로 설치하지 않음)
- 실제로 실행해서 확인한 것과 확인하지 못한 것(예: 실제 LLM 호출, 배포 URL)을 나눠서 보고한다.

## AI 활용 기록

심사의 "AI 활용" 근거다. 작업 단위가 끝날 때마다, 커밋과 같은 시점에 AI가 직접 기록한다.

- 파일: `docs/ai-log/<GitHub 아이디>.md`. **자기 파일의 맨 아래에만 추가한다** (충돌 방지).
- 형식: `- HH:MM [분류] 내용 (커밋 해시 또는 파일)` 한 줄. **시간은 빠뜨리지 않는다.** 필요하면 들여쓴 줄로 전후 예시를 붙인다.
  - 시간은 기록하는 시점의 한국 시간을 `date +%H:%M` 으로 읽어서 쓴다. 짐작해서 쓰지 않는다.
  - 날짜가 바뀌면 `## YYYY-MM-DD` 제목을 새로 단다.
  - 커밋 해시는 커밋 전이라 모르면 파일 이름을 쓴다.
- 분류 4가지:
  - `[작업]` AI로 만든 기능과 걸린 시간. 예: `- 14:40 [작업] ai 모듈을 Java에서 TS로 옮김, 테스트 6개 통과 (de158f6)`
  - `[사람 수정]` AI 결과가 틀려서 사람이 고친 것: 무엇이 틀렸고 어떻게 고쳤는지
  - `[프롬프트]` 서비스 프롬프트를 바꾼 이유와 실제 출력의 전후 변화
  - `[설계]` 사람이 내린 큰 결정과 이유. 예: 스택 변경, fallback 도입, RLS
- 사용자가 AI 결과를 고치면, 다음 기록 때 `[사람 수정]` 으로 남길지 묻는다.

## 작업 방식

- 작은 단위로 만들고, 돌아가는 것을 확인한 뒤 커밋한다. 안 돌아가는 코드는 push하지 않는다. **커밋하기 전 사용자에게 묻는다.**
- 코드를 고치기 전에 무엇을 바꿀지 짧게 말하고, 끝나면 바꾼 파일 목록을 알려 준다.
- 테스트는 무거운 통합 테스트 대신 `AiService` 를 직접 부르는 간단한 스크립트나 배포 URL에 curl로 확인한다.
- 모든 작업은 '계획-구현-검증'의 과정을 거쳐야 한다.