# Yisi Trade — Platform Requirements

## 1. Overview

Yisi Trade is a **broker-controlled trade matching platform** for international commerce. The platform operator (admin) acts as the sole intermediary between buyers and sellers. All information flows through the admin — buyers and sellers never interact directly.

The platform exists to:
- Organize the admin's existing buyer/seller resources in one place
- Ensure transaction safety through complete information control
- Provide a structured workflow (checklist) for each matched deal

**Scale**: ≤30 registered users. This is a small, tightly controlled network — not an open marketplace.

## 2. Roles & Permissions

### 2.1 Admin (super administrator)
- Full visibility of ALL data (buyer profiles, seller profiles, intents, orders, checklists)
- Create/manage invite codes to onboard buyers and sellers
- Manually create buyer/seller accounts (for migrating existing contacts)
- View all submitted buy/sell intents
- Match buyer intents with seller intents on a pairing board
- Create and edit order checklists (only admin can write)
- Send messages to any buyer or seller
- Approve invite requests from qualified users (future feature)

### 2.2 Buyer
- Can only enter via admin invite (invite link/code)
- Submit buy intents (product, quantity, budget, etc.) — visible only to admin
- View own orders and their current status
- View order checklist (read-only) to understand progress and dispute points
- Receive messages from admin
- Cannot see any seller information
- Cannot communicate with sellers

### 2.3 Seller
- Can only enter via admin invite (invite link/code)
- Submit sell intents (product, capacity, price range, etc.) — visible only to admin
- View own orders and their current status
- View order checklist (read-only) to understand progress and dispute points
- Receive messages from admin
- Cannot see any buyer information
- Cannot communicate with buyers

## 3. Core Workflows

### 3.1 User Onboarding (Invite-Only)

```
Admin creates invite code/link
  → Specifies: role (buyer/seller), expiry date
  → Invite is tagged with inviter identity
  → Admin sends link to target person (via WeChat, email, etc. — outside platform)

User opens invite link
  → Registers: email, password, company profile
  → Account auto-tagged: "invited by [Admin Name]"
  → Account is immediately active (no approval queue — admin already chose to invite them)

Alternative: Admin manually creates account
  → Fills in all profile fields on behalf of the user
  → Sets temporary password
  → User logs in and changes password
```

**Future extension**: Buyers/sellers with trading records can generate invite links, but these require admin approval before the invitee can register.

### 3.2 Intent Submission (Not "Publishing")

Buyers and sellers submit their trade intents from their own portals. These intents are **never published or shown to the other side**. They exist solely for the admin to review and match.

**Buyer intent fields**:
- Product name / category
- Quantity / volume
- Target price / budget range
- Delivery requirements
- Additional notes

**Seller intent fields**:
- Product name / category
- Available capacity / stock
- Price range
- Shipping capability
- Additional notes

After submission, the user sees: "Submitted — awaiting processing." They cannot edit after submission (must contact admin to modify).

### 3.3 Admin Matching (Pairing Board)

The admin has a **pairing board** (like a Go tournament bracket table):
- Left axis: active buyer intents
- Top axis: active seller intents
- Admin clicks a cell to create a match

When a match is created:
- A new **Order** is created in the system
- Both the buyer and seller see a new order appear in their portal
- Order status changes to "Matched"
- The order is linked to one buyer intent and one seller intent
- Neither side knows who the other party is

### 3.4 Order Lifecycle & Checklist

Once matched, the order progresses through stages managed by the admin. The checklist (derived from the Excel "Tasks" sheet) tracks:

| Checklist Item | Description |
|---|---|
| Payment method | How will payment be handled? |
| Shipping payment | Who bears shipping cost? |
| Company info provided | Has each party shared required company docs? |
| Risks / Challenges | Known risks, disputes, blockers |

**Rules**:
- Only admin can fill in / update checklist items
- Both buyer and seller can see the checklist (read-only)
- Dispute points are highlighted visually
- Admin coordinates meetings between parties (under NDA/intermediary protection agreement) when needed

**Order statuses**:
- `submitted` — intent submitted, not yet matched
- `matched` — buyer and seller paired, checklist created
- `in_progress` — active negotiation / checklist being worked
- `meeting_scheduled` — admin has arranged a meeting between parties
- `completed` — deal closed
- `cancelled` — deal fell through

### 3.5 Admin Messaging

- Admin can send messages to any individual buyer or seller
- Messages appear in the user's portal as a notification/inbox
- Users can reply to admin messages
- Buyers and sellers have NO messaging channel between each other
- All message history is retained for audit

## 4. Data Model (Conceptual)

### User
- id, email, password (hashed), name, role (admin/buyer/seller)
- company_name, operation_location, business_sector, company_website
- invited_by (reference to inviter), invited_at
- trading_record (for future invite privilege)
- status (active/disabled)
- language_preference (en/zh)

### Invite
- id, code (unique), role (buyer/seller)
- created_by (admin), expires_at
- used_by (nullable — filled when someone registers with this code)
- status (pending/used/expired)

### BuyIntent
- id, buyer_id, product, quantity, budget_range
- delivery_requirements, notes
- status (pending/matched/cancelled)
- created_at

### SellIntent
- id, seller_id, product, capacity, price_range
- shipping_capability, notes
- status (pending/matched/cancelled)
- created_at

### Order
- id, buy_intent_id, sell_intent_id
- buyer_id, seller_id
- status (matched/in_progress/meeting_scheduled/completed/cancelled)
- created_at, updated_at

### Checklist (one per order)
- id, order_id
- payment_method, payment_status (pending/agreed/disputed)
- shipping_payment, shipping_status
- company_info_buyer, company_info_seller
- risks_challenges
- admin_notes
- updated_at, updated_by

### Message
- id, sender_id, recipient_id
- order_id (optional — can be linked to an order)
- content, read (boolean)
- created_at

## 5. Technical Stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript + Vite |
| UI library | Ant Design |
| State management | Zustand |
| i18n | react-i18next |
| Routing | React Router v6 |
| Backend | Node.js + Express + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Auth | JWT + bcrypt |
| Reverse proxy | Caddy |
| Deployment | Docker Compose on single VPS |
| Backup | pg_dump to Cloudflare R2 (daily) |

## 6. Internationalization (i18n)

- UI supports English and Chinese, switchable by user
- User-submitted content (intents, notes) is stored as-is — no auto-translation
- Admin can optionally use translation tools outside the platform
- Ant Design's built-in locale packs handle component-level i18n

## 7. Security Principles

- **Database not exposed to internet** — PostgreSQL listens on localhost only (Docker internal network)
- **All data access through API** — no direct DB queries from frontend
- **Role-based API middleware** — every endpoint checks JWT role before processing
- **Password hashing** — bcrypt with salt, plaintext never stored
- **Invite-only registration** — no public signup
- **Information barrier** — buyer/seller data strictly separated at API level; no endpoint returns cross-role data
- **Audit trail** — all admin actions (matching, checklist edits, messages) are logged with timestamps

## 8. Development Phases

| Phase | Scope |
|---|---|
| Phase 1 | Project skeleton, database schema, basic auth (JWT + invite system) |
| Phase 2 | Buyer/seller portals — intent submission, order list, order detail |
| Phase 3 | Admin dashboard — user management, pairing board, checklist editor, messaging |
| Phase 4 | i18n, deployment config (Docker Compose + Caddy), backup script |
| Phase 5 | Polish — UI refinement, edge cases, testing |
