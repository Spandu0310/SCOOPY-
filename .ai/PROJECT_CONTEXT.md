# Scoopy Bliss — Project Context

**Last updated:** 2026-12-04  
**Current Phase:** Phase 1 — Admin Panel and Supabase Database (Reorganized into `client/` & `server/`)

## 1. Brand & Business Concept
- **Brand Name:** Scoopy Bliss
- **Tagline:** Every Scoop, A Little Happiness!
- **Business Model:** Single-brand, direct-to-customer (D2C) online ice cream and dessert store.
- **Target Market:** India, Karnataka (city and delivery area not finalized).
- **Currency:** INR (`₹`)
- **Source of Truth:** `ref/PROJECT_OVERVIEW.md`

### Product Categories
Ice Creams, Cakes, Mini Cakes, Sundaes, Milkshakes, Waffles, Brownies, Dessert Combos, Gift Boxes.

## 2. Phase 1 Fixed Technology Stack & Folder Architecture
- **Frontend (`client/`):** React, Vite, JavaScript, HTML, CSS, Tailwind CSS, `@supabase/supabase-js`
- **Backend (`server/`):** Supabase Platform (PostgreSQL, Auth, Storage, RLS, future Edge Functions). No Node.js/Express backend.
- **Database Script (root):** `database_setup.sql` (single consolidated primary SQL setup file).
- **Documentation (root `.ai/`):** Durable project memory across 15 files (`CLIENT_STRUCTURE.md`, `SERVER_STRUCTURE.md`, etc.).

## 3. Phase 1 Strict Scope
- **In Scope:** Admin authentication, Dashboard, Products, Categories, Flavours & Sizes, Customizations, Offers & Coupons, Orders, Customers, Reports, Settings, Supabase database/Storage/RLS foundation.
- **Out of Scope:** Customer-facing storefront, customer login/registration UI, cart/checkout, staff panel, Razorpay/payment gateway, GST invoicing.

## 4. Visual System & Reference Alignment
- Palette: Primary Pink `#E94F83` (Deep Rose `#C9366C` for small-text button contrast), Deep Chocolate `#38251F`, Light Pink `#F9DCE7`, Cream `#FFF9F0`, Peach `#FFE5D2`, Supporting Green `#8CBF88`.
- Typography: `Poppins` (headings) and `Inter` (body & dashboard text).
- Logo: Supplied `ref/Scoopy Bliss Ice Cream Logo.png` preserved in `ref/` and bundled via `client/src/assets/` and `client/public/`.
