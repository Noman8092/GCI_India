-- 010: run ONCE in Supabase -> SQL Editor (after 004_admin_and_courses.sql and 009_coupons.sql).
-- Adds:
--   1. public.gci_course_orders (UPI + QR + UTR course checkout orders with server-side price & coupon validation)
--   2. public.gci_create_course_order, gci_set_course_order_status, gci_grant_course RPCs (auto-unlocks enrollments)
--   3. public.gci_site_settings (Top Offer Announcement Bar + Admin-managed UPI ID & QR code)
-- Safe to re-run (idempotent).

-- ===================== 1. SITE SETTINGS (Top Offer Bar + UPI) =====================
create table if not exists public.gci_site_settings (
  id int primary key default 1 check (id = 1),
  ann_enabled boolean not null default true,
  ann_text text not null default '🎉 Special Offer: Use code GCI10 for 10% OFF or GCI20 for 20% OFF on courses!' check (char_length(ann_text) <= 220),
  ann_cta text not null default 'Browse Courses' check (char_length(ann_cta) <= 40),
  ann_href text not null default '/courses/' check (char_length(ann_href) <= 200),
  ann_bg text not null default '#1e3a8a' check (char_length(ann_bg) <= 30),
  upi_id text not null default '' check (char_length(upi_id) <= 100),
  upi_name text not null default 'GCI India' check (char_length(upi_name) <= 100),
  upi_qr_url text not null default '' check (char_length(upi_qr_url) <= 500),
  updated_at timestamptz not null default now()
);

insert into public.gci_site_settings (id) values (1) on conflict (id) do nothing;

alter table public.gci_site_settings enable row level security;
drop policy if exists "public read site settings" on public.gci_site_settings;
create policy "public read site settings" on public.gci_site_settings
  for select to anon, authenticated using (true);
drop policy if exists "admin manage site settings" on public.gci_site_settings;
create policy "admin manage site settings" on public.gci_site_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.gci_site_settings from anon, authenticated;
grant select on public.gci_site_settings to anon, authenticated;
grant insert, update on public.gci_site_settings to authenticated;

