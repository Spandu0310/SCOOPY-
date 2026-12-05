# Current State

**Last updated:** 2026-12-05T10:05:00+05:30

## 1. Current Phase
- **Phase 1 (Admin Panel), Phase 2 (Customer Storefront) & Phase 3 (Staff Panel & RBAC) — Implemented in Code & SQL; Manual SQL & Edge Function Deployment Pending**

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
- User must manually execute the updated `database_setup.sql` in **Supabase Dashboard -> SQL Editor**.
- User must deploy `server/supabase/functions/manage-staff/index.ts` to Supabase Edge Functions (`supabase functions deploy manage-staff --workdir server`) to enable automatic Supabase Auth email invitations from Admin Staff Management.

## 4. Commands Needed to Resume and Verify
```powershell
npm --prefix d:\SCOOPY\client run dev
npm --prefix d:\SCOOPY\client run lint
npm --prefix d:\SCOOPY\client test
npm --prefix d:\SCOOPY\client run build
```
