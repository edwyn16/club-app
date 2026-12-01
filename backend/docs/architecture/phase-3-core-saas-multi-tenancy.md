# Phase 3 — Core SaaS & Multi-Tenant Architecture

**Project:** Club LMS — Adventurers & Pathfinders  
**Repository:** https://github.com/edwyn16/club-app  
**Status:** Completed  
**Total Development Steps:** 32  
**Git Commits:** 18  
**Database:** Neon PostgreSQL  
**ORM:** Prisma  
**Backend:** Node.js, Express, TypeScript  

---

## 1. Phase Overview

Phase 3 establishes the Core SaaS and Multi-Tenant Architecture of the Club LMS platform.

The purpose of this phase is to provide the database structure, architectural conventions, and foundational TypeScript definitions required to support multiple independent Adventurer and Pathfinder clubs within a single SaaS platform.

Each club operates as an independent tenant, maintaining its own organizational configuration, subscription, and annual operational structure.

This phase builds upon:

- Phase 1 — Backend Foundation
- Phase 2 — Database Infrastructure

**Phase 3 has been completed, validated, committed, and pushed to GitHub.**

---

## 2. Architectural Principles

### 2.1 Multi-Tenant SaaS

The platform follows a shared-application, multi-tenant architecture.

Key principles:

1. Multiple clubs can use the same SaaS platform.
2. Each club is an independent tenant.
3. Clubs maintain separate operational data.
4. A church can be associated with multiple clubs.
5. A club maintains its own subscription.
6. A club maintains its own settings.
7. A club maintains its own operational years.
8. Tenant-specific access must eventually be enforced through authentication and authorization.

The architecture supports both Adventurer and Pathfinder clubs.

### 2.2 Church and Club Separation

Churches and clubs represent different entities.

A church may host multiple clubs, including:

- Adventurer Club
- Pathfinder Club

The church is not the tenant.

**The club is the tenant.**

This distinction ensures that clubs associated with the same church can operate independently.

### 2.3 Platform Administration

The SaaS platform supports centralized platform administration.

Platform-level administration is distinct from club-level administration.

There is no separate Church Admin role in the approved architecture.

Club-specific responsibilities and access permissions will be implemented in the Role & Permission Engine.

---

## 3. Core Database Entities

Six core SaaS database entities were established during Phase 3.

### 3.1 Churches

**Entity:** `Church`

Represents churches associated with clubs.

Responsibilities:

- Maintain church identity and organizational information.
- Establish relationships between churches and clubs.
- Support multiple clubs associated with the same church.

Churches are organizational entities rather than independent SaaS tenants.

### 3.2 Clubs

**Entity:** `Club`

Represents an independent Adventurer or Pathfinder club.

Supported club types:

- `ADVENTURER`
- `PATHFINDER`

Each club functions as an independent SaaS tenant.

Responsibilities:

- Maintain club identity.
- Associate the club with its church.
- Establish the tenant boundary.
- Connect club-specific settings, subscriptions, and operational years.

### 3.3 Club Registration Requests

**Entity:** `ClubRegistrationRequest`

Represents requests to register a new club on the SaaS platform.

Responsibilities:

- Store club registration applications.
- Support the onboarding lifecycle.
- Enable Platform Admin review.
- Establish the foundation for club provisioning.

The complete registration workflow will be implemented in a later development phase.

### 3.4 Club Subscriptions

**Entity:** `ClubSubscription`

Represents subscription information associated with an individual club.

Responsibilities:

- Associate subscriptions with clubs.
- Support subscription lifecycle management.
- Establish the foundation for subscription status tracking.
- Prepare for future billing and subscription enforcement.

Subscription infrastructure is independent for each club.

Payment processing and automated billing were not implemented in Phase 3.

### 3.5 Club Settings

**Entity:** `ClubSettings`

Represents tenant-specific configuration.

Responsibilities:

- Store club-level configuration.
- Support club-specific operational preferences.
- Establish a foundation for configurable platform features.
- Maintain separation between tenant configuration and platform configuration.

The platform's core design system and login branding remain centrally controlled for the MVP.

### 3.6 Club Years

**Entity:** `ClubYear`

Represents an annual operational period for a club.

Responsibilities:

- Define club operational years.
- Maintain start and end dates.
- Track active operational periods.
- Support future annual child enrollment.

Each club manages its own operational years.

The database enforces that only one active, non-deleted club year can exist per club at a time.

---

