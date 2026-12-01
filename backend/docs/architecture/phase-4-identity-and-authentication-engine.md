# TheArkk — Phase 4: Identity & Authentication Engine

**Project:** TheArkk — Adventurer & Pathfinder Club Management SaaS  
**Repository:** `edwyn16/club-app`  
**Branch:** `main`  
**Status:** Completed  
**Completion Date:** November 11, 2026  
**Backend:** Node.js, Express.js, TypeScript, PostgreSQL, Prisma  
**Email Provider:** Resend  
**Authentication Architecture:** Database-backed opaque sessions

---

## 1. Purpose

Phase 4 establishes the Identity & Authentication Engine for TheArkk.

This phase implements the backend infrastructure required to securely identify users, authenticate their credentials, manage sessions, verify email addresses, and provision the initial Platform Administrator.

The authentication system serves as the foundation for subsequent authorization, membership, enrollment, and learning management modules.

Phase 4 focuses on establishing **who a user is**.

Phase 5 — Role & Permission Engine will focus on **what an authenticated user is authorized to access or perform**.

---

## 2. Architectural Principles

The Identity & Authentication Engine follows these principles:

- User identities are maintained centrally.
- Authentication is separate from authorization.
- Users authenticate through their individual accounts.
- Email addresses must be verified before normal account access.
- Passwords must never be stored in plaintext.
- Authentication sessions are managed through opaque, database-backed session tokens.
- Session tokens must not expose user information.
- Authentication endpoints must implement appropriate security protections.
- Authentication failures must not unnecessarily expose sensitive account information.
- Platform Administrator provisioning must be controlled.
- Authentication services must support future multi-tenant authorization.
- Authentication infrastructure must remain reusable across future modules.

### 2.1 Authentication and Multi-Tenancy

TheArkk operates as a multi-tenant SaaS platform.

A user identity exists independently of an individual club.

Club membership, club roles, and club permissions are separate concerns.

This allows the authorization system to evaluate a user's access within the appropriate organizational context without requiring a separate authentication identity for every club.

Authentication alone does not grant access to club resources.

---

## 3. Technology Stack

| Component | Technology |
|---|---|
| Runtime | Node.js |
| Backend Framework | Express.js |
| Programming Language | TypeScript |
| Database | PostgreSQL |
| ORM | Prisma |
| Password Security | Existing password hashing service |
| Session Management | Opaque database-backed sessions |
| Email Delivery | Resend |
| Email Verification Tokens | Node.js Crypto |
| Token Hashing | SHA-256 |
| Environment Configuration | dotenv / Node.js environment loading |
| Integration Testing | Node.js Test Runner |
| API Architecture | REST |

The authentication system uses database-backed sessions rather than JWT-based authentication.

This design supports server-side session validation and revocation.

---

## 4. User Identity

The existing user infrastructure provides the foundation for authentication.

User records are used to associate credentials, account status, email verification state, and authentication sessions with an individual identity.

### 4.1 Relevant User Attributes

The authentication implementation uses attributes including:

- User ID
- Email address
- First name
- Password credentials
- Active status
- Soft-deletion status
- Email verification timestamp

The `emailVerifiedAt` field determines whether the user's email address has been verified.

A `null` value represents an unverified email address.

A populated timestamp represents a completed verification.

### 4.2 Account Status

Authentication checks account eligibility before granting access.

Accounts must satisfy the relevant conditions:

- The account exists.
- The account is active.
- The account has not been soft-deleted.
- The email address has been verified.
- The supplied credentials are valid.

These conditions are enforced through the authentication and session services.

---

## 5. User Registration

The registration functionality allows new users to create their personal TheArkk account.

### 5.1 Registration Workflow

1. A user submits registration information.
2. The backend validates the submitted data.
3. The account is created with an unverified email address.
4. An email verification token is generated.
5. The token hash is stored in PostgreSQL.
6. A verification URL is constructed.
7. The verification email is generated.
8. Resend receives the email delivery request.
9. The user must verify their email before normal authentication is permitted.

### 5.2 Registration Security

Registration integrates the existing security infrastructure, including:

