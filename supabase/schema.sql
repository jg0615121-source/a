-- 절미와딱지 · 충주 펫마트 데이터베이스
-- Supabase SQL Editor에서 한 번 실행하면 됩니다. 여러 번 실행해도 안전합니다.

create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- 매장 데이터 (상품·공지·매장 정보) : 한 줄짜리 JSON
create table if not exists public.site (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 사장님이 올린 사진
create table if not exists public.images (
  id uuid primary key default gen_random_uuid(),
  data text not null,
  created_at timestamptz not null default now()
);

-- 손님이 등록한 우리 아이
create table if not exists public.pets (
  device text not null,
  pet_key text not null,
  info jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (device, pet_key)
);

-- 손님이 사장님께 보낸 상담·픽업·정기배송 문의 기록
create table if not exists public.requests (
  id bigserial primary key,
  kind text not null,
  body jsonb not null,
  created_at timestamptz not null default now()
);

-- 비밀번호(해시)와 시도 기록 : 바깥에서는 못 읽음
create table if not exists private.secrets (name text primary key, hash text not null);
create table if not exists private.attempts (ip text, kind text, ok boolean, at timestamptz not null default now());
create index if not exists attempts_idx on private.attempts (ip, kind, at);

alter table public.site enable row level security;
alter table public.images enable row level security;
alter table public.pets enable row level security;
alter table public.requests enable row level security;

revoke all on public.site, public.images, public.pets, public.requests from anon, authenticated;
grant select on public.site, public.images to anon, authenticated;

drop policy if exists site_read on public.site;
create policy site_read on public.site for select using (true);
drop policy if exists images_read on public.images;
create policy images_read on public.images for select using (true);

-- 반환형이 바뀐 함수는 먼저 지움
drop function if exists private.require_admin(text);
drop function if exists public.admin_set_pin(text, text, text);
drop function if exists public.admin_delete_request(text, bigint);

-- ---------- 내부 함수 ----------
create or replace function private.client_ip() returns text
language sql stable set search_path = '' as $$
  select coalesce(split_part(current_setting('request.headers', true)::json->>'x-forwarded-for', ',', 1), 'unknown');
$$;

create or replace function private.check_pin(p_kind text, p_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_ip text := private.client_ip(); v_fail int; v_ok boolean;
begin
  select count(*) into v_fail from private.attempts
   where ip = v_ip and kind = p_kind and ok = false and at > now() - interval '15 minutes';
  if v_fail >= 8 then raise exception 'too_many_attempts'; end if;
  select exists(select 1 from private.secrets where name = p_kind and hash = p_hash) into v_ok;
  insert into private.attempts(ip, kind, ok) values (v_ip, p_kind, v_ok);
  delete from private.attempts where at < now() - interval '1 day';
  return v_ok;
end $$;

-- 틀린 번호는 예외 대신 false 를 돌려줘야 시도 기록이 지워지지 않음
create or replace function private.require_admin(p_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  return private.check_pin('admin', p_hash);
end $$;

create or replace function private.rate(p_kind text, p_max int) returns void
language plpgsql security definer set search_path = '' as $$
declare v_ip text := private.client_ip(); v_n int;
begin
  select count(*) into v_n from private.attempts where ip = v_ip and kind = p_kind and at > now() - interval '1 hour';
  if v_n >= p_max then raise exception 'slow_down'; end if;
  insert into private.attempts(ip, kind, ok) values (v_ip, p_kind, true);
end $$;

-- ---------- 사장님용 ----------
create or replace function public.admin_check(pin_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin return private.check_pin('admin', pin_hash); end $$;

create or replace function public.admin_save(pin_hash text, new_data jsonb) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_at timestamptz := now();
begin
  if not private.require_admin(pin_hash) then return null; end if;
  if length(new_data::text) > 900000 then raise exception 'too_big'; end if;
  insert into public.site(id, data, updated_at) values (1, new_data, v_at)
  on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at;
  return v_at;
end $$;

create or replace function public.admin_put_image(pin_hash text, img text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not private.require_admin(pin_hash) then return null; end if;
  if img !~ '^data:image/(jpeg|png|webp);base64,' or length(img) > 600000 then raise exception 'bad_image'; end if;
  insert into public.images(data) values (img) returning id into v_id;
  return v_id;
end $$;

create or replace function public.admin_set_pin(pin_hash text, which text, new_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.require_admin(pin_hash) then return false; end if;
  if which not in ('admin', 'stamp') or new_hash !~ '^[0-9a-f]{64}$' then raise exception 'bad_input'; end if;
  insert into private.secrets(name, hash) values (which, new_hash)
  on conflict (name) do update set hash = excluded.hash;
  return true;
end $$;

create or replace function public.admin_inbox(pin_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not private.require_admin(pin_hash) then return null; end if;
  return jsonb_build_object(
    'pets', coalesce((select jsonb_agg(jsonb_build_object('info', info, 'at', updated_at) order by updated_at desc) from public.pets), '[]'::jsonb),
    'requests', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'body', body, 'at', created_at) order by created_at desc)
                          from (select * from public.requests order by created_at desc limit 300) r), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_delete_request(pin_hash text, req_id bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not private.require_admin(pin_hash) then return false; end if;
  delete from public.requests where id = req_id;
  return true;
end $$;

-- ---------- 손님용 ----------
create or replace function public.stamp_check(pin_hash text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin return private.check_pin('stamp', pin_hash); end $$;

create or replace function public.save_pet(device text, pet_key text, info jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if length(device) < 16 or length(device) > 64 or length(pet_key) > 64 or length(info::text) > 4000 then raise exception 'bad_input'; end if;
  perform private.rate('pet', 60);
  insert into public.pets(device, pet_key, info, updated_at) values (device, pet_key, info, now())
  on conflict on constraint pets_pkey do update set info = excluded.info, updated_at = now();
end $$;

create or replace function public.delete_pet(device text, pet_key text) returns void
language sql security definer set search_path = '' as $$
  delete from public.pets p where p.device = delete_pet.device and p.pet_key = delete_pet.pet_key;
$$;

create or replace function public.send_request(kind text, body jsonb) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if kind not in ('consult', 'pickup', 'subscribe', 'pet', 'general') or length(body::text) > 6000 then raise exception 'bad_input'; end if;
  perform private.rate('req', 40);
  insert into public.requests(kind, body) values (kind, body);
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.admin_check, public.admin_save, public.admin_put_image, public.admin_set_pin,
  public.admin_inbox, public.admin_delete_request, public.stamp_check, public.save_pet, public.delete_pet, public.send_request from public;
grant execute on function public.admin_check, public.admin_save, public.admin_put_image, public.admin_set_pin,
  public.admin_inbox, public.admin_delete_request, public.stamp_check, public.save_pet, public.delete_pet, public.send_request to anon, authenticated;
