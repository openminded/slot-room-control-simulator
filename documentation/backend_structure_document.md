# Backend Structure Document

## 1. Backend Architecture

The backend is built with a modern, modular structure that balances simplicity and scalability. It uses Next.js API routes to handle server-side logic, TypeScript for type safety, and a clear separation of concerns between data access, business logic, and routing.

Key design elements:

- **Serverless-friendly API layer**: Next.js API routes run as isolated serverless functions (or lambdas) that automatically scale with traffic.
- **Layered architecture**:
  - **Routing layer**: Next.js API routes receive HTTP requests.
  - **Service/business logic layer**: Functions that implement slot-spin rules, room management, and dealer controls.
  - **Data access layer**: Drizzle ORM maps TypeScript models to PostgreSQL tables and handles queries safely.
- **Tech stack used:**
  - Next.js (App Router) for backend and frontend
  - TypeScript for full-stack type safety
  - Better Auth for user sessions
  - Drizzle ORM for database access
  - PostgreSQL as the primary datastore
  - Docker Compose (local development)
  - Socket.IO (or Pusher) for real-time communication

How this supports key goals:

- **Scalability**: Serverless API routes auto-scale under high load. The database can be moved to a managed, multi-region setup.
- **Maintainability**: Clear folder structure (`/app/api/`, `/db/`, `/services/`, `/components/`) and TypeScript typings reduce bugs and make onboarding easy.
- **Performance**: Business logic runs on the server in isolated functions. A real-time layer pushes updates instantly without polling.

## 2. Database Management

We use a relational database (PostgreSQL) to store all user, game, and room data. We manage it via Drizzle ORM, which offers:

- **Type-safe migrations**: Track schema changes in versioned files.
- **Query builder**: Write queries in TypeScript with compile-time checks.
- **Connection pooling**: Efficient reuse of database connections in serverless environments.

Data practices:

- **ACID compliance**: Critical transactions (bets, payouts) are wrapped in database transactions to avoid inconsistencies.
- **Local development**: Docker Compose spins up a PostgreSQL instance matching production.
- **Backups and migrations**: Automated daily backups and versioned migration scripts keep the database safe and up-to-date.

## 3. Database Schema

### Human-Readable Overview

1. **users**
   - Stores player and dealer accounts.
   - Key fields: user ID, email, password hash, role (player or dealer), timestamps.
2. **sessions**
   - Tracks active user sessions (Better Auth).
   - Key fields: session ID, user ID, expiry.
3. **players**
   - Holds game-specific data for each player.
   - Key fields: player ID (FK to users), balance, total wins, total losses.
4. **rooms**
   - Defines game rooms where up to 10 players join.
   - Key fields: room ID, name, dealer ID, creation time.
5. **room_members**
   - Links players to rooms.
   - Key fields: record ID, room ID, player ID, joined at.
6. **dealer_controls**
   - Stores dealer-set win/loss rules per player per room.
   - Key fields: control ID, room ID, player ID, guaranteed wins, spin window.
7. **game_history**
   - Logs every spin for audit.
   - Key fields: history ID, room ID, player ID, outcome, bet amount, payout, timestamp.

### PostgreSQL Schema (SQL)

```sql
-- 1. users table
auto_incrementing ID, email, password, role, timestamps
drop table if exists users;
create table users (
  id          serial primary key,
  email       varchar(255) unique not null,
  password    varchar(255) not null,
  role        varchar(20) not null check (role in ('player','dealer')),
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now()
);

-- 2. sessions table
drop table if exists sessions;
create table sessions (
  id          serial primary key,
  user_id     integer references users(id) on delete cascade,
  expires_at  timestamp with time zone,
  created_at  timestamp with time zone default now()
);

-- 3. players table
drop table if exists players;
create table players (
  id           serial primary key,
  user_id      integer references users(id) unique on delete cascade,
  balance      numeric(12,2) default 0,
  total_wins   integer default 0,
  total_losses integer default 0
);

-- 4. rooms table
drop table if exists rooms;
create table rooms (
  id          serial primary key,
  name        varchar(100) not null,
  dealer_id   integer references users(id),
  created_at  timestamp with time zone default now()
);

-- 5. room_members table
drop table if exists room_members;
create table room_members (
  id          serial primary key,
  room_id     integer references rooms(id) on delete cascade,
  player_id   integer references players(id) on delete cascade,
  joined_at   timestamp with time zone default now(),
  unique(room_id, player_id)
);

-- 6. dealer_controls table
drop table if exists dealer_controls;
create table dealer_controls (
  id               serial primary key,
  room_id          integer references rooms(id) on delete cascade,
  player_id        integer references players(id) on delete cascade,
  guaranteed_wins  integer default 0,
  spin_window      integer default 0,
  updated_at       timestamp with time zone default now()
);

-- 7. game_history table
drop table if exists game_history;
create table game_history (
  id          serial primary key,
  room_id     integer references rooms(id) on delete cascade,
  player_id   integer references players(id) on delete cascade,
  bet_amount  numeric(12,2) not null,
  payout      numeric(12,2) not null,
  outcome     varchar(50) not null,
  created_at  timestamp with time zone default now()
);
``` 

