# In-Game Trading — Program Specification (MVP)

## Overview

A personal investment tracking tool for in-game item trading.
The owner buys gacha boxes, registers what they receive, and creates shareable listings for buyers.

---

## Current Status

**Frontend MVP is complete and running locally.**
Stack: Next.js 16 + TypeScript + Tailwind v4 + Zustand (localStorage persistence).
Backend (FastAPI + DynamoDB) is not yet built. All data is mocked via Zustand stores.
Migration path: swap `src/lib/api/` implementations to real HTTP calls — no frontend changes needed.

---

## Actors

- **Owner** — the authenticated user. Manages all data.
- **Buyer** — unauthenticated visitor who views a shared listing via public link.

---

## Authentication (Mock)

- Login page at `/login` with hardcoded credentials: `bank` / `bankbank`
- Auth state stored in Zustand (`igt-auth` localStorage key)
- `AuthGuard` component wraps all dashboard routes — redirects to `/login` if not authenticated
- Sidebar shows logged-in username and a sign out button
- When backend is added: replace mock auth store with Cognito via AWS Amplify Auth

---

## Core Concepts

### Lot
A single purchase session. Represents one round of spending (e.g. top-up + buy gacha boxes).
- Has a label and a cost amount
- Acts as an inventory source — items received from that session are registered under it
- Multiple lots can hold the same item; inventory is tracked per lot for FIFO selling
- Clicking a lot label navigates to its detail page

### Item
Master record of a unique in-game item.
- Registered once, reused across lots
- Has a name, optional description, optional image, and one optional category
- Image stored as base64 data URL in mock (will be S3 key in production)
- Image input supports: `Ctrl+V` paste, drag-and-drop, click-to-upload
- Items with different attributes (e.g. `Sword +7 1slot` vs `Sword +7 2slot`) are treated as **separate items**
- Use the name and description fields to distinguish variations

### Category
Two-level hierarchy: parent → child (e.g. Weapon → One-handed weapon).
- Managed as a separate entity, not a hardcoded enum
- Can be created on the fly from any item form
- Seed data: Weapon / One-handed weapon, Costume / Upper / Middle / Lower
- One category per item

### LotItem
The junction between a Lot and an Item.
- Records how many units of an item came from a specific lot
- Tracks `units`, `units_sold`, `units_remaining`
- Used for FIFO deduction when a sale occurs

### Listing
A shareable quotation the owner creates to offer items to buyers.
- Contains one or more items with `units_offered`, `price_ingame` (nullable), `price_real` (nullable)
- At least one price must be set per item. Both prices are independent — owner sets them freely
- Has a unique `share_token` → public URL: `/share/{token}`
- Has a `type`: `standard` (owner-created) or `adhoc` (auto-created for ad-hoc sales, hidden from list)
- Can be duplicated — creates an inactive copy titled `Copy of ...` for easy price adjustment
- Can be edited — title and full item list replaceable at any time
- Can be activated/deactivated — inactive listings show as unavailable on public view
- Multiple active listings can exist simultaneously — same item can appear in multiple listings at different prices
- No inventory reservation at listing creation — deduction only happens at sale time

### Transaction
A record of a completed sale.
- Created when the owner records a sale from a listing
- Each sale line is one transaction record: item + units + currency type (ingame / real / both)
- Splitting by currency: e.g. 2 swords sold — 1 via in-game currency, 1 via real currency = 2 transaction records
- Prices snapshotted at time of sale — never change after recording
- Stores FIFO trail: which lots were debited and how many units each
- Used for future profit/loss analysis

---

## Pages

| Route | Auth | Description |
|---|---|---|
| `/login` | public | Mock login page |
| `/lots` | required | List all lots, CRUD |
| `/lots/[lot_id]` | required | Lot detail — manage items in lot |
| `/inventory` | required | All items with unit counts, prices, activate toggle |
| `/listings` | required | List all listings, create/edit/duplicate/delete |
| `/listings/[listing_id]` | required | Listing detail — view items, record sale, share link |
| `/orders` | required | Incoming quote requests from buyers |
| `/store` | public | Marketplace catalog — search, filter, add to cart |
| `/cart` | public | Cart review, Discord contact, submit quote |
| `/share/[token]` | public | Buyer-facing listing view |

---

## Features

### 1. Lot Registration (`/lots`)

- Create lot with label + cost
- List all lots sorted newest first, showing item count badge
- Edit lot label and cost
- Delete lot (blocked if items are registered under it)
- Lot label is a link → navigates to lot detail

