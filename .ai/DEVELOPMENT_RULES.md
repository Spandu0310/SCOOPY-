# Development Rules — Scoopy Bliss

**Last updated:** 2026-12-04

1. **Folder Architecture Discipline:**
   - Keep all React/Vite/Tailwind frontend code inside `client/`.
   - Keep all Supabase backend docs/functions/security/database notes inside `server/`.
   - Do **not** use `frontend/` or `backend/` folder names.
   - Keep `database_setup.sql` as the single consolidated SQL setup file at the repository root; never create duplicate SQL setup files.
   - Keep `client/node_modules/` and `client/dist/` inside `client/` (and excluded from Git).
2. **Strict Phase 1 Scope & Stack:**
   - Build ONLY the Admin Panel + Supabase backend foundation. Do NOT add Express/Node.js servers, customer storefront, staff panel, or payment gateways.
3. **No Fabricated Business Facts:**
   - Never invent store addresses, phone numbers, emails, GSTINs, fake orders, fake payments, or fake analytics.
4. **Security Non-Negotiables:**
   - Never expose `SUPABASE_SERVICE_ROLE_KEY` in `client/` or commit `.env` files.
   - Enforce admin authorization in both `client/` route guards and PostgreSQL RLS (`is_admin()`).
5. **Verification & `.ai/` Maintenance:**
   - Run `npm --prefix client run lint`, `npm --prefix client test`, and `npm --prefix client run build` after changes, and keep all `.ai/` documents synchronized.

## Razorpay & Environment Security Rules (Phase 4)
- Never prefix `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, or `SUPABASE_SERVICE_ROLE_KEY` with `VITE_`.
- Only `VITE_RAZORPAY_KEY_ID` (public Key ID) may be read in `client/src/`.
- Never commit `.env` or `.env.local` files; `.env.example` must contain placeholders only.
