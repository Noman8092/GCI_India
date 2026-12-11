-- GCI India: Help & Support (query tickets).  Run once in Supabase -> SQL Editor (after 004). Safe to re-run.
-- * Contact Us page (anyone) and Help & Support (logged-in student) send a query straight to this database (no WhatsApp needed).
-- * Admin sees every query in Admin -> Help & Support, replies, closes and DELETES it (to keep the database small).
-- * A logged-in student sees the admin's replies in Help & Support. A visitor (not logged in) is contacted on the mobile number given.

create table if not exists public.gci_tickets (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete set null,
  name text not null check (char_length(name) between 2 and 80),
  mobile text not null default '' check (mobile = '' or mobile ~ '^[0-9]{10}$'),
  email text not null default '' check (char_length(email) <= 120),
  category text not null default 'General' check (char_length(category) <= 40),
  subject text not null check (char_length(subject) between 3 and 150),
  status text not null default 'open' check (status in ('open','answered','closed')),
  source text not null default 'help' check (source in ('help','contact')),
  last_sender text not null default 'student' check (last_sender in ('student','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gci_tickets_status_idx on public.gci_tickets (status, updated_at desc);
create index if not exists gci_tickets_user_idx on public.gci_tickets (user_id, updated_at desc);

create table if not exists public.gci_ticket_msgs (
  id bigint generated always as identity primary key,
  ticket_id bigint not null references public.gci_tickets(id) on delete cascade,
  sender text not null check (sender in ('student','admin')),
  body text not null check (char_length(body) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index if not exists gci_ticket_msgs_ticket_idx on public.gci_ticket_msgs (ticket_id, created_at);

alter table public.gci_tickets enable row level security;
alter table public.gci_ticket_msgs enable row level security;

drop policy if exists "admin all tickets" on public.gci_tickets;
create policy "admin all tickets" on public.gci_tickets for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin all ticket msgs" on public.gci_ticket_msgs;
create policy "admin all ticket msgs" on public.gci_ticket_msgs for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- a student can only READ their own tickets and the messages inside them (all writing goes through the two functions below)
drop policy if exists "own tickets read" on public.gci_tickets;
create policy "own tickets read" on public.gci_tickets for select to authenticated using (user_id = auth.uid());
drop policy if exists "own ticket msgs read" on public.gci_ticket_msgs;
create policy "own ticket msgs read" on public.gci_ticket_msgs for select to authenticated
  using (exists (select 1 from public.gci_tickets t where t.id = ticket_id and t.user_id = auth.uid()));

revoke all on public.gci_tickets, public.gci_ticket_msgs from anon;
grant select, insert, update, delete on public.gci_tickets, public.gci_ticket_msgs to authenticated;

-- create a query (works for visitors and students; limited to 5 per hour per person to stop spam)
create or replace function public.gci_ticket_create(p_name text, p_mobile text, p_email text, p_category text,
                                                    p_subject text, p_message text, p_source text default 'help')
returns bigint
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); mob text := regexp_replace(coalesce(p_mobile, ''), '\D', '', 'g'); tid bigint; src text;
begin
  p_name := btrim(coalesce(p_name, '')); p_subject := btrim(coalesce(p_subject, '')); p_message := btrim(coalesce(p_message, ''));
  src := case when p_source = 'contact' then 'contact' else 'help' end;
  if char_length(p_name) < 2 then raise exception 'GCI: Please enter your name.'; end if;
  if uid is null and mob !~ '^[0-9]{10}$' then raise exception 'GCI: Please enter a valid 10-digit mobile number so we can reach you.'; end if;
  if mob <> '' and mob !~ '^[0-9]{10}$' then mob := ''; end if;
  if char_length(p_subject) < 3 then raise exception 'GCI: Please write a short subject.'; end if;
  if char_length(p_message) < 5 then raise exception 'GCI: Please describe your question (at least 5 letters).'; end if;
  if char_length(p_message) > 3000 then raise exception 'GCI: Message is too long (max 3000 letters).'; end if;
  if (select count(*) from gci_tickets where created_at > now() - interval '1 hour'
        and ((uid is not null and user_id = uid) or (mob <> '' and mobile = mob))) >= 5 then
    raise exception 'GCI: You have sent many messages in the last hour. Please wait a little and try again.';
  end if;
  insert into gci_tickets (user_id, name, mobile, email, category, subject, source)
  values (uid, left(p_name, 80), mob, left(btrim(coalesce(p_email, '')), 120), left(coalesce(nullif(btrim(p_category), ''), 'General'), 40), left(p_subject, 150), src)
  returning id into tid;
  insert into gci_ticket_msgs (ticket_id, sender, body) values (tid, 'student', p_message);
  return tid;
end $$;

-- a student adds a follow-up to their own open / answered query
create or replace function public.gci_ticket_reply(p_ticket bigint, p_body text)
returns void
language plpgsql security definer set search_path = public as $$
declare t gci_tickets%rowtype;
begin
  select * into t from gci_tickets where id = p_ticket and user_id = auth.uid();
  if not found then raise exception 'GCI: Query not found.'; end if;
  if t.status = 'closed' then raise exception 'GCI: This query is closed. Please start a new query.'; end if;
  p_body := btrim(coalesce(p_body, ''));
  if char_length(p_body) < 1 or char_length(p_body) > 3000 then raise exception 'GCI: Please write your message (max 3000 letters).'; end if;
  if (select count(*) from gci_ticket_msgs where ticket_id = p_ticket and sender = 'student' and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'GCI: Too many messages. Please wait a little.';
  end if;
  insert into gci_ticket_msgs (ticket_id, sender, body) values (p_ticket, 'student', p_body);
  update gci_tickets set status = 'open', last_sender = 'student', updated_at = now() where id = p_ticket;
end $$;

revoke all on function public.gci_ticket_create(text, text, text, text, text, text, text) from public;
revoke all on function public.gci_ticket_reply(bigint, text) from public, anon;
grant execute on function public.gci_ticket_create(text, text, text, text, text, text, text) to anon, authenticated;
grant execute on function public.gci_ticket_reply(bigint, text) to authenticated;
