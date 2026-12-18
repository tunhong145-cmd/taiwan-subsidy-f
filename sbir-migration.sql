-- 仅用于已启用多投手功能的 F 项目。请在发布新页面之前完整执行。
-- 保留原有订单、投手设置和函数权限。回退旧页面时无需删除新字段。
begin;

-- 确保替换的是原查询函数，避免在其他项目中意外创建带公开权限的函数。
do $$
begin
  if to_regprocedure('public.get_f_page_leads_page(text,text,integer,integer,text,text,timestamptz,timestamptz,timestamptz,timestamptz)') is null then
    raise exception 'Missing F project multi-page query function';
  end if;
end;
$$;

-- SBIR 表单新增独立列，旧订单可保留空值。只检查新表单，不改写客户原文。
alter table public.f_subsidy_leads
  add column if not exists email text,
  add column if not exists message text;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.f_subsidy_leads'::regclass
      and conname = 'f_subsidy_leads_sbir_fields_check'
  ) then
    alter table public.f_subsidy_leads
      add constraint f_subsidy_leads_sbir_fields_check check (
        apply_type <> 'SBIR 補助諮詢' or (
          name ~ '[^[:space:]]' and char_length(name) <= 100
          and email ~ '[^[:space:]]' and char_length(email) <= 254
          and phone ~ '[^[:space:]]' and char_length(phone) <= 40
          and message ~ '[^[:space:]]' and char_length(message) <= 3000
          and warning_account in ('警示戶','非警示戶')
          and line_id ~ '[^[:space:]]' and char_length(line_id) <= 100
        ) is true
      ) not valid;
  end if;
end;
$$;

create or replace function public.get_f_page_leads_page(
  target_slug text, page_password text, p_page integer default 1, p_page_size integer default 100,
  p_search text default null, p_status text default null, p_from timestamptz default null,
  p_to timestamptz default null, p_today_from timestamptz default null, p_today_to timestamptz default null
)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare safe_page integer:=greatest(coalesce(p_page,1),1); safe_size integer:=least(greatest(coalesce(p_page_size,100),1),1000); result jsonb;
begin
  if not public.f_page_login(target_slug,page_password) then raise exception 'invalid password'; end if;
  with scope as (
    select l.* from public.f_subsidy_leads l where l.page_slug=target_slug
      and (p_from is null or l.created_at>=p_from) and (p_to is null or l.created_at<p_to)
      and (nullif(btrim(p_search),'') is null or concat_ws(' ',
        l.name,l.phone,l.line_id,l.id_number,l.payout_bank,l.residence,l.apply_type,l.apply_amount,
        l.email,l.message,l.warning_account
      ) ilike '%'||btrim(p_search)||'%')
  ), filtered as (select * from scope where nullif(btrim(p_status),'') is null or status=btrim(p_status)),
  page_rows as (select * from filtered order by created_at desc,id desc limit safe_size offset (safe_page-1)*safe_size)
  select jsonb_build_object(
    'rows',coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at desc,r.id desc) from page_rows r),'[]'::jsonb),
    'total',(select count(*) from filtered),
    'stats',jsonb_build_object('filtered',(select count(*) from filtered),'today',(select count(*) from scope where p_today_from is not null and p_today_to is not null and created_at>=p_today_from and created_at<p_today_to),'new',(select count(*) from scope where status='new'),'contacted',(select count(*) from scope where status='contacted'),'processing',(select count(*) from scope where status='processing'),'approved',(select count(*) from scope where status='approved'),'rejected',(select count(*) from scope where status='rejected'),'invalid',(select count(*) from scope where status='invalid'))
  ) into result;
  return result;
end;
$$;

notify pgrst, 'reload schema';
commit;
