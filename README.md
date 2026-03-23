# Yisi Trade — Broker-Controlled International Trade Platform

A full-stack web platform for managing international trade transactions through a trusted intermediary, with strict information barriers between buyers and sellers.

## Live Deployment

- Hosted on DigitalOcean VPS (Ubuntu 24.04)
- Fully containerized with Docker Compose (PostgreSQL + Node.js API + Caddy reverse proxy)
- HTTPS via Caddy auto-TLS + Cloudflare CDN/DDoS protection
- Domain: yisi-tradeintl.com

## Key Features

### Authentication & Access Control
- Invite-only registration system (admin generates invite codes)
- Email verification via Resend API
- Password reset via email
- JWT-based auth with role-specific localStorage sessions
- Three isolated roles: Admin, Buyer, Seller
- Multiple simultaneous sessions in different browser tabs (each role stores its own token)
- CLI tool for server-side user management

### Buyer Portal
- Submit purchase intents (product, quantity, budget, delivery requirements)
- Track order lifecycle: Matched &rarr; In Progress &rarr; Meeting Scheduled &rarr; Completed
- Read-only order checklist with dispute highlighting
- Messaging with admin only
- Zero visibility into seller information (enforced at API level)

### Seller Portal
- Submit sell intents (product, capacity, price range, shipping)
- Same order tracking and checklist view as buyer (with buyer info redacted)
- Messaging with admin only
- Zero visibility into buyer information

### Admin Dashboard
- Complete visibility of all data across the platform
- User management: create accounts directly, generate invite codes, enable/disable/delete users
- Visual pairing board (matrix grid) for matching buyer and seller intents
- Order lifecycle management with unmatch capability
- Editable checklist per order (payment, shipping, company info, risks)
- Messaging to any user, organized by order
- Dashboard with real-time statistics

### Information Barrier System
- Buyers and sellers never see each other's identity, company, or contact info
- Enforced at the database query level — not just hidden in the UI
- Checklist cross-party fields show only status ("Provided" / "Not yet provided")
- No direct communication channel between buyers and sellers

### Public Landing Page
- Professional marketing page at site root
- Bilingual (English/Chinese) with language switcher
- Login entry point (no public registration — invite only)

### User Profile & Settings
- View and edit profile information (name, company, business sector, location, website)
- Password reset via email from settings page
- Account self-deletion with password confirmation and cascading cleanup
- Intent and order deletion with appropriate safeguards

### Internationalization
- Full UI in English and Chinese
- Language switcher available on every page
- User preference persisted to database

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite |
| UI Components | Ant Design 5 |
| State Management | Zustand |
| Internationalization | react-i18next |
| Routing | React Router v6 |
| Backend | Node.js, Express, TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Authentication | JWT + bcrypt |
| Email Service | Resend |
| Reverse Proxy | Caddy 2 (auto-TLS) |
| CDN / DNS | Cloudflare (free tier) |
| Containerization | Docker Compose |
| Hosting | DigitalOcean Droplet |
| CLI Framework | Commander.js |

## Project Structure

