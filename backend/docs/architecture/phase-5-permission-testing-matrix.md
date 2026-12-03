# Club LMS — Phase 5 Permission Testing Matrix

## 1. Purpose

This document records the authorization capabilities implemented
during Phase 5 — Role & Permission Engine and the subsequent
Phase 5 Permission Matrix Alignment.

It establishes the authorization requirements derived from the
approved IAS Addendum — Permission Matrix.

It also identifies integration requirements for future domain
modules, particularly Phase 6 — Membership & Family Engine.

## 2. Authorization Principles

- Platform Administrators are subject to the approved Permission Matrix.
- Platform Administrator status does not grant unrestricted access.
- Platform Administrator activities must be auditable.
- Unauthorized access is denied by default.
- Permissions marked UNASSIGNED must not grant access.
- Limited permissions must not be interpreted as Full permissions.
- Full permissions remain subject to applicable resource restrictions.
- Club roles and permissions are tenant-scoped.
- Church association does not grant cross-club access.
- Club-owned resources must belong to the authorized club context.
- Resource authorization requires both permission verification
  and resource-specific authorization.
- Resource ownership and assignment information must come
  from trusted server-side records.
- Platform Administrator permission failures must not fall back
  to additional club-role permissions.
- Family relationships and child ownership restrictions must
  not be bypassed through Platform Administrator status.

## 3. Permission Matrix Alignment

The approved Permission Matrix contains 42 permission definitions.

The Platform Administrator role has been aligned with the
approved amendments.

### 3.1 Platform Administrator Permission Distribution

| Access Classification | Count |
|---|---:|
| Full | 18 |
| Limited | 4 |
| Denied | 20 |
| Total | 42 |

The alignment consists of 23 amended permission assignments:

- 19 previously assigned permissions revoked.
- 4 Full permissions reduced to Limited.
- 1 previously denied permission remains denied.

All other approved club-role permission assignments remain
unchanged.

### 3.2 Limited Platform Administrator Permissions

- CLUB_MANAGE_PROFILE
- SAFETY_MANAGE_GDPR_REQUESTS
- AUDIT_VIEW_LOGS
- AUDIT_VIEW_LOGIN_LOGS

Limited permissions require explicit acceptance by the
authorization endpoint and applicable domain-specific
resource restrictions.

### 3.3 Denied Platform Administrator Permissions

- CLUB_MANAGE_STAFF_ROLES
- CLUB_MANAGE_PERMISSIONS
- MEMBERS_MANAGE_RECORDS
- MEMBERS_MANAGE_FAMILIES
- MEDICAL_VIEW_FULL_RECORDS
- MEDICAL_VIEW_ALERTS
- MEDICAL_VIEW_ACTIVITY_RESTRICTIONS
- MEDICAL_VIEW_EMERGENCY_CONTACTS
- MEDICAL_EDIT_RECORDS_ALERTS
- CURRICULUM_SUBMIT_REQUIREMENTS
- CURRICULUM_APPROVE_REQUIREMENTS
- CURRICULUM_OVERRIDE_APPROVALS
- FINANCE_MANAGE
- FINANCE_RECORD_PAYMENTS
- FINANCE_EXPORT_REPORTS
- MEDIA_MANAGE_CONSENT
- SAFETY_MANAGE_INCIDENTS
- SAFETY_MANAGE_BACKGROUND_CHECKS
- COMMUNICATION_CHAT_MESSAGES
- REPORTS_EXPORT_MEMBERSHIP

Denied permissions must not authorize requests through
Platform Administrator status.

### 3.4 Financial Data Separation

Platform subscription administration and club financial
administration are separate authorization responsibilities.

The Platform Administrator may perform approved platform
subscription operations.

Platform subscription permissions must not grant access
to internal club financial records, club payment management,
or club financial reports.

### 3.5 Medical Data Separation

Platform Administrator status must not grant access to
club medical records, medical alerts, activity restrictions,
emergency contacts, or medical record management.

The corresponding permissions remain denied according to
the approved Permission Matrix.

## 4. Permission Testing Matrix

### 4.1 General Authorization

| Requirement | Expected Behavior |
|---|---|
| Unauthenticated access | Denied with 401 |
| Missing required club context | Denied with 403 |
| Missing club role | Denied |
| Missing permission | Denied |
| Invalid permission scope | Denied |
| Authorized club permission | Allowed |
| Cross-club role access | Denied |
| Empty accepted scope configuration | Denied |
| UNASSIGNED scope | Denied |
| No scope | Denied |

### 4.2 Platform Administrator Authorization

| Requirement | Expected Behavior |
|---|---|
| Approved Full permission with accepted Full scope | Allowed |
| Approved Limited permission with accepted Limited scope | Allowed at permission layer |
| Limited permission requiring Full scope | Denied |
| Full permission when only Limited scope is accepted | Denied |
| Revoked permission | Denied |
| Missing permission assignment | Denied |
| Medical record access | Denied |
| Internal club financial management | Denied |
| Limited audit permission requiring Full scope | Denied |
| Platform permission failure with additional club role | Denied |
| Unconditional Platform Administrator override | Not permitted |

