export enum DepartmentStatus {
  ACTIVE = 'active',
  DISABLED = 'disabled'
}

export const departmentStatusLabel: Record<DepartmentStatus, string> = {
  [DepartmentStatus.ACTIVE]: '启用',
  [DepartmentStatus.DISABLED]: '停用'
}

export const departmentStatusTagType: Record<DepartmentStatus, 'success' | 'info'> = {
  [DepartmentStatus.ACTIVE]: 'success',
  [DepartmentStatus.DISABLED]: 'info'
}
