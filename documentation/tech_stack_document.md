# slot-room-control-simulator Tech Stack Document

This document explains, in everyday language, the technology choices behind the slot-room-control-simulator. It shows what tools we use, why we picked them, and how they all work together to deliver a smooth, secure, and scalable multi-user casino slot simulator.

## 1. Frontend Technologies

These are the tools we use to build everything you see and interact with in your browser:

- **Next.js (App Router)**
  - A React-based framework that handles page routing, server-side rendering, and static site generation all in one.
  - Improves load times and SEO by pre-rendering parts of the UI on the server.
- **React**
  - A popular library for building interactive user interfaces with reusable components.
- **TypeScript**
  - Adds strict type checks to JavaScript, reducing bugs in complex UI logic (like handling player balances and spin outcomes).
- **Tailwind CSS**
  - A utility-first styling framework that lets us craft custom designs quickly without writing long CSS files.
- **shadcn/ui**
  - A set of pre-built, themeable UI components (buttons, cards, modals) that works seamlessly with Tailwind CSS.
- **Socket.IO (WebSocket layer)**
  - Powers real-time updates in rooms—so when one player spins, everyone sees the result instantly.
- **React Testing Library**
  - Helps us write clear, user-centric tests for individual components to ensure they render and behave correctly.

How this enhances user experience:

- Fast initial page loads and transitions (Next.js).
- Consistent look and feel with light/dark themes (Tailwind + shadcn/ui).
- Interactive, real-time gameplay with instant updates (Socket.IO).
- Fewer runtime errors and smoother gameplay thanks to TypeScript and thorough component testing.

## 2. Backend Technologies

These tools power the server side of the slot simulator—handling data, game logic, and secure operations.

- **Next.js API Routes**
  - Let us create server-side functions alongside the frontend code. We use them for endpoints like `/api/game/spin` and `/api/room/join`.
- **Node.js**
  - The runtime environment that executes our JavaScript/TypeScript server code.
- **TypeScript**
  - Ensures our API route inputs and outputs match expected shapes, catching errors early.
- **Better Auth**
  - A plug-and-play authentication system for sign-up, sign-in, session management, and password resets.
- **Drizzle ORM**
  - A type-safe interface to our database. It keeps TypeScript definitions in sync with our database tables for players, rooms, and dealer controls.
- **PostgreSQL**
  - A reliable SQL database where we store:
    - Player accounts, balances, and sessions
    - Room definitions and memberships
    - Dealer control rules (e.g., guaranteed win counts)
- **Socket.IO Server**
  - Handles real-time messaging between the server and all connected clients in a room.

How these parts work together:

1. A player clicks “Spin” in the frontend.
2. The browser calls our `/api/game/spin` route on Next.js.
3. The route uses Drizzle ORM to: deduct the bet, run the spin logic (including dealer overrides), update the database, and return the result.
4. Socket.IO pushes the updated balances and spin outcome to all players in that room.

## 3. Infrastructure and Deployment

These choices ensure our app is easy to develop, test, and scale.

- **Version Control: Git & GitHub**
  - We track every change in Git and host the code on GitHub for collaboration.
- **CI/CD: GitHub Actions**
  - Automatically run tests and deploy to production on each push to the main branch.
- **Containerization: Docker & Docker Compose**
  - We define services (PostgreSQL, Next.js) in Docker Compose for a consistent local environment.
- **Hosting Platform: Vercel (or similar)**
  - Smooth deployment of Next.js apps with built-in support for serverless functions.
  - Scalability to handle peaks in player traffic.
- **Environment Management: .env files**
  - Securely store API keys, database URLs, and other secrets outside of source code.

These choices let us spin up a development environment in minutes, run tests automatically, and deploy reliable builds with zero-downtime updates.

## 4. Third-Party Integrations

At this stage, our simulator integrates with a few key external services:

- **Socket.IO** (WebSocket provider)
  - Enables two-way, low-latency communication for real-time room updates.
- **Better Auth**
  - Provides secure user authentication and session management without building our own auth flow.

Future enhancements could include:

- **Analytics** (e.g., Google Analytics or Plausible) to track user engagement.
- **Monitoring** (e.g., Sentry) for error tracking in production.

## 5. Security and Performance Considerations

We’ve built in safeguards and optimizations to keep players safe and the game snappy:

- **Authentication & Role-Based Access Control (RBAC)**
  - **Better Auth** handles password hashing, email verification, and session cookies.
  - We extend user records with a `role` field (`player` vs. `dealer`), and protect dealer-only API routes with middleware.
- **Server-Side Game Logic**
  - All critical calculations (spin outcomes, balance updates) run on the server to prevent tampering.
- **Type Safety**
  - TypeScript and Drizzle ORM reduce runtime surprises by validating data shapes at compile time.
- **Input Validation**
  - We check all API inputs against expected types before processing.
- **Performance Optimizations**
  - Next.js automatically splits code so players only download what they need.
  - Tailwind CSS JIT mode builds minimal CSS for fast page loads.
  - Socket.IO rooms ensure real-time messages go only to relevant clients, reducing overhead.

## 6. Conclusion and Overall Tech Stack Summary

Choosing this combination of tools helps us:

- **Deliver a polished UI** with Next.js, React, Tailwind, and shadcn/ui.
- **Maintain strong type safety** from database to browser with TypeScript and Drizzle ORM.
- **Ensure real-time multiplayer experiences** through Socket.IO.
- **Keep all game logic secure and authoritative** by running it server-side in Next.js API routes.
- **Easily collaborate, test, and deploy** with GitHub, Docker Compose, and GitHub Actions.

This tech stack aligns perfectly with our goals: a secure, real-time, multi-user casino slot simulator that’s easy to build, maintain, and scale.