```
yisi-trade/
├── .env.example                         # Environment variable template
├── .gitignore
├── Caddyfile                            # Caddy reverse proxy configuration
├── docker-compose.yml                   # Production container orchestration
├── docker-compose.override.yml          # Local dev overrides (exposes DB port)
├── REQUIREMENTS.md                      # Full product specification
├── ARCHITECTURE.md                      # Technical architecture documentation
├── README.md
├── scripts/
│   └── start.sh                         # Production startup script
│
├── backend/
│   ├── Dockerfile                       # Multi-stage production build (Node 20 alpine)
│   ├── .env.example                     # Backend environment template
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma                # Database schema (7 models, 6 enums)
│   │   ├── seed.ts                      # Seeds default admin account
│   │   └── migrations/                  # Prisma migration history
│   │       ├── 20260318094722_init/
│   │       └── 20260320005311_add_email_verification/
│   └── src/
│       ├── index.ts                     # Express app entry point, route mounting
│       ├── cli.ts                       # Commander.js CLI for admin operations
│       ├── config/
│       │   └── env.ts                   # Zod-validated environment variables
│       ├── middleware/
│       │   ├── auth.ts                  # JWT verification, req.user injection
│       │   └── role.ts                  # Role-based access control guard
│       ├── routes/
│       │   ├── auth.routes.ts           # Login, register, verify, reset, profile
│       │   ├── admin.routes.ts          # User CRUD, matching, checklist, pairing board
│       │   ├── intent.routes.ts         # Buy/sell intent CRUD
│       │   ├── order.routes.ts          # Order + checklist queries (role-filtered)
│       │   ├── invite.routes.ts         # Invite code management
│       │   └── message.routes.ts        # Send/list messages, unread count
│       ├── services/
│       │   ├── auth.service.ts          # Register, login, JWT, verify, reset
│       │   ├── admin.service.ts         # Pairing board data aggregation
│       │   ├── email.service.ts         # Resend API integration
│       │   ├── intent.service.ts        # Intent CRUD with ownership checks
│       │   ├── invite.service.ts        # Invite code generation and validation
│       │   ├── message.service.ts       # Message routing + conversation grouping
│       │   ├── order.service.ts         # Matching, status transitions, checklist
│       │   └── user.service.ts          # User CRUD, cascade deletion logic
│       └── utils/
│           └── prisma.ts                # Prisma client singleton
│
└── frontend/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts                   # Vite dev server config (port 5173)
    ├── .env.production.example          # VITE_API_URL template
    └── src/
        ├── main.tsx                     # React entry point, i18n init
        ├── App.tsx                      # Role-based routing with ProtectedRoute
        ├── vite-env.d.ts
        ├── api/                         # Typed Axios API client layer
        │   ├── client.ts                # Axios instance, JWT interceptor, 401 handler
        │   ├── auth.ts                  # Auth API calls
        │   ├── intents.ts               # Intent API calls
        │   ├── invites.ts               # Invite API calls
        │   ├── messages.ts              # Message API calls
        │   ├── orders.ts                # Order + checklist API calls
        │   └── users.ts                 # User management API calls
        ├── components/                  # Shared UI components
        │   ├── ChecklistView.tsx        # Read-only checklist with role-based redaction
        │   ├── DeleteAccountModal.tsx   # Account self-deletion with password confirmation
        │   ├── EmailVerificationBanner.tsx  # Banner prompting email verification
        │   ├── LanguageSwitcher.tsx     # EN/ZH segmented toggle
        │   ├── MessageThread.tsx        # Message list + send input
        │   ├── OrderStatusSteps.tsx     # Order lifecycle timeline visualization
        │   └── ProtectedRoute.tsx       # Auth + role guard wrapper
        ├── i18n/                        # Internationalization
        │   ├── i18n.ts                  # i18next configuration
        │   ├── en.json                  # English translations
        │   └── zh.json                  # Chinese translations
        ├── layouts/                     # Role-based shell layouts
        │   ├── BaseLayout.tsx           # Shared sidebar/header/content shell
        │   ├── AdminLayout.tsx          # Admin menu items
        │   ├── BuyerLayout.tsx          # Buyer menu items + email banner
        │   └── SellerLayout.tsx         # Seller menu items + email banner
        ├── pages/
        │   ├── LandingPage.tsx          # Public marketing page (bilingual)
        │   ├── LoginPage.tsx            # Login form
        │   ├── RegisterPage.tsx         # Invite-based registration
        │   ├── VerifyEmailPage.tsx      # Email verification handler
        │   ├── ForgotPasswordPage.tsx   # Password reset request
        │   ├── ResetPasswordPage.tsx    # Password reset form
        │   ├── admin/
        │   │   ├── DashboardPage.tsx    # Admin overview with statistics
        │   │   ├── UsersPage.tsx        # User listing, create, disable, delete
        │   │   ├── BuyIntentsPage.tsx   # All buy intents
        │   │   ├── SellIntentsPage.tsx  # All sell intents
        │   │   ├── PairingBoardPage.tsx # Visual matching matrix grid
        │   │   ├── OrdersPage.tsx       # All orders listing
        │   │   ├── OrderDetailPage.tsx  # Order detail + checklist editor + messages
        │   │   └── MessagesPage.tsx     # Admin messaging interface
        │   ├── buyer/
        │   │   ├── DashboardPage.tsx    # Buyer overview
        │   │   ├── IntentsPage.tsx      # Buyer's buy intents
        │   │   ├── OrdersPage.tsx       # Buyer's orders
        │   │   ├── OrderDetailPage.tsx  # Order detail (seller info hidden)
        │   │   └── MessagesPage.tsx     # Messages with admin
        │   ├── seller/
        │   │   ├── DashboardPage.tsx    # Seller overview
        │   │   ├── IntentsPage.tsx      # Seller's sell intents
        │   │   ├── OrdersPage.tsx       # Seller's orders
        │   │   ├── OrderDetailPage.tsx  # Order detail (buyer info hidden)
        │   │   └── MessagesPage.tsx     # Messages with admin
        │   └── shared/
        │       └── SettingsPage.tsx     # Profile, language, password, account deletion
        ├── stores/
        │   └── authStore.ts             # Zustand auth state management
        └── types/
            └── index.ts                 # TypeScript interfaces
```

