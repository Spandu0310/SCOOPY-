# Supabase Edge Functions (`server/supabase/functions/`)

- `_shared/cors.ts`: Origin-restricted CORS allowlist (`APP_URL` + `http://localhost:5173`) and Web Crypto HMAC-SHA256 helpers.
- `manage-staff/index.ts`: Admin-only Edge Function for staff Auth invite/deactivate/delete.
- `create-razorpay-order/index.ts`: Creates/prepares pending order and generates a Razorpay Order in paise.
- `verify-razorpay-payment/index.ts`: Verifies Razorpay HMAC signature + payment API state and calls `confirm_paid_order`.
- `razorpay-webhook/index.ts`: Verifies `x-razorpay-signature` against raw body and processes payment/refund webhooks idempotently.
- `refund-razorpay-payment/index.ts`: Admin-only Edge Function to initiate full/partial Razorpay refunds.

## Required Supabase Secrets
Set in **Supabase Dashboard → Edge Functions → Secrets** (or `supabase secrets set`):
- `APP_URL` (e.g. your deployed Vercel URL without trailing slash)
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`

## Deploy Commands
```bash
npx supabase functions deploy create-razorpay-order --workdir server
npx supabase functions deploy verify-razorpay-payment --workdir server
npx supabase functions deploy razorpay-webhook --workdir server --no-verify-jwt
npx supabase functions deploy refund-razorpay-payment --workdir server
npx supabase functions deploy manage-staff --workdir server
```
