export enum PositionStatus {
  ACTIVE = 'active',
  DISABLED = 'disabled'
}

export const positionStatusLabel: Record<PositionStatus, string> = {
  [PositionStatus.ACTIVE]: '启用',
  [PositionStatus.DISABLED]: '停用'
}

export const positionStatusTagType: Record<PositionStatus, 'success' | 'info'> = {
  [PositionStatus.ACTIVE]: 'success',
  [PositionStatus.DISABLED]: 'info'
}
