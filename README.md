# Yisi Trade

## Overview

Yisi Trade is a broker-controlled trade matching platform for international commerce. The admin acts as the sole intermediary — buyers and sellers never interact directly. All information flows through the admin who manages matching, checklists, and communications. The platform enforces strict information barriers between parties.

## Features

### Authentication & Access Control
- Invite-only registration (admin generates invite codes)
- Email verification via Resend
- Password reset via email
- JWT-based authentication with role-specific sessions
- Three roles: Admin, Buyer, Seller — each with separate portals
- Multiple simultaneous sessions supported (admin + buyer + seller in different tabs)
- CLI tool for admin/user management

### Buyer Portal
- Submit buy intents (product, quantity, budget, delivery requirements)
- View own orders with status tracking (Matched → In Progress → Meeting → Completed)
- Read-only order checklist showing progress and dispute points
- Message thread with admin
- No access to any seller information

### Seller Portal
- Submit sell intents (product, capacity, price range, shipping capability)
- View own orders with status tracking
- Read-only order checklist (buyer-specific fields redacted)
- Message thread with admin
- No access to any buyer information

### Admin Dashboard
- Full visibility of all users, intents, orders, and messages
- User management: create users directly, generate invite codes, enable/disable accounts
- Pairing board: visual matrix to match buyer intents with seller intents
- Order management: status updates, unmatch capability
- Checklist editor: payment method, shipping, company info, risks — with dispute highlighting
- Messaging: send messages to any buyer or seller, tabbed view per order
- Dashboard with summary statistics

### Information Barrier
- Buyers never see seller names, companies, or any identifying info
- Sellers never see buyer names, companies, or any identifying info
- Enforced at API level — not just UI hiding
- Checklist shows cross-party fields as "Provided" / "Not yet provided" only
- No direct communication channel between buyers and sellers

### Internationalization
- Full UI available in English and Chinese
- Language switcher in all portals
- User language preference saved to profile

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 + TypeScript + Vite 6 |
| UI Components | Ant Design 5 |
| State Management | Zustand |
| i18n | react-i18next |
| Routing | React Router v6 |
| Backend | Node.js + Express + TypeScript |
| ORM | Prisma 6 |
| Database | PostgreSQL 16 |
| Authentication | JWT + bcrypt |
| Email | Resend |
| Reverse Proxy | Caddy 2 |
| Containerization | Docker Compose |

## Project Structure

