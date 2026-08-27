-- ==========================================================
-- 안전보건현황판 : 자료실 기능 설치 SQL
-- ----------------------------------------------------------
-- Supabase 대시보드 → SQL Editor 에 전체를 붙여넣고 [Run] 을
-- 한 번만 실행하면 됩니다.
--
-- ※ supabase-board-setup.sql 을 먼저 실행해 주세요.
--   (비밀번호 확인 함수 board_check_pw 를 여기서 함께 씁니다)
--
-- ----------------------------------------------------------
-- [안심하고 실행하셔도 됩니다]
--  · 새로 만드는 것 : board_resources 표 1개, board_resource_ 함수 2개,
--                     board-files 라는 이름의 파일 보관함(버킷) 1개
--  · 기존의 reports(신고) · suggestions(건의) · app_settings(계정) 과
--    기존 사진 보관함(report-photos) 은 건드리지 않습니다.
--  · 모두 'if not exists' 이므로 여러 번 실행해도 안전합니다.
--  · 전체가 하나의 트랜잭션이라, 오류가 나면 아무것도 적용되지 않습니다.
-- ==========================================================

begin;

-- ----------------------------------------------------------
-- 1) 자료 목록 표
--    kind : 'file'(올린 파일) / 'link'(바깥 주소) / 'post'(글만)
-- ----------------------------------------------------------
create table if not exists board_resources (
  id          uuid primary key default gen_random_uuid(),
  category    text not null default '기타',
  kind        text not null default 'file',
  title       text not null,
  description text,
  file_url    text,
  file_name   text,
  file_size   bigint,
  link_url    text,
  body        text,
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  updated_by  text
);

alter table board_resources enable row level security;

-- 읽기는 누구나 (자료실 화면 표시용). 쓰기 정책은 만들지 않습니다.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename  = 'board_resources'
      and policyname = 'board_resources_select'
  ) then
    create policy "board_resources_select" on board_resources for select using (true);
  end if;
end
$$;

-- ----------------------------------------------------------
-- 2) 자료 등록 · 수정 (비밀번호가 맞을 때만)
-- ----------------------------------------------------------
create or replace function board_resource_save(p_id uuid, p_row jsonb, p_pw text, p_by text)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_id uuid;
begin
  if not board_check_pw(p_pw) then
    raise exception '비밀번호가 올바르지 않습니다.';
  end if;
  if coalesce(btrim(p_row->>'title'), '') = '' then
    raise exception '제목을 입력해 주세요.';
  end if;

  if p_id is null then
    insert into board_resources (category, kind, title, description,
                                 file_url, file_name, file_size, link_url, body,
                                 sort_order, updated_by)
    values (coalesce(nullif(btrim(p_row->>'category'), ''), '기타'),
            coalesce(nullif(btrim(p_row->>'kind'), ''), 'file'),
            btrim(p_row->>'title'),
            p_row->>'description',
            nullif(btrim(coalesce(p_row->>'file_url', '')), ''),
            nullif(btrim(coalesce(p_row->>'file_name', '')), ''),
            nullif(p_row->>'file_size', '')::bigint,
            nullif(btrim(coalesce(p_row->>'link_url', '')), ''),
            p_row->>'body',
            coalesce(nullif(p_row->>'sort_order', '')::int, 0),
            nullif(btrim(coalesce(p_by, '')), ''))
    returning id into v_id;
  else
    update board_resources set
      category    = coalesce(nullif(btrim(p_row->>'category'), ''), '기타'),
      kind        = coalesce(nullif(btrim(p_row->>'kind'), ''), 'file'),
      title       = btrim(p_row->>'title'),
      description = p_row->>'description',
      file_url    = nullif(btrim(coalesce(p_row->>'file_url', '')), ''),
      file_name   = nullif(btrim(coalesce(p_row->>'file_name', '')), ''),
      file_size   = nullif(p_row->>'file_size', '')::bigint,
      link_url    = nullif(btrim(coalesce(p_row->>'link_url', '')), ''),
      body        = p_row->>'body',
      sort_order  = coalesce(nullif(p_row->>'sort_order', '')::int, 0),
      updated_at  = now(),
      updated_by  = nullif(btrim(coalesce(p_by, '')), '')
    where id = p_id
    returning id into v_id;

    if v_id is null then
      raise exception '수정할 자료를 찾지 못했습니다.';
    end if;
  end if;

  return v_id;
end;
$$;

-- ----------------------------------------------------------
-- 3) 자료 삭제 (비밀번호가 맞을 때만)
-- ----------------------------------------------------------
create or replace function board_resource_delete(p_id uuid, p_pw text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not board_check_pw(p_pw) then
    raise exception '비밀번호가 올바르지 않습니다.';
  end if;
  delete from board_resources where id = p_id;
end;
$$;

grant execute on function board_resource_save(uuid, jsonb, text, text) to anon, authenticated;
grant execute on function board_resource_delete(uuid, text)            to anon, authenticated;

commit;

-- ==========================================================
-- 4) 파일 보관함(버킷) 만들기
-- ----------------------------------------------------------
-- 아래는 Supabase 대시보드에서 클릭으로 만드는 편이 마음 편합니다.
--
--   Storage → [New bucket]
--     Name          : board-files
--     Public bucket : 켜기 (게시판 방문자가 내려받아야 하므로)
--     [Save]
--
--   그 다음 Storage → board-files → Policies → [New policy]
--     → "For full customization" 선택
--     Policy name : board_files_insert
--     Allowed operation : INSERT 체크
--     Target roles : anon
--     WITH CHECK : bucket_id = 'board-files'
--     [Review] → [Save]
--
-- SQL로 한 번에 하고 싶으시면 아래 주석(--)을 지우고 실행하세요.
-- (storage 스키마를 건드리므로, 대시보드 방식이 더 안전하게 느껴지신다면
--  위의 클릭 방식을 권합니다. 두 방법의 결과는 같습니다.)
-- ----------------------------------------------------------
-- insert into storage.buckets (id, name, public)
-- values ('board-files', 'board-files', true)
-- on conflict (id) do nothing;
--
-- do $$
-- begin
--   if not exists (select 1 from pg_policies
--                  where schemaname = 'storage' and tablename = 'objects'
--                    and policyname = 'board_files_insert') then
--     create policy "board_files_insert" on storage.objects
--       for insert with check (bucket_id = 'board-files');
--   end if;
--   if not exists (select 1 from pg_policies
--                  where schemaname = 'storage' and tablename = 'objects'
--                    and policyname = 'board_files_select') then
--     create policy "board_files_select" on storage.objects
--       for select using (bucket_id = 'board-files');
--   end if;
-- end
-- $$;

-- ==========================================================
-- 설치 확인 :
--   select count(*) from board_resources;      -- 0 이 나오면 정상
--
-- 되돌리기 (설치한 것만 지웁니다. 기존 표는 그대로) :
--   drop function if exists board_resource_delete(uuid, text);
--   drop function if exists board_resource_save(uuid, jsonb, text, text);
--   drop table    if exists board_resources;
--   -- 버킷은 대시보드 Storage 에서 board-files 를 삭제하면 됩니다.
-- ==========================================================