### 2. Lot Detail (`/lots/[lot_id]`)

- Shows lot label, cost, created date
- Table of items in this lot: thumbnail, name, units, sold, remaining badge
- Add item modal with two tabs:
  - **Pick existing** — dropdown of items not yet in this lot
  - **Create new** — name, description, category (with on-the-fly create), image upload
- Edit units inline per row
- Edit item info (name, description, category, image) via modal
- Remove item from lot (blocked if any units have been sold)

### 3. Inventory (`/inventory`)

- Summary strip: total distinct items, total units in stock, active on storefront count
- Table: thumbnail, name, description, in-game location, category badge, price_ingame, price_real, stock badge, storefront status badge
- **Activate** — only allowed when at least one price is set and units_remaining > 0
- **Deactivate** — always allowed
- **Edit** — updates name, description, category, prices, location, image. Automatically deactivates the item so owner must review and reactivate before it goes live again
- Units are derived live from LotItem records

### 4. Listings (`/listings`)

- List all standard listings sorted newest first
- Each row shows: title (link), item previews with category badges, active/inactive status, date
- Per-row actions: Activate/Deactivate, Edit, Duplicate, Delete
- **Create** — modal with title + item rows (item picker, units, in-game price, real price)
- **Edit** — same form pre-filled with current data, replaces full item list on save
- **Duplicate** — clones listing as inactive `Copy of ...`, navigates to the copy immediately
- **Delete** — confirm modal, does not affect inventory or transactions

### 5. Listing Detail (`/listings/[listing_id]`)

- Header actions: Activate/Deactivate, Edit, Duplicate, Record sale
- Share link bar with copy button
- Items table: thumbnail, name, category badge, offered, remaining, in-game price, real price
- **Record sale modal** — split-currency sale lines:
  - Each line: item selector, units, currency type (Real / In-game / Both)
  - Add multiple lines for same item to split by currency
  - Validates against listing remaining and actual inventory
  - On confirm: FIFO deduction runs, transactions recorded, listing units updated
  - Green sale summary banner shown after recording

### 6. Public Share View (`/share/[token]`)

- No auth required
- Shows listing title, item count
- Item cards: image, name, category badge, description, in-game price chip, real price chip, available units
- Shows "not available" screen if listing is inactive or token is invalid

---

## FIFO Inventory Logic

When units of an item are sold:
1. Fetch all LotItem records for that item, ordered by `lot.created_at` ascending
2. Deduct from the oldest lot first
3. When a lot's units hit zero, continue to the next oldest lot
4. Record each lot deduction in the Transaction's `fifo_trail`

---

## Data Model

### Category
| Field | Type | Notes |
|---|---|---|
| category_id | string | PK, UUID |
| name | string | e.g. "One-handed weapon" |
| parent_id | string \| null | FK → Category (null = top-level) |
| created_at | string | ISO 8601 |

### Lot
| Field | Type | Notes |
|---|---|---|
| lot_id | string | PK, UUID |
| label | string | e.g. "Round 1 - Jan 2025" |
| cost | number | Total spent in this session |
| created_at | string | ISO 8601 |
| updated_at | string | ISO 8601 |

### Item
| Field | Type | Notes |
|---|---|---|
| item_id | string | PK, UUID |
| name | string | |
| image_s3_key | string \| null | S3 object key (production) |
| image_url | string \| null | base64 data URL (mock) / S3 URL (production) |
| description | string \| null | Optional. Use to describe item variations |
| category_id | string \| null | FK → Category |
| price_ingame | number \| null | In-game currency price. Set in Inventory, not Lot |
| price_real | number \| null | Real-life price. Set in Inventory, not Lot |
| ingame_location | string \| null | e.g. "Prontera 145, 210" |
| is_active | boolean | Controls storefront visibility. Resets to false on edit |
| created_at | string | ISO 8601 |
| updated_at | string | ISO 8601 |

### LotItem
| Field | Type | Notes |
|---|---|---|
| lot_id | string | FK → Lot |
| item_id | string | FK → Item |
| units | number | Units received from this lot |
| units_sold | number | Units deducted via FIFO sales |
| units_remaining | number | units − units_sold |
| created_at | string | ISO 8601 (used for FIFO ordering) |

### Listing
| Field | Type | Notes |
|---|---|---|
| listing_id | string | PK, UUID |
| title | string | |
| share_token | string | Unique 12-char token for public URL |
| share_url | string | Derived: `/share/{share_token}` |
| is_active | boolean | |
| type | string | `standard` or `adhoc` |
| created_at | string | ISO 8601 |
| updated_at | string | ISO 8601 |