## 4. Domain Relationships

The core relationships established during Phase 3 are:

| Entity | Relationship | Description |
|---|---|---|
| Church | One-to-Many Clubs | A church may host multiple clubs |
| Club | Many-to-One Church | A club is associated with a church |
| Club | Club Subscriptions | Subscription records belong to a club |
| Club | Club Settings | Settings are associated with a specific club |
| Club | Club Years | A club can maintain multiple operational years |
| Club Registration Request | Club Onboarding | Registration requests support the club creation process |

The relationships are implemented through the Prisma schema and PostgreSQL migrations.

Refer to `backend/docs/architecture/domain-relationships.md` for the detailed domain documentation.

---

## 5. Database Integrity

Phase 3 introduced PostgreSQL-level integrity constraints for club years.

### 5.1 Active Club Year Constraint

A club may have only one active, non-deleted operational year at any given time.

This prevents multiple operational years from simultaneously being designated as active within the same tenant.

### 5.2 Club Year Date Validation

Club year date ranges must be valid.

The end date must occur after the start date.

These rules are enforced at the database level rather than relying exclusively on application logic.

### 5.3 Soft Deletion

The database architecture incorporates soft-delete conventions established during the database infrastructure work.

The active club year constraint accounts for records that have been soft-deleted.

---

## 6. Prisma Schema

**File:**

`backend/prisma/schema.prisma`

The Prisma schema was updated to include the Phase 3 entities, relationships, enums, and applicable database conventions.

The schema was validated using:

```bash
npx prisma validate
```

The Prisma client was generated using:

```bash
npx prisma generate
```

Both operations completed successfully during Phase 3 verification.

---

## 7. Database Migrations

Six database migrations were created and applied.

### Migration 1 — Churches and Club Types

```text
20261024170509_add_churches_and_club_types
```

Introduces the Churches domain and club type distinctions.

### Migration 2 — Club Registration Requests

```text
20261024172326_add_club_registration_requests
```

Introduces the club registration request database structure.

### Migration 3 — Club Subscriptions

```text
20261024173701_add_club_subscriptions
```

Introduces the club subscription database structure.

### Migration 4 — Club Settings

```text
20261024175214_add_club_settings
```

Introduces tenant-specific club settings.

### Migration 5 — Club Years

```text
20261024180125_add_club_years
```

Introduces the annual operational year database structure.

### Migration 6 — Club Year Integrity Constraints

```text
20261024181536_add_club_year_integrity_constraints
```

Introduces database integrity rules for active club years and valid operational date ranges.

All six migrations were applied and verified successfully.

---

## 8. Tenant Context Foundation

**File:**

`backend/src/types/tenant-context.ts`

Phase 3 introduced TypeScript definitions for representing tenant context.

These definitions establish a foundation for future tenant-aware backend operations.

Potential future consumers include:

- Authentication middleware
- Authorization middleware
- Tenant-aware services
- Club-specific API endpoints
- Tenant-scoped database operations

### Implementation Boundary

Phase 3 establishes the tenant context type definitions.

It does not implement runtime tenant isolation or access enforcement.

Those capabilities must be introduced in subsequent development phases.

---

## 9. Database Integration Verification

**File:**

`backend/src/scripts/verify-core-saas.ts`

A read-only integration verification script was created to validate connectivity and database access for the six core SaaS tables.

The script was executed successfully.

Its purpose is to verify that the foundational database entities are accessible through the backend's Prisma infrastructure.

The verification script does not create, modify, or delete application records.

---

## 10. Verification Results

The following checks were completed successfully:

| Verification | Result |
|---|---|
| TypeScript type checking | Passed |
| Backend production build | Passed |
| Prisma schema validation | Passed |
| Prisma client generation | Passed |
| Prisma migration status | Passed |
| Core SaaS database integration verification | Passed |
| PostgreSQL integrity constraint review | Completed |
| Git repository verification | Completed |
| GitHub push | Confirmed |

Commands used during verification included:

```bash
npm run typecheck
```

```bash
npm run build
```

```bash
npx prisma validate
```

```bash
npx prisma generate
```

```bash
npx prisma migrate status
```

The checks were performed against the existing backend infrastructure.

---

## 11. Architecture Documentation

Eight architecture documentation files were created.

Directory:

`backend/docs/architecture/`

Files:

