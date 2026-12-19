-- 인스타그램 아이디와 "마음 보내기". Supabase 대시보드 > SQL Editor 에서 한 번 실행하세요. 여러 번 실행해도 안전합니다.
-- 서버 함수(api/*)만 SUPABASE_SERVICE_ROLE_KEY 로 읽고 쓴다.

-- 인스타그램 아이디: 조회 응답(4번)과 후보(6번)에는 넣지 않고, 서로 마음을 보낸 상대에게만 보인다
alter table public.snowmen add column if not exists instagram text
  check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$');

-- 마음: from 이 to 에게 보냄. 양방향이 모두 있으면 연결(matched)
create table if not exists public.hearts (
  from_id    text not null references public.snowmen (id) on delete cascade,
  to_id      text not null references public.snowmen (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (from_id, to_id),
  check (from_id <> to_id)
);

-- 받은 마음 조회
create index if not exists hearts_to_idx on public.hearts (to_id, created_at desc);

-- RLS 는 켜고 정책은 만들지 않는다 (anon 키로 접근 불가, service_role 만).
alter table public.hearts enable row level security;