- Request validation
- Trusted-origin protection
- CSRF protection
- Rate limiting
- Password hashing
- Email verification requirements

The backend also handles email delivery failures.

A failed verification email delivery request is not treated as a successful email delivery.

---

## 6. Email Verification Infrastructure

Phase 4 introduces the `EmailVerificationToken` database model.

### 6.1 Database Model

The verification token infrastructure maintains:

- Token record ID
- Associated user ID
- Hashed token value
- Expiration timestamp
- Used timestamp
- Relevant record timestamps

The model is related to the existing user model.

### 6.2 Database Migration

The following migration was introduced:

`20261108203711_add_email_verification_tokens`

The migration creates the email verification token table and its supporting database constraints and indexes.

### 6.3 Token Generation

Verification tokens are generated using Node.js cryptography.

```ts
randomBytes(32).toString("hex");
```

Each token contains 32 cryptographically secure random bytes represented as a 64-character hexadecimal string.

### 6.4 Token Storage

Raw verification tokens are not stored in PostgreSQL.

Instead, the token is hashed using SHA-256.

```ts
createHash("sha256")
    .update(token)
    .digest("hex");
```

The resulting hash is stored in the database.

The raw token is used only to construct the verification link delivered to the user.

### 6.5 Token Expiration

Verification tokens expire after:

**24 hours**

The expiration timestamp is calculated when the token is created.

Expired tokens are rejected during verification.

### 6.6 Token Replacement

When a new verification token is generated, existing unused verification tokens for that user are removed.

The new token is then created.

Both database operations execute inside a Prisma transaction.

This ensures that token replacement is handled as one database operation.

### 6.7 Token Verification

The verification process:

1. Receives the verification token.
2. Calculates its SHA-256 hash.
3. Finds the matching database record.
4. Rejects missing tokens.
5. Rejects previously used tokens.
6. Rejects expired tokens.
7. Retrieves the associated user.
8. Rejects inactive accounts.
9. Rejects deleted accounts.
10. Rejects already verified accounts.
11. Updates `emailVerifiedAt`.
12. Marks the verification token as used.

The user update and token update execute within a database transaction.

### 6.8 Token Reuse Prevention

A verification token cannot be successfully reused after its `usedAt` timestamp has been populated.

The service also rejects verification attempts against accounts that are already verified.

### 6.9 Future Security Consideration

Additional concurrency safeguards may be considered for simultaneous verification requests.

The current implementation uses transactions and passed the authentication lifecycle testing performed during Phase 4.

Concurrency hardening remains a potential future improvement rather than a Phase 4 completion blocker.

---

## 7. Resend Email Verification

Users can request another verification email when their account remains unverified.

### 7.1 Resend Workflow

1. The user submits their email address.
2. The backend normalizes the email address.
3. The associated account is retrieved.
4. The account's eligibility is evaluated.
5. A new verification token is generated.
6. Previous unused verification tokens are invalidated.
7. A new verification URL is generated.
8. A new verification email is submitted to Resend.

### 7.2 Ineligible Accounts

The resend service does not generate a new token when:

- The account does not exist.
- The account is inactive.
- The account has been deleted.
- The account has already been verified.

The service returns without sending a verification email in these cases.

### 7.3 Rate Limiting

The resend verification endpoint includes rate-limiting protection.

This reduces the risk of repeated automated requests and email delivery abuse.

---

## 8. Transactional Email Service

Phase 4 integrates Resend as the transactional email provider.

### 8.1 Service Location

`backend/src/services/email.service.ts`

### 8.2 Responsibilities

The email service:

- Initializes the Resend SDK.
- Loads the API key from environment configuration.
- Uses the configured sender address.
- Supports HTML email bodies.
- Supports optional plain-text email bodies.
- Sends email requests through Resend.
- Handles provider-reported delivery request errors.
- Returns the Resend message ID when the request is accepted.

### 8.3 Environment Variables

The email infrastructure uses:

```env
RESEND_API_KEY=
RESEND_FROM_EMAIL=
```

The frontend verification URL uses:

```env
FRONTEND_URL=
```

The configured sender identity is:

`TheArkk <notifications@thearkk.nl>`

