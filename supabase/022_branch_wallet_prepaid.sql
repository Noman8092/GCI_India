-- 022: Prepaid Branch Wallet & Per-Course HQ Franchise Admission Fee System.
-- Run ONCE in Supabase -> SQL Editor, AFTER 020 and 021. Safe to re-run.
--
-- Flow:
--   1. HQ sets a per-course franchise charge (courses.center_fee, e.g. CCC = ₹499, O Level = ₹599).
--   2. Branch pays HQ via HQ's UPI/QR and submits a recharge request (Amount + UTR).
--   3. HQ verifies the payment in /admin/wallet-requests and approves -> balance credits to gci_centers.wallet_balance.
--   4. Whenever a Branch submits a new admission (or approves an online admission), PostgreSQL atomically
--      checks wallet_balance >= center_fee, deducts the fee, and logs a debit entry in gci_center_wallet_txns.
--      If balance is insufficient, the admission is blocked at the database level.

-- ---------- 1. Schema additions ----------
alter table public.courses
  add column if not exists center_fee int not null default 0 check (center_fee >= 0);

alter table public.gci_centers
  add column if not exists wallet_balance int not null default 0 check (wallet_balance >= 0);

alter table public.gci_admissions
  add column if not exists hq_fee_charged int not null default 0 check (hq_fee_charged >= 0),
  add column if not exists wallet_charged boolean not null default false;

-- ---------- 2. Branch Wallet Recharge Requests ----------
create table if not exists public.gci_wallet_requests (
  id bigint generated always as identity primary key,
  center_id bigint not null references public.gci_centers(id) on delete cascade,
  amount int not null check (amount between 10 and 1000000),
  utr text not null check (char_length(utr) between 6 and 40),
  note text not null default '' check (char_length(note) <= 300),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 400),
  approved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists gci_wallet_requests_center_idx on public.gci_wallet_requests (center_id, created_at desc);
create index if not exists gci_wallet_requests_status_idx on public.gci_wallet_requests (status, created_at desc);

-- ---------- 3. Branch Wallet Passbook / Ledger ----------
create table if not exists public.gci_center_wallet_txns (
  id bigint generated always as identity primary key,
  center_id bigint not null references public.gci_centers(id) on delete cascade,
  txn_type text not null check (txn_type in ('credit', 'debit')),
  amount int not null check (amount > 0),
  balance_after int not null check (balance_after >= 0),
  ref_type text not null default 'manual' check (ref_type in ('recharge', 'admission', 'manual')),
  ref_id bigint,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now()
);
create index if not exists gci_wallet_txns_center_idx on public.gci_center_wallet_txns (center_id, created_at desc);

-- ---------- 4. Row Level Security ----------
alter table public.gci_wallet_requests enable row level security;
alter table public.gci_center_wallet_txns enable row level security;

drop policy if exists "admin all wallet requests" on public.gci_wallet_requests;
create policy "admin all wallet requests" on public.gci_wallet_requests for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "center read own wallet requests" on public.gci_wallet_requests;
create policy "center read own wallet requests" on public.gci_wallet_requests for select to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id());

drop policy if exists "admin all wallet txns" on public.gci_center_wallet_txns;
create policy "admin all wallet txns" on public.gci_center_wallet_txns for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop policy if exists "center read own wallet txns" on public.gci_center_wallet_txns;
create policy "center read own wallet txns" on public.gci_center_wallet_txns for select to authenticated
  using (public.is_center_admin() and center_id = public.my_center_id());

revoke all on public.gci_wallet_requests, public.gci_center_wallet_txns from anon;
grant select, insert, update, delete on public.gci_wallet_requests, public.gci_center_wallet_txns to authenticated;

-- ---------- 5. Internal atomic wallet debit helper ----------
create or replace function public.gci_debit_center_wallet(
  p_center_id bigint, p_amount int, p_ref_id bigint, p_note text
) returns int language plpgsql security definer set search_path = public as $$
declare
  v_bal int;
  v_new int;
begin
  if p_amount <= 0 then
    select wallet_balance into v_bal from public.gci_centers where id = p_center_id;
    return coalesce(v_bal, 0);
  end if;
  select wallet_balance into v_bal from public.gci_centers where id = p_center_id for update;
  if not found then raise exception 'GCI: Center not found.'; end if;
  if v_bal < p_amount then
    raise exception 'GCI: Insufficient wallet balance (Available: ₹%, Required: ₹%). Please recharge your branch wallet first.', v_bal, p_amount;
  end if;
  v_new := v_bal - p_amount;
  update public.gci_centers set wallet_balance = v_new where id = p_center_id;
  insert into public.gci_center_wallet_txns (center_id, txn_type, amount, balance_after, ref_type, ref_id, note)
  values (p_center_id, 'debit', p_amount, v_new, 'admission', p_ref_id, left(coalesce(p_note, 'Admission fee'), 300));
  return v_new;