```text
backend/docs/architecture/
├── multi-tenancy.md
├── clubs-domain.md
├── churches-domain.md
├── club-registration-requests-domain.md
├── club-subscriptions-domain.md
├── club-settings-domain.md
├── club-years-domain.md
└── domain-relationships.md
```

These documents provide the architectural reference for the Phase 3 implementation.

Future development should preserve the architectural decisions recorded in these files unless an approved change is introduced.

---

## 12. Git Version Control

Phase 3 was committed using individual, descriptive Git commits.

A total of 18 commits were created.

### Architecture Documentation

1. Define multi-tenant SaaS architecture.
2. Document club tenant domain.
3. Document churches and club relationships.
4. Document club registration request lifecycle.
5. Document club subscription lifecycle.
6. Document tenant-specific club settings.
7. Document club year lifecycle and constraints.
8. Document core SaaS domain relationships.

### Database Migrations

9. Add churches and club types migration.
10. Add club registration requests migration.
11. Add club subscriptions migration.
12. Add club settings migration.
13. Add club years migration.
14. Enforce club year integrity constraints.

### Implementation Files

15. Define core SaaS domain models and relationships.
16. Define tenant context types.
17. Add core SaaS integration verification script.

### Repository Configuration

18. Exclude local Prisma tooling and temporary files.

All commits were pushed to the GitHub repository.

Repository:

https://github.com/edwyn16/club-app

---

## 13. Repository Cleanup

The root `.gitignore` was updated to exclude local Prisma AI-assistant tooling and temporary migration preview files.

Rules added:

```gitignore
# Local AI assistant tooling
backend/.agents/skills/
backend/.claude/skills/
backend/.windsurf/skills/
backend/skills-lock.json

# Temporary Prisma migration previews
backend/initial_migration_preview.sql
```

These exclusions prevent local development artifacts from being accidentally committed.

The files remain available locally.

---

## 14. Scope Boundaries

Phase 3 establishes the core SaaS architecture and database foundation.

The following capabilities were not implemented as part of Phase 3:

- User authentication
- Password hashing
- JWT access and refresh tokens
- Runtime tenant resolution
- Runtime tenant isolation enforcement
- Role-based authorization
- Permission resolution
- Club-scoped authorization middleware
- Subscription billing integration
- Automated payment processing
- Full club registration workflows
- Child enrollment workflows
- Frontend dashboards and user interfaces

These capabilities belong to subsequent development phases.

---

## 15. Next Development Phase

### Phase 4 — Identity & Authentication Engine

Phase 4 introduces the backend authentication system.

The approved development roadmap contains 15 steps:

1. Model `users`.
2. Define account lifecycle/statuses.
3. Implement password hashing with bcrypt.
4. Implement registration infrastructure.
5. Implement login.
6. Implement JWT access tokens.
7. Implement refresh-token architecture.
8. Implement token rotation/revocation.
9. Create authentication middleware.
10. Implement logout.
11. Implement current-user endpoint.
12. Add authentication validation with Zod.
13. Add login/security auditing.
14. Add rate-limiting strategy for authentication.
15. Test authentication flows.

### Authentication and Authorization Separation

Authentication determines who the user is.

Authorization determines what the authenticated user is permitted to access or perform.

Phase 4 implements authentication.

The Role & Permission Engine will be implemented separately.

---

## 16. Phase Completion Summary

Phase 3 successfully established the core multi-tenant SaaS foundation for Club LMS.

### Completed Deliverables

- Multi-tenant architecture documentation
- Church and club domain architecture
- Club registration request database structure
- Club subscription database structure
- Club settings database structure
- Club year database structure
- Prisma schema updates
- Six PostgreSQL migrations
- Club year database integrity constraints
- Tenant context TypeScript definitions
- Read-only database integration verification
- Backend validation and build verification
- Git repository cleanup
- Individual Git commits
- GitHub synchronization

### Final Status

**Phase 3 — Core SaaS & Multi-Tenant Architecture: COMPLETED**

The backend is prepared for the next stage of development: Phase 4 — Identity & Authentication Engine.

---

## 17. Development Continuity

Future development must follow the established Club LMS workflow:

1. Work within the approved development phase.
2. Implement one step at a time.
3. Preserve the existing project architecture.
4. Avoid unnecessary refactoring.
5. Validate changes before proceeding.
6. Wait for confirmation before advancing.
7. Maintain descriptive Git commits.
8. Push verified changes to the repository.

The existing Phase 3 database models and architecture documentation serve as the foundation for subsequent backend development.

**End of Phase 3 Documentation**