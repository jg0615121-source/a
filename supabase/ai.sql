-- 제미나이 상담 사용량 제한 (서버 함수만 호출 가능)
create or replace function public.ai_quota(p_ip text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_n int; v_g int;
begin
  select count(*) into v_n from private.attempts where ip = p_ip and kind = 'ai' and at > now() - interval '1 hour';
  select count(*) into v_g from private.attempts where kind = 'ai' and at > now() - interval '1 day';
  if v_n >= 30 or v_g >= 1500 then return false; end if;
  insert into private.attempts(ip, kind, ok) values (p_ip, 'ai', true);
  return true;
end $$;
revoke execute on function public.ai_quota(text) from public, anon, authenticated;
grant execute on function public.ai_quota(text) to service_role;