```
yisi-trade/
├── .env.example                  # Environment template
├── .gitignore
├── Caddyfile                     # Caddy reverse proxy config
├── docker-compose.yml            # Container orchestration
├── REQUIREMENTS.md               # Full product specification
├── README.md
├── scripts/
│   └── start.sh                  # Production startup
├── backend/
│   ├── Dockerfile                # Multi-stage production build
│   ├── .env.example              # Backend environment template
│   ├── package.json
│   ├── tsconfig.json
│   ├── prisma/
│   │   ├── schema.prisma         # Database schema
│   │   ├── seed.ts               # Admin seed data
│   │   └── migrations/           # Database migrations
│   │       ├── 20260318094722_init/
│   │       └── 20260320005311_add_email_verification/
│   └── src/
│       ├── index.ts              # Express app entry
│       ├── cli.ts                # CLI admin tool
│       ├── config/
│       │   └── env.ts            # Environment validation
│       ├── middleware/
│       │   ├── auth.ts           # JWT verification
│       │   └── role.ts           # Role-based access control
│       ├── routes/
│       │   ├── auth.routes.ts    # Login, register, verify, reset
│       │   ├── admin.routes.ts   # User mgmt, matching, checklist
│       │   ├── intent.routes.ts  # Buy/sell intent CRUD
│       │   ├── order.routes.ts   # Order queries
│       │   ├── invite.routes.ts  # Invite code management
│       │   └── message.routes.ts # Messaging
│       ├── services/
│       │   ├── auth.service.ts
│       │   ├── admin.service.ts
│       │   ├── email.service.ts  # Resend integration
│       │   ├── intent.service.ts
│       │   ├── invite.service.ts
│       │   ├── message.service.ts
│       │   ├── order.service.ts
│       │   └── user.service.ts
│       └── utils/
│           └── prisma.ts         # Prisma client singleton
└── frontend/
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    └── src/
        ├── main.tsx
        ├── App.tsx               # Role-based routing
        ├── vite-env.d.ts
        ├── api/                  # Typed API client layer
        │   ├── client.ts         # Axios instance with auth interceptor
        │   ├── auth.ts
        │   ├── intents.ts
        │   ├── invites.ts
        │   ├── messages.ts
        │   ├── orders.ts
        │   └── users.ts
        ├── components/           # Shared components
        │   ├── ChecklistView.tsx
        │   ├── EmailVerificationBanner.tsx
        │   ├── LanguageSwitcher.tsx
        │   ├── MessageThread.tsx
        │   ├── OrderStatusSteps.tsx
        │   └── ProtectedRoute.tsx
        ├── i18n/                 # Translations
        │   ├── i18n.ts
        │   ├── en.json
        │   └── zh.json
        ├── layouts/              # Role-based shell layouts
        │   ├── AdminLayout.tsx
        │   ├── BuyerLayout.tsx
        │   └── SellerLayout.tsx
        ├── pages/                # All page components by role
        │   ├── LoginPage.tsx
        │   ├── RegisterPage.tsx
        │   ├── ForgotPasswordPage.tsx
        │   ├── ResetPasswordPage.tsx
        │   ├── VerifyEmailPage.tsx
        │   ├── admin/
        │   │   ├── DashboardPage.tsx
        │   │   ├── UsersPage.tsx
        │   │   ├── BuyIntentsPage.tsx
        │   │   ├── SellIntentsPage.tsx
        │   │   ├── PairingBoardPage.tsx
        │   │   ├── OrdersPage.tsx
        │   │   ├── OrderDetailPage.tsx
        │   │   └── MessagesPage.tsx
        │   ├── buyer/
        │   │   ├── DashboardPage.tsx
        │   │   ├── IntentsPage.tsx
        │   │   ├── OrdersPage.tsx
        │   │   ├── OrderDetailPage.tsx
        │   │   └── MessagesPage.tsx
        │   └── seller/
        │       ├── DashboardPage.tsx
        │       ├── IntentsPage.tsx
        │       ├── OrdersPage.tsx
        │       ├── OrderDetailPage.tsx
        │       └── MessagesPage.tsx
        ├── stores/
        │   └── authStore.ts      # Zustand auth state
        └── types/
            └── index.ts          # TypeScript interfaces
```

## Local Development

### Prerequisites
- Node.js 20+
- Docker Desktop
- Git

### Setup
```bash
git clone https://github.com/YOUR_USERNAME/yisi-trade.git
cd yisi-trade

# Start PostgreSQL
docker compose up db -d

# Backend setup
cd backend
cp .env.example .env
# Edit .env: set DATABASE_URL, JWT_SECRET, RESEND_API_KEY, FRONTEND_URL
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — login with admin@yisitrade.com / admin123

### CLI Tool
```bash
cd backend
npm run cli -- admin:create alice@example.com Alice --password SecurePass123
npm run cli -- admin:list
npm run cli -- user:list
npm run cli -- user:list --role BUYER
npm run cli -- user:reset-password user@example.com newPassword
npm run cli -- user:disable user@example.com
npm run cli -- user:enable user@example.com
npm run cli -- invite:create BUYER
npm run cli -- invite:create SELLER --expires-in-days 30
```

## Production Deployment

### Prerequisites
- VPS (Ubuntu 22.04+, 1GB RAM minimum)
- Domain name with DNS A record pointing to VPS IP
- Resend account with verified domain

### Deploy
```bash
ssh root@your-vps

# Install Docker
curl -fsSL https://get.docker.com | sh

# Install Node.js (for frontend build)
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs git

# Clone and configure
git clone https://github.com/YOUR_USERNAME/yisi-trade.git
cd yisi-trade
cp .env.example .env
nano .env  # Set all values including your real domain

