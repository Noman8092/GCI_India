# GCI India — UPI + UTR setup (Courses and PDF Store)

The uploaded project already contains the front-end and database flow for manual UPI payments in both places. Configure the shared payment details once.

## 1. Run the required Supabase SQL

In Supabase → SQL Editor, run these project migrations if they have not already been applied:

1. `supabase/010_course_orders_and_announcement.sql` — course order table, UPI/site settings table, order approval functions.
2. `supabase/008_pdf_store.sql` — PDF orders, private PDF bucket and access policies.
3. `supabase/004_admin_and_courses.sql` — required admin helpers and public `thumbnails` bucket used for the QR image (normally already installed).

`supabase/009_coupons.sql` is needed only for the coupon feature.

## 2. Set the UPI details

1. Deploy the website.
2. Sign in with an administrator account.
3. Open `https://gciindia.com/admin/settings` (or your deployed domain plus `/admin/settings`).
4. In **UPI Payment & QR Settings**, enter the exact UPI ID, e.g. your verified merchant UPI ID.
5. Set the payee name, e.g. `GCI India`.
6. Upload the matching UPI QR image (JPG, PNG or WebP; maximum 2 MB).
7. Click **Save settings**.

The QR image must belong to the same UPI account as the entered UPI ID. Do not use a sample QR.

## 3. How a student pays

- Courses: add paid course(s) to cart → log in → Proceed to Pay.
- PDF Store: open a paid PDF → log in → enter checkout.
- The checkout shows the UPI ID, Copy action, UPI app link and QR image. The UPI app link includes the payable amount.
- Student pays, then submits name, mobile and UTR/reference number.
- The order remains pending until an administrator checks the bank/UPI statement and approves it.
- Course approval enrolls the student. PDF approval unlocks online reading.

## 4. Admin verification

- Course orders: `/admin/course-orders`
- PDF orders: `/admin/pdf-orders`

Match the exact amount and UTR in your bank/UPI app before choosing **Payment received**. Never approve based only on a screenshot or the student's submitted UTR.

## 5. Important limitations

This is a manual UPI + UTR workflow. It does not automatically detect bank payments or verify UTRs with a payment provider. Automatic confirmation requires a payment gateway or a supported bank/payment integration.

Paid PDFs are stored in a private Supabase bucket. The reader is online-only in the website UI; browser-based display cannot guarantee DRM-level prevention of screenshots or all forms of copying.