### 4.3 Resource Authorization

| Requirement | Expected Behavior |
|---|---|
| Required permission and resource restrictions satisfied | Allowed |
| Missing required permission | Denied |
| Unauthorized resource retrieval | Not performed after permission denial |
| Missing resource | Denied |
| Missing required club context | Denied |
| Resource belongs to another club context | Denied |
| Failed resource-scope check | Denied |
| Platform Administrator with valid permission and resource restrictions | Allowed |
| Platform Administrator with failed resource restrictions | Denied |
| Platform Administrator targeting another explicitly authorized club | Allowed when all conditions pass |
| Platform Administrator with mismatched resource club | Denied |

### 4.4 Assignment Authorization

| Requirement | Expected Behavior |
|---|---|
| Own Class access | Assigned class only |
| Own Unit access | Assigned unit only |
| Assigned Only access | Explicit assignment required |
| Full access | Authorized club resources |
| Full access outside authorized club | Denied |
| Missing assignment | Denied |
| Unsupported assignment scope | Denied |
| UNASSIGNED assignment scope | Denied |
| Platform Administrator bypassing class restrictions | Denied |
| Platform Administrator bypassing unit restrictions | Denied |
| Platform Administrator bypassing direct assignment | Denied |
| Platform Administrator bypassing club isolation | Denied |

### 4.5 Parent-Child Authorization

| Requirement | Expected Behavior |
|---|---|
| Parent accessing linked child | Allowed |
| Parent accessing another linked child | Allowed |
| Parent accessing unrelated child | Denied |
| Parent without authorized children | Denied |
| Parent accessing linked child outside authorized club | Denied |
| Platform Administrator without authorized family relationship | Denied |
| Platform Administrator bypassing family isolation | Denied |
| Platform Administrator bypassing club isolation | Denied |

### 4.6 Child Ownership Authorization

| Requirement | Expected Behavior |
|---|---|
| Child accessing own data | Allowed |
| Child accessing another child's data | Denied |
| Child without linked user account | Self-access denied |
| Child accessing records outside authorized club | Denied |
| Platform Administrator bypassing child ownership | Denied |
| Platform Administrator accessing unlinked child through self-service | Denied |
| Platform Administrator bypassing club isolation | Denied |

Positive assignment, family, and ownership tests verify
isolated authorization decision logic.

They do not grant permissions outside the approved
Permission Matrix.

## 5. Implemented Components

### Authorization Middleware

- authorization.middleware.ts
- resource-authorization.middleware.ts
- platform-admin.middleware.ts

### Authorization Services

- resource-authorization.service.ts
- assignment-authorization.service.ts
- parent-child-authorization.service.ts
- child-authorization.service.ts

### Permission Configuration

- ias-role-permission-mapping.json
- seed.ts

The existing seed process synchronizes approved assignments
and reconciles obsolete role-permission assignments.

### Authorization Test Files

- authorization-platform-admin.test.ts
- resource-authorization.middleware.test.ts
- resource-authorization.test.ts
- assignment-authorization.test.ts
- parent-child-authorization.test.ts
- child-authorization.test.ts

## 6. Phase 6 Integration Dependencies

The following integrations require domain models and
relationships introduced in Phase 6 or subsequent phases.

### Parent-Child Authorization

Connect parent-child authorization to the actual
parent_child_relationships records.

Relationship verification must use the authenticated
parent's identity and trusted database queries.

Authorized child IDs must not be accepted as authoritative
values from client requests.

### Child Self-Access

Connect child authorization to persistent child identities
and their associated user accounts.

A child must not gain access to another child's records.

Child ownership must be resolved from trusted server-side
records.

### Staff Assignment Authorization

Connect assignment authorization to actual class, unit,
and staff assignment records when those models exist.

Access must respect the permission's specific scope.

Assignment authorization must receive a verified access
scope from the preceding authorization layer.

Unsupported scopes must remain denied by default.

### Resource Ownership

Protected resource endpoints must resolve resource ownership
from trusted server-side records before granting access.

The resource's club must match the authorized club context.

Platform Administrators may target different clubs only
when the required platform permission and applicable
resource restrictions are satisfied.

### Limited Permission Enforcement

Limited permissions require domain-specific restrictions
that define the permitted operations, resources, and fields.

Accepting a Limited scope at the authorization middleware
does not independently establish field-level authorization.

Future domain modules must implement these restrictions
before exposing protected resources.

### Medical Data Protection

Medical information must remain subject to the approved
medical permission assignments.

Platform Administrator status must not override denied
medical permissions.

### Financial Data Protection

Platform subscription administration must remain separated
from internal club financial administration.

Platform subscription permissions must not authorize access
to internal club financial data.

### Administrative Auditing

Platform Administrator activities must be auditable.

Administrative access to protected resources must follow
the approved Permission Matrix and applicable data
protection requirements.