end $$;

-- ---------- 6. Trigger: Auto-deduct HQ Franchise Fee when a Center Admin creates an admission ----------
create or replace function public.gci_admission_charge_wallet_trg_fn() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_fee int := 0;
begin
  -- Charge immediately when a Center Admin (not HQ Super Admin) directly submits a new admission
  if not public.is_admin() and new.center_id is not null and new.center_id = public.my_center_id() and not new.wallet_charged then
    if new.course_id is not null then
      select coalesce(center_fee, 0) into v_fee from public.courses where id = new.course_id;
    end if;
    if v_fee > 0 then
      perform public.gci_debit_center_wallet(
        new.center_id, v_fee, null,
        'Admission: ' || coalesce(new.full_name, 'Student') || ' · ' || coalesce(new.course_title, 'Course') || ' (' || coalesce(new.application_no, '') || ')'
      );
      new.hq_fee_charged := v_fee;
      new.wallet_charged := true;
    else
      new.wallet_charged := true;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists gci_admission_charge_wallet_trg on public.gci_admissions;
create trigger gci_admission_charge_wallet_trg before insert on public.gci_admissions
  for each row execute function public.gci_admission_charge_wallet_trg_fn();

-- ---------- 7. Update approval RPCs so online branch admissions also charge wallet on Branch Approval ----------
create or replace function public.gci_adm_set_status(p_id bigint, p_status text)
returns text language plpgsql security definer set search_path = public as $$
declare
  a public.gci_admissions;
  v_is_adm boolean := public.is_admin();
  v_cid bigint := public.my_center_id();
  v_cname text := 'Admin';
  v_fee int := 0;
begin
  if not v_is_adm and v_cid is null then raise exception 'GCI: Admins only.'; end if;
  if p_status not in ('pending', 'approved', 'rejected') then raise exception 'GCI: Invalid status.'; end if;
  select * into a from public.gci_admissions where id = p_id for update;
  if not found then return 'Admission not found'; end if;
  if not v_is_adm and (a.center_id is null or a.center_id <> v_cid) then
    raise exception 'GCI: You can only manage admissions belonging to your own branch.';
  end if;

  if not v_is_adm then
    select coalesce(owner_name, name, 'Center Admin') into v_cname from public.gci_centers where id = v_cid;
    -- Charge branch wallet if approving an online admission that hasn't been charged yet
    if p_status = 'approved' and not a.wallet_charged then
      if a.course_id is not null then
        select coalesce(center_fee, 0) into v_fee from public.courses where id = a.course_id;
      end if;
      if v_fee > 0 then
        perform public.gci_debit_center_wallet(
          v_cid, v_fee, a.id,
          'Admission approved: ' || coalesce(a.full_name, 'Student') || ' · ' || coalesce(a.course_title, 'Course') || ' (' || coalesce(a.application_no, '') || ')'
        );
      end if;
      update public.gci_admissions set hq_fee_charged = v_fee, wallet_charged = true where id = p_id;
    end if;
  end if;

  update public.gci_admissions set status = p_status,
    verified_by = case when p_status = 'approved' and verified_by = '' then v_cname else verified_by end,
    payment_status = case when p_status = 'approved' and payment_status <> 'verified' then 'verified' else payment_status end,
    payment_verified_at = case when p_status = 'approved' and payment_verified_at is null then now() else payment_verified_at end
   where id = p_id;

  if p_status = 'approved' and a.user_id is not null and a.course_id is not null then
    insert into public.enrollments (user_id, course_id, source) values (a.user_id, a.course_id, case when v_is_adm then 'admin' else 'center' end) on conflict (user_id, course_id) do nothing;
    return 'Approved and course unlocked';
  end if;
  return 'Updated';
end $$;

create or replace function public.gci_set_course_order_status(p_order_id bigint, p_status text, p_note text default '')
returns text language plpgsql security definer set search_path = public as $$
declare
  o public.gci_course_orders; cid int; adm public.gci_admissions;
  v_is_adm boolean := public.is_admin();
  v_my_cid bigint := public.my_center_id();
  v_vby text := 'Payment verified';
  v_fee int := 0;
