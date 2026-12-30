export enum AdminSessionStatus {
  ACTIVE = 'active',
  REVOKED = 'revoked',
  EXPIRED = 'expired'
}

export const adminSessionStatusLabel: Record<AdminSessionStatus, string> = {
  [AdminSessionStatus.ACTIVE]: '活动',
  [AdminSessionStatus.REVOKED]: '已撤销',
  [AdminSessionStatus.EXPIRED]: '已过期'
}

export const adminSessionStatusTagType: Record<AdminSessionStatus, 'success' | 'info' | 'warning'> =
  {
    [AdminSessionStatus.ACTIVE]: 'success',
    [AdminSessionStatus.REVOKED]: 'info',
    [AdminSessionStatus.EXPIRED]: 'warning'
  }