The sending domain was verified with Resend during Phase 4.

### 8.4 Email Error Handling

The email service uses a dedicated `EmailServiceError` class.

When Resend reports an error or does not return a successful result, the service throws an application-level error.

Sensitive API credentials are not hardcoded in the implementation.

### 8.5 Delivery Status

A successful Resend API response confirms that the provider accepted the email request.

It does not independently confirm delivery to the recipient's inbox.

---

## 9. Email Verification Template

Phase 4 introduces a reusable branded email verification template.

### 9.1 File Location

`backend/src/templates/verification-email.template.ts`

### 9.2 Template Features

The template includes:

- TheArkk branding
- Blue and white visual styling
- Personalized greeting
- Account verification instructions
- Dynamic verification link
- Verification button
- 24-hour expiration notice
- Instructions for unintended recipients
- TheArkk signature
- HTML and plain-text versions

### 9.3 Email Subject

`Verify your email address — TheArkk`

### 9.4 HTML Security

Dynamic content inserted into the HTML template is escaped.

The escaping function handles:

- Ampersands
- Less-than signs
- Greater-than signs
- Double quotation marks
- Single quotation marks

This prevents user-provided names and verification URLs from being inserted into HTML without escaping.

### 9.5 Frontend Verification Route

The verification link is constructed using:

`FRONTEND_URL`

With the route:

`/verify-email`

The verification token is included as a query parameter.

Example structure:

```text
https://<frontend-domain>/verify-email?token=<verification-token>
```

The backend provides the infrastructure required for the future frontend verification screen.

---

## 10. Login Authentication

The login service validates credentials and determines whether an account is eligible to authenticate.

### 10.1 Login Requirements

The authentication process verifies:

- The supplied credentials.
- The account's active status.
- The account's deletion status.
- The account's email verification status.

An account with an unverified email address cannot complete normal login.

### 10.2 Email Verification Enforcement

The authentication service checks the user's `emailVerifiedAt` value.

Accounts without a verification timestamp are rejected.

This prevents newly registered users from bypassing the email verification requirement.

### 10.3 Authentication Errors

The backend uses application-level error handling for authentication failures.

Validation and authentication errors are handled through the established backend controller and middleware architecture.

---

## 11. Session Management

TheArkk uses opaque database-backed authentication sessions.

### 11.1 Session Architecture

The session system maintains authentication state on the server.

Unlike JWT-based authentication, session validity is determined through backend session validation.

### 11.2 Session Validation

The session service validates the associated user account.

Phase 4 extended session validation to include the email verification state.

A session is rejected when the associated user's email address has not been verified.

### 11.3 Account Eligibility

Session validation considers relevant account eligibility conditions, including:

- Active account status
- Soft-deletion status
- Email verification status

This ensures authentication is not determined solely by the presence of a session token.

### 11.4 Authorization Boundary

A valid session establishes an authenticated identity.

It does not automatically grant permission to access a particular club, membership, class, unit, or administrative resource.

Those decisions belong to the Role & Permission Engine.

---

## 12. Authentication API

The authentication API is implemented under:

`/api/auth`

### 12.1 Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Authenticate a user |
| POST | `/api/auth/logout` | End an authenticated session |
| GET | `/api/auth/me` | Retrieve authenticated user information |
| GET | `/api/auth/csrf-token` | Initialize CSRF protection |
| POST | `/api/auth/verify-email` | Verify an email address |
| POST | `/api/auth/resend-verification` | Request another verification email |

### 12.2 Controller Responsibilities

The authentication controller handles:

- Request validation
- Registration requests
- Login requests
- Logout requests
- Email verification requests
- Verification email resend requests
- Appropriate HTTP responses
- Authentication service error handling

### 12.3 Route Security

Authentication routes integrate the existing security middleware.

Relevant protections include:

- Trusted-origin validation
- CSRF protection
- Rate limiting
- Request validation

Protected endpoints additionally require authentication where applicable.

---

## 13. CSRF Protection

Cross-Site Request Forgery protection is part of the authentication security architecture.

### 13.1 CSRF Initialization

The backend exposes:

`GET /api/auth/csrf-token`

