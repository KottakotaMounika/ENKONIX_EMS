# ENKONIX EMS — Role Migration Report

**Date:** December 24, 2026  
**Source of Truth:** `src/lib/rbac.ts`, `scripts/migrate-roles.mjs`, `docs/implementation/role-migration-run.json`

## Target Role Taxonomy
- `admin` — Full organization management.
- `employee` — Self-service and assigned work.
- Legacy `manager` role has been **removed** and mapped to `employee`.

## Explicit Mapping (`LEGACY_ROLE_MAP`)
| Legacy Role | Target Canonical Role |
|---|---|
| `admin`, `super_admin`, `hr` | `admin` |
| `manager`, `project_manager`, `team_lead` | `employee` |
| `developer`, `designer`, `qa`, `marketing`, `sales`, `member`, `employee` | `employee` |
| Unknown / empty | `employee` (fail-closed) |

## Emulator Migration Execution Result (`role-migration-run.json`)
- Mode: `apply`
- Users Processed: `3`
- Admins: `1`
- Minimal `chatDirectory` documents created: `3`
- Post-migration roles present: `["admin", "employee"]`
- Validation: **PASS**