begin
  if not v_is_adm and v_my_cid is null then raise exception 'GCI: Admins only.'; end if;
  if p_status not in ('pending', 'paid', 'rejected') then raise exception 'GCI: Invalid status.'; end if;
  select * into o from public.gci_course_orders where id = p_order_id;
  if not found then return 'Order not found'; end if;
  if not v_is_adm and (o.center_id is null or o.center_id <> v_my_cid) then
    raise exception 'GCI: You can only verify payments for your own branch students.';
  end if;
  if not v_is_adm then
    select coalesce(owner_name, name, 'Branch verified') into v_vby from public.gci_centers where id = v_my_cid;
  end if;

  select * into adm from public.gci_admissions where id = o.admission_id for update;

  -- If Branch Admin verifies payment for an uncharged branch admission, deduct course franchise fee atomically
  if p_status = 'paid' and not v_is_adm and adm.id is not null and not adm.wallet_charged then
    select coalesce(sum(c.center_fee), 0) into v_fee from public.courses c where c.id = any(o.course_ids);
    if v_fee > 0 then
      perform public.gci_debit_center_wallet(
        v_my_cid, v_fee, adm.id,
        'Course order verified: ' || coalesce(o.name, 'Student') || ' · ' || coalesce(o.course_titles, 'Course') || ' (' || coalesce(o.application_no, '') || ')'
      );
    end if;
    update public.gci_admissions set hq_fee_charged = v_fee, wallet_charged = true where id = adm.id;
  end if;

  update public.gci_course_orders set status = p_status,
         approved_at = case when p_status = 'paid' then now() else null end,
         admin_note = case when p_status = 'paid' then '' else left(trim(coalesce(p_note, '')), 480) end
   where id = p_order_id;

  if p_status = 'paid' then
    foreach cid in array o.course_ids loop
      insert into public.enrollments (user_id, course_id, source) values (o.user_id, cid, case when v_is_adm then 'upi' else 'center' end) on conflict (user_id, course_id) do nothing;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set status = 'approved', payment_status = 'verified', amount_paid = o.amount, payment_verified_at = now(), order_id = o.id,
             verified_by = case when verified_by = '' then v_vby else verified_by end,
             valid_upto = coalesce(valid_upto, (date_trunc('month', (now() at time zone 'Asia/Kolkata')::date + interval '6 months') + interval '1 month - 1 day')::date)
       where id = adm.id;
    end if;
    return 'Unlocked';
  elsif p_status = 'rejected' then
    foreach cid in array o.course_ids loop
      if not exists (select 1 from public.gci_course_orders other where other.id <> o.id and other.user_id = o.user_id and other.status = 'paid' and cid = any(other.course_ids)) then
        delete from public.enrollments where user_id = o.user_id and course_id = cid and source in ('upi', 'admin', 'center');
      end if;
    end loop;
    if adm.id is not null then
      update public.gci_admissions set payment_status = 'rejected', payment_verified_at = null,
             status = case when certificate_id is null and status = 'approved' then 'pending' else status end
       where id = adm.id;
    end if;
    return 'Updated';
  else
    if adm.id is not null then update public.gci_admissions set payment_status = 'submitted', payment_verified_at = null where id = adm.id and payment_status <> 'verified'; end if;
  end if;
  return 'Updated';
end $$;

