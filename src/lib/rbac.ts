/**
 * ENKONIX EMS — Two-role RBAC (admin | employee).
 *
 * Server-side authorization is enforced independently in firestore.rules.
 * These helpers only control UI visibility and client-side route guards.
 */

export const ADMIN_ROLE = 'admin' as const;
export const EMPLOYEE_ROLE = 'employee' as const;
export type CanonicalRole = typeof ADMIN_ROLE | typeof EMPLOYEE_ROLE;

/** Explicit, auditable mapping from legacy role values to the two final roles. */
export const LEGACY_ROLE_MAP: Readonly<Record<string, CanonicalRole>> = {
  admin: 'admin',
  super_admin: 'admin',
  hr: 'admin',
  manager: 'employee',
  project_manager: 'employee',
  team_lead: 'employee',
  developer: 'employee',
  designer: 'employee',
  qa: 'employee',
  marketing: 'employee',
  sales: 'employee',
  member: 'employee',
  employee: 'employee',
};

export type Permission =
  | 'dashboard:view'
  | 'orgchart:view'
  | 'orgchart:edit'
  | 'worklocation:manage'
  | 'shift:manage'
  | 'salary:manage'
  | 'payslip:generate'
  | 'payslip:view_own'
  | 'attendance:view'
  | 'attendance:punch'
  | 'attendance:manage'
  | 'employees:manage'
  | 'users:manage'
  | 'leave:approve'
  | 'leave:request'
  | 'chat:access'
  | 'office_ip:manage'
  | 'device:check'
  | 'chatbot:use'
  | 'faq:manage'
  | 'complaints:manage'
  | 'complaints:submit'
  | 'voting:participate'
  | 'voting:manage'
  | 'ai:view'
  | 'settings:manage'
  | 'admin:setup'
  | 'task:create'
  | 'task:update_own'
  | 'task:manage'
  | 'project:manage'
  | 'onboarding:manage'
  | 'onboarding:view_own'
  | 'offboarding:manage'
  | 'offboarding:view_own'
  | 'performance:manage'
  | 'performance:view_own'
  | 'training:manage'
  | 'training:participate'
  | 'recruitment:manage'
  | 'audit:view';

const EMPLOYEE_PERMISSIONS: readonly Permission[] = [
  'dashboard:view',
  'orgchart:view',
  'payslip:view_own',
  'attendance:view',
  'attendance:punch',
  'leave:request',
  'chat:access',
  'device:check',
  'chatbot:use',
  'complaints:submit',
  'voting:participate',
  'task:update_own',
  'onboarding:view_own',
  'offboarding:view_own',
  'performance:view_own',
  'training:participate',
];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  ...EMPLOYEE_PERMISSIONS,
  'orgchart:edit',
  'worklocation:manage',
  'shift:manage',
  'salary:manage',
  'payslip:generate',
  'attendance:manage',
  'employees:manage',
  'users:manage',
  'leave:approve',
  'office_ip:manage',
  'faq:manage',
  'complaints:manage',
  'voting:manage',
  'ai:view',
  'settings:manage',
  'admin:setup',
  'task:create',
  'task:manage',
  'project:manage',
  'onboarding:manage',
  'offboarding:manage',
  'performance:manage',
  'training:manage',
  'recruitment:manage',
  'audit:view',
];

const ROLE_PERMISSIONS: Record<CanonicalRole, readonly Permission[]> = {
  admin: ADMIN_PERMISSIONS,
  employee: EMPLOYEE_PERMISSIONS,
};

export const ROUTE_REQUIRED_PERMISSION: Record<string, Permission> = {
  '/': 'dashboard:view',
  '/org-chart': 'orgchart:view',
  '/WorkLocationAssignment': 'worklocation:manage',
  '/ShiftAssign': 'shift:manage',
  '/SalaryForm': 'salary:manage',
  '/GeneratePayslip': 'payslip:generate',
  '/UserPayslip': 'payslip:view_own',
  '/attendance': 'attendance:view',
  '/ManageEmployes': 'employees:manage',
  '/ManageEmployees': 'employees:manage',
  '/users': 'users:manage',
  '/LeaveApprovalPage': 'leave:approve',
  '/leave-request': 'leave:request',
  '/ChatMeetingPage': 'chat:access',
  '/OfficeIPConfig': 'office_ip:manage',
  '/CheckDevice': 'device:check',
  '/Chatbot': 'chatbot:use',
  '/Faqadmin': 'faq:manage',
  '/complaint-management': 'complaints:manage',
  '/bug-report': 'complaints:submit',
  '/voting': 'voting:participate',
  '/ai-dashboard': 'ai:view',
  '/settings': 'settings:manage',
  '/admin-setup': 'admin:setup',
  '/onboarding': 'onboarding:manage',
  '/my-onboarding': 'onboarding:view_own',
  '/offboarding': 'offboarding:manage',
  '/performance': 'performance:manage',
  '/my-performance': 'performance:view_own',
  '/training': 'training:manage',
  '/my-training': 'training:participate',
  '/recruitment': 'recruitment:manage',
  '/audit-logs': 'audit:view',
  '/calendar': 'dashboard:view',
  '/projects': 'dashboard:view',
  '/tasks': 'dashboard:view',
};

/** Map any legacy role string to one of the two canonical roles. Unknown => employee. */
export function normalizeRole(
  role?: string | null,
  _email?: string | null
): CanonicalRole {
  const r = (role || '').trim().toLowerCase();
  return LEGACY_ROLE_MAP[r] ?? EMPLOYEE_ROLE;
}

export function isAdminRole(
  role?: string | null,
  email?: string | null
): boolean {
  return normalizeRole(role, email) === ADMIN_ROLE;
}

export function getPermissionsForRole(
  role?: string | null,
  email?: string | null
): Permission[] {
  return [...ROLE_PERMISSIONS[normalizeRole(role, email)]];
}

export function hasPermission(
  role: string | undefined | null,
  email: string | undefined | null,
  permission: Permission
): boolean {
  return ROLE_PERMISSIONS[normalizeRole(role, email)].includes(permission);
}

export function canAccessRoute(
  role: string | undefined | null,
  email: string | undefined | null,
  path: string
): boolean {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const required = ROUTE_REQUIRED_PERMISSION[normalizedPath];
  if (!required) return true;
  return hasPermission(role, email, required);
}
