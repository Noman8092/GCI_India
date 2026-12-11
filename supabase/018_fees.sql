-- GCI India: Fee tracking.  Run once in Supabase -> SQL Editor (after 004). Safe to re-run.
-- Admin gives a fee to one or many students, records every payment (cash / UPI / bank...), prints receipts and sends reminders.
-- A student can only read THEIR OWN fees and payments.
create sequence if not exists public.gci_receipt_seq;

create table if not exists public.gci_fees (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id int references public.courses(id) on delete set null,
  title text not null check (char_length(title) between 2 and 120),
  total_amount int not null check (total_amount between 0 and 10000000),
  discount int not null default 0 check (discount >= 0),
  due_date date,
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  check (discount <= total_amount)
);
create index if not exists gci_fees_user_idx on public.gci_fees (user_id);
create table if not exists public.gci_fee_payments (
  id bigint generated always as identity primary key,
  fee_id bigint not null references public.gci_fees(id) on delete cascade,
  amount int not null check (amount > 0 and amount <= 10000000),
  paid_on date not null default current_date,
  mode text not null default 'cash' check (mode in ('cash','upi','bank','online','cheque','other')),
  reference text not null default '' check (char_length(reference) <= 80),
  note text not null default '' check (char_length(note) <= 200),
  receipt_no text not null unique default ('R' || lpad(nextval('public.gci_receipt_seq')::text, 5, '0')),
  created_at timestamptz not null default now()
);
create index if not exists gci_fee_payments_fee_idx on public.gci_fee_payments (fee_id, paid_on);

alter table public.gci_fees enable row level security;
alter table public.gci_fee_payments enable row level security;
drop policy if exists "admin all fees" on public.gci_fees;
create policy "admin all fees" on public.gci_fees for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all fee payments" on public.gci_fee_payments;
create policy "admin all fee payments" on public.gci_fee_payments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "own fees read" on public.gci_fees;
create policy "own fees read" on public.gci_fees for select to authenticated using (user_id = auth.uid());
drop policy if exists "own fee payments read" on public.gci_fee_payments;
create policy "own fee payments read" on public.gci_fee_payments for select to authenticated
  using (exists (select 1 from public.gci_fees f where f.id = fee_id and f.user_id = auth.uid()));
revoke all on public.gci_fees, public.gci_fee_payments from anon;
grant select, insert, update, delete on public.gci_fees, public.gci_fee_payments to authenticated;
grant usage, select on sequence public.gci_receipt_seq to authenticated;