This endpoint initializes the CSRF protection context and returns a CSRF token.

### 13.2 CSRF Context Cookies

The implementation supports CSRF context cookies using the configured cookie naming convention.

Examples include:

- `club_csrf_context`
- `__Host-club_csrf_context`

### 13.3 Protected Requests

Authentication endpoints that modify state require the appropriate CSRF protection.

Requests without valid CSRF protection are rejected.

### 13.4 Trusted Origins

The backend also validates request origins.

Requests originating from untrusted origins are rejected.

This protection is independent of credential validation.

---

## 14. Platform Administrator Bootstrap

Phase 4 introduces controlled initial Platform Administrator provisioning.

### 14.1 File Location

`backend/prisma/bootstrap-platform-admin.ts`

### 14.2 Purpose

The bootstrap script provisions the initial Platform Administrator account.

It is intended for controlled administrative execution.

It is not automatically executed during normal application startup.

### 14.3 Bootstrap Workflow

1. Read the required bootstrap configuration.
2. Validate the supplied configuration.
3. Check for an existing active Platform Administrator.
4. Refuse provisioning when an active Platform Administrator already exists.
5. Hash the configured password.
6. Create the administrator account.
7. Mark the administrator email as verified.
8. Assign the existing `PLATFORM_ADMIN` role.
9. Complete the relevant database operations transactionally.

### 14.4 Security Controls

The bootstrap implementation:

- Uses environment-based credentials.
- Does not hardcode passwords.
- Uses the existing password hashing service.
- Validates configuration.
- Prevents accidental duplicate initial provisioning.
- Does not depend on public user registration.
- Does not automatically run when the server starts.

### 14.5 Bootstrap Credential Cleanup

Temporary bootstrap credentials were removed from the local environment configuration after use.

The bootstrap script remains available for controlled administrative provisioning where appropriate.

### 14.6 Platform Administrator Scope

Platform Administrator identity and role assignment are distinct from club-level roles.

Platform-wide authorization behavior is governed by the Role & Permission Engine.

---

## 15. Database Changes

The principal new database infrastructure introduced during Phase 4 is the email verification token model.

### 15.1 Email Verification Token Relationship

Conceptually:

```text
User
 |
 | 1
 |
 |----< EmailVerificationToken
          |
          |-- tokenHash
          |-- expiresAt
          |-- usedAt
```

A user may have multiple verification token records over time.

Only an eligible, unused, unexpired token can complete verification.

### 15.2 Migration

The database migration is located at:

```text
backend/prisma/migrations/
  20261108203711_add_email_verification_tokens/
    migration.sql
```

The migration creates the required database table, indexes, and foreign key relationship.

### 15.3 Database Transactions

Transactions are used for:

- Verification token replacement
- Email verification state changes
- Platform Administrator bootstrap provisioning

These transactions help preserve consistency across related database operations.

---

## 16. Authentication Testing

Phase 4 included authentication lifecycle testing and permanent integration security tests.

### 16.1 Authentication Lifecycle Validation

During development, an authentication lifecycle integration test was executed using a temporary test account.

The test environment used the existing development database.

A temporary Resend test hook was used to avoid sending actual verification emails during the test.

The temporary account was removed after testing.

The lifecycle testing completed successfully.

**Result: 4 tests passed, 0 failed.**

The temporary Resend test hook and its dependent lifecycle test were subsequently removed.

They are not part of the permanent production implementation.

### 16.2 Permanent Integration Tests

The permanent integration test suite contains three security tests.

**Test 1 — CSRF Initialization**

Verifies that:

- The CSRF endpoint returns HTTP 200.
- The response contains a CSRF token.
- The CSRF token is a nonempty string.
- The expected CSRF context cookie is initialized.

**Test 2 — Untrusted Origin Rejection**

Verifies that:

- A login request without a trusted origin is rejected.
- The response status is HTTP 403.
- The expected origin rejection message is returned.

**Test 3 — Missing CSRF Protection**

Verifies that:

- A login request with a trusted origin but without CSRF protection is rejected.
- The response status is HTTP 403.

### 16.3 Test Infrastructure

The integration tests use:

