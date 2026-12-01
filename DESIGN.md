---
name: Cavazo
description: A wine-led beverage retail SaaS on a neutral Mantine canvas.
colors:
  wine: "#9e3447"
  wine-hover: "#7d2838"
  wine-dark: "#c14d60"
  wine-tint: "#f6d9de"
  wine-deep: "#3d141c"
  wine-pale: "#fdf2f4"
  paper: "#ffffff"
  ink: "#000000"
  muted: "#868e96"
  line: "#dee2e6"
  surface-muted: "#f8f9fa"
  dark-bg: "#242424"
  dark-text: "#c9c9c9"
  dark-muted: "#828282"
  dark-line: "#424242"
  success: "#40c057"
  success-tint: "#d3f9d8"
  success-deep: "#2b8a3e"
  danger: "#fa5252"
typography:
  display:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"
    fontSize: "48px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
  headline:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"
    fontSize: "34px"
    fontWeight: 700
    lineHeight: 1.3
    letterSpacing: "0em"
  title:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"
    fontSize: "26px"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "0em"
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "0em"
  label:
    fontFamily: "-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica, Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0em"
rounded:
  sm: "4px"
  md: "8px"
  xl: "32px"
  pill: "9999px"
spacing:
  xs: "10px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.wine-hover}"
  button-primary-lg:
    backgroundColor: "{colors.wine}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0 22px"
    height: "42px"
  button-default:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "36px"
  button-light:
    backgroundColor: "{colors.wine-tint}"
    textColor: "{colors.wine-deep}"
    rounded: "{rounded.md}"
    padding: "0 14px"
    height: "30px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 12px"
    height: "36px"
  card-product:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "20px"
  badge-pill:
    backgroundColor: "{colors.wine-tint}"
    textColor: "{colors.wine-deep}"
    rounded: "{rounded.pill}"
    padding: "0 12px"
    height: "26px"
  badge-status:
    backgroundColor: "{colors.success-tint}"
    textColor: "{colors.success-deep}"
    rounded: "{rounded.sm}"
    padding: "0 10px"
    height: "20px"
---

# Design System: Cavazo

## Overview

**Creative North Star: "The Modern Bodega"**

Cavazo should feel like a well-run neighbourhood wine shop that happens to have excellent software: warm at the edges, precise at the counter. The interface is built on Mantine's neutral canvas, so the identity comes from restraint rather than decoration — a single cellar-burgundy accent, a familiar system typeface, medium rounded corners, and clear, quiet surfaces. The result reads as a working retail tool, not a lifestyle brand.

Wine leads the experience, but the chrome stays out of its way. Storefront pages give the catalog room: generous vertical space, three-column product grids, and photography treated as inventory evidence. Admin pages are denser and more utilitarian: striped tables, small tinted status badges, and compact controls. The same wine accent marks the primary action everywhere, which keeps a customer-facing catalog and an operations desk visibly part of one product.

Warmth is carried by language, spacing, and the wine palette — never by illustration, mascots, or novelty type. The system is intentionally conservative: cards, inputs, and buttons all share one 8px radius; colour appears as a tint behind content rather than as a full surface. This is a base to extend with better content and real shop identity, not a finished brand.

**Key Characteristics:**
- Neutral Mantine canvas with one cellar-burgundy accent.
- System UI typography; hierarchy from size and weight, not a display face.
- 8px medium radii across controls, cards, and images.
- Soft ambient card lift confirmed as the elevation direction; bordered flat panels are the legacy state.
- Light-tinted badges and quiet striped tables instead of heavy chrome.
- Generous storefront spacing paired with compact admin density.

## Colors

A single wine accent against warm-neutral paper, with green reserved for availability and red for destructive actions.

