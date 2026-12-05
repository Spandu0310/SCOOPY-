# DESIGN.md

# E-Commerce Design System & UI/UX Blueprint

**Document type:** Visual design specification\
**Reference:** Uploaded "Frosty Delights" dessert-store homepage
screenshot\
**Reference image dimensions:** 736 × 1104 px\
**Target adaptation:** Modern supermarket / grocery e-commerce
experience\
**Status:** Design specification only --- no implementation code
included

------------------------------------------------------------------------

## 0. How to read this specification

This document separates three kinds of information:

-   **Visible:** Directly observable in the supplied screenshot.
-   **Estimated:** A reasoned visual estimate based on the screenshot.
    These are starting values, not measured source values.
-   **Recommended:** A design or usability decision proposed for the
    target supermarket e-commerce experience.

The reference is a long, narrow screenshot of a desktop-style storefront
composition scaled into a 736 px-wide image. It does not prove the
original browser viewport, source dimensions, responsive behavior, font
files, animation timing, hover states, or back-end behavior. Do not
treat inferred details as facts about the original site.

### Adaptation principle

Retain the reference's warm, friendly, promotional, pastel-led character
and clear sequence of homepage sections. Adapt its dessert-specific
brand language into a fresh, approachable supermarket experience. Do not
reuse the reference brand name, logo, exact copy, product photography,
illustrations, or distinctive artwork.

------------------------------------------------------------------------

# 1. Design philosophy and visual direction

## 1.1 Design concept

**Direction:** Friendly premium retail --- soft, fresh, colourful, and
easy to shop.

The reference combines: - A cheerful pastel-pink brand identity. - Warm
cream page backgrounds. - Large product-led hero imagery. - Compact
navigation. - Strong promotional messaging. - Repeated white cards with
rounded corners. - Small benefit statements and trust signals. - A clear
progression from discovery to products, offers, social proof, and footer
information.

For the supermarket adaptation, use the same high-level design rhythm
but replace dessert language with grocery-oriented content: fresh
produce, pantry essentials, dairy, snacks, household products, weekly
offers, product availability, and convenient checkout.

## 1.2 Brand personality

The target experience should feel: - Welcoming rather than corporate. -
Fresh and lively rather than clinical. - Premium through consistency and
photography, not excessive decoration. - Efficient and trustworthy when
customers search, compare, and purchase products. - Easy to understand
for first-time shoppers.

## 1.3 Visual balance

Use a mostly light interface with colourful accents. The reference's
pink is prominent in its announcement strip, buttons, promotional panel,
and footer strip. In the supermarket adaptation, retain pink only if it
is part of the chosen brand identity. Otherwise, translate the same
accent-role into a fresh brand colour such as leaf green, coral, or warm
orange.

**Recommended visual ratio (estimated design guidance):** - 65--75%
light neutral surfaces. - 15--25% product photography and coloured
content panels. - 5--10% strong accent colour and action elements.

These percentages are design guidance, not measurements from the
reference.

------------------------------------------------------------------------

# 2. Reference screenshot analysis

## 2.1 Overall composition

**Visible:** The page is arranged as a long, vertically stacked
homepage. Its major content blocks appear in this order:

1.  Thin announcement / information bar.
2.  Main brand and navigation header.
3.  Hero section with headline, supporting copy, calls to action, and
    large product image.
4.  Four-item service / trust-benefit strip.
5.  Popular product or flavour cards.
6.  Promotional banner beside an about/brand-story panel.
7.  Customer testimonials.
8.  Wide call-to-action banner.
9.  Multi-column footer with brand, links, service information,
    location, newsletter, and payment marks.

**Recommended:** Keep this order for the supermarket homepage because it
gives shoppers a predictable journey: understand the store, discover
categories, browse products, notice offers, gain confidence, and proceed
to shopping.

## 2.2 Visual hierarchy

**Visible:** - The hero headline is the strongest text element. - The
hero product image is the strongest visual element. - Pink bars and
buttons create repeated points of emphasis. - Section headings are
compact, uppercase, and visually distinct. - Product cards repeat
consistently in one horizontal row. - The promotional panel is visually
stronger than ordinary content cards. - Testimonials and footer details
have lower visual priority.

**Recommended hierarchy:** 1. Brand and primary navigation. 2. Hero
message and primary shopping action. 3. Category and product discovery.
4. Current offers. 5. Availability, delivery, and trust information. 6.
Reviews and brand story. 7. Footer and secondary links.

## 2.3 What cannot be confirmed

