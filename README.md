# GCI India – Website (SEO-ready)

Static site + Supabase backend (login, dashboard, lessons, certificates). Every public page has its **own real URL and real HTML** so Google can index it:

`/`, `/courses/`, `/courses/computer/` (web, marketing, ecommerce), `/free-courses/`, `/course/<slug>/` (one per course), `/about-us/`, `/contact-us/`, `/live-classes/`, `/notes-and-pdfs/`, `/verify-certificate/`.
Private pages (`/dashboard`, `/learn/…`, `/login` …) are served from `app.html`, marked `noindex` and blocked in `robots.txt`.

## 0. Add & manage courses from the website (Admin panel)
Courses, thumbnails and lessons are managed at **https://your-domain/admin** – no code, no terminal, no git.
**One-time setup**
1. Supabase → SQL Editor → run `supabase/004_admin_and_courses.sql`, then `supabase/005_seed_courses.sql`.
2. Sign up on your site, then run in SQL Editor (your email): `update public.profiles set is_admin = true where id = (select id from auth.users where email = 'YOUR-EMAIL');`
3. Netlify → Project configuration → Build & deploy → **Build hooks → Add build hook** (name `supabase`, branch `main`) → copy the URL.
4. Supabase → Integrations → **Database Webhooks → Create**: table `courses`, events Insert + Update + Delete, type *HTTP Request*, method POST, URL = the Netlify build hook URL.
5. `git push` this folder once (Netlify now runs `python3 build/build.py`, which reads courses from Supabase and regenerates every SEO page).
**Daily use:** open `/admin` → *Add new course* → fill the form (upload a thumbnail from your computer) → Save → add lessons (one line per lesson: `title | video link | duration`). The public site and Google pages refresh by themselves in 1–2 minutes (lessons are live instantly). Any number of courses and lessons.

### Services (Flipkart / Amazon / Meesho setup, listing, images, GST ...)
Public pages: `/services/` and `/service/<slug>/`. Customers send a request form (saved in the admin) or chat on WhatsApp.
**One-time setup**
1. Supabase → SQL Editor → run `supabase/007_services.sql` (creates `gci_services` and `gci_service_requests`, and adds 8 starter services with price 0 = "Get a quote").
2. Supabase → Database Webhooks: add the same Netlify build hook for table `gci_services` (Insert + Update + Delete) so Google pages refresh. A newly added service also opens instantly without a rebuild.
**Daily use** (`/admin/services`): *Add new service* / *Edit* / *Delete*, tick *Published* or *Home*, set price (0 = Get a quote), delivery time, included points, documents needed and FAQ. Customer requests are in `/admin/requests` (status, private note, WhatsApp/Call buttons).
Starter text and prices are placeholders: set your real prices and check the GST wording before promoting.

### UPI payments for Courses and PDF Store

Both paid Courses checkout and paid PDF checkout already use the same UPI settings from `public.gci_site_settings`:

- UPI ID with a Copy button
- Payee / business name and a `Pay with UPI app` intent link with the exact amount
- Uploaded UPI QR image
- Buyer name, mobile number and UTR submission
- Pending order visible in Admin; admin verifies the bank/UPI transaction and approves it
- Course approval enrolls the student; PDF approval grants online reading access

**Configure once:** sign in as an administrator, open `/admin/settings`, enter the UPI ID and payee name, upload a JPG/PNG/WebP QR image (maximum 2 MB), then click **Save settings**. These settings are shared by Courses and the PDF Store. The QR image is uploaded to the public `thumbnails` bucket; it is only the payment QR image, not a paid PDF.

**Supabase requirement:** run `supabase/010_course_orders_and_announcement.sql` in SQL Editor for course orders and the shared settings table. The PDF Store additionally requires `supabase/008_pdf_store.sql`. The coupons migration is `supabase/009_coupons.sql`. If these migrations are already installed, do not needlessly recreate tables; the scripts are designed to be re-runnable.

**Important:** UPI + UTR is manual verification, not automatic payment-gateway confirmation. Never approve an order until the matching amount and UTR are visible in your bank/UPI app. Do not put a Supabase `service_role` key in frontend files.

