-- 눈사람 테이블. Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요. 여러 번 실행해도 안전합니다.
-- 서버 함수(api/*)만 SUPABASE_SERVICE_ROLE_KEY 로 읽고 쓴다.

create table if not exists public.snowmen (
  id            text primary key,                                   -- sm_ + 무작위 8자리
  owner_token   uuid not null,                                      -- 조회 응답에 절대 넣지 않는다
  nickname      text not null check (char_length(nickname) <= 12),
  gender        text not null check (gender in ('M', 'F')),
  target_gender text not null check (target_gender in ('M', 'F', 'ANY')),
  pair_code     text not null unique check (pair_code ~ '^[0-9]{4}$'),
  is_demo       boolean not null default false,
  persona       jsonb not null,
  created_at    timestamptz not null default now()
);

-- 후보 찾기: 오늘 만든 눈사람 먼저
create index if not exists snowmen_created_at_idx on public.snowmen (created_at desc);

-- RLS 는 켜고 정책은 만들지 않는다.
-- 프론트의 anon 키로는 읽기·쓰기 모두 막히고 (owner_token 노출 방지), service_role 키는 RLS 를 무시한다.
alter table public.snowmen enable row level security;