- Node.js Test Runner
- Node.js assertions
- A temporary HTTP server
- A dynamically assigned local port
- Native Fetch API
- Server cleanup hooks

### 16.4 Permanent Test Scope

The committed permanent test suite focuses on trusted-origin and CSRF protections.

The full registration and email verification lifecycle was tested during development but is not currently retained as a repeatable automated test.

Expanding permanent authentication lifecycle coverage remains a future testing improvement.

---

## 17. Security Summary

| Security Control | Implementation |
|---|---|
| Password protection | Existing password hashing service |
| Email verification | Required for normal authentication |
| Verification token generation | Cryptographically secure random bytes |
| Verification token storage | SHA-256 hash |
| Token expiration | 24 hours |
| Token reuse prevention | Used timestamp validation |
| Account status validation | Active and deleted status checks |
| Session validation | Database-backed opaque sessions |
| Session email verification enforcement | Implemented |
| CSRF protection | Implemented |
| Trusted-origin validation | Implemented |
| Authentication rate limiting | Implemented |
| Environment-based secrets | Implemented |
| Controlled Platform Admin bootstrap | Implemented |
| Transactional verification updates | Implemented |
| Authentication security integration tests | Implemented |

---

## 18. Git Implementation Record

Phase 4 was finalized through 16 individual Git commits.

Each file was reviewed and committed separately with a descriptive commit message.

### 18.1 Commit Summary

| # | File | Purpose |
|---|---|---|
| 1 | `backend/.gitignore` | Environment file exclusions |
| 2 | `backend/package.json` | Resend dependency and test script |
| 3 | `package-lock.json` | Dependency lockfile update |
| 4 | `backend/prisma/schema.prisma` | Email verification token model |
| 5 | `backend/prisma/migrations/20261108203711_add_email_verification_tokens/migration.sql` | Verification token migration |
| 6 | `backend/prisma/bootstrap-platform-admin.ts` | Platform Admin bootstrap |
| 7 | `backend/src/config/env.ts` | Resend configuration |
| 8 | `backend/src/controllers/auth.controller.ts` | Authentication and verification controllers |
| 9 | `backend/src/middlewares/auth-rate-limit.middleware.ts` | Verification resend rate limiting |
| 10 | `backend/src/routes/auth.routes.ts` | Authentication routes |
| 11 | `backend/src/services/auth.service.ts` | Registration and verified login |
| 12 | `backend/src/services/session.service.ts` | Verified account session enforcement |
| 13 | `backend/src/services/email-verification.service.ts` | Verification token lifecycle |
| 14 | `backend/src/services/email.service.ts` | Resend email delivery |
| 15 | `backend/src/templates/verification-email.template.ts` | Branded verification email |
| 16 | `backend/src/test/auth.integration.ts` | Authentication security integration tests |

### 18.2 Version Control Status

All 16 commits were confirmed and pushed to:

```text
Repository: edwyn16/club-app
Branch: main
Remote: origin
```

The Phase 4 implementation is preserved in GitHub.

---

## 19. Final Validation

The following validation activities were performed during Phase 4:

- TypeScript validation
- Production build validation
- Authentication lifecycle integration testing
- CSRF security testing
- Trusted-origin rejection testing
- Verification token behavior testing
- Email delivery integration review
- Platform Administrator bootstrap review
- Environment file exclusion review
- Individual Git commit review

The final validation and push were confirmed completed on November 11, 2026.

### 19.1 Validation Commands

```bash
npm run typecheck
npm run build
```

Authentication security tests:

```bash
node --env-file=.env --import tsx --test src/test/auth.integration.ts
```

Git verification:

```bash
git status
```

Push:

```bash
git push origin main
```

---

## 20. Phase 4 Deliverables