The screenshot does not establish: - Whether the navigation is sticky. -
Whether the product row is a carousel or a static grid. - Whether the
hero image is a transparent PNG, composite image, or layered asset. -
Whether buttons have hover, focus, loading, or pressed states. - Whether
testimonial arrows work. - Whether the newsletter form validates or
submits. - Whether the site has a mobile-specific menu. - Whether the
page uses glassmorphism, blur, or animated effects. - Whether product
cards open detail pages or add directly to cart.

Treat these as opportunities for deliberate design decisions in the new
site.

------------------------------------------------------------------------

# 3. Color system

## 3.1 Reference-inspired palette

The screenshot visually suggests a warm cream background, vivid
rose-pink accents, pale blush panels, dark brown text, and white cards.
The following HEX values are **estimated approximations**, not extracted
exact source colours.

  Token             Estimated HEX Intended use
  --------------- --------------- ------------------------------------------
  Brand rose            `#E94F83` Main brand accent, primary CTA
  Deep rose             `#C9366C` Hover/pressed accent, strong emphasis
  Soft blush            `#F9DCE6` Highlight panels and decorative surfaces
  Pale blush            `#FFF0F4` Subtle section background
  Warm cream            `#FFF9F0` Main page background
  Pure white            `#FFFFFF` Product cards and content surfaces
  Dark cocoa            `#38251F` Main headings and high-emphasis text
  Warm charcoal         `#514743` Body text
  Muted taupe           `#8A7C77` Secondary text
  Soft border           `#F0E5E3` Card outlines and dividers
  Success green         `#2F8A58` In-stock and successful states
  Warning amber         `#D88A24` Low-stock and caution states
  Error red             `#C93B42` Errors and unavailable states

## 3.2 Supermarket adaptation palette

**Recommended default adaptation:** Keep the warm, friendly visual
character, but use fresh green as the main supermarket action colour.
Pink can remain a secondary promotional accent if the brand wants a
distinctive cheerful identity.

  Token             Recommended HEX Intended use
  --------------- ----------------- --------------------------------------
  Primary green           `#23834B` Primary buttons, selected navigation
  Deep green              `#176238` Hover, active states, emphasis
  Fresh green             `#75B96A` Freshness accents and illustrations
  Pale green              `#EAF5E8` Category highlights and soft panels
  Warm cream              `#FFF9F1` Main page background
  White                   `#FFFFFF` Cards, forms, and content surfaces
  Soft coral              `#F28B83` Secondary promotional accent
  Pale peach              `#FCE9DF` Promotional background
  Heading ink             `#2E302C` Main headings
  Body ink                `#555B54` Body copy
  Muted text              `#858B82` Supporting information
  Border                  `#E9EDE6` Dividers and card borders
  Success                 `#26834A` Successful payment / available
  Warning                 `#C78320` Low stock
  Error                   `#C74646` Out of stock / validation error
  Information             `#3477B8` Informational notices

## 3.3 Colour usage rules

-   Use the primary colour for the main shopping action, not for every
    decorative element.
-   Use dark text on light surfaces for readable contrast.
-   Use pale colour fills behind promotional content rather than large
    saturated backgrounds everywhere.
-   Reserve warning, success, and error colours for meaningful status
    information.
-   Never communicate stock status through colour alone; include text
    and, where useful, an icon.
-   Check text and control contrast against WCAG 2.2 AA expectations.

------------------------------------------------------------------------

# 4. Typography system

## 4.1 Typography character

**Visible:** The reference uses a condensed, bold display style for the
main uppercase headline, a contrasting script style for the supporting
hero phrase, and compact sans-serif text for navigation, body copy,
labels, and product details.

The exact fonts cannot be identified reliably from the screenshot.

## 4.2 Recommended font families

Use a restrained two-family system:

-   **Headings:** `Manrope` or `Poppins` --- friendly geometric
    sans-serif with strong weights.
-   **Body and interface:** `Inter` or `DM Sans` --- clear and highly
    readable.
-   **Optional decorative accent:** A script font may be used sparingly
    for a short campaign phrase only. Do not use script for navigation,
    product names, prices, forms, or long text.

Recommended pairing: **Manrope + Inter**.

## 4.3 Type scale

Values below are **recommended starting estimates**. Adjust after
checking real browser layouts.

  Role                     Desktop estimate   Mobile estimate Weight / line height
  ---------------------- ------------------ ----------------- ----------------------
  Hero headline                   48--60 px         34--42 px 800 / 0.98--1.08
  Hero accent phrase              36--48 px         28--34 px 600 / 1.05
  Page section heading            24--30 px         21--25 px 750 / 1.2
  Card/product title              14--16 px         14--15 px 650 / 1.3
  Body text                       14--16 px         14--16 px 400 / 1.5--1.65
  Navigation                      12--14 px         14--16 px 600 / 1.2
  Button label                    12--14 px         13--15 px 700 / 1.0
  Eyebrow / metadata              10--12 px         11--12 px 600 / 1.3

