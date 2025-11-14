# App Flow Document for Slot Room Control Simulator

## Onboarding and Sign-In/Sign-Up

When a new player arrives at the Slot Room Control Simulator, they land on a simple welcome page that explains the game’s key features and prompts them to either sign up or log in. To create an account, the user clicks the "Sign Up" button and is taken to a form where they enter their email address, choose a secure password, and confirm their password. The app sends a verification link to the provided email address. After the user clicks the link, they return to the app and see a confirmation message telling them their account is active. Alternatively, players can use a social login option like Google to sign up in a single step. If anyone forgets their password, they click "Forgot Password," enter their email, and receive a reset link that takes them to a page for setting a new password. Once they have set a new password, they are automatically signed in.

Signing in follows the same flow but starts on the login form. The user enters their email and password or chooses the social login button. If the credentials are valid, they are redirected to the main lobby. To sign out, the player clicks their avatar in the header and selects "Log Out," returning them to the welcome page. Throughout this process, clear messages guide users whenever they enter invalid credentials or try to use an expired link.

## Main Dashboard or Home Page

After signing in, players land on the main lobby screen. At the top, there is a header showing their username, current virtual balance, and a toggle for light or dark mode. On the left side, a vertical navigation bar includes links to the Game Lobby, My Profile, and, for users with the dealer role, the Dealer Control Panel. The central area displays a live list of game rooms, each showing the room name, number of players joined, and whether the game is in progress or waiting for players. A button at the top of this list lets users create a new room. The footer includes support links and version info.

From this lobby, players can navigate to any part of the app by clicking the navigation items. The layout remains consistent across pages so users always know how to get back to the lobby or access their profile.

## Detailed Feature Flows and Page Transitions

### Creating and Joining a Room

To start a new game, a player clicks "Create Room". A form appears asking for a room name and optional password. After submission, the app calls the `/api/room/create` endpoint, which creates a new room record in the database. The user is then automatically redirected into their newly created game room.

When a player wants to join an existing room, they click the "Join" button on the room card in the lobby. If the room is password-protected, they enter the password on the next screen. The client calls `/api/room/join` and, on success, transitions to the room page. If the room already has ten players, an error message appears and the user stays on the lobby screen.

### In-Room Gameplay and Real-Time Updates

Inside a room, the header shows the room name and a countdown if a round is in progress. The left panel lists all players currently in the room along with their current balances. The central area displays the slot machine UI with a bet input field, spin button, and three spinning reels. When a player places a bet and clicks "Spin," the client sends a request to `/api/game/spin`. The server calculates the outcome, taking into account any dealer controls for that player, updates the player’s balance, and logs the spin result. As soon as the server finishes processing, it broadcasts the outcome, updated balances, and reel positions through a WebSocket channel to all connected clients in the room. Every player’s UI updates simultaneously so everyone sees the new results without refreshing.

### Dealer Control Panel

Users with the dealer role click "Dealer Control" in the sidebar to access their private control panel. This page lists all active rooms along with their participants. The dealer selects a room and then a player inside that room to configure. A form allows the dealer to specify how many guaranteed wins the selected player should have over a given number of spins. When the dealer saves, a call to `/api/dealer/set-controls` stores these parameters in the database. The next time that player spins in that room, the server will adjust outcomes to honor the dealer’s settings.

### Profile and Navigation

Clicking "My Profile" in the sidebar takes users to their account page. Here they can update their display name, change email or password, and see a history of past spins and balances. After making changes, the user submits the form and sees a success message. A link labeled "Back to Lobby" at the top returns them to the main lobby.

## Settings and Account Management

Within the "My Profile" area, users manage their personal information and preferences. They can update notification settings that control email alerts for game invitations or major game events. A section for security settings lets them change their password at any time. All changes are saved via API calls, and upon success, users see a confirmation message. For players who wish to delete their account, a "Delete Account" button triggers a confirmation dialog explaining that all data will be removed. Confirming this action logs them out and redirects them to the welcome page.

Although there is no paid subscription in the initial release, the structure supports future billing pages. If billing is enabled later, a "Billing" tab would appear alongside "My Profile" where users could view invoices, update payment methods, or upgrade their plan. From any section, a persistent breadcrumb or sidebar link allows return to the lobby or other sections.

## Error States and Alternate Paths

If a user submits invalid data on sign-up or reset forms, inline error messages appear next to the relevant fields explaining the issue. When network connectivity is lost during gameplay, a banner appears at the top of the screen prompting the user to check their connection. The app automatically retries to connect to the WebSocket and resumes real-time updates once connectivity is restored.

When API requests fail, a toast message appears with a short description like "Unable to spin right now. Please try again." For forbidden actions, such as a non-dealer trying to access the Dealer Control Panel, the user sees a full-page "Access Denied" message and a button leading back to the lobby. Attempting to join a full room or use an invalid room code brings the user back to the lobby with an explanatory message at the top.

## Conclusion and Overall App Journey

A new user begins by discovering the app on a web link or deploy preview and signing up with email or social login. After verifying their account, they log in and arrive at the Game Lobby where they can create or join rooms. Inside a room, players bet and spin using a server-driven API that ensures fairness and triggers real-time updates via WebSockets. Dealers manage win patterns through a dedicated control panel, while players track their history and update their profile in the settings area. Throughout, clear error messages guide users past invalid inputs or network issues. Together, this flow takes a user smoothly from account creation to immersive multiplayer gameplay, ensuring every step is intuitive and connected.