## PDF Store (free + paid PDFs)
Public pages: `/pdfs/` and `/pdf/<slug>/`. (The older **Notes & PDFs** page stays as it is: it is for course notes.)
- **Free PDF** (price 0): anyone can read/download, no login.
- **Paid PDF** (price above 0): the buyer logs in, pays by UPI, enters the UPI reference (UTR). You check your bank/UPI app and press *Payment received* in `/admin/pdf-orders`. Only then does the file open for that buyer. The lock is in the database/storage (`supabase/008_pdf_store.sql`), not in the page, so it cannot be bypassed from the browser.
**One-time setup**
1. Supabase → SQL Editor → run `supabase/008_pdf_store.sql` (creates `gci_pdfs`, `gci_pdf_orders`, the private bucket `gci-pdfs` and the access rules).
2. In `js/config.js` set `UPI_ID` (and optionally `UPI_QR`). If `UPI_ID` is empty, buyers are asked to message you on WhatsApp for payment details.
3. Optional: add a Database Webhook for table `gci_pdfs` (same Netlify build hook) so Google pages refresh.
**Daily use:** `/admin/pdfs` → Add / Edit / Delete (upload the PDF, cover, price, description, what is inside). `/admin/pdf-orders` → approve, reject or revoke; you can also unlock a PDF by the buyer's email.
No payment gateway is connected: payments are verified by you. A gateway (Razorpay etc.) can be added later for automatic unlock.

### Paid course flow: Application ID → payment → admin verification → approved → unlocked
**Run these in Supabase → SQL Editor (once, in this order, after 004/010):** `011_admissions.sql`, `012_admin_lesson_and_certificate_fix.sql`, `013_admission_payment_flow.sql`.
1. Student clicks *Buy now / Proceed to Pay* → must first fill the **admission form** (`/admission`, pre-filled from the profile) → **Application ID** (e.g. `GCI-2026-00125`) is created.
2. **Payment checkout:** UPI / QR + UTR. The order is tied to that Application ID on the server (an order without a valid Application ID of the same student is refused).
3. **Admin payment verification:** `/admin/course-orders` → *Verify payment: approve admission & unlock course*.
4. That one click **approves the admission** (Student ID card and documents become available) and **unlocks the course** (enrollment). Rejecting the payment keeps the Application ID open so the student can pay again.
5. Students see a 5-step tracker in *My learning → My Admissions*; admins see payment status on every admission. Cash / offline payment: approve the admission in `/admin/admissions` ("Approve & unlock course").
Free courses keep the direct *Enroll free* button.
Admin → *Issue certificate* (Supabase Auth User ID + course) issues a course certificate; lessons editing needs 012.

### Admissions: Application Form + Student ID + Certificate
Every admission gets one number (e.g. `GCI-2026-00125`) that is the Application No., Student ID and Registration No. A certificate later gets its own ID (`GCI-CERT-0001`). All three documents are generated from the saved data (photo, name, course, batch ...) and print at real size.
**One-time setup:** run `supabase/011_admissions.sql` in Supabase → SQL Editor (needs `004_admin_and_courses.sql` first). Edit the institute name, address, website and signatory in `js/config.js` (`GCI_ORG`).
- **Admin** (`/admin/admissions`): *New admission* (walk-in) or approve online applications → Application Form + ID card are ready → when the course is finished open *Documents → Certificate → Issue certificate* (pick completion date). Print / Save as PDF, Download image, or send the student a WhatsApp link.
- **Students** (`/admission`): fill the online form (with photo) → get the Application Form immediately; after approval the ID card, and later the certificate, are available at `/my-admission` using Student ID + mobile number.
- **Verification:** the QR on the ID card and the certificate opens `/verify-certificate/?id=...`; the verify box also accepts typed IDs. Revoked certificates show as revoked.
Notes: photos are resized in the browser and stored as small JPEGs in the table (admin-only access); students can read only their own record through the `gci_get_admission` function (ID + mobile). "Download image" loads html2canvas from cdnjs.