## 4.4 Typography rules

-   Use sentence case for most headings; reserve uppercase for small
    section labels if needed.
-   Keep paragraph line length comfortable, ideally around 45--75
    characters.
-   Use weight and size, not multiple decorative fonts, to establish
    hierarchy.
-   Make product prices visually prominent and easy to compare.
-   Avoid very small footer and legal text on mobile.
-   Avoid using all-caps for long messages.

------------------------------------------------------------------------

# 5. Spacing and layout system

## 5.1 General layout

**Visible:** The reference has a centered content area, compact gaps
between sections, consistent horizontal alignment, and repeated card
spacing.

**Recommended:** Use a responsive centered container with a maximum
width around **1200--1280 px** on large desktop screens. This is an
estimate for the new implementation, not a measured reference value.

## 5.2 Spacing scale

Use a consistent 4 px base scale.

  Token          Value Typical use
  ------------ ------- -------------------------------
  `space-1`       4 px Icon/text micro-gap
  `space-2`       8 px Tight component spacing
  `space-3`      12 px Card internal gaps
  `space-4`      16 px Standard padding
  `space-5`      20 px Form and card spacing
  `space-6`      24 px Component separation
  `space-8`      32 px Section internal spacing
  `space-10`     40 px Small section gaps
  `space-12`     48 px Standard section spacing
  `space-16`     64 px Large section spacing
  `space-20`     80 px Major desktop section spacing

## 5.3 Alignment rules

-   Align the logo, page content, section headings, and footer columns
    to the same container edges.
-   Use consistent gaps between product cards.
-   Keep hero text aligned to a clear left edge.
-   Vertically center hero copy against the main product visual on
    desktop.
-   Use a consistent baseline for prices and product actions where
    practical.
-   Avoid arbitrary offsets that make the layout difficult to maintain.

------------------------------------------------------------------------

# 6. Homepage structure and section layouts

## 6.1 Announcement bar

**Visible:** A thin full-width pink strip at the top contains
location/address information, a delivery promotion, opening hours, and
social icons.

**Recommended supermarket adaptation:** - Show a concise delivery
message, service area, store hours, or current promotion. - Keep one
main message on small screens. - Do not overload the strip with multiple
tiny text groups. - Use a high-contrast text colour and adequately sized
links. - If location selection is supported, make it an explicit
accessible control.

**Estimated desktop height:** 28--36 px.\
**Recommended mobile height:** 30--40 px, with overflow content removed
or simplified.

## 6.2 Main header and navigation

**Visible:** A white or very pale header area contains a left-aligned
logo, centered horizontal navigation, and a prominent pink order button
on the right.

**Recommended supermarket navigation:** - Brand logo. - Home. - Shop /
Categories. - Offers. - Fresh Produce. - About. - Contact / Help. -
Search control. - Cart control with item count. - Optional account
control if customer accounts are part of the product scope.

For a kiosk flow without customer login, do not make account
registration a required shopping step. The cart and checkout actions
should remain obvious.

**Estimated desktop header height:** 68--84 px.\
**Recommended behavior:** Sticky header may be used if it does not
consume too much screen space. This is a recommendation, not an observed
reference behavior.

## 6.3 Hero section

**Visible:** A two-column composition. The left side has a small
decorative eyebrow, large two-part headline, short paragraph, two CTA
buttons, and three compact benefit points. The right side contains a
large cut-out dessert image with decorative accents and a circular
freshness-style badge.

**Recommended supermarket adaptation:** - Eyebrow: short freshness or
service message. - Main heading: a concise promise about fresh everyday
shopping. - Supporting copy: explain product quality, convenience, or
shopping ease. - Primary CTA: "Shop Now" or "Explore Products". -
Secondary CTA: "View Offers". - Three short trust points: fresh
selection, clear pricing, convenient shopping. - Right-side image:
high-quality composition of fresh produce or a curated grocery basket. -
Optional circular badge: "Fresh Picks", "Weekly Offers", or a real,
supportable claim.

**Estimated desktop layout:** 48--52% text / 48--52% visual, with a gap
of 24--48 px.\
**Recommended mobile layout:** Text first, then image; stack CTAs or
allow full-width buttons.

Do not use a badge for a claim such as "100% fresh" unless the business
can substantiate it.

## 6.4 Service-benefit strip

**Visible:** A white horizontal strip with four evenly spaced
icon-and-text benefits overlaps or sits directly below the hero.

**Recommended items:** - Fresh product selection. - Convenient delivery
or pickup. - Secure payment. - Easy returns or customer support.

Each item should contain a simple icon, short title, and one-line
explanation. On mobile, convert to a two-column grid or a horizontally
scrollable row with visible affordances.

