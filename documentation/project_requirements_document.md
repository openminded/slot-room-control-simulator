# Project Requirements Document (PRD)

## 1. Project Overview
This project is a multi-user **Casino Slot Simulator** built on a modern full-stack template. Players can create or join rooms (up to ten players per room) to spin a virtual slot machine. A special “dealer” role (called **bandar**) can adjust win/loss parameters—such as guaranteeing a certain number of wins in a set of spins—for individual players. All game logic runs on the server to guarantee fairness and auditability.

We’re building this simulator to demonstrate real-time multiplayer gameplay with controlled odds. Success means players can seamlessly authenticate, join rooms, spin slots, and see immediate results, while the dealer can securely manage outcomes. Key objectives include user-friendly UI, rock-solid backend logic, real-time updates, and a secure role-based control system.

## 2. In-Scope vs. Out-of-Scope

### In-Scope (First Version)
- User authentication and session management (sign-up, login, logout).
- Role-based access control: **player** vs. **dealer**.
- Game lobby: create/join rooms (max 10 players).
- Slot machine spin endpoint: server-side outcome calculation.
- Dealer control panel: set per-player win-loss rules (e.g., X guaranteed wins in Y spins).
- Database schema for users, rooms, players, sessions, dealer_controls.
- Real-time updates via WebSocket (player joins, spin results, balance changes).
- Responsive UI built with Tailwind CSS and shadcn/ui.
- Basic unit tests for core game logic and API routes.

### Out-of-Scope (Future Phases)
- Real money transactions or payment gateway integration.
- Advanced analytics or reporting dashboards.
- AI-driven slot outcome predictions or chatbots.
- Social features (chat, friend lists).
- Mobile-native app; only web responsive.

## 3. User Flow
A new visitor lands on the homepage and can **sign up** with email and password or **log in** if they already have an account. After authentication, they arrive at the **Game Lobby** where they see a list of available rooms and a button to create a new room. The lobby shows current occupancy counts and room statuses in real time.

When the user selects or creates a room, they join the **Room View**, which displays all participants, their balances, and a slot machine interface. Players place a virtual bet and click **Spin** to send a request to the server. The result (win or loss) is calculated and broadcast to every user in the room instantly. If the logged-in user is a **dealer**, they instead see a **Dealer Control Panel** tab where they can choose a player and define their guaranteed-win parameters. These settings immediately influence subsequent spin results.

## 4. Core Features
- **Authentication & Session Management**: Secure signup/login, JWT or session cookies.
- **Role-Based Access Control (RBAC)**: `player` vs. `dealer`, middleware guarding protected routes.
- **Game Lobby**: List existing rooms, show occupancy, create new rooms.
- **Room Management**: Limit of 10 players per room, join/leave actions.
- **Slot Spin Endpoint**: `POST /api/game/spin` calculates outcome server-side using base probability + dealer adjustments.
- **Dealer Control Panel**: UI and API to set `guaranteedWins` and `spinWindow` per player.
- **Database Schema**: Tables for `users`, `sessions`, `rooms`, `room_members`, `dealer_controls`, `player_balances`.
- **Real-Time Communication**: WebSocket channels (Socket.IO or Pusher) for room events.
- **UI Components**: Slot reels, bet input, player list, dealer form—built with React + shadcn/ui.
- **Testing**: Unit tests (Jest), integration tests, basic E2E (Playwright or Cypress).

## 5. Tech Stack & Tools
- **Frontend/Backend Framework**: Next.js 13 (App Router) with TypeScript.
- **UI & Styling**: React, Tailwind CSS, shadcn/ui components for rapid theming.
- **Authentication**: Better Auth (or NextAuth) for secure accounts.
- **Database & ORM**: PostgreSQL + Drizzle ORM (type-safe schema migrations).
- **Real-Time Layer**: Socket.IO (or Pusher) for WebSocket communication.
- **Containerization**: Docker Compose for local PostgreSQL and dev environment.
- **Testing**: Jest & React Testing Library for unit tests; Playwright/Cypress for E2E.
- **IDE/Plugins**: VS Code with ESLint, Prettier, optional Cursor/Windsurf integrations.

## 6. Non-Functional Requirements
- **Performance**: API response under 200ms; WebSocket events delivered under 100ms.
- **Security**: OWASP Top 10 compliance, HTTPS-only cookies, CSRF protection, role-based middleware.
- **Scalability**: Stateless API servers behind a load balancer; can support dozens of rooms concurrently.
- **Reliability**: Automatic reconnection for WebSockets; database transactions for spin operations.
- **Usability**: Responsive design for desktop and tablet; accessible controls (ARIA labels).
- **Maintainability**: Type-safe code (TypeScript + Drizzle), modular folder structure, clear naming conventions.

## 7. Constraints & Assumptions
- **Node.js ≥ 18** and PostgreSQL environment available.
- Dealer is a trusted user with extra permissions but no real-money liability.
- No external payment providers or crypto wallets integration at this stage.
- RNG logic resides entirely on the server to prevent client tampering.
- WebSocket library must support broadcasting to multiple rooms.

## 8. Known Issues & Potential Pitfalls
- **Concurrency**: Multiple spins at once could cause balance race conditions—use database transactions and row locking.
- **WebSocket Scale**: Hundreds of concurrent connections might require a dedicated real-time server or Redis adapter.
- **Random Fairness**: Make sure the RNG seed is secure and cannot be predicted or manipulated.
- **API Rate Limits**: Protect spin endpoint from abuse (throttle per user/IP).
- **Dealer Misuse**: Dealer could set unfair odds—consider audit logs and limitation rules.
- **Testing Complexity**: Real-time flows can be tricky to test; use Mocks and simulate socket events in tests.

---
This PRD provides a complete, unambiguous blueprint for the AI or development team to implement the Casino Slot Simulator. Each feature and requirement is spelled out, ensuring no guesswork in subsequent technical or design documents.