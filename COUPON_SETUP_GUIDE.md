# Dynamic Coupon System Setup Guide (GCI India)

## What was updated
1. **`supabase/009_coupons.sql`** — Creates the `gci_coupons` table, Row Level Security (RLS) policies, `gci_validate_coupon` & `gci_redeem_coupon` RPC functions, and 3 ready-to-use starter coupons (`GCI10` = 10% off, `GCI20` = 20% off, `GCI100` = ₹100 off).
2. **`js/admin.js`** — Adds a **Coupons** tab (`/admin/coupons`) in the Admin Panel to add, edit, enable/disable, or delete percentage (`%`) and flat (`₹`) coupons.
3. **`js/app.js`** — Replaces the static hardcoded coupon with live Supabase validation, real-time price breakdown (Subtotal, Coupon Discount, Final Total), a Remove button, and one-click **Available Offers** pills in the Shopping Cart.

## One-time setup steps
1. Open **Supabase Dashboard → SQL Editor → New Query**.
2. Copy the entire contents of `supabase/009_coupons.sql` and click **Run**.
3. Deploy/upload the updated project files (`js/app.js`, `js/admin.js`, and `supabase/009_coupons.sql`) to your hosting (Netlify / Vercel / GitHub).
4. Log in as Admin and open `/admin/coupons` to create your own coupons (e.g. `DIWALI20`, `SAVE10`, `OFF25`).
