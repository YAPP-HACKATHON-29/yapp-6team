-- 데이트 결과 테이블 (7번). Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요. 여러 번 실행해도 안전합니다.
-- 서버 함수(api/*)만 SUPABASE_SERVICE_ROLE_KEY 로 읽고 쓴다.

create table if not exists public.dates (
  id          text primary key,                                    -- dt_ + 무작위 8자리
  snowman_id  text not null references public.snowmen (id) on delete cascade,  -- 데이트를 신청한 눈사람 (DateResult 의 a)
  partner_id  text not null references public.snowmen (id) on delete cascade,  -- 상대 눈사람 (DateResult 의 b)
  result      jsonb not null,                                      -- DateResult
  created_at  timestamptz not null default now()
);

create index if not exists dates_snowman_idx on public.dates (snowman_id, created_at desc);

-- RLS 는 켜고 정책은 만들지 않는다 (anon 키로 접근 불가, service_role 만).
alter table public.dates enable row level security;