## 4. API Design and Endpoints

We follow a RESTful convention using Next.js API routes under `/app/api/`.

**Authentication & User**
- `POST /api/auth/signup` – Create a new user (player or dealer).
- `POST /api/auth/signin` – Log in and start a session.
- `GET  /api/auth/session` – Get current user info.
- `POST /api/auth/signout` – End the session.

**Room Management**
- `GET  /api/rooms` – List all open rooms.
- `POST /api/room/create` – Dealer creates a new room.
- `POST /api/room/join` – Player joins a room (max 10).
- `GET  /api/room/[id]/members` – List players in a room.

**Game Logic**
- `POST /api/game/spin` – Execute a slot spin:
  * Input: room ID, player ID, bet amount.
  * Server checks dealer_controls, calculates outcome, updates balances, logs history.
  * Output: spin result, updated balance.

**Dealer Controls**
- `GET  /api/dealer/controls/[roomId]` – Fetch current settings.
- `POST /api/dealer/set-controls` – Update win/loss rules for a player.
  * Protected: dealer role only.

**Real-Time Updates**
- Socket.IO endpoints (e.g., `namespace /rooms/:id`): broadcast join, leave, spin results, balance changes.

## 5. Hosting Solutions

### Frontend & API
- **Vercel**: Automatically deploys Next.js apps, provides global CDN, and serverless function scaling.

### Database
- **Managed PostgreSQL** (e.g., AWS RDS, Supabase, or Neon):
  - Automatic backups and failover.
  - Vertical and horizontal scaling options.

### Real-Time Layer
- **Socket.IO** hosted on a small Node.js instance (e.g., DigitalOcean App Platform) or **Pusher** (SaaS).

Benefits:
- **Reliability**: Managed services ensure high uptime.
- **Scalability**: Serverless functions and managed DB allow traffic spikes without manual intervention.
- **Cost-effectiveness**: Pay-as-you-go pricing with free tiers for development.

## 6. Infrastructure Components

- **Load Balancer**: Vercel’s edge network balances API requests across serverless instances.
- **Content Delivery Network (CDN)**: Static assets and frontend pages served from edge locations.
- **Caching**:
  - Edge caching for static content.
  - Optional Redis for hot data (session store or room state).
- **Real-Time Engine**:
  - Socket.IO server or Pusher channels broadcast events.
- **Local Dev Environment**:
  - Docker Compose brings up PostgreSQL, Redis, and the Next.js app.

These components work together to minimize latency, distribute load, and keep the app responsive under heavy use.

## 7. Security Measures

- **Authentication & Authorization**:
  - Better Auth for secure signup/signin and session cookies.
  - Role-Based Access Control (RBAC): middleware ensures only dealers can modify controls.
- **Transport Security**:
  - HTTPS/TLS enforced on all external endpoints.
- **Data Protection**:
  - Passwords hashed with a strong algorithm (e.g., bcrypt).
  - Environment variables for all secrets.
  - Database encryption at rest (managed by the provider).
- **Input Validation & Rate Limiting**:
  - Validate request payloads server-side.
  - Throttle spin requests to prevent abuse.
- **Audit Logging**:
  - Every spin and control change is logged in `game_history`.

## 8. Monitoring and Maintenance

- **Error Tracking**: Sentry captures exceptions in API routes and real-time server.
- **Performance Monitoring**: Vercel Analytics and APM tools (e.g., Datadog) track latency and error rates.
- **Logging**: Structured logs (JSON) sent to a central log service (e.g., Logflare).
- **Database Health**:
  - Automated backups and health checks from the managed provider.
  - Regularly review slow queries via Drizzle logging.
- **Maintenance Practices**:
  - Scheduled dependency audits and security updates.
  - Versioned database migrations.
  - Regular load testing to anticipate scaling needs.

## 9. Conclusion and Overall Backend Summary

This backend is designed to power a fair, real-time, multi-player casino slot simulator with clear roles and secure controls. It uses Next.js API routes for business logic, PostgreSQL for reliable data storage, and a real-time layer to sync up to 10 players instantly. Security and monitoring are baked in, and hosting on Vercel and managed services ensures reliability and cost-efficiency. Together, these components form a robust, maintainable foundation that lets you focus on crafting an engaging gaming experience.