-- ===================== 2. COURSE ORDERS (UPI + UTR + Approval) =====================
create table if not exists public.gci_course_orders (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  course_ids int[] not null,
  course_titles text not null default '',
  name text not null default '' check (char_length(name) <= 100),
  mobile text not null default '' check (mobile = '' or mobile ~ '^[0-9]{10,15}$'),
  email text not null default '' check (char_length(email) <= 150),
  subtotal int not null check (subtotal >= 0),
  coupon_code text not null default '' check (char_length(coupon_code) <= 32),
  discount int not null default 0 check (discount >= 0),
  amount int not null check (amount >= 0),
  utr text not null default '' check (char_length(utr) <= 40),
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create index if not exists gci_course_orders_user_idx on public.gci_course_orders (user_id, created_at desc);
create index if not exists gci_course_orders_status_idx on public.gci_course_orders (status, created_at desc);

alter table public.gci_course_orders enable row level security;

drop policy if exists "own course orders read" on public.gci_course_orders;
create policy "own course orders read" on public.gci_course_orders
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "cancel pending course order" on public.gci_course_orders;
create policy "cancel pending course order" on public.gci_course_orders
  for delete to authenticated using ((user_id = auth.uid() and status = 'pending') or public.is_admin());

drop policy if exists "admin manage course orders" on public.gci_course_orders;
create policy "admin manage course orders" on public.gci_course_orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

revoke all on public.gci_course_orders from anon, authenticated;
grant select, delete on public.gci_course_orders to authenticated;
grant insert, update on public.gci_course_orders to authenticated;

-- Student submits a course order (server computes real subtotal & coupon discount)
create or replace function public.gci_create_course_order(
  p_course_ids int[],
  p_coupon_code text default '',
  p_name text default '',
  p_mobile text default '',
  p_utr text default ''
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_ids int[];
  v_titles text;
  v_sub int := 0;
  v_disc int := 0;
  v_code text := upper(regexp_replace(trim(coalesce(p_coupon_code, '')), '\s+', '', 'g'));
  v_cp jsonb;
  v_utr text := regexp_replace(trim(coalesce(p_utr, '')), '\s+', '', 'g');
  v_mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g');
  v_name text := left(trim(coalesce(p_name, '')), 100);
  v_oid bigint;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Please log in to place an order.');
  end if;
  if char_length(v_name) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Please enter your full name.');
  end if;
  if not (v_mob ~ '^[6-9][0-9]{9}$') then
    return jsonb_build_object('ok', false, 'error', 'Please enter a valid 10-digit mobile number.');
  end if;
  if not (v_utr ~ '^[A-Za-z0-9\-]{6,40}$') then
    return jsonb_build_object('ok', false, 'error', 'Please enter a valid UPI reference (UTR) number (6–40 characters).');
  end if;

  select array_agg(id order by id), string_agg(title, ', ' order by id), coalesce(sum(price), 0)
    into v_ids, v_titles, v_sub
    from public.courses
   where id = any(coalesce(p_course_ids, '{}'::int[]))
     and published = true
     and price > 0;

  if v_ids is null or array_length(v_ids, 1) is null or v_sub <= 0 then
    return jsonb_build_object('ok', false, 'error', 'No valid paid courses found in your cart.');
  end if;

  if v_code <> '' then
    select public.gci_validate_coupon(v_code, v_sub, v_ids::bigint[]) into v_cp;
    if coalesce((v_cp->>'ok')::boolean, false) then
      v_disc := coalesce((v_cp->>'discount')::int, 0);
      v_code := coalesce(v_cp->>'code', v_code);
      perform public.gci_redeem_coupon(v_code);
    else
      v_code := '';
      v_disc := 0;
    end if;
  end if;

  select coalesce(email, '') into v_email from auth.users where id = v_uid;

  insert into public.gci_course_orders (
    user_id, course_ids, course_titles, name, mobile, email,
    subtotal, coupon_code, discount, amount, utr, status
  ) values (
    v_uid, v_ids, coalesce(v_titles, ''), v_name, v_mob, v_email,
    v_sub, v_code, v_disc, greatest(v_sub - v_disc, 0), v_utr, 'pending'
  ) returning id into v_oid;

  return jsonb_build_object('ok', true, 'id', v_oid, 'amount', greatest(v_sub - v_disc, 0), 'discount', v_disc, 'coupon_code', v_code);
end $$;

revoke all on function public.gci_create_course_order(int[], text, text, text, text) from public, anon;
grant execute on function public.gci_create_course_order(int[], text, text, text, text) to authenticated;

-- Admin approves or rejects a course order (approval auto-enrolls student in all courses in the order)
create or replace function public.gci_set_course_order_status(
  p_order_id bigint,
  p_status text,
  p_note text default ''
) returns text language plpgsql security definer set search_path = public as $$
declare
  o public.gci_course_orders;
  cid int;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_status not in ('pending', 'paid', 'rejected') then raise exception 'invalid status'; end if;

  select * into o from public.gci_course_orders where id = p_order_id;
  if not found then return 'Order not found'; end if;

  update public.gci_course_orders
     set status = p_status,
         approved_at = case when p_status = 'paid' then now() else null end,
         admin_note = case when p_status = 'paid' then '' else left(trim(coalesce(p_note, '')), 480) end
   where id = p_order_id;

  if p_status = 'paid' then
    foreach cid in array o.course_ids loop
      insert into public.enrollments (user_id, course_id, source)
      values (o.user_id, cid, 'upi')
      on conflict (user_id, course_id) do nothing;
    end loop;
    return 'Unlocked';
  elsif p_status = 'rejected' then
    foreach cid in array o.course_ids loop
      if not exists (
        select 1 from public.gci_course_orders other
         where other.id <> o.id
           and other.user_id = o.user_id
           and other.status = 'paid'
           and cid = any(other.course_ids)
      ) then
        delete from public.enrollments
         where user_id = o.user_id and course_id = cid and source in ('upi', 'admin');
      end if;
    end loop;
    return 'Updated';
  end if;

  return 'Updated';
end $$;

revoke all on function public.gci_set_course_order_status(bigint, text, text) from public, anon;
grant execute on function public.gci_set_course_order_status(bigint, text, text) to authenticated;

-- Admin direct unlock: grant a paid course to any student by email (e.g. WhatsApp payment)
create or replace function public.gci_grant_course(p_email text, p_course_id int)
returns text language plpgsql security definer set search_path = public as $$
declare
  uid uuid;
  cr public.courses;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'No user with that email. Ask them to sign up first.'; end if;
  select * into cr from public.courses where id = p_course_id;
  if not found then return 'Course not found'; end if;
  if exists (select 1 from public.enrollments where user_id = uid and course_id = p_course_id) then
    return 'Already enrolled';
  end if;
  insert into public.enrollments (user_id, course_id, source) values (uid, p_course_id, 'admin')
  on conflict (user_id, course_id) do nothing;
  insert into public.gci_course_orders (user_id, course_ids, course_titles, name, email, subtotal, discount, amount, utr, status, admin_note, approved_at)
  values (uid, array[p_course_id], cr.title, coalesce((select full_name from public.profiles where id = uid), ''), lower(trim(p_email)), cr.price, 0, cr.price, 'ADMIN-GRANT', 'paid', 'Unlocked by admin', now());
  return 'Unlocked';
end $$;

revoke all on function public.gci_grant_course(text, int) from public, anon;
grant execute on function public.gci_grant_course(text, int) to authenticated;

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