### ListingItem
| Field | Type | Notes |
|---|---|---|
| listing_id | string | FK → Listing |
| item_id | string | FK → Item |
| units_offered | number | Units available in this listing |
| units_remaining | number | Decreases as sales are recorded |
| price_ingame | number \| null | In-game currency price per unit |
| price_real | number \| null | Real-life price per unit |

At least one of `price_ingame` or `price_real` must be set.

### Transaction
| Field | Type | Notes |
|---|---|---|
| tx_id | string | PK, UUID |
| listing_id | string | FK → Listing (standard or adhoc) |
| item_id | string | FK → Item |
| item_name | string | Snapshotted at sale time |
| units_sold | number | |
| price_ingame | number \| null | Snapshotted — null if currency was "real" |
| price_real | number \| null | Snapshotted — null if currency was "ingame" |
| total_ingame | number \| null | units_sold × price_ingame |
| total_real | number \| null | units_sold × price_real |
| fifo_trail | list | [{lot_id, lot_label, units_deducted}] |
| sold_at | string | ISO 8601 |

---

## Frontend Architecture

### Stack
- Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- Zustand v5 with `persist` middleware (localStorage)
- `uuid` for ID generation

### Folder Structure
```
frontend/
├── app/                          # Next.js pages (App Router)
│   ├── (dashboard)/              # Auth-protected layout with sidebar
│   │   ├── lots/
│   │   │   ├── page.tsx          # Lots list
│   │   │   └── [lot_id]/page.tsx # Lot detail
│   │   ├── inventory/page.tsx
│   │   ├── listings/
│   │   │   ├── page.tsx          # Listings list
│   │   │   └── [listing_id]/page.tsx
│   │   └── layout.tsx            # Sidebar + AuthGuard
│   ├── login/page.tsx
│   ├── share/[token]/page.tsx    # Public, no auth
│   ├── layout.tsx
│   └── page.tsx                  # Redirects to /lots
└── src/
    ├── types/                    # Data contracts (source of truth)
    │   ├── category.ts
    │   ├── lot.ts
    │   ├── item.ts
    │   ├── listing.ts
    │   ├── transaction.ts
    │   └── index.ts
    ├── lib/
    │   ├── api/                  # Mock API layer (swap to real HTTP later)
    │   │   └── lots.ts
    │   └── store/                # Zustand stores (localStorage persistence)
    │       ├── auth.store.ts     # igt-auth
    │       ├── categories.store.ts # igt-categories
    │       ├── items.store.ts    # igt-items
    │       ├── lots.store.ts     # igt-lots
    │       └── listings.store.ts # igt-listings (includes transactions)
    ├── components/
    │   ├── atoms/                # Button, Input, Badge, Modal, ImageUpload, CategorySelect
    │   ├── molecules/            # PageHeader
    │   ├── organisms/            # LotForm, ListingForm
    │   └── templates/            # Sidebar, AuthGuard
    └── tokens/                   # colors, spacing, typography
```

### State Management Rules
- Selectors that return derived arrays (filter/map/sort) must NOT be called directly inside `useSomeStore(s => s.method())` — this causes infinite loops
- Always select raw state from the store, derive with `useMemo`
- Example: `const raw = useStore(s => s.items)` then `const derived = useMemo(() => raw.filter(...), [raw])`

### Mock → Real Migration Path
1. Replace `src/lib/store/*.store.ts` calls in `src/lib/api/*.ts` with real `fetch()` calls to API Gateway
2. Replace `auth.store.ts` mock login with Amplify `signIn()`
3. Replace base64 image storage with S3 presigned URL upload flow
4. No page or component changes needed

---

## AWS Infrastructure (Target)

| Component | Service |
|---|---|
| Frontend | Next.js on AWS Amplify |
| Auth | Amazon Cognito |
| API | Amazon API Gateway (REST) |
| Backend | FastAPI on Lambda (Docker container) |
| Database | Amazon DynamoDB (single table) |
| File Storage | Amazon S3 (item images) |

---

## Out of Scope (MVP)

- Backend implementation (FastAPI + DynamoDB) — frontend mock only for now
- Analytics / profit-loss dashboard (transactions stored, UI not built)
- Multi-user / team support
- Payment processing
- Buyer accounts or order management
- Currency conversion or exchange rate tracking
- Notifications
- Item deletion UI (logic exists in store, no UI yet)
- Order confirmation flow (handled via Discord outside the app)