## 6.5 Category discovery

**Recommended addition:** The reference moves from benefits into popular
products. For a supermarket, add category discovery before or alongside
popular products.

Possible categories: - Fruits. - Vegetables. - Dairy and bakery. -
Snacks. - Beverages. - Pantry essentials. - Household essentials.

Use image-led category tiles with consistent image crops, short labels,
and clear navigation affordances.

## 6.6 Popular products section

**Visible:** A section heading sits above a single row of six compact
product cards. Each card uses a product image, short product name, and
small pink CTA button.

**Recommended supermarket product card content:** - Product image. -
Product name. - Pack size / unit. - Current price. - Optional original
price and discount. - Availability state where useful. - Add button or
quantity control.

**Desktop:** Aim for 4--6 columns depending on available width and card
content.\
**Tablet:** 2--3 columns.\
**Mobile:** 2 columns for grocery products, or a single horizontal
carousel if the design calls for larger imagery.

Do not sacrifice price and quantity readability to preserve a six-card
desktop row on mobile.

## 6.7 Promotional banner and brand-story section

**Visible:** A wide pink promotional panel sits beside a light "About
Us" panel with supporting imagery and small brand values.

**Recommended supermarket adaptation:** - Left panel: a genuine weekly
offer, seasonal promotion, or bundle. - Right panel: a concise store
story, sourcing promise, or service explanation. - Use real offer
conditions and dates. - Use product photography that directly supports
the offer. - Keep the two panels visually balanced but allow the
promotional offer to lead.

On mobile, stack the panels and place the offer details before
decorative imagery.

## 6.8 Testimonials / customer reviews

**Visible:** A centered section heading and three white testimonial
cards. Each contains a circular customer portrait, star rating, short
quote, and customer name. Small arrow controls appear near the section
heading.

**Recommended:** - Use real, permissioned reviews only. - If using a
carousel, provide accessible previous/next buttons and clear focus
states. - Avoid auto-advancing testimonials; if auto-advance is used,
provide pause controls. - Keep each quote concise. - Do not invent
customer identities, ratings, or endorsements.

## 6.9 Final call-to-action banner

**Visible:** A full-width pink banner near the footer contains a short
promotional headline, supporting line, product imagery at the edges, and
an order CTA.

**Recommended supermarket adaptation:** - Reinforce the core shopping
action. - Use one clear CTA. - Use a short message about discovering
products or current offers. - Avoid repeating the hero headline
verbatim.

## 6.10 Footer

**Visible:** The footer has a brand column, quick links,
customer-service links, location details, newsletter signup, social
icons, and a bottom strip with copyright and payment logos.

**Recommended footer groups:** 1. Brand summary and social links. 2.
Shop categories and popular links. 3. Help, delivery, returns, and FAQs.
4. Store locations and contact information. 5. Newsletter / offers
subscription. 6. Bottom legal links and supported payment methods.

Only display payment logos for payment methods actually supported. Do
not show placeholder addresses or fictional contact information in
production.

------------------------------------------------------------------------

# 7. Navigation and header behavior

## 7.1 Desktop

-   Keep the brand mark left-aligned.
-   Keep primary navigation in a single clear row.
-   Make the main shopping CTA visually distinct.
-   Include search and cart access if product discovery is central.
-   Use a subtle active-page indicator, such as a short underline or
    colour change.
-   Avoid tiny navigation labels and excessive menu items.

## 7.2 Mobile

-   Replace the full horizontal navigation with a compact header.
-   Keep logo, search (if needed), and cart visible.
-   Use a clearly labelled menu button for secondary navigation.
-   Use a full-height or partial-height drawer with a clear close
    control.
-   Keep cart access available throughout the shopping flow.
-   Ensure the menu can be operated with keyboard and assistive
    technology.

## 7.3 Interaction states

Every navigation control needs: - Default. - Hover (pointer devices). -
Focus-visible. - Active / selected. - Disabled, if applicable.

The screenshot does not reveal these states; they are required
recommendations for the new experience.

------------------------------------------------------------------------

# 8. Product cards and product display system

## 8.1 Card anatomy

Recommended card structure: 1. Image container. 2. Optional badge (sale,
new, popular, or limited availability). 3. Product name. 4. Unit / pack
size. 5. Price and optional comparison price. 6. Availability message
where necessary. 7. Add-to-cart action.

## 8.2 Visual treatment

**Reference-visible:** White cards, rounded corners, product image at
the top, centered short title, and a compact CTA.

**Recommended estimates:** - Card radius: 12--18 px. - Image area:
square or 4:3 depending on category. - Internal padding: 12--16 px. -
Border: 1 px soft neutral. - Shadow: very subtle, mainly for
separation. - Card gap: 14--20 px desktop. - Product image fit:
`contain` for isolated packaged goods; `cover` for lifestyle/category
photography.

