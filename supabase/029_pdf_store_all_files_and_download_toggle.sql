-- 029: run ONCE in Supabase -> SQL Editor (after 008_pdf_store.sql).
-- Upgrades the PDF Store so Admin can:
--   1. Upload ANY file type (PDF, Excel .xlsx/.xls/.csv, PowerPoint .pptx/.ppt, Word .docx/.doc, TXT, ZIP, Images, etc.)
--      by removing the application/pdf-only MIME restriction on bucket 'gci-pdfs' and increasing limit to 50 MB.
--   2. Toggle Download ON / OFF per file via public.gci_pdfs.allow_download (default FALSE = download button hidden).
-- Safe to re-run (idempotent).

-- 1. Add per-item download toggle column (default OFF so existing files stay view-only until enabled)
alter table public.gci_pdfs
  add column if not exists allow_download boolean not null default false;

-- 2. Allow ALL file formats in private bucket 'gci-pdfs' (null = any MIME type) and bump limit to 50 MB
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gci-pdfs', 'gci-pdfs', false, 52428800, null)
on conflict (id) do update
  set public = false,
      file_size_limit = 52428800,
      allowed_mime_types = null;

-- 3. Reload PostgREST schema cache so allow_download is available immediately
notify pgrst, 'reload schema';
