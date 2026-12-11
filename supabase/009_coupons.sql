-- 009: run ONCE in Supabase -> SQL Editor (after 004_admin_and_courses.sql).
-- DYNAMIC COUPONS SYSTEM: percentage (%) and flat (₹) discount coupons managed from /admin/coupons.
-- Safe to re-run (idempotent).

create table if not exists public.gci_coupons (
  id bigint generated always as identity primary key,
  code text not null check (char_length(trim(code)) between 2 and 32),
  title text not null default '' check (char_length(title) <= 120),
  discount_type text not null default 'percent' check (discount_type in ('percent', 'flat')),
  discount_value int not null check (discount_value > 0),
  max_discount int not null default 0 check (max_discount >= 0),   -- for percent coupons: 0 = no cap
  min_amount int not null default 0 check (min_amount >= 0),       -- minimum cart subtotal in ₹ (0 = none)
  course_id bigint references public.courses(id) on delete set null, -- null = valid on all courses
  max_uses int not null default 0 check (max_uses >= 0),           -- 0 = unlimited
  used_count int not null default 0 check (used_count >= 0),
  expires_at timestamptz,                                          -- null = never expires
  show_in_cart boolean not null default true,                      -- show as one-click offer pill in cart
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint gci_coupons_percent_cap check (discount_type <> 'percent' or discount_value <= 100)
);

create unique index if not exists gci_coupons_code_upper_key on public.gci_coupons (upper(trim(code)));

create or replace function public.gci_coupons_before_write() returns trigger language plpgsql as $$
begin
  new.code := upper(regexp_replace(trim(new.code), '\s+', '', 'g'));
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists gci_coupons_before_write on public.gci_coupons;
create trigger gci_coupons_before_write
before insert or update on public.gci_coupons
for each row execute function public.gci_coupons_before_write();

alter table public.gci_coupons enable row level security;

drop policy if exists "public read active coupons" on public.gci_coupons;
create policy "public read active coupons" on public.gci_coupons
for select to anon, authenticated
using (
  public.is_admin()
  or (
    active = true
    and show_in_cart = true
    and (expires_at is null or expires_at > now())
    and (max_uses = 0 or used_count < max_uses)
  )
);

drop policy if exists "admin manage coupons" on public.gci_coupons;
create policy "admin manage coupons" on public.gci_coupons
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

revoke all on public.gci_coupons from anon, authenticated;
grant select on public.gci_coupons to anon, authenticated;
grant insert, update, delete on public.gci_coupons to authenticated;

-- Validate any coupon code (including private coupons where show_in_cart = false)
create or replace function public.gci_validate_coupon(
  p_code text,
  p_subtotal int,
  p_course_ids bigint[] default '{}'::bigint[]
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  c public.gci_coupons;
  v_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));
  v_eligible int := greatest(coalesce(p_subtotal, 0), 0);
  v_discount int := 0;
begin
  if v_code = '' then
    return jsonb_build_object('ok', false, 'error', 'Please enter a coupon code.');
  end if;

  select * into c from public.gci_coupons where upper(trim(code)) = v_code limit 1;
  if not found or not c.active then
    return jsonb_build_object('ok', false, 'error', 'Invalid or inactive coupon code.');
  end if;

  if c.expires_at is not null and c.expires_at <= now() then
    return jsonb_build_object('ok', false, 'error', 'This coupon has expired.');
  end if;

  if c.max_uses > 0 and c.used_count >= c.max_uses then
    return jsonb_build_object('ok', false, 'error', 'This coupon usage limit has been reached.');
  end if;

  if c.course_id is not null then
    if not (c.course_id = any(coalesce(p_course_ids, '{}'::bigint[]))) then
      return jsonb_build_object('ok', false, 'error', 'This coupon is valid only for a specific course.');
    end if;
    select coalesce(price, 0) into v_eligible from public.courses where id = c.course_id;
  end if;

  if c.min_amount > 0 and coalesce(p_subtotal, 0) < c.min_amount then
    return jsonb_build_object('ok', false, 'error', 'Minimum cart amount of ₹' || c.min_amount || ' is required for this coupon.');
  end if;

  if c.discount_type = 'percent' then
    v_discount := round((v_eligible::numeric * c.discount_value) / 100.0)::int;
    if c.max_discount > 0 and v_discount > c.max_discount then
      v_discount := c.max_discount;
    end if;
  else
    v_discount := least(c.discount_value, v_eligible);
  end if;

  v_discount := greatest(0, least(v_discount, greatest(coalesce(p_subtotal, 0), 0)));

  return jsonb_build_object(
    'ok', true,
    'id', c.id,
    'code', c.code,
    'title', c.title,
    'discount_type', c.discount_type,
    'discount_value', c.discount_value,
    'max_discount', c.max_discount,
    'min_amount', c.min_amount,
    'course_id', c.course_id,
    'discount', v_discount,
    'final_total', greatest(coalesce(p_subtotal, 0) - v_discount, 0)
  );
end $$;

revoke all on function public.gci_validate_coupon(text, int, bigint[]) from public;
grant execute on function public.gci_validate_coupon(text, int, bigint[]) to anon, authenticated;

-- Increment coupon usage count upon checkout
create or replace function public.gci_redeem_coupon(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '\s+', '', 'g'));
begin
  if auth.uid() is null or v_code = '' then return false; end if;
  update public.gci_coupons
     set used_count = used_count + 1
   where upper(trim(code)) = v_code
     and active = true
     and (expires_at is null or expires_at > now())
     and (max_uses = 0 or used_count < max_uses);
  return found;
end $$;

revoke all on function public.gci_redeem_coupon(text) from public, anon;
grant execute on function public.gci_redeem_coupon(text) to authenticated;

-- Starter coupons (you can edit, disable, or delete these anytime from /admin/coupons)
insert into public.gci_coupons (code, title, discount_type, discount_value, max_discount, min_amount, show_in_cart, active)
values
  ('GCI10', 'Flat 10% off on all courses', 'percent', 10, 0, 0, true, true),
  ('GCI20', 'Special 20% off (min cart ₹999)', 'percent', 20, 500, 999, true, true),
  ('GCI100', 'Flat ₹100 off on any paid course', 'flat', 100, 0, 499, true, true)
on conflict do nothing;

-- Reload PostgREST schema cache so RPC works immediately
notify pgrst, 'reload schema';
