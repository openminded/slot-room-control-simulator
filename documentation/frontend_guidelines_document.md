# Frontend Guideline Document

This document explains the frontend setup for the slot-room-control-simulator project. It is written in everyday language so anyone—technical or not—can understand how the frontend is built, how it works, and how you can extend or maintain it.

## 1. Frontend Architecture

### Frameworks and Libraries
- **Next.js (App Router)**: The backbone of our frontend. It handles routing, server-side rendering, and static export where needed.
- **React 18 with TypeScript**: All UI components are written in React using TypeScript for type safety and fewer runtime errors.
- **Tailwind CSS**: A utility-first CSS framework that speeds up styling by providing ready-made classes.
- **shadcn/ui**: A small component library built on top of Tailwind, offering pre-styled building blocks like buttons, cards, and dialogs.
- **Socket.IO (WebSocket client)**: Enables real-time updates—from spins to room changes—so all players see the same game state instantly.
- **React Query**: Manages server data fetching, caching, and synchronization with the backend APIs.

### Scalability, Maintainability & Performance
- **Modular File Structure**: Components, pages, and API hooks live in organized folders. This makes it easy to add features without breaking existing code.
- **Type Safety**: Using TypeScript end-to-end—from React components to API calls—reduces bugs and helps refactor code confidently.
- **Server vs. Client Components**: Next.js lets us isolate heavy server work (like fetching room lists) from interactive UI logic (like spins), improving load times and reducing bundle size.
- **Built-In Optimizations**: Next.js automatically code-splits pages and components, and optimizes images and assets for faster loads.

## 2. Design Principles

### Key Principles
1. **Usability**: Keep controls clear. Players should immediately know how to place a bet or spin the slot machine.  
2. **Accessibility**: Follow WCAG guidelines—use semantic HTML, proper labels, keyboard navigation, and sufficient color contrast.  
3. **Responsiveness**: The layout adapts from desktop down to mobile screens so players can join a room or spin on any device.  
4. **Consistency**: Uniform styling and behavior across all pages (lobby, game room, dealer panel).  
5. **Feedback**: Provide immediate visual cues (loading spinners, disabled states, success/error messages) so users always know what’s happening.

### Applying These Principles
- **Button States**: All buttons have hovered, focused, and disabled styles.  
- **Form Validation**: Sign-up and dealer panels show inline error messages.  
- **Live Updates**: Real-time events (new player joins, spin result) are highlighted with color and toast notifications.

## 3. Styling and Theming

### Styling Approach
- **Utility-First (Tailwind CSS)**: We write classes like `bg-gray-800 p-4 rounded-lg` directly in JSX. This avoids large custom CSS files.
- **Component Styles**: For one-off styles, we use Tailwind’s `@apply` directive in a `.css` file scoped to a component.

### Theming
- **Light/Dark Mode**: Tailwind’s dark mode feature lets users toggle themes. We store the preference in local storage and hydrate it on page load.

### Visual Style
- **Design Style**: Modern flat design with subtle shadows to mimic casino lighting and glass surfaces (a hint of glassmorphism on cards and modals).  

### Color Palette
- **Background**:  #1F2937 (Dark Slate) / #F9FAFB (Light)  
- **Primary (Gold Accent)**: #FBBF24  
- **Secondary (Emerald)**: #10B981  
- **Info (Blue)**: #3B82F6  
- **Error (Red)**: #EF4444  
- **Success (Green)**: #059669  

### Typography
- **Font Family**: `Poppins`, sans-serif—for a clean, modern look.  
- **Headings**: Bold, uppercase for clarity.  
- **Body Text**: Regular weight, comfortable line height (1.5) for readability.

## 4. Component Structure

### Organization
```
/components
  /game
    SlotMachine.tsx
    PlayerList.tsx
    DealerPanel.tsx
  /ui
    Button.tsx
    Card.tsx
    Input.tsx
/hooks
  useGame.ts
  useRooms.ts
/app
  /dashboard
    page.tsx        // Main lobby or room UI
  /api             // Next.js API routes
```

### Reusability
- **ui Components**: Generic components (buttons, cards) in `/components/ui` are used throughout the app for consistency.  
- **Feature Components**: Game-specific pieces (slot reels, dealer controls) live in `/components/game` to keep logic encapsulated.

### Benefits of Component-Based Architecture
- **Maintainability**: Changing the look of a button in one file updates it everywhere.  
- **Isolation**: Bugs in the slot machine logic won’t break the user profile card.  
- **Scalability**: New features (e.g., chat) can be dropped in without disrupting existing code.

## 5. State Management

### Approach & Libraries
- **React Query**: Handles server state—fetching room lists, spin results, player balances.  
- **React Context & useReducer**: Manages UI state that’s shared across components, such as theme selection and current room info.  

### Sharing State
- **Server State**: Queries and mutations via React Query hooks (`useQuery`, `useMutation`). Cached and auto-refreshed.  
- **Client State**: Theme, modal open/close status, and current user role live in a `UIContext` so any component can access them easily.

## 6. Routing and Navigation

### Next.js App Router
- Folder-based routing: Files under `/app` become routes automatically (e.g., `/app/dashboard/page.tsx` → `/dashboard`).  
- Dynamic routes: Rooms use `[roomId]/page.tsx` to handle different game rooms by ID.

### User Flow
1. **Landing Page**: Sign in or sign up.  
2. **Dashboard / Lobby**: Browse and create rooms.  
3. **Game Room**: Realtime slot machine, player list, dealer panel (if dealer).  
4. **Settings / Profile**: Accessible via a global nav component.

## 7. Performance Optimization

- **Code Splitting**: Next.js automatically splits code by route. We also use `next/dynamic` for heavy components like the slot machine.  
- **Lazy Loading**: The dealer panel is dynamically imported so players without dealer access don’t download its code.  
- **Image Optimization**: Use Next.js `<Image>` component for any graphics (icons, logos).  
- **Asset Compression**: Tailwind’s purge feature removes unused CSS, keeping bundle sizes small.

## 8. Testing and Quality Assurance

### Testing Strategies
1. **Unit Tests**: Validate pure logic—spin probability, dealer controls—using Jest and React Testing Library.  
2. **Integration Tests**: Test React Query hooks and API interactions in a mock environment.  
3. **End-to-End (E2E) Tests**: Simulate real user flows—signing in, joining a room, spinning—using Cypress or Playwright.  
4. **Visual Regression**: Optionally use Storybook combined with Chromatic to catch unintended UI changes.

### Tools and Frameworks
- **Jest**: Core test runner for unit and integration tests.  
- **React Testing Library**: For DOM-focused component tests.  
- **Cypress / Playwright**: For cross-browser end-to-end testing.  
- **ESLint & Prettier**: Enforce code consistency and style across the team.

## 9. Conclusion and Overall Frontend Summary

This frontend setup leverages modern, battle-tested tools—Next.js, React, and TypeScript—for a fast, type-safe codebase. Tailwind CSS and shadcn/ui make styling both flexible and consistent. Real-time updates via Socket.IO guarantee synchronous multiplayer interactions. The clear component and folder structure ensure that new features can be built without fear of breaking the existing code. With robust testing in place and performance optimizations baked in, this architecture is ready to support a high-quality, scalable casino slot simulator that delights both players and developers.