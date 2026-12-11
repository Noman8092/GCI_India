-- 008: run ONCE in Supabase -> SQL Editor (after 004 and 007). PDF STORE: free and paid PDFs.
-- Uses its own tables (gci_pdfs, gci_pdf_orders) and its own private storage bucket (gci-pdfs). Safe to re-run.
-- HOW ACCESS WORKS
--   * price = 0  -> FREE: anyone can read online, no login needed.
--   * price > 0  -> PAID: only a logged-in buyer whose order was marked "paid" by an admin (or an admin) can read.
--     Storage RLS is authoritative. A restrictive guard below prevents any older permissive storage policy
--     from accidentally granting access to a paid PDF.

-- ===================== PDFs =====================
create table if not exists public.gci_pdfs (
  id bigint generated always as identity primary key,
  slug text,
  title text not null check (char_length(title) <= 200),
  category text not null default '',
  description text not null default '',           -- short text for cards
  long_description text not null default '',
  highlights jsonb not null default '[]'::jsonb,  -- "what is inside" points (list of text)
  price int not null default 0 check (price >= 0),-- 0 = FREE
  mrp int not null default 0 check (mrp >= 0),    -- optional cut-off price (0 = none)
  pages int not null default 0,
  language text not null default '',
  thumbnail_url text,                              -- cover image (public)
  file_path text not null,                         -- file inside the PRIVATE bucket gci-pdfs
  file_name text not null default '',
  file_size int not null default 0,
  tag text not null default '',
  seo_title text not null default '',
  seo_desc text not null default '',
  allow_download boolean not null default false,
  featured boolean not null default false,
  published boolean not null default true,
  sort_order int not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists gci_pdfs_slug_key on public.gci_pdfs (slug) where slug is not null;
create or replace function public.gci_pdfs_touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists gci_pdfs_touch on public.gci_pdfs;
create trigger gci_pdfs_touch before update on public.gci_pdfs for each row execute function public.gci_pdfs_touch();

alter table public.gci_pdfs enable row level security;
drop policy if exists "published pdfs readable" on public.gci_pdfs;
create policy "published pdfs readable" on public.gci_pdfs for select to anon, authenticated using (published or public.is_admin());
drop policy if exists "admin manage pdfs" on public.gci_pdfs;
create policy "admin manage pdfs" on public.gci_pdfs for all to authenticated using (public.is_admin()) with check (public.is_admin());
revoke all on public.gci_pdfs from anon, authenticated;
grant select on public.gci_pdfs to anon, authenticated;
grant insert, update, delete on public.gci_pdfs to authenticated;

-- ===================== ORDERS (who bought what) =====================
create table if not exists public.gci_pdf_orders (
  id bigint generated always as identity primary key,
  pdf_id bigint not null references public.gci_pdfs(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null default '' check (char_length(name) <= 100),
  mobile text not null default '' check (mobile = '' or mobile ~ '^[0-9]{10,15}$'),
  email text not null default '' check (char_length(email) <= 150),
  amount int not null check (amount >= 0),
  utr text not null default '' check (char_length(utr) <= 40),   -- UPI transaction / reference number typed by the buyer
  status text not null default 'pending' check (status in ('pending', 'paid', 'rejected')),
  admin_note text not null default '' check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create index if not exists gci_pdf_orders_user_idx on public.gci_pdf_orders (user_id, pdf_id);
create index if not exists gci_pdf_orders_created_idx on public.gci_pdf_orders (created_at desc);
-- one open order per buyer and PDF (a rejected order can be re-submitted)
create unique index if not exists gci_pdf_orders_open_key on public.gci_pdf_orders (user_id, pdf_id) where status in ('pending', 'paid');
alter table public.gci_pdf_orders enable row level security;

drop policy if exists "own pdf orders read" on public.gci_pdf_orders;
create policy "own pdf orders read" on public.gci_pdf_orders for select to authenticated using (user_id = auth.uid() or public.is_admin());
-- a buyer can only create a PENDING order for a published paid PDF, for exactly its current price. Only admins can mark it paid.
drop policy if exists "create pdf order" on public.gci_pdf_orders;
create policy "create pdf order" on public.gci_pdf_orders for insert to authenticated with check (
  user_id = auth.uid() and status = 'pending' and admin_note = '' and approved_at is null and char_length(utr) between 6 and 40
  and exists (select 1 from public.gci_pdfs p where p.id = pdf_id and p.published and p.price > 0 and p.price = amount));
drop policy if exists "cancel pending pdf order" on public.gci_pdf_orders;
create policy "cancel pending pdf order" on public.gci_pdf_orders for delete to authenticated using ((user_id = auth.uid() and status = 'pending') or public.is_admin());
drop policy if exists "admin update pdf orders" on public.gci_pdf_orders;
create policy "admin update pdf orders" on public.gci_pdf_orders for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin insert pdf orders" on public.gci_pdf_orders;
create policy "admin insert pdf orders" on public.gci_pdf_orders for insert to authenticated with check (public.is_admin());
revoke all on public.gci_pdf_orders from anon, authenticated;
grant select, insert, delete on public.gci_pdf_orders to authenticated;
grant update on public.gci_pdf_orders to authenticated;   -- row policy above limits updates to admins

-- Admin only: unlock a PDF for a user by email (e.g. a student who paid you on WhatsApp)
create or replace function public.gci_grant_pdf(p_email text, p_pdf bigint)
returns text language plpgsql security definer set search_path = public as $$
declare uid uuid; pr public.gci_pdfs;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select id into uid from auth.users where lower(email) = lower(trim(p_email));
  if uid is null then return 'No user with that email. Ask them to sign up first.'; end if;
  select * into pr from public.gci_pdfs where id = p_pdf;
  if not found then return 'PDF not found'; end if;
  if exists (select 1 from public.gci_pdf_orders where user_id = uid and pdf_id = p_pdf and status = 'paid') then return 'Already unlocked'; end if;
  update public.gci_pdf_orders set status = 'paid', approved_at = now(), admin_note = 'Unlocked by admin' where user_id = uid and pdf_id = p_pdf and status = 'pending';
  if not found then
    insert into public.gci_pdf_orders (pdf_id, user_id, name, email, amount, utr, status, admin_note, approved_at)
    values (p_pdf, uid, coalesce((select full_name from public.profiles where id = uid), ''), lower(trim(p_email)), pr.price, 'ADMIN-GRANT', 'paid', 'Unlocked by admin', now());
  end if;
  return 'Unlocked';
end $$;
revoke all on function public.gci_grant_pdf(text, bigint) from public, anon;
grant execute on function public.gci_grant_pdf(text, bigint) to authenticated;

-- ===================== FILES (private bucket) =====================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gci-pdfs', 'gci-pdfs', false, 52428800, null)
on conflict (id) do update set public = false, file_size_limit = 52428800, allowed_mime_types = null;

drop policy if exists "admin write gci pdfs" on storage.objects;
create policy "admin write gci pdfs" on storage.objects for insert to authenticated with check (bucket_id = 'gci-pdfs' and public.is_admin());
drop policy if exists "admin update gci pdfs" on storage.objects;
create policy "admin update gci pdfs" on storage.objects for update to authenticated using (bucket_id = 'gci-pdfs' and public.is_admin());
drop policy if exists "admin delete gci pdfs" on storage.objects;
create policy "admin delete gci pdfs" on storage.objects for delete to authenticated using (bucket_id = 'gci-pdfs' and public.is_admin());
-- anyone may open a FREE, published PDF
drop policy if exists "free gci pdfs read" on storage.objects;
create policy "free gci pdfs read" on storage.objects for select to anon, authenticated using (
  bucket_id = 'gci-pdfs' and exists (select 1 from public.gci_pdfs p where p.file_path = storage.objects.name and p.published and p.price = 0));
-- admins, and buyers whose order is PAID, may open a paid PDF
drop policy if exists "paid gci pdfs read" on storage.objects;
create policy "paid gci pdfs read" on storage.objects for select to authenticated using (
  bucket_id = 'gci-pdfs' and (public.is_admin() or exists (
    select 1 from public.gci_pdfs p join public.gci_pdf_orders o on o.pdf_id = p.id
    where p.file_path = storage.objects.name and o.user_id = auth.uid() and o.status = 'paid')));


-- HARDENING: Storage policies are normally permissive and combine with OR.
-- This RESTRICTIVE policy is combined with AND, so an older broad SELECT policy
-- cannot make a paid PDF public or available to users who have only logged in.
drop policy if exists "gci pdf store access guard" on storage.objects;
create policy "gci pdf store access guard" on storage.objects
as restrictive for select to anon, authenticated
using (
  bucket_id <> 'gci-pdfs'
  or public.is_admin()
  or exists (
    select 1 from public.gci_pdfs p
    where p.file_path = storage.objects.name
      and p.published = true
      and p.price = 0
      and not exists (
        select 1 from public.gci_pdfs paid
        where paid.file_path = storage.objects.name
          and paid.published = true
          and paid.price > 0
      )
  )
  or exists (
    select 1 from public.gci_pdfs p
    join public.gci_pdf_orders o on o.pdf_id = p.id
    where p.file_path = storage.objects.name
      and p.published = true
      and p.price > 0
      and o.user_id = auth.uid()
      and o.status = 'paid'
  )
);
