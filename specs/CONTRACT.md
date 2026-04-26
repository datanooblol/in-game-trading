# In-Game Trading — Data Contract (MVP)

## General

- All requests and responses use `application/json`
- All authenticated endpoints require `Authorization: Bearer <cognito_id_token>` header
- Dates are ISO 8601 strings: `"2025-01-15T10:30:00Z"`
- All IDs are UUIDs (string)
- Base URL: `https://{api_gateway_id}.execute-api.{region}.amazonaws.com/prod`

> **Note:** Backend not yet implemented. Frontend uses Zustand + localStorage mock.
> All shapes below define the real API contract to implement when migrating.

---

## Authentication

Managed by Amazon Cognito. The frontend uses Amplify Auth.
Protected endpoints validate the JWT via API Gateway Cognito Authorizer.
Public endpoints (share link) require no token.

---

## Endpoints

### Categories

#### `POST /categories`
Create a new category.

**Request**
```json
{
  "name": "One-handed weapon",
  "parent_id": "uuid-weapon"
}
```
`parent_id` is optional. Omit or set to `null` for top-level categories.

**Response `201`**
```json
{
  "category_id": "uuid",
  "name": "One-handed weapon",
  "parent_id": "uuid-weapon",
  "created_at": "2025-01-15T10:00:00Z"
}
```

---

#### `GET /categories`
List all categories.

**Response `200`**
```json
{
  "items": [
    { "category_id": "uuid", "name": "Weapon", "parent_id": null, "created_at": "..." },
    { "category_id": "uuid", "name": "One-handed weapon", "parent_id": "uuid-weapon", "created_at": "..." }
  ]
}
```

---

#### `PATCH /categories/{category_id}`
Update category name.

**Request**
```json
{ "name": "Two-handed weapon" }
```

**Response `200`** — returns updated category

---

#### `DELETE /categories/{category_id}`
Delete a category. Fails if it has child categories.

**Response `204`** — no body

**Error `409`**
```json
{ "error": "HAS_CHILDREN", "message": "Remove child categories first." }
```

---

### Lots

#### `POST /lots`
Create a new lot.

**Request**
```json
{
  "label": "Round 1 - Jan 2025",
  "cost": 1000
}
```

**Response `201`**
```json
{
  "lot_id": "uuid",
  "label": "Round 1 - Jan 2025",
  "cost": 1000,
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z"
}
```

---

#### `GET /lots`
List all lots, sorted by `created_at` descending.

