import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeRole,
  getPermissionsForRole,
  hasPermission,
  canAccessRoute,
  isAdminRole,
  LEGACY_ROLE_MAP,
} from '../../src/lib/rbac.ts';

describe('Two-role normalization (admin | employee)', () => {
  it('never elevates by email address', () => {
    assert.equal(normalizeRole('employee', 'hr@enkonix.in'), 'employee');
    assert.equal(normalizeRole(null, 'HR@ENKONIX.IN'), 'employee');
    assert.equal(isAdminRole('employee', 'hr@enkonix.in'), false);
  });

  it('maps explicit admin aliases only', () => {
    assert.equal(normalizeRole('admin', 'a@b.com'), 'admin');
    assert.equal(normalizeRole('super_admin', 'a@b.com'), 'admin');
    assert.equal(normalizeRole('hr', 'a@b.com'), 'admin');
    assert.equal(normalizeRole('ADMIN', 'a@b.com'), 'admin');
  });

  it('maps every legacy non-admin role to employee', () => {
    for (const legacy of ['manager', 'project_manager', 'team_lead', 'developer', 'designer', 'qa', 'marketing', 'sales', 'member', 'employee']) {
      assert.equal(normalizeRole(legacy, 'a@b.com'), 'employee', legacy);
    }
    assert.equal(normalizeRole('unknown', 'a@b.com'), 'employee');
    assert.equal(normalizeRole('', 'a@b.com'), 'employee');
    assert.equal(normalizeRole(null, null), 'employee');
  });

  it('exposes an explicit auditable legacy mapping with only two target roles', () => {
    assert.ok(Object.keys(LEGACY_ROLE_MAP).length >= 10);
    assert.deepEqual(
      [...new Set(Object.values(LEGACY_ROLE_MAP))].sort(),
      ['admin', 'employee']
    );
  });
});

describe('Route scopes', () => {
  it('grants Admin every mapped route', () => {
    for (const route of [
      '/', '/SalaryForm', '/GeneratePayslip', '/ManageEmployes', '/users',
      '/OfficeIPConfig', '/settings', '/admin-setup', '/UserPayslip',
      '/LeaveApprovalPage', '/complaint-management', '/onboarding',
      '/offboarding', '/performance', '/training', '/recruitment', '/audit-logs',
    ]) {
      assert.equal(canAccessRoute('admin', 'admin@enkonix.in', route), true, route);
      assert.equal(canAccessRoute('super_admin', 'sa@enkonix.in', route), true, route);
      assert.equal(canAccessRoute('hr', 'hr2@enkonix.in', route), true, route);
    }
  });

  it('maps legacy Manager to employee and blocks all admin routes', () => {
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/LeaveApprovalPage'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/SalaryForm'), false);
    assert.equal(canAccessRoute('manager', 'mgr@enkonix.in', '/'), true);
  });

  it('scopes Employee to self-service routes only', () => {
    for (const allowed of [
      '/', '/attendance', '/UserPayslip', '/ChatMeetingPage', '/CheckDevice',
      '/Chatbot', '/voting', '/org-chart', '/leave-request', '/bug-report',
      '/projects', '/tasks', '/my-onboarding', '/my-performance', '/my-training',
    ]) {
      assert.equal(canAccessRoute('employee', 'emp@enkonix.in', allowed), true, allowed);
    }
    for (const denied of [
      '/SalaryForm', '/GeneratePayslip', '/ManageEmployes', '/users',
      '/OfficeIPConfig', '/WorkLocationAssignment', '/ShiftAssign',
      '/LeaveApprovalPage', '/Faqadmin', '/complaint-management',
      '/settings', '/admin-setup', '/onboarding', '/offboarding',
      '/performance', '/training', '/recruitment', '/audit-logs', '/ai-dashboard',
    ]) {
      assert.equal(canAccessRoute('employee', 'emp@enkonix.in', denied), false, denied);
    }
  });
});

describe('Permissions', () => {
  it('returns distinct permission sets for the two roles', () => {
    const empPerms = getPermissionsForRole('employee', 'emp@enkonix.in');
    assert.equal(empPerms.includes('payslip:view_own'), true);
    assert.equal(empPerms.includes('task:update_own'), true);
    assert.equal(empPerms.includes('orgchart:edit'), false);
    assert.equal(empPerms.includes('salary:manage'), false);
    assert.equal(hasPermission('manager', 'mgr@enkonix.in', 'leave:approve'), false);
    assert.equal(hasPermission('employee', 'emp@enkonix.in', 'leave:approve'), false);
    assert.equal(hasPermission('admin', 'admin@enkonix.in', 'leave:approve'), true);
    assert.equal(hasPermission('admin', 'admin@enkonix.in', 'audit:view'), true);
  });
});
