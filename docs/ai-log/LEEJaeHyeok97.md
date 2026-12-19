# AI 활용 기록 — LEEJaeHyeok97

형식과 분류는 [CLAUDE.md](../../CLAUDE.md#ai-활용-기록) 참고. 맨 아래에만 추가한다.

## 2026-12-19

- 14:28 [설계] Vercel이 Spring Boot를 실행하지 못하고 배포 설정이 이미 Node 함수 + Supabase 구조라, 팀 합의 후 백엔드 스택을 Java에서 TypeScript(Vercel Functions)로 바꿈 (de158f6)
- 14:28 [작업] Java로 만든 ai 모듈(약 1,000줄)을 `lib/ai/*.ts` 로 옮김. 계약 4개와 보정·fallback 동작은 그대로, 가짜 fetch 테스트 6개 통과 (de158f6)
  - 확인한 것: 키 없을 때 기본 결과, PII 마스킹, 장면 보정, 503 재시도, 파싱 2번 실패 시 기본 결과, 타임아웃 재시도 안 함, 숨긴 항목 프롬프트 제외
- 14:28 [설계] 눈사람 테이블은 RLS를 켜고 정책을 두지 않음. 프론트의 anon 키로 owner_token을 조회할 수 없게 하려는 것 (f130edf)
- 14:39 [설계] 심사 기준(구현 완성도, AI 활용)에 맞춰 시연 안정성 규칙과 AI 활용 기록 규칙을 CLAUDE.md에 넣음. AI가 일하면서 근거를 직접 남기게 함 (7fc4188)
- 14:39 [설계] CLAUDE.md를 짧은 규칙 문서로 줄이고, 상세 계약은 docs/api.md로 분리. AI가 매번 읽는 분량을 줄여 규칙이 흐려지지 않게 함 (7fc4188)
- 14:41 [설계] 하루에도 여러 번 푸시하므로 AI 활용 기록에 시간을 필수로 하고, 시간은 `date` 로 읽게 함. 첫 기록에 빠졌던 시간을 커밋 시각으로 채움 (CLAUDE.md, docs/ai-log/LEEJaeHyeok97.md)
- 14:46 [설계] 프론트 client.ts 를 확인하니 경로·응답 모양이 docs/api.md 와 달라 연동이 안 되는 상태였음. 백엔드 계약은 유지하고 프론트는 client.ts 한 파일에서 맞추기로 함. 프론트가 쓰는 color·reason·tags·장면 설명(desc)을 계약에 추가 (docs/api.md)
- 14:51 [작업] 3~6번 API(눈사람 생성·조회·수정·후보)와 lib/snowman 을 AI로 구현. 가짜 Supabase로 핸들러를 직접 호출하는 테스트 통과 (api/snowmen, lib/snowman)
  - 확인한 것: 400/403/404/500 에러 형식, id·짝 코드 충돌 시 재시도, 남의 조회에서 ownerToken·숨긴 항목·PII 경고 제외, 시연용 8명 중복 없이 시드, 성별 조건, 오늘 만든 사람 먼저, 케미 순 정렬
  - 확인 못 한 것: 실제 Supabase와 실제 Gemini 호출 (배포 후 curl로 확인 필요)
- 14:51 [프롬프트] 프론트 화면에 맞춰 페르소나 프롬프트에 눈사람 색 6가지 기준과 "산타가 본 주인님" 이유를, 데이트 프롬프트에 장면 설명(desc)을 추가. AI가 6색 밖의 색을 주면 자기소개 단어로 다시 고름 (lib/ai/prompts.ts, lib/ai/parser.ts)
- 14:53 [작업] 프론트 담당과 합의 후 frontend/src/api/client.ts 를 실제 API에 맞춤. 화면 파일은 그대로 두고 응답 모양만 변환. 프론트 함수를 백엔드 핸들러에 직접 연결한 테스트 통과 (frontend/src/api/client.ts)
  - 6번은 AI 호출이라 한 번만 부르고 홈 대화와 후보 화면이 같이 씀
  - 임시 처리: 성별 입력이 없어 F + ANY 기본값, 7번 데이트 API가 없으면 더미 데이트로 대체 (둘 다 TODO 표시)
- 14:59 [설계] 마감 직전 카카오 로그인 요청. 시연 흐름을 깨지 않도록 로그인은 선택 기능으로만 붙이고, 키가 없거나 실패해도 에러 페이지 없이 첫 화면으로 돌아가게 함
- 14:59 [작업] 카카오 로그인 API 5개(lib/auth, api/auth)와 users 테이블을 AI로 구현. 의존성 없이 카카오 REST + WebCrypto HMAC 세션 쿠키. 가짜 카카오·Supabase 로 흐름 테스트 통과 (api/auth, lib/auth, supabase/2026-12-19-04-users.sql)
  - 확인한 것: state 불일치·취소·토큰 실패 시 첫 화면으로, 같은 계정 재로그인 시 사용자 1명, 위조 쿠키 거부, 로그인 전 눈사람 연결, 로그인 후 생성 시 자동 연결, 다른 기기에서 ownerToken 복원
  - 확인 못 한 것: 실제 카카오 콘솔 설정과 실제 로그인
- 15:08 [작업] 프론트가 만든 「카카오로 시작하기」 버튼을 로그인 API에 연결. 돌아오면 계정의 눈사람으로 이어 보기, 실패·취소·키 없음이면 로그인 없이 다음 화면으로 (frontend/src/App.tsx, frontend/src/api/client.ts)
- 15:11 [작업] 배포 주소에서 curl로 실제 확인: 3번 생성(실제 Gemini 1.5초), 4번 남의 조회에서 ownerToken 제외, 6번 토큰 없으면 403, 후보 3명 실제 AI 대화(2.2초), 카카오 동의 화면 이동과 Redirect URI 통과
  - 발견: 색 이유(reason)가 "산타가 본 주인님은…"으로 시작해 40자에서 문장 중간에 잘림 → 고칠 예정
  - 발견: 7번 /api/dates 아직 없음 (404). 화면은 더미 데이트로 동작
- 15:28 [작업] 홈 「오늘 만난 비서」를 고정값(토토·모모·별이, 12명)에서 실제로 대화한 후보 + 데이트를 다녀온 상대로 바꿈. 실시간 대화 상대 이름·색도 실제 후보로. 6번 캐시를 써서 AI 추가 호출 없음 (frontend/src/api/client.ts, frontend/src/screens/Main.tsx, frontend/src/App.tsx)
