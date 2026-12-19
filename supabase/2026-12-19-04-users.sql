-- 카카오 로그인 사용자. Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요. 여러 번 실행해도 안전합니다.
-- 로그인은 선택 기능이다. 로그인하지 않은 눈사람은 user_id 가 비어 있고 ownerToken 으로만 다룬다.

create table if not exists public.users (
  id         text primary key,                 -- us_ + 무작위 8자리
  kakao_id   text not null unique,
  nickname   text not null default '',
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;  -- 정책 없음: anon 키로 접근 불가

-- 눈사람을 로그인한 사용자에게 연결 (다른 기기에서 이어 보기)
alter table public.snowmen add column if not exists user_id text references public.users (id) on delete set null;
create index if not exists snowmen_user_id_idx on public.snowmen (user_id, created_at desc);