## Local Development

### Prerequisites

- Node.js 20+
- Docker Desktop (for PostgreSQL)
- Git

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd yisi-trade

# Start PostgreSQL via Docker
docker compose up db -d

# Backend setup
cd backend
cp .env.example .env
# Edit .env with your values:
#   DATABASE_URL=postgresql://yisi:your_password@localhost:5432/yisitrade
#   JWT_SECRET=<random 64-char string>
#   RESEND_API_KEY=re_xxxxxxxxxxxx
#   FRONTEND_URL=http://localhost:5173
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
# Backend runs on http://localhost:3000

# Frontend setup (new terminal)
cd frontend
npm install
npm run dev
# Frontend runs on http://localhost:5173
```

Open http://localhost:5173 and log in with the seeded admin account: `admin@yisitrade.com` / `admin123`

> **Note:** The `docker-compose.override.yml` file automatically exposes PostgreSQL on `127.0.0.1:5432` during local development.

## CLI Reference

The CLI tool provides server-side administration commands. Run via `npm run cli` in the backend directory (or `docker compose exec api node dist/cli.js` in production).

### Admin Management

```bash
# Create a new admin user
npm run cli -- admin:create alice@example.com "Alice Chen" --password SecurePass123

# List all admin users
npm run cli -- admin:list
```

### User Management

```bash
# List all users
npm run cli -- user:list

# List users filtered by role
npm run cli -- user:list --role BUYER

# Reset a user's password
npm run cli -- user:reset-password user@example.com newPassword123

# Disable a user (prevents login)
npm run cli -- user:disable user@example.com

# Re-enable a disabled user
npm run cli -- user:enable user@example.com

# Delete a user and cascade all their data
npm run cli -- user:delete user@example.com

# Force delete even if user has active orders
npm run cli -- user:delete user@example.com --force
```

### Invite Management

```bash
# Create an invite code for a buyer (default: 7-day expiry)
npm run cli -- invite:create BUYER

# Create an invite code for a seller with custom expiry
npm run cli -- invite:create SELLER --expires-in-days 30
```

Output includes a shareable registration link:
```
Invite created: A1B2C3D4E5F6 (role: BUYER, expires: 2026-03-29)
Register link: http://localhost:5173/register?code=A1B2C3D4E5F6
```

## Production Deployment

### Prerequisites

- VPS (Ubuntu 22.04+, 1 GB RAM minimum) — DigitalOcean, Linode, etc.
- Domain name with DNS pointing to VPS IP
- Resend account with API key (free tier: 3,000 emails/month)

### Step 1: Server Setup

```bash
ssh root@your-vps