# Update Caddyfile with your domain
nano Caddyfile

# Build frontend
cd frontend && npm install && npm run build && cd ..

# Start everything
docker compose up -d --build
sleep 10
docker compose exec api npx prisma migrate deploy
docker compose exec api npx prisma db seed

# Firewall
ufw allow 22 && ufw allow 80 && ufw allow 443 && ufw enable
```

### Update Deployment
```bash
cd /root/yisi-trade
git pull
cd frontend && npm install && npm run build && cd ..
docker compose up -d --build api
docker compose exec api npx prisma migrate deploy
```

### CLI in Production
```bash
docker compose exec api npm run cli -- admin:list
docker compose exec api npm run cli -- user:reset-password admin@yisitrade.com NewSecurePassword
```

### Backups
```bash
# Manual backup
docker compose exec db pg_dump -U yisi yisitrade | gzip > backup_$(date +%Y%m%d).sql.gz

# Restore
gunzip < backup_20260320.sql.gz | docker compose exec -T db psql -U yisi yisitrade
```

## Environment Variables

| Variable | Description | Example |
|---|---|---|
| DB_PASSWORD | PostgreSQL password | strongRandomPassword |
| JWT_SECRET | JWT signing secret (64+ chars) | openssl rand -hex 32 |
| RESEND_API_KEY | Resend.com API key | re_xxxx |
| FRONTEND_URL | Public frontend URL | https://yisitrade.com |
| SITE_ADDRESS | Caddy site address (domain for HTTPS) | yisitrade.com |
| HOST_PORT | HTTP port | 80 |
| HOST_PORT_HTTPS | HTTPS port | 443 |

## API Endpoints

### Auth (public)
- `POST /api/auth/login` — Email + password login
- `POST /api/auth/register` — Register with invite code
- `POST /api/auth/verify-email` — Verify email token
- `POST /api/auth/forgot-password` — Request password reset
- `POST /api/auth/reset-password` — Reset with token

### Auth (authenticated)
- `GET /api/auth/me` — Current user profile
- `PATCH /api/auth/me` — Update language preference
- `POST /api/auth/resend-verification` — Resend verification email

### Intents
- `POST /api/intents/buy` — Submit buy intent (buyer only)
- `GET /api/intents/buy` — List buy intents (own for buyer, all for admin)
- `GET /api/intents/buy/:id` — Buy intent detail
- `POST /api/intents/sell` — Submit sell intent (seller only)
- `GET /api/intents/sell` — List sell intents (own for seller, all for admin)
- `GET /api/intents/sell/:id` — Sell intent detail

### Orders
- `GET /api/orders` — List orders (role-filtered)
- `GET /api/orders/:id` — Order detail (role-filtered, info barrier enforced)
- `GET /api/orders/:id/checklist` — Checklist (redacted by role)

### Admin
- `GET /api/admin/users` — List all users
- `POST /api/admin/users` — Create user directly
- `PATCH /api/admin/users/:id` — Update user (enable/disable)
- `POST /api/admin/users/orders/match` — Create match from intents
- `PATCH /api/admin/users/orders/:id` — Update order status
- `POST /api/admin/users/orders/:id/unmatch` — Unmatch order
- `PATCH /api/admin/users/orders/:id/checklist` — Edit checklist
- `GET /api/admin/users/pairing-board` — Pairing board data

### Messages
- `POST /api/messages` — Send message
- `GET /api/messages` — List conversations
- `GET /api/messages/unread-count` — Unread count

### Invites (admin)
- `POST /api/invites` — Create invite code
- `GET /api/invites` — List all invites

## Security

- Invite-only access — no public registration
- Passwords hashed with bcrypt (12 rounds)
- JWT with 7-day expiry, role embedded in token
- Role middleware on every endpoint
- Information barrier enforced at API query level
- Database not exposed to internet (Docker internal network)
- HTTPS via Caddy auto-TLS (or Cloudflare)
- Email verification required to submit intents

## License

Proprietary — All rights reserved.