-- ---------- 8. Branch submits a Wallet Recharge Request (after paying HQ's UPI/QR) ----------
create or replace function public.gci_center_request_recharge(p_amount int, p_utr text, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  cid bigint := public.my_center_id();
  v_utr text := regexp_replace(trim(coalesce(p_utr, '')), '\s+', '', 'g');
  r public.gci_wallet_requests;
begin
  if cid is null then raise exception 'GCI: Only approved centers can recharge their wallet.'; end if;
  if p_amount is null or p_amount < 10 or p_amount > 1000000 then
    raise exception 'GCI: Enter a valid recharge amount (₹10 to ₹10,00,000).';
  end if;
  if v_utr !~ '^[A-Za-z0-9\-]{6,40}$' then
    raise exception 'GCI: Enter a valid 6–40 character UPI Reference / UTR number.';
  end if;
  if exists (select 1 from public.gci_wallet_requests where upper(utr) = upper(v_utr) and status in ('pending', 'approved')) then
    raise exception 'GCI: This UTR number has already been submitted.';
  end if;
  insert into public.gci_wallet_requests (center_id, amount, utr, note, status)
  values (cid, p_amount, v_utr, left(trim(coalesce(p_note, '')), 300), 'pending')
  returning * into r;
  return to_jsonb(r);
end $$;

-- ---------- 9. HQ Super Admin approves or rejects a Branch Wallet Recharge Request ----------
create or replace function public.gci_admin_handle_recharge(p_req_id bigint, p_status text, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  req public.gci_wallet_requests;
  v_bal int;
  v_new int;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can approve wallet recharges.'; end if;
  if p_status not in ('approved', 'rejected') then raise exception 'GCI: Invalid status.'; end if;
  select * into req from public.gci_wallet_requests where id = p_req_id for update;
  if not found then raise exception 'GCI: Recharge request not found.'; end if;
  if req.status <> 'pending' then raise exception 'GCI: This recharge request is already processed (%).', req.status; end if;

  if p_status = 'approved' then
    select wallet_balance into v_bal from public.gci_centers where id = req.center_id for update;
    v_new := coalesce(v_bal, 0) + req.amount;
    update public.gci_centers set wallet_balance = v_new where id = req.center_id;
    update public.gci_wallet_requests set status = 'approved', approved_at = now(), admin_note = left(trim(coalesce(p_note, '')), 400) where id = p_req_id;
    insert into public.gci_center_wallet_txns (center_id, txn_type, amount, balance_after, ref_type, ref_id, note)
    values (req.center_id, 'credit', req.amount, v_new, 'recharge', req.id, 'Wallet recharge approved (UTR: ' || req.utr || ')');
    return jsonb_build_object('ok', true, 'status', 'approved', 'balance', v_new);
  else
    update public.gci_wallet_requests set status = 'rejected', admin_note = left(trim(coalesce(p_note, '')), 400) where id = p_req_id;
    return jsonb_build_object('ok', true, 'status', 'rejected');
  end if;
end $$;

-- ---------- 10. HQ Super Admin manually credits or debits a Branch Wallet ----------
create or replace function public.gci_admin_adjust_wallet(p_center_id bigint, p_type text, p_amount int, p_note text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_bal int;
  v_new int;
begin
  if not public.is_admin() then raise exception 'GCI: Only Super Admins can adjust branch wallets.'; end if;
  if p_type not in ('credit', 'debit') then raise exception 'GCI: Invalid transaction type.'; end if;
  if p_amount is null or p_amount < 1 or p_amount > 1000000 then raise exception 'GCI: Enter a valid amount.'; end if;
  select wallet_balance into v_bal from public.gci_centers where id = p_center_id for update;
  if not found then raise exception 'GCI: Center not found.'; end if;
  if p_type = 'debit' and v_bal < p_amount then
    raise exception 'GCI: Branch only has ₹% in wallet; cannot debit ₹%.', v_bal, p_amount;
  end if;
  v_new := case when p_type = 'credit' then v_bal + p_amount else v_bal - p_amount end;
  update public.gci_centers set wallet_balance = v_new where id = p_center_id;
  insert into public.gci_center_wallet_txns (center_id, txn_type, amount, balance_after, ref_type, note)
  values (p_center_id, p_type, p_amount, v_new, 'manual', left(coalesce(nullif(trim(p_note), ''), 'HQ manual ' || p_type), 300));
  return jsonb_build_object('ok', true, 'balance', v_new);
end $$;

-- ---------- 11. Permissions ----------
revoke all on function public.gci_debit_center_wallet(bigint, int, bigint, text) from public, anon, authenticated;
revoke all on function public.gci_center_request_recharge(int, text, text) from public, anon;
grant execute on function public.gci_center_request_recharge(int, text, text) to authenticated;

revoke all on function public.gci_admin_handle_recharge(bigint, text, text) from public, anon;
grant execute on function public.gci_admin_handle_recharge(bigint, text, text) to authenticated;

revoke all on function public.gci_admin_adjust_wallet(bigint, text, int, text) from public, anon;
grant execute on function public.gci_admin_adjust_wallet(bigint, text, int, text) to authenticated;

revoke all on function public.gci_adm_set_status(bigint, text) from public, anon;
grant execute on function public.gci_adm_set_status(bigint, text) to authenticated;

revoke all on function public.gci_set_course_order_status(bigint, text, text) from public, anon;
grant execute on function public.gci_set_course_order_status(bigint, text, text) to authenticated;

notify pgrst, 'reload schema';