### Live classes, Notes & PDFs, About page
- One-time: run `supabase/006_live_and_notes.sql` in Supabase → SQL Editor (it also fixes public course loading for visitors).
- **Live classes** (`/admin/live`): schedule a class (time in IST), add the Meet/Zoom/YouTube link, publish. Students register on `/live-classes/`; the link appears for registered students 15 minutes before the start, and after the class they can watch the recording link you add. `Students` shows who registered with their mobile number (tap to open WhatsApp, or copy all numbers).
- **Notes & PDFs** (`/admin/notes`): upload PDFs (max 20 MB). *Free for everyone* = public notes shown on `/notes-and-pdfs/` (good for Google). *Only students enrolled in a course* = private; those students read or download it on the Notes page and inside the course's lesson page.
- **About page**: edit the text in `js/about.js` (add your team, email and address), then run `python3 build/build.py` and push.

## 1. Set your domain (do this first!)
1. Edit `build/site.json` → `"siteUrl": "https://your-real-domain.com"` (no trailing slash). Fill `phone`, `email`, `address` (if you have a physical institute), `sameAs` (Facebook / Instagram / YouTube links), optional `googleSiteVerification`, `bingSiteVerification`, `ga4MeasurementId`.
2. Run `python3 build/build.py` (needs only Python 3). It regenerates every page, `sitemap.xml`, `robots.txt` and `js/meta.js` with your domain.
3. Run this again whenever you change `js/data.js` (courses), `build/site.json` or `build/template.html`.

## 2. Run locally
`python3 serve.py` → http://localhost:8000 (same routing rules as production; VS Code "Live Server" does not support these URLs).

## 3. Deploy (publish the whole folder)
- **Netlify** (easiest): drag-drop the folder at app.netlify.com/drop. Rules are in `netlify.toml`.
- **Vercel**: `npx vercel --prod` (uses `vercel.json`).
- **cPanel / any Apache hosting**: upload everything to `public_html` (uses `.htaccess`; turn on HTTPS and uncomment the HTTPS redirect inside it).
- GitHub Pages is not recommended (it cannot serve `/dashboard` and `/learn/…` URLs).

## 4. After going live (this is what actually gets you on Google)
1. **Google Search Console** → add your domain → verify (paste the code in `site.json`, rebuild) → *Sitemaps* → submit `https://your-domain/sitemap.xml` → *URL Inspection* → "Request indexing" for `/` and each course page.
2. **Bing Webmaster Tools** → import from Search Console.
3. **Google Business Profile** (free) if you run a physical institute: gives local "computer institute near me" visibility.
4. Share course links on YouTube descriptions, Instagram bio, WhatsApp and local directories. Backlinks from real sites are a major ranking factor.
5. Check speed at pagespeed.web.dev and structured data at search.google.com/test/rich-results.
Rankings take weeks to months and nobody can guarantee a #1 position. Fresh, useful content (blog posts, free tutorials, YouTube videos linking to the site) is what moves you up.

## 5. Content rules for good SEO
- Edit courses in the Admin panel (the *Advanced* section has the Google title/description). `js/data.js` is regenerated from the database on every build. Every course needs a unique title, description and "About this course" text.
- Keep ratings/numbers **real**. Star ratings go into Google structured data only if you set `"realRating": true` for a course with genuine reviews. Replace the sample `GCI_STATS` in `js/config.js` with true figures.
- Only claim "government recognised / ISO / NIELIT" if it is true and documented.

## 6. Supabase setup (accounts)
1. supabase.com → new project → SQL Editor → run `supabase/schema.sql`, then `004_admin_and_courses.sql` and `005_seed_courses.sql` (existing project? run only `002_lessons_migration.sql`, `003_thumbnails.sql`, `004…`, `005…` that you have not run yet).
2. Project Settings → API → copy Project URL and **anon** key into `js/config.js` (never the service_role key).
3. Authentication → URL Configuration → Site URL `https://your-domain.com`; Redirect URLs: `https://your-domain.com/` and `http://localhost:8000/`.
4. Google login: Google Cloud → OAuth client (Web), redirect URI `https://<project>.supabase.co/auth/v1/callback`; paste Client ID/Secret in Supabase → Authentication → Sign In / Providers → Google.
5. Set a custom SMTP before launch (built-in email is rate-limited).
- Lessons and thumbnails are managed in the Admin panel (see section 0). `video_url` accepts YouTube (unlisted) or Vimeo links.
- Paid course access (until payments are added): `select public.grant_enrollment('student@email.com', 4);`