### Primary
- **Cellar Burgundy** (#9e3447): the only brand accent. Used for primary buttons, active navigation, price emphasis, and wine category badges. In dark mode the filled shade lightens to **Cellar Burgundy Light** (#c14d60) for contrast.
- **Cellar Burgundy Deep** (#7d2838): filled-button hover and other pressed states.
- **Cellar Burgundy Tint** (#f6d9de): light-variant background for badges and compact “Add” buttons.
- **Cellar Burgundy Ink** (#3d141c): text on tinted wine surfaces.
- **Cellar Burgundy Pale** (#fdf2f4): the palest wine wash, used only where a near-white tint is needed on a dark ground.

### Neutral
- **Paper** (#ffffff): page and card background in light mode.
- **Ink** (#000000): primary text in light mode.
- **Muted Gray** (#868e96): subtitles, secondary metadata, and supporting copy.
- **Hairline** (#dee2e6): card, panel, and table borders in light mode.
- **Muted Surface** (#f8f9fa): striped table rows and subtle fills.
- **Night Surface** (#242424): page and card background in dark mode.
- **Night Text** (#c9c9c9): primary text in dark mode.
- **Night Muted** (#828282): secondary text in dark mode.
- **Night Hairline** (#424242): borders and dividers in dark mode.

### Semantic
- **Availability Green** (#40c057): active/published status and success notifications.
- **Availability Tint** (#d3f9d8) with **Availability Ink** (#2b8a3e): the light status badge pairing.
- **Destructive Red** (#fa5252): delete actions, errors, and failure notifications.

### Named Rules
**The One Wine Rule.** Wine is the only accent. It appears on primary actions, active navigation, prices, and wine badges; every other surface stays neutral. A second decorative accent is a regression.

**The Tint-Not-Fill Rule.** Status and category color lives in a light tint behind dark text, not in a saturated filled block. Filled wine is reserved for the one primary action on a surface.

## Typography

**Display Font:** system UI stack (with `-apple-system`, Segoe UI, Roboto, Helvetica, Arial fallbacks)
**Body Font:** the same system UI stack
**Label/Mono Font:** system monospace only for code-like content; no product surface currently uses it

**Character:** Native, quiet, and familiar. The absence of a custom webfont is deliberate: the product should load instantly and let catalog content carry the personality. Hierarchy comes from scale, weight, and spacing rather than a second typeface.

### Hierarchy
- **Display** (700, 48px at `sm` and up; 34px on mobile, 1.3): the home hero only. The highlighted word is set in wine.
- **Headline** (700, 34px, 1.3): page titles such as Catalog, Cart, and admin section headings.
- **Title** (700, 26px, 1.35): empty-state and login-card headings.
- **Body** (400, 16px, 1.55): descriptions, product detail, and form copy. Secondary body text drops to 14px and muted gray.
- **Label** (600, 12px, 1.4): field labels, attribute keys, and small metadata. Uppercase is used only for attribute keys on product detail, never for buttons or badges.

### Named Rules
**The System Voice Rule.** Do not introduce a serif or display webfont. A wine shop earns atmosphere from content and color, not from a boutique typeface.

**The Two-Weight Rule.** Headings and emphasized values use 700; names, labels, and controls use 600; everything else is 400. Do not use 300 or 800 as a third voice.

## Layout

The page container is 1140px wide with 16px side padding, centred. Storefront pages use 40px vertical padding for catalog and product detail, and 80px for the home hero and login. Admin pages use 16px vertical padding and then stack content with 20–32px gaps, making the desk denser than the shop.

The site header is a 64px bar. Below 768px it is a two-column grid (brand and actions); at 768px and up it becomes three columns (brand, centre navigation, actions), with 12–16px gaps. Catalog products flow in one column on mobile, two at 768px, and three at 1200px with 20px gutters. Admin forms use a single column on mobile and two columns at 768px inside a bordered panel. Admin tables keep a 720px minimum width and scroll horizontally on small screens rather than compressing columns.

Spacing follows Mantine's five-step rhythm: 10px, 12px, 16px, 20px, 32px. Components use `md` (16px) for grouped fields, `lg` (20px) for card padding and grid gutters, and `xl` (32px) for page-section separation. Storefront layouts are allowed more air than admin layouts; density is a function of task, not a global setting.

### Named Rules
**The Quiet Container Rule.** Content stays inside the 1140px container. Do not widen admin tables or forms to the viewport edge; horizontal scroll is preferable to cramped columns.

## Elevation & Depth

The current build is mostly flat: cards and panels use a 1px hairline border and no shadow, while menus, dropdowns, and notifications use Mantine's overlay shadow. The confirmed direction is a soft lift: resting cards and panels should carry a low ambient shadow, and hover may raise them one step. Hairline borders remain acceptable where a shadow would be ambiguous against a dark ground, but new surfaces should not add both a heavy outline and a shadow.

Depth is ambient, never structural. There are no stacked glass layers, no hard drop shadows, and no elevation used to signal importance. The wine accent, not shadow, marks the primary action.

### Shadow Vocabulary
- **Resting lift** (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 10px 15px -5px, rgba(0, 0, 0, 0.04) 0 7px 7px -5px`): cards and panels at rest once migrated to the lifted model.
- **Hover lift** (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 20px 25px -5px, rgba(0, 0, 0, 0.04) 0 10px 10px -5px`): interactive cards and raised controls on hover or focus.
- **Overlay** (`box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05), rgba(0, 0, 0, 0.05) 0 28px 23px -7px, rgba(0, 0, 0, 0.04) 0 12px 12px -7px`): menus, popovers, modals, and notifications.

### Named Rules
**The Soft Lift Rule.** A resting card gets a low ambient shadow, not a hard outline. If a surface needs a border for legibility on a dark background, keep it at 1px and drop the shadow rather than layering both.

## Shapes

The system uses one medium corner language: 8px radius on buttons, inputs, cards, images, papers, theme icons, and navigation controls. Small 4px radii are reserved for status badges. The only fully round elements are category filter pills (9999px) and the circular cart count, which are navigation/filter objects rather than content containers.

Borders are thin and functional: 1px hairline gray or dark-gray. Images are clipped to the same 8px radius so product photography sits inside cards rather than on top of them. There are no cut corners, notched panels, or mixed corner scales.

### Named Rules
**The Medium Radius Rule.** Everything structural is 8px. If a new element needs a different radius, it is either a badge (4px) or a filter pill (fully round); there is no fourth option.

## Components

### Buttons
- **Shape:** medium 8px radius, 36px tall at the default size, 18px inline padding, 14px/600 label. Large CTAs use 42px height and 22px padding.
- **Primary:** filled Cellar Burgundy with white text. Hover deepens to Cellar Burgundy Deep; focus shows a 2px wine outline with 2px offset.
- **Secondary / Default:** white paper background, ink text, 1px hairline border. Used for the quieter action beside a primary button.
- **Tertiary / Subtle:** transparent background with wine text; hover adds a 12% wine wash. Used for admin navigation and table-row edit actions.
- **Light:** wine-tint background with deep wine text; used for the compact “Add” action on product cards. Transitions are 100ms ease on background and border, never a lift or scale.

### Inputs / Fields
- **Style:** 36px tall at default, 8px radius, 1px hairline border, paper background, 14px text, 12px inline padding. Labels sit above at 12px/600 with a required asterisk.
- **Focus:** border shifts to wine and the field keeps a quiet single-line treatment; the global focus ring uses a 2px wine outline with 2px offset.
- **Error / Disabled:** errors use destructive red text and border; disabled fields drop to muted gray and keep their shape. Numeric steppers share the same radius as the field.

### Cards / Containers
- **Corner Style:** 8px.
- **Background:** paper in light mode, Night Surface in dark mode.
- **Shadow Strategy:** soft resting lift per the confirmed direction; the current build uses hairline borders only.
- **Border:** 1px hairline where the shadow is absent.
- **Internal Padding:** 20px for product and content cards, 32px for the login and product-form panels.

### Chips / Pills
- **Style:** category filters are 26px-tall fully round badges with 12px horizontal padding and 13px text, `text-transform: none`. Inactive pills use the wine tint with deep wine text; the active pill fills with wine and white text.
- **State:** status badges are smaller (20px tall, 4px radius, 11px/700 text) and use green tint for active, muted gray for inactive, never a filled block.

### Navigation
- **Style:** the header is a 64px bar with a filled wine bottle icon, a 22px wordmark, and 14px/500 links in muted gray. Admin navigation is a bordered paper strip of small buttons: filled wine for the active section, subtle for the rest.
- **Mobile:** navigation collapses into a menu trigger; the header keeps the brand, theme toggle, cart, and account controls visible.

### Signature Component: Category Pill Row
A horizontally wrapping row of wine-tinted pills above the catalog grid. Parents and children are flattened into one row, with the active filter filled in wine. It is the main place where the accent appears at scale, and it should stay one row of small pills — not become a tab bar, segmented control, or sidebar.

## Do's and Don'ts

### Do:
- **Do** use Cellar Burgundy for the single primary action on a surface, active navigation, price emphasis, and wine/category badges.
- **Do** keep structural radii at 8px and reserve 4px for status badges and 9999px for filter pills.
- **Do** use light-tinted badges with `text-transform: none` for categories and order status.
- **Do** give storefront pages more vertical air (40–80px) than admin pages (16px plus 20–32px stacks).
- **Do** keep admin tables striped and horizontally scrollable at a 720px minimum width.
- **Do** migrate touched cards toward the soft resting lift while keeping borders at 1px or removing them.
- **Do** use the system UI stack and carry hierarchy with 400/600/700 weights.

### Don't:
- **Don't** add a second accent colour or let Mantine's default blue anchor leak into new screens; wine or neutral text carries emphasis.
- **Don't** introduce mascots, oversized illustrations, or candy-coloured gradients; this is a working retail tool.
- **Don't** use black-and-gold luxury styling, faux-cellar theatrics, or a serif display face.
- **Don't** round cards, buttons, or inputs beyond 8px; pill shapes belong to filters only.
- **Don't** stack heavy shadows, use glassmorphism, or lift every surface at once.
- **Don't** uppercase button labels or badges; only attribute keys on product detail are uppercase.