# Install Docker
curl -fsSL https://get.docker.com | sh

# Install Node.js 20 (for frontend build)
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs git

# Firewall
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw enable
```

### Step 2: Clone and Configure

```bash
git clone <repository-url>
cd yisi-trade
cp .env.example .env
nano .env
```

Set all environment variables in `.env`:

```env
DB_PASSWORD=<strong-random-password>
JWT_SECRET=<64-char-random-string>
RESEND_API_KEY=re_xxxxxxxxxxxx
FRONTEND_URL=https://yisi-tradeintl.com
SITE_ADDRESS=yisi-tradeintl.com
HOST_PORT=80
HOST_PORT_HTTPS=443
```

### Step 3: Build Frontend

```bash
cd frontend
npm ci
npm run build    # outputs to frontend/dist/
cd ..
```

### Step 4: Launch

```bash
docker compose up -d --build

# Wait for services to be healthy, then seed the database
docker compose exec api npx prisma db seed
```

Caddy automatically obtains a TLS certificate for your domain.

### Step 5: Cloudflare DNS (Optional)

1. Add your domain to Cloudflare
2. Set DNS A record pointing to your VPS IP (proxy enabled)
3. SSL/TLS mode: **Full (Strict)**
4. Enable "Always Use HTTPS" under Edge Certificates

### Step 6: CLI in Production

```bash
docker compose exec api node dist/cli.js admin:list
docker compose exec api node dist/cli.js user:reset-password admin@yisitrade.com NewPass123
docker compose exec api node dist/cli.js invite:create BUYER
```

### Step 7: Database Backup

```bash
# Create backup
docker compose exec db pg_dump -U yisi yisitrade | gzip > backup_$(date +%Y%m%d).sql.gz

# Restore from backup
gunzip < backup_20260320.sql.gz | docker compose exec -T db psql -U yisi yisitrade
```

## Updating Production

```bash
cd /root/yisi-trade
git pull

# Rebuild frontend
cd frontend && npm ci && npm run build && cd ..

# Rebuild and restart API container
docker compose up -d --build api

# Apply any new database migrations
docker compose exec api npx prisma migrate deploy
```

## API Reference

All endpoints return `{ success: true, data: ... }` on success or `{ success: false, error: "..." }` on failure.

### Auth (Public)

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/auth/register` | Register with invite code |
| `POST` | `/api/auth/login` | Email + password login |
| `POST` | `/api/auth/verify-email` | Verify email with token |
| `POST` | `/api/auth/forgot-password` | Request password reset email |
| `POST` | `/api/auth/reset-password` | Reset password with token |

### Auth (Authenticated)

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/auth/me` | Any | Get current user profile |
| `PATCH` | `/api/auth/me` | Any | Update language preference |
| `GET` | `/api/auth/profile` | Any | Get full profile |
| `PATCH` | `/api/auth/profile` | Any | Update profile fields |
| `POST` | `/api/auth/resend-verification` | Any | Resend verification email |
| `POST` | `/api/auth/delete-account` | Any | Self-delete account (requires password) |

### Intents

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/api/intents/buy` | Buyer | Create buy intent |
| `GET` | `/api/intents/buy` | Buyer, Admin | List buy intents (own or all) |
| `GET` | `/api/intents/buy/:id` | Buyer, Admin | Get buy intent detail |
| `DELETE` | `/api/intents/buy/:id` | Buyer, Admin | Delete buy intent (PENDING only) |
| `POST` | `/api/intents/sell` | Seller | Create sell intent |
| `GET` | `/api/intents/sell` | Seller, Admin | List sell intents (own or all) |
| `GET` | `/api/intents/sell/:id` | Seller, Admin | Get sell intent detail |
| `DELETE` | `/api/intents/sell/:id` | Seller, Admin | Delete sell intent (PENDING only) |

