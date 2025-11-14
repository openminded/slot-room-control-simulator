# Security Guideline Document for `slot-room-control-simulator`

This document provides comprehensive, security-by-design guidelines for building and deploying the **slot-room-control-simulator** application using the described `codeguide-starter-fullstack` foundation. It aligns with industry best practices to ensure robust protection of user data, game logic integrity, and infrastructure resilience.

---

## 1. Security by Design & Secure Defaults

- **Embed Security Early**: Integrate threat modeling and design reviews before coding. Identify trust boundaries (e.g., player vs. dealer operations, WebSocket channels) and potential attack vectors.
- **Secure Defaults**: Ship all components (Next.js, database, WebSocket server) with secure configurations:
  - Disable verbose error messages in production.
  - Turn off debug modes and diagnostic endpoints.
  - Default to `https` (TLS 1.2+) across all endpoints.
- **Least Privilege**: Grant each service or database user only the permissions required:
  - Read-only vs. read/write separation for game-history queries.
  - A dedicated `dealer_controls` role with `INSERT/SELECT/UPDATE` only on its table.
- **Defense in Depth**: Layer authentication (JWT/session), WebSocket handshake validation, RBAC, input validation, and rate limiting.

---

## 2. Authentication & Access Control

### 2.1 Robust User Authentication

- **Better Auth Configuration**:
  - Enforce strong password policies: minimum 12 characters, mixed case, numbers, special characters.
  - Use bcrypt or Argon2 with per-password salts.
- **Multi-Factor Authentication (MFA)**:
  - Provide optional TOTP-based MFA for dealer accounts.
- **Secure Session Management**:
  - Use `HttpOnly`, `Secure`, `SameSite=Strict` cookies.
  - Implement idle (e.g., 15 m) and absolute timeouts (e.g., 24 h).
  - Regenerate session IDs on login to prevent fixation.
- **JWT (if used)**:
  - Avoid the `none` algorithm. Use RSA/ECDSA or HMAC-SHA256 with strong, rotated secrets.
  - Validate `exp`, `iat`, and custom `role` claims.
  - Store signing keys in a secrets manager, not in source code.

### 2.2 Role-Based Access Control (RBAC)

- **User Roles**: Extend the `users` schema with a `role` field (`player` | `dealer`).
- **Middleware Enforcement**:
  - Protect dealer-only routes (e.g., `/api/dealer/set-controls`) with server-side role checks.
  - Reject unauthorized WebSocket actions based on user role.
- **Principle of Least Privilege**: Ensure players cannot request or view dealer controls, and dealers cannot perform unintended admin functions.

---

## 3. Input Validation & Output Encoding

- **Server-Side Validation**:
  - Never trust client payloads. Validate all API and WebSocket inputs against strict schemas (e.g., zod, Joi).
  - Enforce value ranges (e.g., bet amounts, spin counts), string lengths (e.g., room names), and allowed characters.
- **Prevent Injection Attacks**:
  - Use Drizzle ORM’s parameterized queries for PostgreSQL.
  - Avoid string concatenation for SQL. Sanitize any custom queries.
- **Output Encoding**:
  - Escape any user-supplied data in rendered React components to prevent XSS.
  - Implement a strict Content Security Policy (CSP) to limit script sources.
- **File Uploads** (if applicable for avatars):
  - Validate file type/mime, size limits, and store outside webroot.
  - Scan for malware and reject executables.

---

## 4. Dealer Control System Security

- **Secure Configuration Storage**:
  - Persist `dealer_controls` parameters in a dedicated, audited table.
  - Use DB constraints to enforce valid numeric ranges.
- **Authenticated Actions**:
  - Perform all win/loss logic on the server; never accept client-supplied outcomes.
- **Audit Logging**:
  - Log every dealer control change with timestamp, dealer ID, target player ID, and parameters.
  - Protect logs from tampering (e.g., append-only storage).

---

## 5. API & Real-Time Service Security

### 5.1 REST API Security