**Response `200`**
```json
{
  "items": [
    {
      "lot_id": "uuid",
      "label": "Round 1 - Jan 2025",
      "cost": 1000,
      "created_at": "2025-01-15T10:00:00Z",
      "updated_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

#### `GET /lots/{lot_id}`
Get lot detail including registered items.

**Response `200`**
```json
{
  "lot_id": "uuid",
  "label": "Round 1 - Jan 2025",
  "cost": 1000,
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z",
  "lot_items": [
    {
      "item_id": "uuid",
      "name": "Sword of Dawn +7",
      "image_url": "https://s3.../key.jpg",
      "units": 5,
      "units_sold": 2,
      "units_remaining": 3
    }
  ]
}
```

---

#### `PATCH /lots/{lot_id}`
Update lot label or cost.

**Request**
```json
{ "label": "Round 1 - Updated", "cost": 1200 }
```

**Response `200`** — returns updated lot

---

#### `DELETE /lots/{lot_id}`
Delete a lot. Fails if any items are registered under it.

**Response `204`** — no body

**Error `409`**
```json
{ "error": "LOT_HAS_ITEMS", "message": "Cannot delete a lot that has registered items." }
```

---

### Items

#### `POST /items`
Register a new item master record.

**Request**
```json
{
  "name": "Sword of Dawn +7",
  "description": "1 slot, no enchant",
  "image_s3_key": "images/uuid.jpg",
  "category_id": "uuid-category"
}
```
`description`, `image_s3_key`, `category_id` are optional.

**Response `201`**
```json
{
  "item_id": "uuid",
  "name": "Sword of Dawn +7",
  "description": "1 slot, no enchant",
  "image_s3_key": "images/uuid.jpg",
  "image_url": "https://s3.../images/uuid.jpg",
  "category_id": "uuid-category",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z"
}
```

---

#### `GET /items`
List all items with total available units.

**Response `200`**
```json
{
  "items": [
    {
      "item_id": "uuid",
      "name": "Sword of Dawn +7",
      "image_url": "https://s3.../images/uuid.jpg",
      "description": "1 slot, no enchant",
      "category_id": "uuid-category",
      "total_units": 10,
      "total_units_sold": 3,
      "total_units_remaining": 7,
      "created_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

#### `GET /items/{item_id}`
Get item detail with per-lot breakdown.

**Response `200`**
```json
{
  "item_id": "uuid",
  "name": "Sword of Dawn +7",
  "image_url": "https://s3.../images/uuid.jpg",
  "description": "1 slot, no enchant",
  "category_id": "uuid-category",
  "total_units": 10,
  "total_units_sold": 3,
  "total_units_remaining": 7,
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z",
  "lot_breakdown": [
    {
      "lot_id": "uuid",
      "label": "Round 1 - Jan 2025",
      "units": 5,
      "units_sold": 2,
      "units_remaining": 3,
      "lot_created_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

#### `PATCH /items/{item_id}`
Update item name, description, image, or category.

**Request**
```json
{
  "name": "Sword of Dawn +7",
  "description": "2 slots",
  "image_s3_key": "images/new-uuid.jpg",
  "category_id": "uuid-category"
}
```
All fields optional.

**Response `200`** — returns updated item

---

#### `DELETE /items/{item_id}`
Delete an item. Fails if units remain or active listings reference it.

**Response `204`** — no body

**Error `409`**
```json
{ "error": "ITEM_HAS_INVENTORY", "message": "Cannot delete an item with remaining units." }
```

---

### Lot Items (Inventory Assignment)

#### `POST /lots/{lot_id}/items`
Assign an item to a lot (or update units if already assigned).

**Request**
```json
{ "item_id": "uuid", "units": 5 }
```

**Response `200`**
```json
{
  "lot_id": "uuid",
  "item_id": "uuid",
  "units": 5,
  "units_sold": 0,
  "units_remaining": 5,
  "created_at": "2025-01-15T10:00:00Z"
}
```

---

#### `PATCH /lots/{lot_id}/items/{item_id}`
Update unit count for an item in a lot.

**Request**
```json
{ "units": 8 }
```

**Response `200`** — returns updated LotItem

**Error `409`**
```json
{ "error": "UNITS_BELOW_SOLD", "message": "Cannot set units below the number already sold." }
```

---

#### `DELETE /lots/{lot_id}/items/{item_id}`
Remove an item from a lot. Fails if any units have been sold.

**Response `204`** — no body

---

### S3 Presigned URL

#### `POST /uploads/presign`
Request a presigned URL to upload an image directly to S3 from the browser.

**Request**
```json
{ "filename": "sword.jpg", "content_type": "image/jpeg" }
```

**Response `200`**
```json
{
  "upload_url": "https://s3.amazonaws.com/...presigned...",
  "s3_key": "images/uuid.jpg",
  "expires_in": 300
}
```

Frontend uploads the file directly to `upload_url` via HTTP `PUT`, then passes `s3_key` when creating/updating an item.

> **Mock behavior:** In the frontend mock, images are stored as base64 data URLs directly in localStorage. No presign call is made. When migrating, replace `ImageUpload` onChange handler to call this endpoint first, then store the returned `s3_key`.

---

### Listings

#### `POST /listings`
Create a new listing.

**Request**
```json
{
  "title": "January Sale Batch 1",
  "items": [
    {
      "item_id": "uuid",
      "units_offered": 3,
      "price_ingame": 1000000,
      "price_real": 35
    },
    {
      "item_id": "uuid-2",
      "units_offered": 1,
      "price_ingame": null,
      "price_real": 80
    }
  ]
}
```
At least one of `price_ingame` or `price_real` must be set per item.

**Response `201`**
```json
{
  "listing_id": "uuid",
  "title": "January Sale Batch 1",
  "share_token": "abc123xyz789",
  "share_url": "https://yourdomain.com/share/abc123xyz789",
  "is_active": true,
  "type": "standard",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z",
  "items": [
    {
      "item_id": "uuid",
      "name": "Sword of Dawn +7",
      "image_url": "https://s3.../images/uuid.jpg",
      "units_offered": 3,
      "units_remaining": 3,
      "price_ingame": 1000000,
      "price_real": 35
    }
  ]
}
```

---

#### `POST /listings/{listing_id}/duplicate`
Duplicate a listing. Creates an inactive copy titled `Copy of {title}` with a new share token.

**Response `201`** — same shape as `POST /listings` response, `is_active: false`

---

#### `GET /listings`
List all listings (owner view). Excludes `adhoc` type listings.

**Response `200`**
```json
{
  "items": [
    {
      "listing_id": "uuid",
      "title": "January Sale Batch 1",
      "share_token": "abc123xyz789",
      "share_url": "https://yourdomain.com/share/abc123xyz789",
      "is_active": true,
      "type": "standard",
      "created_at": "2025-01-15T10:00:00Z",
      "updated_at": "2025-01-15T10:00:00Z"
    }
  ]
}
```

---

#### `GET /listings/{listing_id}`
Get listing detail (owner view, authenticated).

**Response `200`** — same shape as `POST /listings` response

---

#### `PATCH /listings/{listing_id}`
Update listing title, active status, or items.

**Request**
```json
{
  "title": "January Sale - Updated",
  "is_active": false,
  "items": [
    {
      "item_id": "uuid",
      "units_offered": 2,
      "price_ingame": 1000000,
      "price_real": 30
    }
  ]
}
```
All fields optional. If `items` is provided, it replaces the full item list.

**Response `200`** — returns updated listing

---

#### `DELETE /listings/{listing_id}`
Delete a listing. Does not affect inventory or transactions.

**Response `204`** — no body

---

#### `GET /share/{share_token}` *(public, no auth)*
Public view of a listing for buyers. Only available for `standard` type active listings.

**Response `200`**
```json
{
  "title": "January Sale Batch 1",
  "is_active": true,
  "items": [
    {
      "name": "Sword of Dawn +7",
      "image_url": "https://s3.../images/uuid.jpg",
      "description": "1 slot, no enchant",
      "category_label": "Weapon / One-handed weapon",
      "units_remaining": 3,
      "price_ingame": 1000000,
      "price_real": 35
    }
  ]
}
```

**Error `404`** — if token does not exist or listing is inactive
```json
{ "error": "LISTING_NOT_FOUND", "message": "This listing is not available." }
```

---

### Transactions (Record a Sale)

#### `POST /listings/{listing_id}/transactions`
Owner records a sale from a listing. Each line item is one transaction record.
Supports split-currency recording: same item can appear in multiple lines with different currency types.

**Request**
```json
{
  "lines": [
    { "item_id": "uuid", "units_sold": 1, "currency": "real" },
    { "item_id": "uuid", "units_sold": 1, "currency": "ingame" },
    { "item_id": "uuid-2", "units_sold": 2, "currency": "both" }
  ]
}
```

`currency` values:
- `"real"` — only `price_real` is recorded, `price_ingame` is null
- `"ingame"` — only `price_ingame` is recorded, `price_real` is null
- `"both"` — both prices recorded

FIFO deduction runs once per item across all lines (total units deducted together).

**Response `201`**
```json
{
  "transactions": [
    {
      "tx_id": "uuid",
      "listing_id": "uuid",
      "item_id": "uuid",
      "item_name": "Sword of Dawn +7",
      "units_sold": 1,
      "price_ingame": null,
      "price_real": 35,
      "total_ingame": null,
      "total_real": 35,
      "fifo_trail": [
        { "lot_id": "uuid-lot-1", "lot_label": "Round 1", "units_deducted": 1 }
      ],
      "sold_at": "2025-01-15T12:00:00Z"
    }
  ]
}
```

**Error `422`**
```json
{ "error": "INSUFFICIENT_LISTING_UNITS", "message": "Item uuid only has 1 unit remaining in this listing." }
```

---

#### `GET /transactions`
List all transactions (for owner analysis).

**Query params:** `?item_id=uuid`, `?lot_id=uuid`, `?listing_id=uuid`

**Response `200`**
```json
{
  "items": [
    {
      "tx_id": "uuid",
      "listing_id": "uuid",
      "item_id": "uuid",
      "item_name": "Sword of Dawn +7",
      "units_sold": 1,
      "price_ingame": null,
      "price_real": 35,
      "total_ingame": null,
      "total_real": 35,
      "fifo_trail": [
        { "lot_id": "uuid-lot-1", "lot_label": "Round 1", "units_deducted": 1 }
      ],
      "sold_at": "2025-01-15T12:00:00Z"
    }
  ]
}
```

---

### Ad-hoc Transactions

#### `POST /transactions/adhoc`
Record a sale outside of any listing. System auto-creates a hidden `adhoc` listing internally.

**Request**
```json
{
  "items": [
    {
      "item_id": "uuid",
      "units_sold": 1,
      "price_ingame": 1000000,
      "price_real": 30
    }
  ]
}
```
At least one of `price_ingame` or `price_real` must be set per item.

**Response `201`** — same shape as `POST /listings/{listing_id}/transactions` response

---

## DynamoDB Single Table Design

**Table name:** `InGameTrading`

| PK | SK | Entity | Key Attributes |
|---|---|---|---|
| `CAT#<category_id>` | `METADATA` | Category | name, parent_id, created_at |
| `LOT#<lot_id>` | `METADATA` | Lot | label, cost, created_at, updated_at |
| `LOT#<lot_id>` | `ITEM#<item_id>` | LotItem | units, units_sold, units_remaining, created_at |
| `ITEM#<item_id>` | `METADATA` | Item | name, image_s3_key, description, category_id, created_at |
| `ITEM#<item_id>` | `LOT#<lot_id>` | LotItem ref | units, units_sold, units_remaining, lot_created_at |
| `LISTING#<id>` | `METADATA` | Listing | title, share_token, is_active, type, created_at |
| `LISTING#<id>` | `ITEM#<item_id>` | ListingItem | units_offered, units_remaining, price_ingame, price_real |
| `SHARE#<token>` | `METADATA` | Share index | listing_id |
| `TX#<tx_id>` | `METADATA` | Transaction | listing_id, item_id, item_name, units_sold, price_ingame, price_real, total_ingame, total_real, currency, fifo_trail, sold_at |

**GSI — `GSI_ListingByItem`**
- PK: `item_id`, SK: `listing_id`
- Used to check if an item is referenced by any active listing before deletion

---

## Error Response Shape (all errors)

```json
{
  "error": "ERROR_CODE",
  "message": "Human readable message."
}
```

| HTTP Code | When |
|---|---|
| 400 | Malformed request body |
| 401 | Missing or invalid auth token |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Conflict (delete with dependencies) |
| 422 | Business rule violation (inventory, pricing) |
| 500 | Internal server error |