| Deliverable | Status |
|---|---|
| User registration | Complete |
| Login authentication | Complete |
| Logout functionality | Complete |
| Authenticated user endpoint | Complete |
| Database-backed sessions | Complete |
| Email verification token model | Complete |
| Email verification migration | Complete |
| Email verification service | Complete |
| Email verification endpoint | Complete |
| Verification resend endpoint | Complete |
| Resend transactional email integration | Complete |
| Branded verification email template | Complete |
| Verified account login enforcement | Complete |
| Verified account session enforcement | Complete |
| Authentication rate limiting | Complete |
| CSRF protection integration | Complete |
| Trusted-origin protection integration | Complete |
| Platform Administrator bootstrap | Complete |
| Authentication security integration tests | Complete |
| TypeScript and production build validation | Complete |
| Git commits and GitHub push | Complete |

---

## 21. Known Limitations and Future Improvements

Phase 4 establishes the required authentication foundation.

The following improvements may be considered in future iterations.

### 21.1 Permanent Authentication Lifecycle Tests

Expand the permanent automated test suite to cover:

- Registration
- Email verification
- Expired verification tokens
- Previously used verification tokens
- Resend verification
- Verified login
- Unverified login rejection
- Logout
- Session revocation

### 21.2 Email Delivery Reliability

Potential improvements include:

- Background email delivery jobs
- Retry handling
- Delivery status monitoring
- Email delivery audit records

These capabilities are not required for the completed Phase 4 scope.

### 21.3 Verification Concurrency

Review additional concurrency protections for simultaneous token verification requests.

### 21.4 Frontend Integration

The backend authentication API is ready to support frontend implementation.

Future frontend work includes:

- Registration screen
- Login screen
- Email verification screen
- Resend verification interface
- Authenticated session handling
- Authentication error feedback

These frontend screens are outside the backend scope of Phase 4.

---

## 22. Integration Requirements for Phase 5

Phase 5 — Role & Permission Engine will build upon the authentication infrastructure established during Phase 4.

### 22.1 Authenticated User Context

The authorization engine must use the authenticated identity established by the session system.

Permissions must not be determined solely from client-provided user IDs or role names.

### 22.2 Platform Administrator

The authorization engine must recognize the Platform Administrator role.

Platform Administrator permissions must remain distinct from club-level permissions.

### 22.3 Club-Scoped Authorization

Club-level authorization must evaluate the appropriate tenant context.

An authenticated user must not automatically gain access to every club.

### 22.4 Role Assignments

The authorization engine must resolve roles assigned to users within the relevant scope.

### 22.5 Resource Authorization

Authentication alone must not grant resource access.

The permission engine must support:

- Permission resolution
- Authorization middleware
- Club-scoped authorization
- Resource-scoped authorization
- Assigned-class restrictions
- Assigned-unit restrictions
- Parent-to-own-child restrictions
- Child-to-own-data restrictions

### 22.6 Deny-by-Default

Access must be denied when the required authorization cannot be established.

---

## 23. Phase Completion Statement

**Phase 4 — Identity & Authentication Engine is officially completed.**

TheArkk now has the backend infrastructure required to:

- Register user identities.
- Authenticate users.
- Maintain database-backed sessions.
- Verify email addresses.
- Reject unverified accounts.
- Send transactional verification emails.
- Protect authentication endpoints.
- Provision the initial Platform Administrator.
- Provide authenticated identity context for future authorization.

All 16 finalization commits have been pushed to GitHub.

The authentication infrastructure is ready to serve as the foundation for Phase 5.

---

## 24. Next Development Phase

# Phase 5 — Role & Permission Engine

Phase 5 implements the backend authorization system based on the approved Information Architecture Specifications and Permission Matrix.

### Planned Steps

1. Model `roles`
2. Model `permissions`
3. Model `role_permissions`
4. Model `user_club_roles`
5. Seed platform and club roles
6. Define permission naming conventions
7. Seed permissions from the approved Permission Matrix
8. Build permission resolution service
9. Build authorization middleware
10. Implement club-scoped authorization
11. Implement resource-scoped authorization
12. Implement assigned-class/unit restrictions
13. Implement parent → own-child restrictions
14. Implement child → own-data restrictions
15. Build permission testing matrix

Phase 5 will establish the Permission Engine used by future TheArkk modules.

---

**Document Status:** Final  
**Phase:** 4 — Identity & Authentication Engine  
**Completion Date:** November 11, 2026  
**Next Phase:** 5 — Role & Permission Engine  
**Project:** TheArkk