export const menuKinds = {
  directory: { label: '目录', type: 'info' },
  page: { label: '菜单', type: 'primary' },
  link: { label: '外链', type: 'warning' },
  iframe: { label: '内嵌', type: 'success' },
  button: { label: '按钮', type: 'danger' }
} as const
export type MenuKind = keyof typeof menuKinds

export const menuStatuses = {
  active: { label: '启用', type: 'success' },
  disabled: { label: '停用', type: 'info' }
} as const
export type MenuStatus = keyof typeof menuStatuses