Audit logging is a separate integration requirement and
is not established by authorization unit tests.

### Platform Administration Endpoints

Platform-only endpoints must enforce their applicable
platform permissions.

A Platform Administrator role check must not replace
permission authorization for protected domain operations.

### Authorization Context Integrity

Authenticated user identities, role assignments,
permission scopes, club context, resource ownership,
and family relationships must be established through
trusted server-side processes.

No authorization decision may rely solely on
client-provided authorization information.

## 7. Verification Results

### Original Phase 5 Baseline

- TypeScript validation: Passed
- Automated tests: 49 passed, 0 failed
- Production build: Passed

### Phase 5 Permission Matrix Alignment

The Permission Matrix Alignment has been implemented
and verified against the approved IAS Addendum —
Permission Matrix.

### 7.1 Database Permission Verification

| Verification | Result |
|---|---:|
| Approved roles | 15 |
| Permission definitions | 42 |
| Platform Administrator Full permissions | 18 |
| Platform Administrator Limited permissions | 4 |
| Platform Administrator denied permissions | 20 |
| Amended Platform Administrator assignments | 23 |
| Obsolete active permission assignments | 0 |

All approved club-role assignments have been verified
against the permission mapping.

Obsolete assignments have been reconciled and do not
grant authorization.

### 7.2 Authorization Test Results

| Test Component | Passed | Failed |
|---|---:|---:|
| Platform Administrator authorization | 13 | 0 |
| Resource authorization middleware | 17 | 0 |
| Resource authorization service | 10 | 0 |
| Assignment authorization | 21 | 0 |
| Parent-child authorization | 10 | 0 |
| Child authorization | 10 | 0 |
| Other existing backend tests | 12 | 0 |
| Total | 93 | 0 |

- Total automated tests: 93
- Passed: 93
- Failed: 0
- Skipped: 0
- Cancelled: 0
- Additional tests compared with original baseline: 44

### 7.3 Platform Administrator Bypass Verification

The following unconditional authorization bypasses
have been removed:

- General authorization middleware.
- Resource authorization middleware.
- Resource authorization service.
- Assignment authorization service.
- Parent-child authorization service.
- Child authorization service.

Platform Administrator status no longer overrides
permission verification, accepted access scopes,
tenant isolation, assignment restrictions,
family relationships, or child ownership restrictions
within these components.

### 7.4 Technical Verification

| Verification | Status |
|---|---|
| Permission Matrix alignment | Passed |
| Database permission synchronization | Passed |
| Final database permission verification | Passed |
| Existing club-role permission verification | Passed |
| General authorization verification | Passed |
| Resource authorization verification | Passed |
| Assignment authorization verification | Passed |
| Parent-child authorization verification | Passed |
| Child ownership authorization verification | Passed |
| Complete automated backend test suite | Passed |
| TypeScript validation | Passed |
| Production build | Passed |
| Prisma schema validation | Passed |
| Database migration status | Verified |
| Final source-code security review | Completed |

### 7.5 Repository Synchronization

The Permission Matrix Alignment is prepared for
version control and repository synchronization.

The corresponding Git commit records the approved
implementation, test, and documentation amendments.

Repository synchronization must be confirmed before
the alignment is formally closed.

### 7.6 Verification Boundary

The verification results establish the implemented
authorization foundation, database permission consistency,
and isolated authorization decision logic.

These results do not independently establish GDPR/AVG
compliance or end-to-end authorization for domain
resources that have not yet been implemented.

Database-backed relationship verification, trusted
resource resolution, Limited permission restrictions,
administrative auditing, and protected endpoint
integration remain mandatory requirements for
subsequent development phases.

### Final Verification Status

- Permission Matrix alignment: Implemented
- Database permission synchronization: Completed
- General authorization amendments: Completed
- Resource authorization amendments: Completed
- Assignment authorization amendments: Completed
- Parent-child authorization amendments: Completed
- Child ownership authorization amendments: Completed
- Updated authorization tests: Pending final verification
- Complete automated test suite: Pending final verification
- TypeScript validation: Pending final verification
- Production build: Pending final verification
- Repository commit and push: Pending

Final verification results must be recorded during
Step 8 — Final Verification, Commit and Push.

## 8. Completion Boundary

Phase 5 establishes the reusable Role & Permission Engine
and its resource authorization decision rules.

The Permission Matrix Alignment removes the six identified
unconditional Platform Administrator authorization
bypasses within the affected middleware and services.

Platform Administrator access is restricted by approved
permissions, accepted access scopes, and applicable
resource authorization requirements.

Database-backed relationship checks, field-level
restrictions, audit logging, and protected resource
endpoint integrations remain mandatory requirements
when the corresponding domain modules are implemented.

Authorization unit tests do not independently establish
end-to-end authorization or GDPR/AVG compliance.

No domain endpoint may rely solely on client-provided
ownership, assignment, or authorization information.

Phase 6 — Membership & Family Engine must not commence
until the Permission Matrix Alignment has been fully
verified and approved.