- **HTTPS Enforcement**: Redirect all HTTP traffic to HTTPS.
- **Rate Limiting & Throttling**:
  - Apply per-route limits (e.g., 5 spin requests per second per user).
  - Throttle repeated login attempts to mitigate brute-force.
- **CORS**:
  - Allow only trusted origins (your game domain).
  - Disallow credentials-free requests from unknown domains.
- **CSRF Protection**:
  - For state-changing endpoints (if using cookies), use same-site cookies or anti-CSRF tokens.

### 5.2 WebSocket Security

- **Authentication Handshake**:
  - Require a valid session or JWT during the WebSocket handshake.
  - Reject connections without proper credentials.
- **Message Validation**:
  - Validate every incoming message against predefined message types and schemas.
- **Channel Authorization**:
  - Ensure users join only the rooms they’re permitted to (max 10 players).
  - Reject unauthorized subscribe/publish attempts.
- **Rate Limiting**:
  - Protect against message flooding by enforcing per-connection message rate limits.

---

## 6. Data Protection & Privacy

- **Encryption in Transit**: TLS 1.2+ for all HTTP and WebSocket traffic.
- **Encryption at Rest**:
  - Enable PostgreSQL transparent data encryption (TDE) or disk-level encryption.
- **Sensitive Data Handling**:
  - Never store API keys, salts, or secrets in code or public config.
  - Use a secrets manager (e.g., AWS Secrets Manager, Vault) for database credentials and JWT keys.
- **PII Minimization**:
  - Store only necessary player data. Mask or redact personal fields in logs and error messages.
- **Secure Backups**:
  - Encrypt database backups and store them in a secure, access-controlled location.

---

## 7. Infrastructure & Configuration Management

- **Server Hardening**:
  - Disable unused services and ports on production servers.
  - Enforce OS-level firewalls and network security groups.
- **TLS Configuration**:
  - Use a modern cipher suite, disable TLS 1.0/1.1 and all SSL protocols.
  - Implement HTTP Strict Transport Security (HSTS).
- **Environment Segregation**:
  - Separate development, staging, and production environments.
  - Use distinct, least-privileged credentials per environment.
- **Immutable Deployments**:
  - Containerize services (Docker) and deploy via CI/CD pipelines to prevent configuration drift.

---

## 8. Dependency Management & CI/CD Security

- **Lockfiles**: Commit `package-lock.json` or `yarn.lock` to enforce deterministic builds.
- **Vulnerability Scanning**:
  - Integrate SCA tools (e.g., Dependabot, Snyk) to identify vulnerable dependencies.
- **Minimal Dependencies**: Review and remove unused libraries to shrink the attack surface.
- **CI/CD Best Practices**:
  - Run automated tests (unit, integration, E2E) before merging.
  - Scan code for secrets before builds.
  - Sign and verify artifacts to ensure integrity.

---

## 9. Logging, Monitoring & Incident Response

- **Centralized Logging**:
  - Aggregate logs (API access, WebSocket events, DB queries) in a secure logging platform.
  - Exclude sensitive data (passwords, tokens) from logs.
- **Monitoring & Alerts**:
  - Track key metrics: error rates, authentication failures, unusual rate spikes.
  - Configure alerts for suspicious activities (e.g., repeated dealer control changes).
- **Incident Response Plan**:
  - Define steps for breach detection, containment, forensics, and recovery.
  - Regularly run tabletop exercises.

---

## 10. Testing & Validation

- **Automated Testing**:
  - Unit tests for game logic, especially dealer override algorithms.
  - Integration tests for API endpoints and DB interactions.
  - End-to-end tests (e.g., Playwright/Cypress) simulating full multi-player sessions and real-time updates.
- **Security Testing**:
  - Static code analysis (SAST) for common vulnerabilities.
  - Dynamic scanning (DAST) to catch misconfigurations and injection points.
  - Periodic penetration testing against the staging environment.

---

By rigorously applying these guidelines throughout design, implementation, and operations, the **slot-room-control-simulator** will achieve a high level of security, trustworthiness, and resilience against evolving threats.