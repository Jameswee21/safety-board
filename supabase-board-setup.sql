-- ==========================================================
-- 안전보건현황판 : 비밀번호 편집 기능 설치 SQL
-- ----------------------------------------------------------
-- Supabase 대시보드 → 왼쪽 메뉴 SQL Editor → 이 파일 전체를
-- 복사해 붙여넣고 [Run] 을 한 번만 실행하면 됩니다.
--
-- 설치 후 초기 비밀번호 : safety2026
--   → 반드시 편집 화면의 [비밀번호 변경] 에서 바꿔 주세요.
--
-- ----------------------------------------------------------
-- [안심하고 실행하셔도 됩니다]
--  · 이 SQL은 board_content / board_secret 두 표와 board_ 로 시작하는
--    함수 3개만 새로 만듭니다.
--  · 기존의 reports(신고) · suggestions(건의) · app_settings(계정) ·
--    Storage(사진) 는 이 파일 어디에서도 언급하지 않습니다. 손대지 않습니다.
--  · 모두 'if not exists' 이므로 여러 번 실행해도 기존 내용이 지워지지 않습니다.
--  · 전체가 하나의 트랜잭션이라, 중간에 오류가 나면 아무것도 적용되지 않습니다.
--
--  ※ Supabase가 "destructive operations" 경고창을 띄울 수 있습니다.
--    이는 쿼리에 alter/update 같은 '단어'가 있으면 대상을 따지지 않고
--    무조건 띄우는 안내입니다. 여기서는 위의 새 표에만 적용됩니다.
-- ==========================================================

begin;

create extension if not exists pgcrypto with schema extensions;

-- ----------------------------------------------------------
-- 1) 게시판 내용 저장 테이블
--    section 하나당 한 줄. payload 에 해당 항목 전체가 들어갑니다.
-- ----------------------------------------------------------
create table if not exists board_content (
  section    text primary key,
  payload    jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by text
);

alter table board_content enable row level security;

-- 읽기는 누구나 가능해야 게시판이 보입니다.
-- (이미 있으면 그대로 두고, 없을 때만 만듭니다)
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'board_content'
      and policyname = 'board_content_select'
  ) then
    create policy "board_content_select" on board_content for select using (true);
  end if;
end
$$;

-- 쓰기 정책은 만들지 않습니다.
-- → 비밀번호를 확인하는 아래 함수(board_save)를 통해서만 저장됩니다.

-- ----------------------------------------------------------
-- 2) 비밀번호 보관 테이블 (해시로만 저장, 원문은 저장하지 않음)
--    정책을 하나도 만들지 않으므로 외부에서는 읽을 수 없습니다.
-- ----------------------------------------------------------
create table if not exists board_secret (
  id      int primary key default 1,
  pw_hash text not null,
  constraint board_secret_single check (id = 1)
);

alter table board_secret enable row level security;

insert into board_secret (id, pw_hash)
values (1, extensions.crypt('safety2026', extensions.gen_salt('bf')))
on conflict (id) do nothing;

-- ----------------------------------------------------------
-- 3) 비밀번호 확인
-- ----------------------------------------------------------
create or replace function board_check_pw(p_pw text)
returns boolean
language sql
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from board_secret
    where id = 1 and pw_hash = extensions.crypt(p_pw, pw_hash)
  );
$$;

-- ----------------------------------------------------------
-- 4) 내용 저장 (비밀번호가 맞을 때만 저장됨)
-- ----------------------------------------------------------
create or replace function board_save(p_section text, p_payload jsonb, p_pw text, p_by text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not board_check_pw(p_pw) then
    raise exception '비밀번호가 올바르지 않습니다.';
  end if;

  if p_section not in ('config', 'notices', 'accidents', 'education', 'links') then
    raise exception '알 수 없는 항목입니다: %', p_section;
  end if;

  insert into board_content (section, payload, updated_at, updated_by)
  values (p_section, p_payload, now(), nullif(btrim(coalesce(p_by, '')), ''))
  on conflict (section) do update
    set payload    = excluded.payload,
        updated_at = now(),
        updated_by = excluded.updated_by;
end;
$$;

-- ----------------------------------------------------------
-- 5) 비밀번호 변경
-- ----------------------------------------------------------
create or replace function board_set_pw(p_old text, p_new text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not board_check_pw(p_old) then
    raise exception '현재 비밀번호가 올바르지 않습니다.';
  end if;
  if length(coalesce(p_new, '')) < 6 then
    raise exception '새 비밀번호는 6자 이상이어야 합니다.';
  end if;
  update board_secret set pw_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = 1;
end;
$$;

-- ----------------------------------------------------------
-- 6) 익명 사용자(게시판 방문자)가 위 함수를 호출할 수 있도록 허용
--    테이블 직접 수정 권한은 주지 않습니다.
-- ----------------------------------------------------------
grant execute on function board_check_pw(text)             to anon, authenticated;
grant execute on function board_save(text, jsonb, text, text) to anon, authenticated;
grant execute on function board_set_pw(text, text)         to anon, authenticated;

commit;

-- ==========================================================
-- 설치 확인 : 아래를 따로 실행하면 true 가 나와야 합니다.
--   select board_check_pw('safety2026');
--
-- 기존 표가 그대로인지 확인 :
--   select count(*) from reports;
--   select count(*) from suggestions;
--
-- 되돌리기 (설치한 것만 깨끗이 지웁니다. 기존 표는 그대로) :
--   drop function if exists board_set_pw(text, text);
--   drop function if exists board_save(text, jsonb, text, text);
--   drop function if exists board_check_pw(text);
--   drop table    if exists board_content;
--   drop table    if exists board_secret;
-- ==========================================================
