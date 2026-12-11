-- 025: Admin-Editable Homepage Stats, Video/Text Testimonials (15 MB Limit) & Student Submission Toggle
-- Run ONCE in Supabase -> SQL Editor, AFTER 010/024. Safe to re-run (idempotent).

-- ---------- 1. Add home_stats, home_testimonials & student_testimonials_open toggle to gci_site_settings ----------
alter table public.gci_site_settings
  add column if not exists student_testimonials_open boolean not null default false,
  add column if not exists home_stats jsonb default '[
    {"num":15000,"suffix":"+","label":"Students enrolled"},
    {"num":8,"suffix":"","label":"Career courses"},
    {"num":4,"suffix":".8★","label":"Average rating"},
    {"num":100,"suffix":"%","label":"Practical learning"}
  ]'::jsonb,
  add column if not exists home_testimonials jsonb default '[
    {"name":"Rahul Sharma","meta":"Lucknow · CCC certified","quote":"I needed CCC urgently for a clerk exam. The bilingual lectures and practice tests helped me clear it on my first attempt.","video":""},
    {"name":"Priya Verma","meta":"Jaipur · Online seller","quote":"The seller course changed my handicraft business. My monthly sales crossed ₹85,000 within 2 months.","video":""},
    {"name":"Amit Patel","meta":"Noida · MIS executive","quote":"The Advanced Excel course taught me automation I would have taken years to learn. I got promoted right after.","video":""}
  ]'::jsonb;

update public.gci_site_settings
   set home_stats = coalesce(home_stats, '[
         {"num":15000,"suffix":"+","label":"Students enrolled"},
         {"num":8,"suffix":"","label":"Career courses"},
         {"num":4,"suffix":".8★","label":"Average rating"},
         {"num":100,"suffix":"%","label":"Practical learning"}
       ]'::jsonb),
       home_testimonials = coalesce(home_testimonials, '[
         {"name":"Rahul Sharma","meta":"Lucknow · CCC certified","quote":"I needed CCC urgently for a clerk exam. The bilingual lectures and practice tests helped me clear it on my first attempt.","video":""},
         {"name":"Priya Verma","meta":"Jaipur · Online seller","quote":"The seller course changed my handicraft business. My monthly sales crossed ₹85,000 within 2 months.","video":""},
         {"name":"Amit Patel","meta":"Noida · MIS executive","quote":"The Advanced Excel course taught me automation I would have taken years to learn. I got promoted right after.","video":""}
       ]'::jsonb)
 where id = 1;

-- ---------- 2. Helper function: Is Student Testimonial Submission currently ON? ----------
create or replace function public.gci_student_testimonials_is_open()
returns boolean language sql security definer stable set search_path = public as $$
  select coalesce((select student_testimonials_open from public.gci_site_settings where id = 1), false);
$$;

-- ---------- 3. Public Storage Bucket for Student Testimonial Videos (STRICT 15 MB LIMIT) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'testimonial-videos',
  'testimonial-videos',
  true,
  15728640,
  array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = 15728640,
    allowed_mime_types = array['video/mp4', 'video/webm', 'video/quicktime', 'image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "public read testimonial videos" on storage.objects;
create policy "public read testimonial videos" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'testimonial-videos');

drop policy if exists "admin upload testimonial videos" on storage.objects;
create policy "admin upload testimonial videos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'testimonial-videos' and public.is_admin());

drop policy if exists "student upload testimonial videos when open" on storage.objects;
create policy "student upload testimonial videos when open" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'testimonial-videos'
    and public.gci_student_testimonials_is_open()
    and name like ('student_' || auth.uid()::text || '/%')
  );

drop policy if exists "admin update testimonial videos" on storage.objects;
create policy "admin update testimonial videos" on storage.objects
  for update to authenticated
  using (bucket_id = 'testimonial-videos' and public.is_admin());

drop policy if exists "admin delete testimonial videos" on storage.objects;
create policy "admin delete testimonial videos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'testimonial-videos' and public.is_admin());

-- ---------- 4. Student-Submitted Testimonials Table (Moderated by Admin + Blocked when Toggle is OFF) ----------
create table if not exists public.gci_student_testimonials (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  student_name text not null check (char_length(trim(student_name)) between 2 and 60),
  student_meta text not null default '' check (char_length(student_meta) <= 80),
  quote text not null default '' check (char_length(quote) <= 320),
  video_url text not null default '' check (char_length(video_url) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  constraint gci_st_has_content check (char_length(trim(quote)) > 0 or char_length(trim(video_url)) > 0)
);

alter table public.gci_student_testimonials enable row level security;

drop policy if exists "public read approved student testimonials" on public.gci_student_testimonials;
create policy "public read approved student testimonials" on public.gci_student_testimonials
  for select to anon, authenticated
  using (status = 'approved' or user_id = auth.uid() or public.is_admin());

drop policy if exists "student insert testimonial when open" on public.gci_student_testimonials;
create policy "student insert testimonial when open" on public.gci_student_testimonials
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and public.gci_student_testimonials_is_open()
  );

drop policy if exists "admin manage student testimonials" on public.gci_student_testimonials;
create policy "admin manage student testimonials" on public.gci_student_testimonials
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

revoke all on public.gci_student_testimonials from anon, authenticated;
grant select on public.gci_student_testimonials to anon, authenticated;
grant insert on public.gci_student_testimonials to authenticated;
grant update, delete on public.gci_student_testimonials to authenticated;