## 8.3 Product image consistency

-   Use consistent image dimensions and background treatment within a
    product grid.
-   Avoid mixing studio cut-outs, lifestyle scenes, and low-resolution
    thumbnails in the same row unless intentionally art-directed.
-   Keep product packaging and quantity information legible.
-   Provide descriptive alternative text.
-   Use a neutral or soft-tinted image background for consistency.

## 8.4 Stock and availability states

For a supermarket system, product availability is functional
information, not just decoration.

Recommended states: - **In stock:** "In stock" or available quantity
where appropriate. - **Low stock:** A clear text warning such as "Only a
few left" when the data supports it. - **Out of stock:** Disable
purchase action and show a clear unavailable state. - **Restocking:**
Show an expected availability message only when reliable information
exists.

Never display a misleading "Add" control for an unavailable product.
Avoid showing exact warehouse or internal stock details to customers
unless the product explicitly requires that transparency.

------------------------------------------------------------------------

# 9. Buttons, badges, icons, and UI components

## 9.1 Buttons

Use a consistent button family.

  -----------------------------------------------------------------------
  Variant                 Appearance              Use
  ----------------------- ----------------------- -----------------------
  Primary                 Solid primary green,    Shop, add to cart,
                          white text              checkout

  Secondary               White / light surface   Explore, view details
                          with primary border     

  Tertiary                Text or low-emphasis    View all, learn more
                          control                 

  Promotional             Accent-filled surface   Limited campaign CTA

  Destructive             Error colour            Remove or cancel where
                                                  necessary
  -----------------------------------------------------------------------

**Recommended estimates:** - Button height: 42--48 px desktop. - Mobile
touch target: at least 44 × 44 CSS px; 48 px is a useful target. -
Horizontal padding: 16--22 px. - Radius: 8--12 px. - Label weight:
650--700. - Transition: approximately 150--220 ms.

## 9.2 Badges

Use compact badges for: - Sale. - New. - Popular. - Fresh pick. - Low
stock. - Out of stock.

Keep badge text short. Do not place several competing badges on one
product card.

## 9.3 Icons

-   Use one consistent icon family and stroke style.
-   Prefer simple line icons.
-   Pair unfamiliar icons with text labels.
-   Keep decorative icons from interfering with screen-reader output.
-   Use icons consistently for delivery, freshness, payment, rewards,
    search, cart, and navigation.

## 9.4 Form controls

Search, newsletter, quantity, location, and checkout controls should
have: - Visible labels or accessible names. - Clear focus states. -
Useful validation messages. - Adequate touch targets. - Clear error and
success feedback.

------------------------------------------------------------------------

# 10. Backgrounds, gradients, shadows, glass effects, and depth

## 10.1 Backgrounds

**Visible:** The reference uses a warm cream page background with white
content cards and pale pink promotional sections.

**Recommended supermarket adaptation:** - Main page: warm cream or very
pale neutral. - Product cards: white. - Category surfaces: pale green or
pale peach. - Promotions: one stronger brand-colour panel. - Footer: a
light neutral or brand-accent surface with strong text contrast.

## 10.2 Gradients

The screenshot does not establish a specific gradient system. Use
gradients only if they support the brand.

Recommended optional gradients: - Very subtle cream-to-pale-green hero
background. - Soft green tint behind a category feature. - Restrained
tonal gradient on a promotional banner.

Avoid strong multi-colour gradients behind product text.

## 10.3 Shadows and borders

The screenshot suggests soft card separation, but the exact shadow
values are not measurable.

Recommended starting levels: - **Level 0:** No shadow; use for flat
sections. - **Level 1:** Very subtle shadow for product cards. - **Level
2:** Slightly stronger shadow for floating menus and cart panels. -
**Level 3:** Reserved for modal overlays or elevated dialogs.

Use borders for structure where a shadow is unnecessary. Avoid dark,
heavy shadows.

## 10.4 Glassmorphism and blur

No clear glassmorphism or blur effect is directly established by the
screenshot. Do not add glass effects simply because they are
fashionable.

If a translucent sticky panel is introduced, preserve text contrast and
ensure the content behind it does not reduce readability.

## 10.5 Decorative depth

Use product photography, soft surface contrast, and restrained shadows
as the main sources of depth. Decorative floating shapes may be used in
campaign areas, but should not obscure product information or controls.

------------------------------------------------------------------------

# 11. Animation and interaction specifications

The screenshot is static. The following are **recommended behaviors**,
not observed reference interactions.

## 11.1 Motion principles

