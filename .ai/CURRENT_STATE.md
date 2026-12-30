# Current State

**Last updated:** 2026-12-30T20:22:00+05:30

## 1. Current Phase
- **Phases 1–4 Complete in Code & SQL; Edge Functions Deployed (`create-razorpay-order`, `verify-razorpay-payment`, `razorpay-webhook`, `refund-razorpay-payment`, `manage-staff`); COD + Razorpay Dual Payment Flow Enabled**

## 2. Completed and Verified Tasks
- **Phase 3 Database & RBAC (`database_setup.sql`):**
  - Extended `profiles.role` to support `manager`, `order_staff`, `kitchen_staff`, `delivery_staff`.
  - Added `staff_records.staff_code` (`SB-STF-XXXX`), `revoked_permissions`, `invited_at`, `role_permissions`, `staff_tasks`, `staff_notifications`, `order_support_notes`, and `orders.assigned_delivery_staff_id` + `delivery_attempt_count` + `delivery_failure_reason`.
  - Added `is_staff_or_admin()`, `has_permission(p_perm)`, `get_my_staff_context()`, `prevent_self_staff_escalation()`, `assign_delivery_staff()`, `record_delivery_attempt()`, updated `adjust_product_stock()` & `transition_order_status()`, and Section 15C scoped RLS policies.
- **Edge Function (`server/supabase/functions/manage-staff/index.ts`):**
  - Admin-only server-side provisioning using `SUPABASE_SERVICE_ROLE_KEY`: invites staff via Supabase Auth, deactivates/bans or reactivates accounts, and safely deletes or revokes access while preserving order/audit history.
- **Admin Staff Management & Staff Panel (`client/src/`):**
  - Extended `AuthContext.jsx`, `authService.js`, and `utils/rbac.js` for role + individual permission overrides (`role_permissions` + `added` − `revoked`).
  - Upgraded `StaffPage.jsx` (with `Initial Password` + `Confirm Password` fields using `createEphemeralAuthClient()` + `admin_provision_staff_record` RPC, `Invitation Status` column & `Resend` invite action), `PermissionMatrix.jsx`, `AdminLayout.jsx`, and `AdminRoutes.jsx`.
  - Built `/staff/*` Staff Panel including `/staff/setup-password` (`StaffSetupPasswordPage.jsx` + `mark_my_staff_activated` RPC) for self-service password creation from Supabase Auth email invitations.

## 3. Incomplete Work / User Actions Required
- Edge Functions are deployed (`create-razorpay-order` and `verify-razorpay-payment` verified live with `OPTIONS` `200`).
- User must execute the updated [database_setup.sql](file:///d:/SCOOPY/database_setup.sql) in **Supabase Dashboard -> SQL Editor** so `place_customer_order` allows `'cod'` even when `business_settings.cod_enabled` is `false` (and push latest commit to GitHub for Vercel redeploy).

## 4. Commands Needed to Resume and Verify
```powershell
npm --prefix d:\SCOOPY\client run dev
npm --prefix d:\SCOOPY\client run lint
npm --prefix d:\SCOOPY\client test
npm --prefix d:\SCOOPY\client run build
```
