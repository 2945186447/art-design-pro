import request from '@/utils/http'

const resourceUrl = (id: string, resource: 'mcp-services' | 'agent-profiles') =>
  `/api/admin/${resource}/${encodeURIComponent(id)}`

const artifactsUrl = '/api/admin/mcp-artifacts'
export function fetchMcpArtifacts(params: { page: number; pageSize: number }) {
  return request.get<{
    items: Api.McpService.Artifact[]
    pagination: { page: number; pageSize: number; total: number }
  }>({ url: artifactsUrl, params })
}

export function fetchMcpArtifact(id: string) {
  return request.get<{ artifact: Api.McpService.Artifact }>({
    url: artifactsUrl + '/' + encodeURIComponent(id)
  })
}

export function uploadMcpArtifact(
  data: FormData,
  signal: AbortSignal,
  progress: (n: number) => void
) {
  return request.post<{ artifact: Api.McpService.Artifact }>({
    url: artifactsUrl,
    data,
    timeout: 120_000,
    signal,
    onUploadProgress: ({ loaded, total }) => {
      if (total) progress(Math.floor((loaded * 100) / total))
    }
  })
}

export function fetchMcpServiceList(params: Api.McpService.ListParams) {
  return request.get<Api.McpService.ListResponse>({ url: '/api/admin/mcp-services', params })
}
export function fetchMcpServiceDetail(id: string) {
  return request.get<{ mcpService: Api.McpService.Detail }>({
    url: resourceUrl(id, 'mcp-services')
  })
}
export function createMcpService(data: Api.McpService.CreateParams) {
  return request.post<{ mcpService: Api.McpService.Detail }>({
    url: '/api/admin/mcp-services',
    data
  })
}
export function updateMcpService(id: string, data: Api.McpService.UpdateParams) {
  return request.put<{ mcpService: Api.McpService.Detail }>({
    url: resourceUrl(id, 'mcp-services'),
    data
  })
}
export function updateMcpServiceStatus(
  id: string,
  expectedVersion: number,
  status: Api.McpService.Status
) {
  return request.request<{ mcpService: Api.McpService.Detail }>({
    method: 'PATCH',
    url: `${resourceUrl(id, 'mcp-services')}/status`,
    data: { expectedVersion, status }
  })
}
export function updateMcpServiceDepartments(
  id: string,
  expectedVersion: number,
  departmentIds: string[]
) {
  return request.put<{ mcpService: Api.McpService.Detail }>({
    url: `${resourceUrl(id, 'mcp-services')}/departments`,
    data: { expectedVersion, departmentIds }
  })
}
export function deleteMcpService(id: string, expectedVersion: number) {
  return request.del<null>({
    url: `${resourceUrl(id, 'mcp-services')}?expectedVersion=${expectedVersion}`
  })
}
export function writeMcpServiceSecrets(
  id: string,
  data: {
    expectedVersion: number
    secretHeaders: Record<string, string>
    clearNames?: string[]
  }
) {
  return request.put<{ mcpService: Api.McpService.Detail }>({
    url: `${resourceUrl(id, 'mcp-services')}/secrets`,
    data
  })
}
export function testMcpServiceConnection(id: string) {
  return request.post<Api.McpService.ConnectionTest>({
    url: `${resourceUrl(id, 'mcp-services')}/test-connection`
  })
}
export function exportMcpServiceConfig(
  id: string,
  target: 'generic' | 'claude' | 'cursor' | 'vscode'
) {
  return request.get<Blob>({
    url: `${resourceUrl(id, 'mcp-services')}/export-config`,
    params: { target },
    responseType: 'blob'
  })
}
export function fetchAgentProfileCapabilities() {
  return request.get<Api.AgentProfile.Capability>({ url: '/api/admin/agent-profile-capabilities' })
}
export function fetchAgentProfileList(params: Api.AgentProfile.ListParams) {
  return request.get<Api.AgentProfile.ListResponse>({ url: '/api/admin/agent-profiles', params })
}
export function fetchAgentProfileDetail(id: string) {
  return request.get<{ agentProfile: Api.AgentProfile.Detail }>({
    url: resourceUrl(id, 'agent-profiles')
  })
}
export function createAgentProfile(data: Api.AgentProfile.Input) {
  return request.post<{ agentProfile: Api.AgentProfile.Detail }>({
    url: '/api/admin/agent-profiles',
    data
  })
}
export function updateAgentProfile(
  id: string,
  data: Api.AgentProfile.Input & { expectedVersion: number }
) {
  return request.put<{ agentProfile: Api.AgentProfile.Detail }>({
    url: resourceUrl(id, 'agent-profiles'),
    data
  })
}
export function updateAgentProfileStatus(
  id: string,
  expectedVersion: number,
  status: Api.AgentProfile.Status
) {
  return request.request<{ agentProfile: Api.AgentProfile.Detail }>({
    method: 'PATCH',
    url: `${resourceUrl(id, 'agent-profiles')}/status`,
    data: { expectedVersion, status }
  })
}
export function updateAgentProfileDepartments(
  id: string,
  expectedVersion: number,
  departmentIds: string[]
) {
  return request.put<{ agentProfile: Api.AgentProfile.Detail }>({
    url: `${resourceUrl(id, 'agent-profiles')}/departments`,
    data: { expectedVersion, departmentIds }
  })
}
export function deleteAgentProfile(id: string, expectedVersion: number) {
  return request.del<null>({
    url: `${resourceUrl(id, 'agent-profiles')}?expectedVersion=${expectedVersion}`
  })
}
export function validateAgentProfile(id: string, expectedVersion: number) {
  return request.post<{ validation: Api.AgentProfile.Validation }>({
    url: `${resourceUrl(id, 'agent-profiles')}/validate`,
    data: { expectedVersion }
  })
}