-   Motion should communicate feedback, continuity, or hierarchy.
-   Keep transitions short and calm.
-   Avoid animation that blocks shopping.
-   Avoid excessive parallax, bouncing, or continuous movement.
-   Respect the operating system's reduced-motion preference.

## 11.2 Recommended motion details

  ------------------------------------------------------------------------
  Element               Recommended behavior            Estimated duration
  --------------------- --------------------- ----------------------------
  Button                Slight colour/shadow                   150--200 ms
                        change                

  Product card          Small lift or shadow                   160--220 ms
                        increase              

  Product image         Very subtle scale on                   180--250 ms
                        hover                 

  Cart drawer           Slide in from side                     220--300 ms

  Toast message         Fade/slide in, then                    180--240 ms
                        dismiss               

  Section reveal        Gentle opacity and                     250--400 ms
                        small vertical        
                        movement              

  Accordion             Height and opacity                     180--250 ms
                        transition            

  Navigation indicator  Smooth                                 150--200 ms
                        underline/colour      
                        transition            
  ------------------------------------------------------------------------

## 11.3 Shopping micro-interactions

Recommended: - Add-to-cart confirmation with updated cart count. -
Quantity control feedback. - Loading state while a cart action is
processed. - Clear inline message when an item is unavailable. -
Checkout progress indication. - Payment success and failure feedback. -
Confirmation before destructive actions where appropriate.

Do not rely only on animation to confirm payment or order success. Show
an explicit status message and order reference.

------------------------------------------------------------------------

# 12. Responsive design rules and breakpoints

The reference screenshot does not provide responsive states. The
following breakpoints are **recommended starting points**, not measured
source breakpoints.

  -----------------------------------------------------------------------
  Breakpoint                          Target layout
  ----------------------------------- -----------------------------------
  Small mobile: below 480 px          Single-column hero; two-column
                                      product grid where legible

  Large mobile: 480--767 px           Compact header; stacked sections;
                                      2-column products

  Tablet: 768--1023 px                Reduced navigation; 2--3 product
                                      columns

  Desktop: 1024--1279 px              Full navigation; 3--4 product
                                      columns

  Wide desktop: 1280 px and above     Centered max-width container; 4--6
                                      product columns
  -----------------------------------------------------------------------

## 12.1 Responsive rules

-   Design mobile layouts intentionally rather than merely shrinking
    desktop.
-   Prevent horizontal page overflow.
-   Reflow hero content without cropping the primary product image.
-   Reduce decorative elements before reducing essential text size.
-   Maintain consistent spacing and card alignment.
-   Keep buttons and controls touch-friendly.
-   Ensure promotional text remains readable over imagery.
-   Use responsive image sources and appropriately sized assets.
-   Avoid forcing all footer columns into a tiny single row.

## 12.2 Mobile-specific section order

Recommended mobile order: 1. Compact header. 2. Hero message and CTA. 3.
Hero image. 4. Key service benefits. 5. Category shortcuts. 6. Popular
products. 7. Main promotion. 8. Brand story. 9. Reviews. 10. Final CTA.
11. Footer.

The announcement bar should be shortened or reduced to one useful
message.

------------------------------------------------------------------------

# 13. Image and asset guidelines

## 13.1 Art direction

The reference relies heavily on large, appetizing product imagery. The
supermarket adaptation should use: - High-quality fresh produce
photography. - Consistent product pack shots. - Natural-looking
lighting. - Clean backgrounds. - Realistic colour and texture. - A
coherent image style across categories.

## 13.2 Image ratios

Recommended starting ratios: - Hero campaign image: 4:3 or 1:1 depending
on composition. - Product cards: 1:1. - Category tiles: 4:3 or 1:1. -
Promotional banners: approximately 2:1 to 3:1. - Customer portraits: 1:1
circular crop. - Brand-story image: 4:3 or 3:4 depending on layout.

These are recommendations, not source measurements.

## 13.3 Asset quality

-   Prefer WebP or AVIF for web delivery when supported, with suitable
    fallbacks.
-   Use transparent PNG or WebP only when a clean cut-out is genuinely
    needed.
-   Avoid stretched, pixelated, or watermarked images.
-   Keep a consistent crop and visual scale across product cards.
-   Use meaningful file naming and descriptive alt text.
-   Optimize image weight without visibly damaging quality.
-   Avoid using the same hero image repeatedly in different sections.

## 13.4 Brand assets

Create original: - Logo and wordmark. - Category illustrations or
imagery. - Promotional graphics. - Icon treatment. - Product photography
library. - Empty-state illustrations if needed.

Use the reference as a layout and art-direction guide, not as an asset
source to reproduce.

------------------------------------------------------------------------

# 14. Component design specifications