### Orders

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `GET` | `/api/orders` | Any | List orders (role-filtered, info barrier enforced) |
| `GET` | `/api/orders/:id` | Any | Get order detail (role-filtered) |
| `GET` | `/api/orders/:id/checklist` | Any | Get checklist (role-redacted) |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/admin/users` | Create user directly (bypass invite) |
| `GET` | `/api/admin/users` | List all users (optional `?role=` filter) |
| `PATCH` | `/api/admin/users/:id` | Update user (name, company, status) |
| `POST` | `/api/admin/users/:id/delete` | Delete user with cascade |
| `POST` | `/api/admin/users/orders/match` | Match buy + sell intents into order |
| `PATCH` | `/api/admin/users/orders/:id` | Update order status |
| `POST` | `/api/admin/users/orders/:id/unmatch` | Unmatch order, revert intents |
| `DELETE` | `/api/admin/users/orders/:id` | Delete order |
| `PATCH` | `/api/admin/users/orders/:id/checklist` | Update checklist fields |
| `GET` | `/api/admin/users/pairing-board` | Get pairing board data (intents + matches) |

### Messages

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/api/messages` | Any | Send message (buyer/seller auto-routes to admin) |
| `GET` | `/api/messages` | Any | List conversations (optional `?orderId=` filter) |
| `GET` | `/api/messages/unread-count` | Any | Get unread message count |

### Invites

| Method | Path | Role | Description |
|--------|------|------|-------------|
| `POST` | `/api/invites` | Admin | Create invite code |
| `GET` | `/api/invites` | Admin | List all invites |

### Health

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Server health check |

## Environment Variables

| Variable | Required | Description | Example |
|----------|----------|-------------|---------|
| `DB_PASSWORD` | Yes | PostgreSQL password | `strongRandomPassword` |
| `JWT_SECRET` | Yes | JWT signing secret (min 8 chars, recommend 64+) | `openssl rand -hex 32` |
| `RESEND_API_KEY` | Yes | Resend.com API key for sending emails | `re_xxxxxxxxxxxx` |
| `FRONTEND_URL` | Yes | Public URL of the frontend (used for CORS and email links) | `https://yisi-tradeintl.com` |
| `SITE_ADDRESS` | Yes | Caddy domain for auto-TLS (use `localhost` for dev) | `yisi-tradeintl.com` |
| `HOST_PORT` | No | HTTP port (default: `80`) | `80` |
| `HOST_PORT_HTTPS` | No | HTTPS port (default: `443`) | `443` |
| `DATABASE_URL` | Auto | Set automatically by Docker Compose for the API service | `postgresql://yisi:pw@db:5432/yisitrade` |
| `NODE_ENV` | Auto | Set to `production` by Docker Compose | `production` |
| `PORT` | Auto | Backend server port (default: `3000`) | `3000` |
| `VITE_API_URL` | Frontend | API base URL for production frontend build | `https://yisi-tradeintl.com/api` |

## Security Model

| Area | Implementation |
|------|---------------|
| **Registration** | Invite-only — no public registration endpoint |
| **Passwords** | bcrypt with 12 salt rounds |
| **Sessions** | JWT with 7-day expiry, role embedded in payload |
| **Authorization** | Role middleware on every route; ownership checks in service layer |
| **Information barrier** | Enforced at Prisma query level — cross-party data never leaves the database |
| **Database** | PostgreSQL on Docker internal network, no port exposed to host in production |
| **Transport** | HTTPS via Caddy auto-TLS; Cloudflare SSL termination + DDoS protection |
| **Input validation** | Zod schemas on all API endpoints |
| **CORS** | Restricted to `FRONTEND_URL` origin |
| **Email verification** | Required before buyers/sellers can submit intents |
| **Audit trail** | `updatedById` tracks which admin last modified each checklist |

## License

Proprietary — All rights reserved.
