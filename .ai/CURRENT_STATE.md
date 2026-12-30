# Current State

**Last updated:** 2026-12-07T16:08:00+05:30

## 1. Current Phase
- **Phases 1–4 Implemented in Code & SQL (`pending_payment` fallback removed from CheckoutPage; Razorpay Test Mode primary option); Edge Function Deployment & Secrets Pending**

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
- **Live Edge Function Deployment Blocker (Root cause of `Failed to send a request to the Edge Function.`):** Probing `https://gkznsgvepswhhqcuuobp.supabase.co/functions/v1/create-razorpay-order`, `verify-razorpay-payment`, and `manage-staff` returned `404 Not Found` (`{"code":"NOT_FOUND","message":"Requested function was not found"}`), and `supabase` CLI has no access token (`AccessTokenRequiredError`).
- User must:
  1. Execute updated `database_setup.sql` in **Supabase Dashboard -> SQL Editor**.
  2. Log in via `npx supabase login` (or set `SUPABASE_ACCESS_TOKEN`) and deploy all 5 Edge Functions using `server/supabase/config.toml`:
     `npx supabase --workdir server functions deploy create-razorpay-order verify-razorpay-payment razorpay-webhook refund-razorpay-payment manage-staff`
  3. Set Supabase Edge Function Secrets: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `APP_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
  4. Add `VITE_RAZORPAY_KEY_ID` to Vercel Environment Variables, remove `RAZORPAY_KEY_SECRET` from `client/.env`, and push changes to GitHub for Vercel redeploy.

## 4. Commands Needed to Resume and Verify
```powershell
npm --prefix d:\SCOOPY\client run dev
npm --prefix d:\SCOOPY\client run lint
npm --prefix d:\SCOOPY\client test
npm --prefix d:\SCOOPY\client run build
```