The following component inventory describes the intended visual system.
It is not source code.

  -----------------------------------------------------------------------
  Component               Required content /      Design notes
                          states                  
  ----------------------- ----------------------- -----------------------
  AnnouncementBar         Message, optional link  Compact, high contrast

  SiteHeader              Logo, navigation,       Clear hierarchy
                          search, cart            

  MobileNavigation        Menu, links, close      Accessible drawer
                          action                  

  HeroSection             Eyebrow, heading, copy, Split desktop layout
                          CTAs, image             

  BenefitStrip            Icon, title, short      Four items desktop
                          description             

  CategoryTile            Image, category label   Consistent crops

  ProductCard             Image, name, unit,      White rounded surface
                          price, status, action   

  ProductGrid             Cards, section title,   Responsive columns
                          view-all link           

  OfferBanner             Offer title,            Strong accent panel
                          conditions, CTA,        
                          imagery                 

  BrandStory              Short text, image,      Warm and human
                          values                  

  ReviewCard              Rating, quote, author   Only genuine reviews

  NewsletterForm          Label, email, consent,  Accessible validation
                          feedback                

  CartDrawer              Items, quantity,        Clear editing controls
                          subtotal, CTA           

  StockStatus             Text status, optional   Never colour-only
                          icon                    

  Footer                  Links, contact, social, Responsive columns
                          legal                   

  Toast                   Confirmation or error   Brief and dismissible

  Dialog                  Important decision or   Focus management
                          confirmation            
  -----------------------------------------------------------------------

## 14.1 Component consistency

-   Reuse the same radius scale.
-   Use the same spacing scale.
-   Keep button heights consistent.
-   Use one icon family.
-   Keep heading hierarchy consistent.
-   Use shared status colours and wording.
-   Provide consistent empty, loading, error, and success states.

------------------------------------------------------------------------

# 15. Accessibility and usability guidelines

The reference screenshot alone cannot establish accessibility
compliance. The new site should be designed and tested for
accessibility.

## 15.1 Visual accessibility

-   Meet WCAG 2.2 AA contrast targets where applicable.
-   Do not put small text over busy product photography without a solid
    or sufficiently opaque backing.
-   Do not use colour as the only way to communicate status.
-   Support browser zoom and text resizing.
-   Avoid tiny text in the announcement bar and footer.
-   Ensure focus indicators are visible.

## 15.2 Keyboard and assistive technology

-   All interactive elements must be keyboard accessible.
-   Use meaningful labels for icon-only controls.
-   Preserve logical heading order.
-   Provide useful alternative text for informative images.
-   Use empty alt text for purely decorative imagery.
-   Ensure menus, drawers, and dialogs manage focus correctly.
-   Announce cart updates and form feedback accessibly.

## 15.3 Shopping usability

-   Keep search easy to locate.
-   Show prices and pack sizes clearly.
-   Make quantity changes understandable.
-   Keep the cart accessible.
-   Explain delivery, pickup, and payment conditions before the final
    step.
-   Avoid unnecessary form fields.
-   Show clear errors and recovery actions.
-   Make stock availability understandable without exposing confusing
    internal inventory terminology.

------------------------------------------------------------------------

# 16. Frontend implementation recommendations

These are architecture recommendations for the future build, not code or
a development prompt.

## 16.1 Design tokens

Maintain a central design-token reference for: - Brand and semantic
colours. - Typography families and type scale. - Spacing. - Border
radius. - Shadows. - Container widths. - Breakpoints. - Motion durations
and easing.

Avoid one-off values unless a component has a documented reason.

## 16.2 Component architecture

Organize the interface around reusable components such as: - Header and
navigation. - Hero. - Benefits. - Category tiles. - Product cards and
grids. - Promotions. - Reviews. - Cart. - Forms. - Footer.

Keep customer-facing shopping components separate from staff/admin
inventory components. They have different tasks and information density.

## 16.3 State and feedback design

Plan UI states for: - Loading. - Empty results. - Search with no
matches. - Item added. - Item removed. - Quantity updated. - Out of
stock. - Low stock. - Payment pending. - Payment successful. - Payment
failed. - Network or server error.

A visual design specification should define these states before
implementation begins.

## 16.4 Performance

-   Optimize and responsively serve images.
-   Lazy-load below-the-fold imagery where appropriate.
-   Avoid excessive animation libraries and unnecessary effects.
-   Prevent layout shifts by reserving image dimensions.
-   Keep the initial homepage view fast and visually stable.
-   Ensure essential shopping actions remain usable on slower
    connections.

## 16.5 Separate supermarket operational interfaces

If the project includes inventory management: - Keep the public
storefront friendly and low-density. - Use a more structured dashboard
for staff. - Make stock quantities, product identifiers, batch
information, shelf locations, and restock status easy to scan. - Clearly
distinguish shelf quantity from warehouse quantity if both are
tracked. - Use prominent but accessible alerts for threshold events. -
Do not mix staff-only operational data into the customer shopping
interface unless it has a clear customer benefit.

