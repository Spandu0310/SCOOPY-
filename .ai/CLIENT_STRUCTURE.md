# Client Structure (`client/`)

**Last updated:** 2026-12-04  
**Stack:** React, Vite, JavaScript, HTML, CSS, Tailwind CSS, `@supabase/supabase-js`

## Directory Tree & Responsibilities
```text
client/
├── public/                     # Static favicon (scoopy-bliss-logo.png)
├── src/
│   ├── assets/                 # Bundled assets (scoopy-bliss-logo.png)
│   ├── components/
│   │   ├── admin/              # AdminRoute guard, ImageUploader, PermissionMatrix
│   │   ├── common/             # CustomerRoute, CartDrawer, PriceDisplay, QuantitySelector, WishlistButton, RatingStars
│   │   ├── orders/             # OrderStatusTimeline
│   │   ├── products/           # CategoryCard, ProductCard, ProductGrid, ProductFilters, ProductGallery, VariantSelector, CustomizationSelector, ReviewCard
│   │   ├── staff/              # StaffRoute guard (permission-gated)
│   │   └── ui/                 # Button, Modal, ConfirmDialog, StatCard, StatusBadge, Pagination, StateViews
│   ├── context/                # AuthContext.jsx, ToastContext.jsx
│   ├── hooks/                  # useDebounce.js, usePagination.js
│   ├── layouts/                # AdminLayout.jsx, StorefrontLayout.jsx, StaffLayout.jsx
│   ├── lib/                    # supabase.js (singleton client + 5 Storage bucket constants & upload rules)
│   ├── pages/admin/            # 17 admin page modules (StaffPage upgraded with Staff List, Add New Staff, Roles & Permissions, Staff Activity Logs)
│   ├── pages/staff/            # StaffLoginPage, StaffSetupPasswordPage, StaffDashboardPage, StaffOrdersPage, StaffKitchenPage, StaffDeliveryPage, StaffOperationsPages (Inventory, Support, Tasks, Activity, Reports, Profile)
│   ├── pages/storefront/       # HomePage, ShopPage, CategoryPage, ProductDetailPage, OffersPage, CartPage, WishlistPage, CheckoutPage, OrderConfirmationPage, TrackOrderPage, InfoPages
│   ├── pages/account/          # CustomerAuthPages, AccountLayout, AccountDashboardPage, AccountOrdersPage, AccountAddressesPage, AccountReviewsPage
│   ├── routes/                 # AdminRoutes.jsx, StorefrontRoutes.jsx, StaffRoutes.jsx
│   ├── services/               # Domain services + storefront/ + staffPanelService.js
│   ├── styles/                 # index.css (Tailwind, brand tokens, focus & reduced-motion rules)
│   ├── tests/                  # Vitest + React Testing Library suites (incl. availability.test.js, pricing.test.js, staffRbac.test.jsx, staffInvite.test.jsx)
│   ├── utils/                  # formatters.js, validators.js, orderTransitions.js, pricing.js, availability.js, rbac.js
│   ├── App.jsx                 # Mounts AdminRoutes (/admin/*), StaffRoutes (/staff/*), and StorefrontRoutes (/*)
│   └── main.jsx
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── eslint.config.js
├── .env.example
└── .env
```
