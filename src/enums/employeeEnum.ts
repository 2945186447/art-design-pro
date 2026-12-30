export enum EmployeeStatus {
  ACTIVE = 'active',
  DISABLED = 'disabled'
}

export const employeeStatusLabel: Record<EmployeeStatus, string> = {
  [EmployeeStatus.ACTIVE]: '启用',
  [EmployeeStatus.DISABLED]: '停用'
}

export const employeeStatusTagType: Record<EmployeeStatus, 'success' | 'info'> = {
  [EmployeeStatus.ACTIVE]: 'success',
  [EmployeeStatus.DISABLED]: 'info'
}

export enum EmployeeSessionStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked'
}

export const employeeSessionStatusLabel: Record<EmployeeSessionStatus, string> = {
  [EmployeeSessionStatus.ACTIVE]: '活动',
  [EmployeeSessionStatus.REVOKED]: '已撤销'
}

export const employeeSessionStatusTagType: Record<EmployeeSessionStatus, 'success' | 'info'> = {
  [EmployeeSessionStatus.ACTIVE]: 'success',
  [EmployeeSessionStatus.REVOKED]: 'info'
}