------------------------------------------------------------------------

# 17. Design quality checklist

## Brand and visual identity

-   [ ] The brand feels friendly, fresh, and recognisable.
-   [ ] The palette is consistent across the whole experience.
-   [ ] Typography has a clear hierarchy.
-   [ ] Product imagery has a consistent art direction.
-   [ ] Decorative elements do not compete with shopping tasks.

## Layout and hierarchy

-   [ ] Header and content align to a shared container.
-   [ ] Hero message and CTA are immediately understandable.
-   [ ] Section spacing is consistent.
-   [ ] Category discovery is easy.
-   [ ] Product cards show essential buying information.
-   [ ] Offers are clear and their conditions are visible.
-   [ ] Footer links are organised and readable.

## Interaction

-   [ ] Buttons have hover, focus, active, and disabled states.
-   [ ] Cart feedback is immediate and clear.
-   [ ] Search and filters have useful empty/error states.
-   [ ] Stock states are understandable.
-   [ ] Forms explain errors and success.
-   [ ] Motion is subtle and respects reduced-motion preferences.

## Responsive behavior

-   [ ] No horizontal overflow at supported widths.
-   [ ] Mobile navigation is easy to use.
-   [ ] Hero content reflows cleanly.
-   [ ] Product cards remain readable.
-   [ ] Touch targets are sufficiently large.
-   [ ] Footer columns stack logically.

## Accessibility and trust

-   [ ] Contrast is checked.
-   [ ] Keyboard navigation works.
-   [ ] Images have appropriate alternative text.
-   [ ] Status is not conveyed by colour alone.
-   [ ] Real offers, reviews, delivery promises, and payment methods are
    shown accurately.
-   [ ] Checkout communicates costs and status clearly.

------------------------------------------------------------------------

# 18. Implementation priorities

Prioritize design decisions in the following order.

## Priority 1 --- Foundation

1.  Confirm brand name and brand personality.
2.  Finalize primary and semantic colours.
3.  Finalize typography.
4.  Establish spacing, radius, shadow, and container tokens.
5.  Define desktop and mobile layout rules.

## Priority 2 --- Core shopping experience

1.  Header and navigation.
2.  Hero section.
3.  Category discovery.
4.  Product cards and product listing.
5.  Search and filtering.
6.  Cart and quantity controls.
7.  Checkout and order confirmation.

## Priority 3 --- Brand and conversion sections

1.  Benefits strip.
2.  Promotional banners.
3.  Brand story.
4.  Genuine customer reviews.
5.  Newsletter and footer.

## Priority 4 --- Operational and advanced states

1.  Product availability states.
2.  Low-stock and out-of-stock states.
3.  Admin inventory dashboard visual system.
4.  Restock notifications and status.
5.  Loading, empty, error, and success states.

## Priority 5 --- Polish and validation

1.  Responsive review at all target breakpoints.
2.  Keyboard and screen-reader review.
3.  Contrast and touch-target review.
4.  Motion and reduced-motion review.
5.  Image optimization and performance review.
6.  Cross-browser visual consistency.

------------------------------------------------------------------------

# 19. Final design direction summary

The target website should translate the reference's cheerful,
product-led dessert-store composition into a **friendly premium
supermarket storefront**.

### Preserve from the reference

-   Warm, welcoming atmosphere.
-   Clear announcement strip.
-   Compact branded navigation.
-   Large two-column hero.
-   Strong primary and secondary CTAs.
-   Product-led cards.
-   A distinct promotional panel.
-   Brand-story and trust sections.
-   Testimonials and a structured footer.
-   Rounded cards and restrained depth.

### Adapt for the supermarket

-   Replace dessert imagery with fresh grocery and product photography.
-   Replace flavour navigation with meaningful product categories.
-   Use green as the primary action colour if it fits the brand.
-   Add search, filters, pack sizes, prices, and stock states.
-   Make cart and checkout interactions clear.
-   Keep operational inventory information in a separate staff
    interface.
-   Ensure the design works well on mobile as well as desktop.

### Avoid

-   Copying the reference logo, brand name, exact copy, or artwork.
-   Using decorative script fonts for essential information.
-   Overusing pink, gradients, shadows, or animations.
-   Hiding price, quantity, or availability information.
-   Treating inferred reference behavior as verified fact.
-   Showing unsupported promotional, stock, delivery, or review claims.

**Design principle:** A cheerful first impression, clear product
discovery, trustworthy information, and a friction-light shopping
journey.

------------------------------------------------------------------------

**End of DESIGN.md**
