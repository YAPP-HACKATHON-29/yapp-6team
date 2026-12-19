# 눈맞춤 프론트엔드

눈사람 AI 비서가 먼저 크리스마스 데이트를 다녀오는 서비스의 웹 프론트엔드입니다.
Vite + React + TypeScript로 만들었고, 휴대폰 390 × 844 화면을 기준으로 합니다.

## 실행

```bash
cd frontend
npm install
npm run dev      # 개발 서버
npm run build    # 배포용 빌드 (dist)
```

`.env.example`을 `.env`로 복사하고 `VITE_API_BASE_URL`에 백엔드 주소를 넣으면 실제 API를 부릅니다.
비워 두면 더미 데이터로 전체 흐름을 볼 수 있습니다.

## 화면 흐름

1. 비서 인사 → 2. 프롬프트 복사 → 3. 붙여넣기 → 4. 내 비서가 본 나(고치기, 채우기)
→ 5. 내 눈사람 탄생 → 6. 진행 방식 → 7. 메인(비서들 실시간 채팅, 후보 알림)
→ 8. 애인 후보 세 명(옆으로 넘기기) → 9. 데이트 결과 → 10. 데이트 엿보기(장면 5개, 3.5초씩)

## 디자인 시스템

Figma "디자인 시스템 (얍커톤 6조)"의 변수와 같은 이름을 `src/styles/tokens.css`에 CSS 변수로 옮겼습니다.

- 간격: 화면 좌우 20, 상단 바 56, 본문 시작 12, 묶음 사이 24, 카드 안쪽 16, 목록 행 사이 12, 제목과 보조 글 사이 2
- 글자: `t-display`, `t-title1`, `t-title2`, `t-body`, `t-body-strong`, `t-label`, `t-caption`, `t-button` 여덟 가지만 씁니다.
- 공용 컴포넌트(`src/components/ui.tsx`): TopBar, PointButton, TextButton, SmallButton, SpeechBubble, Heading, Tag, Avatar, Bottom

## 백엔드와 맞출 API (제안)

`src/api/client.ts`에 모여 있습니다. 응답 모양은 `src/data/types.ts`를 기준으로 합니다.

| 메서드 | 경로 | 요청 | 응답 |
| --- | --- | --- | --- |
| POST | /api/assistants | `{ profileText }` | `Assistant` (name, color, reason, traits) |
| PUT | /api/assistants/me/traits | `{ traits }` | `Assistant` |
| GET | /api/chats/live | - | `ChatMessage[]` (from: me/other, text) |
| GET | /api/candidates | - | `Candidate[]` 3명 (id, assistantName, color, chemistry, tags, comment) |
| POST | /api/dates | `{ candidateId }` | `DateResult` (chemistry, heart, crisis, scenes 5개) |

`color`는 `blue`(테토), `yellow`(엔프피), `pink`(에겐), `green`(든든한), `red`(다정한, 기본), `purple`(엉뚱한) 중 하나입니다.
