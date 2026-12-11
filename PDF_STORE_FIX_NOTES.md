# GCI India PDF Store – fixes

## What changed
- Paid PDF reading is exposed only after a matching `gci_pdf_orders` row is `paid` (or for an administrator preview). Storage signed URLs are still issued by Supabase Storage, so the database policy remains the final access check.
- Added a **restrictive** Storage SELECT policy for the `gci-pdfs` bucket. This is important because Supabase permissive policies combine with OR; an older broad policy could otherwise accidentally expose private PDFs. The restrictive guard limits access to admins, published free PDFs, and published paid PDFs with a verified paid order.
- The PDF detail page now has a reader area for the exact selected PDF. Related PDFs remain below the selected PDF's content and are not opened in its place.
- Removed the website's Download button/action. The reader embeds the selected PDF with the browser PDF toolbar hidden.
- Fixed a missing closing wrapper in the PDF detail hero layout and added responsive reader sizing.

## Required Supabase step
The frontend changes alone are not enough. Open **Supabase → SQL Editor**, paste and run the complete updated `supabase/008_pdf_store.sql` file. It is designed to be re-runnable and recreates the hardened access policy.

After running it, confirm in **Storage → Buckets** that `gci-pdfs` is **Private**. Do not make this bucket public.

## Important notes
- Admins can still preview PDFs by design. Normal accounts must have a matching order with `status = 'paid'`.
- The Download button is removed and the built-in PDF toolbar is hidden in the embedded reader. A website cannot guarantee DRM-level prevention of saving/capturing content displayed in a browser; users may still use browser/devtools or screenshots. The security guarantee is that unauthorized users cannot obtain a valid signed URL from Supabase Storage.
- Existing orders already marked `paid` remain unlocked. If any order was incorrectly marked paid in the past, an admin should change its status to `rejected` in the PDF Orders panel (or database) to revoke future signed URLs. Previously issued signed URLs remain valid until their short expiry (10 minutes).

## Deploy
Upload/deploy the updated project files. No dependency installation is required for these changes.
