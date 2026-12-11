# GCI India — Multi-Branch / Franchise Center Admin Setup Guide (v19)

## 1. One-Time Database Setup (Supabase)
1. Open your **Supabase Dashboard → SQL Editor → New Query**.
2. Copy the entire contents of `supabase/020_centers_branches.sql` and click **Run**.
3. Log in to your HQ Admin Panel (`/admin/health` → **System check**) and verify that **Branch centers** and **Center lookup** both show **✔ OK**.

## 2. How Roles & Strict Data Isolation Work
- **HQ Super Admin (`/admin`)** (`profiles.is_admin = true`):
  - Sees and controls **everything** (HQ + all branches).
  - Manages all branches under **Branches → Centers & Branches (`/admin/centers`)**:
    - **Approve**, **Reject** (with reason), **Suspend** (pause access without losing student data), **Reactivate**, **Edit**, **View Branch Analytics & Students**, or **Delete** any center.
    - Set an optional **Max Students Quota** per branch (`0 = unlimited`).
    - Create a new branch directly (`+ Add new center`) and assign any registered email as its Center Admin.
- **Branch / Center Admin (`/center`)** (approved owner in `gci_centers`):
  - Applies at `/center-register` (or is added directly by HQ) and logs in via `/login` or `/center-register`.
  - Automatically lands in their dedicated **Center Admin Panel (`/center`)** with their **Center Code** (e.g. `GCI-BR-001`).
  - **Available Center Modules**: Dashboard, My Students (link/remove students + copyable Branch Signup & Admission links), Admissions (Application Form, Student ID Card, Certificate), Batches & Attendance (with monthly CSV), Fees & Receipts (with printable receipts & WhatsApp reminders), Exams & Questions (with Excel/CSV import & results), Awards, Downloads (branch-private files), Help & Support (branch student queries), and Branch Profile.
  - **Database-Level Isolation (PostgreSQL RLS)**: A Center Admin can **never** view, edit, or delete HQ's students/data, other branches' students/data, global Courses/Lessons, Coupons, Course Orders, PDF Store, Services, Internships, or Offer/UPI Settings.

## 3. How Students Connect to a Branch
1. **Branch Signup Link**: `https://yourdomain.com/signup?center=GCI-BR-001` (auto-fills Center Code and links the student on signup).
2. **Branch Admission Link**: `https://yourdomain.com/admission?center=GCI-BR-001` (auto-tags the admission & student profile to that branch).
3. **Direct Entry by Center Admin**: Add a new admission from `/center/admission`, or link an existing unassigned student by email/mobile from `/center/students`.
