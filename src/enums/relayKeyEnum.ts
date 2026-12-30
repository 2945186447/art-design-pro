export enum RelayEmployeeStatus {
  ACTIVE = 'active',
  DISABLED = 'disabled'
}

export const relayEmployeeStatusLabel: Record<RelayEmployeeStatus, string> = {
  [RelayEmployeeStatus.ACTIVE]: '启用',
  [RelayEmployeeStatus.DISABLED]: '停用'
}

export const relayEmployeeStatusTagType: Record<RelayEmployeeStatus, 'success' | 'info'> = {
  [RelayEmployeeStatus.ACTIVE]: 'success',
  [RelayEmployeeStatus.DISABLED]: 'info'
}

export enum RelayKeyBindingStatus {
  BOUND = 'bound',
  UNBOUND = 'unbound'
}

export const relayKeyBindingLabel: Record<RelayKeyBindingStatus, string> = {
  [RelayKeyBindingStatus.BOUND]: '已绑定',
  [RelayKeyBindingStatus.UNBOUND]: '未绑定'
}

export const relayKeyBindingTagType: Record<RelayKeyBindingStatus, 'success' | 'info'> = {
  [RelayKeyBindingStatus.BOUND]: 'success',
  [RelayKeyBindingStatus.UNBOUND]: 'info'
}
