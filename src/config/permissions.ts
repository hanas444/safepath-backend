import { Role } from '@prisma/client';

export enum Permission {
  MANAGE_PLATFORM = 'MANAGE_PLATFORM',
  MANAGE_SCHOOLS = 'MANAGE_SCHOOLS',
  MANAGE_USERS = 'MANAGE_USERS',
  IMPORT_SCHOOL_DATA = 'IMPORT_SCHOOL_DATA',
  VIEW_ALL_REPORTS = 'VIEW_ALL_REPORTS',
  VIEW_ASSIGNED_REPORTS = 'VIEW_ASSIGNED_REPORTS',
  VIEW_OWN_REPORTS = 'VIEW_OWN_REPORTS',
  CREATE_REPORT = 'CREATE_REPORT',
  ASSIGN_REPORTS = 'ASSIGN_REPORTS',
  UPDATE_REPORT_STATUS = 'UPDATE_REPORT_STATUS',
  MANAGE_APPOINTMENTS = 'MANAGE_APPOINTMENTS',
  REQUEST_APPOINTMENT = 'REQUEST_APPOINTMENT',
  VIEW_NOTIFICATIONS = 'VIEW_NOTIFICATIONS',
}

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  [Role.SUPER_ADMIN]: Object.values(Permission),
  [Role.SCHOOL_ADMIN]: [
    Permission.MANAGE_SCHOOLS,
    Permission.MANAGE_USERS,
    Permission.IMPORT_SCHOOL_DATA,
    Permission.VIEW_ALL_REPORTS,
    Permission.ASSIGN_REPORTS,
    Permission.UPDATE_REPORT_STATUS,
    Permission.MANAGE_APPOINTMENTS,
    Permission.VIEW_NOTIFICATIONS,
  ],
  [Role.STUDENT]: [
    Permission.CREATE_REPORT,
    Permission.REQUEST_APPOINTMENT,
    Permission.VIEW_OWN_REPORTS,
    Permission.VIEW_NOTIFICATIONS,
  ],
  [Role.PARENT]: [
    Permission.VIEW_OWN_REPORTS,
    Permission.VIEW_NOTIFICATIONS,
  ],
  [Role.MENTOR]: [
    Permission.VIEW_ASSIGNED_REPORTS,
    Permission.MANAGE_APPOINTMENTS,
    Permission.VIEW_NOTIFICATIONS,
  ],
  [Role.PSYCHOLOGIST]: [
    Permission.VIEW_ASSIGNED_REPORTS,
    Permission.UPDATE_REPORT_STATUS,
    Permission.MANAGE_APPOINTMENTS,
    Permission.VIEW_NOTIFICATIONS,
  ],
};

export const hasPermission = (role: Role, permission: Permission): boolean => {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
};