## 7. Look & feel
- Home banners: `GCI_BANNERS` in `js/config.js`. Social-share image: `assets/og-image.png` (1200×630).
- CSS is pre-built in `css/tailwind.css` (fast, no CDN). If you change Tailwind classes, rebuild it: `npx tailwindcss@3.4.17 -c build/tailwind.config.js -i build/tailwind-input.css -o css/tailwind.css --minify`, or open any page with `?devcss` while developing to use the live CDN.

### Exams & Questions (mock tests) and Awards
**One-time:** run `supabase/014_exams_and_awards.sql` in Supabase → SQL Editor.
- **Admin → Exams & questions:** create an exam → add questions one by one *or* upload an Excel/CSV (columns: Question, A, B, C, D, Correct, Marks, Explanation; you can also paste rows copied from Excel) → **Send to students** (search, filter by course, select all) → **Results** (scores, pass rate, download CSV).
- **Students:** `/mock-tests` (timer, question palette, instant result and answer review). Marking happens on the server; correct answers are never sent to the browser before submit.
- **Admin → Awards:** create an award (name, message, icon, colour) → **Send to students** with an optional personal note. Students see them at `/my-awards` and can print a certificate.

### Official tests (result hidden from students)
**One-time:** run `supabase/015_official_tests.sql` after 014. In *Create/Edit exam* tick **🔒 Official test: hide the result from students**. Students can then submit once and see only "Test submitted"; correct / wrong / skipped are visible to admins only in **Results** (also in the CSV download).

### Help & Support (query tickets)
**One-time:** run `supabase/016_support_tickets.sql`. The Contact Us page (visitors) and **Help & Support** (`/support`, students) now save queries in the database instead of opening WhatsApp. Admin → **Help & Support**: reply, mark solved, WhatsApp the person, delete one / many / all closed queries older than 30 days. Students see the replies in their dashboard. The floating WhatsApp button is unchanged.
**Admin → System check** (`/admin/health`) tests every table and function and tells you exactly which SQL file is missing.

### Batches & Attendance, My courses, My certificates
**One-time:** run `supabase/017_batches_attendance.sql`. Admin → **Batch & attendance**: create a batch, add students (filter by course), **Take attendance** (Present / Absent / Leave, any date, editable later), **Monthly report** (grid + CSV). Students open **My batch & attendance** (calendar + percentage). The student sidebar also has **My courses** and **My certificates** (claim a certificate at 100%).

### Fees
**One-time:** run `supabase/018_fees.sql`. Admin → **Fees**: *Add fee* (one fee for many selected students: amount, discount, last date), *All fees & dues* (Pending / Overdue / Paid, totals, search, CSV, 🔔 WhatsApp reminder), open a fee to **Receive a payment** (cash / UPI / bank / online / cheque), print a numbered **receipt**, edit or delete. Students see **My fees** (balance, payments, receipts) in their sidebar.
Note: `logout()` now reloads the site so admin data never stays in the browser memory.

### Downloads, Internship, and clean-up of fees
**One-time:** run `supabase/019_downloads_internship.sql` (also creates the private storage bucket `gci-downloads`, 20 MB per file).
- **Admin → Downloads:** upload a syllabus / form / notes (or paste a link), choose *Everyone* or *selected students*, see how many opened it, and **delete** (one, selected, "everyone already opened it", older than 90 days). Deleting also removes the stored file.
- **Students → Downloads:** *Read* (opens in a tab) or *Download*; opened files are marked ✔.
- **Admin → Internship:** post internships, see applicants, set Applied / Shortlisted / Selected / Not selected, download CSV, delete applicants or postings. **Students → Internship:** apply, track status, withdraw.
- **Fees:** tick rows → *Delete selected*, or *Delete fully-paid fees older than 6 months* (download the CSV first).
