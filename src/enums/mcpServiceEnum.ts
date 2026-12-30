export const mcpConnectionTypeLabel: Record<Api.McpService.ConnectionType, string> = {
  http: 'HTTP 网关',
  stdio: '本机 stdio'
}
export const mcpServiceStatusLabel: Record<Api.McpService.Status, string> = {
  active: '启用',
  disabled: '停用'
}
export const mcpServiceStatusTagType: Record<Api.McpService.Status, 'success' | 'info'> = {
  active: 'success',
  disabled: 'info'
}
export const agentStatusLabel: Record<Api.AgentProfile.Status, string> = {
  active: '启用',
  disabled: '停用'
}
export const agentStatusTagType: Record<Api.AgentProfile.Status, 'success' | 'info'> = {
  active: 'success',
  disabled: 'info'
}
export const agentColorOptions: Array<{ label: string; value: Api.AgentProfile.Color }> = [
  { label: '红色', value: 'red' },
  { label: '蓝色', value: 'blue' },
  { label: '绿色', value: 'green' },
  { label: '黄色', value: 'yellow' },
  { label: '紫色', value: 'purple' },
  { label: '橙色', value: 'orange' },
  { label: '粉色', value: 'pink' },
  { label: '青色', value: 'cyan' }
]
export const agentColorHex: Record<Api.AgentProfile.Color, string> = {
  red: '#f04444',
  blue: '#3f7cff',
  green: '#4bc782',
  yellow: '#f5b13b',
  purple: '#7d5af0',
  orange: '#f47b2a',
  pink: '#e83f91',
  cyan: '#4cb7b0'
}
