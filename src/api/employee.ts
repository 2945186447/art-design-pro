import request from '@/utils/http'

export function fetchEmployeeList(params: Api.Employee.ListParams) {
  return request.get<Api.Employee.ListResponse>({ url: '/api/admin/employees', params })
}
export function createEmployee(data: Api.Employee.CreateParams) {
  return request.post<Api.Employee.Item>({ url: '/api/admin/employees', data })
}
export function updateEmployee(id: string, data: Api.Employee.UpdateParams) {
  return request.put<Api.Employee.Item>({
    url: `/api/admin/employees/${encodeURIComponent(id)}`,
    data
  })
}
export function updateEmployeeStatus(id: string, status: Api.Employee.Status) {
  return request.request<null>({
    method: 'PATCH',
    url: `/api/admin/employees/${encodeURIComponent(id)}/status`,
    data: { status }
  })
}
export function resetEmployeePassword(id: string) {
  return request.post<{ initialPassword: string }>({
    url: `/api/admin/employees/${encodeURIComponent(id)}/password/reset`
  })
}
export function fetchEmployeeSessions(id: string, params: Api.Employee.SessionListParams) {
  return request.get<Api.Employee.SessionListResponse>({
    url: `/api/admin/employees/${encodeURIComponent(id)}/sessions`,
    params
  })
}
export function revokeEmployeeSession(id: string) {
  return request.del<null>({ url: `/api/admin/employee-sessions/${encodeURIComponent(id)}` })
}
export function previewEmployeeImport(file: File) {
  const data = new FormData()
  data.append('file', file)
  return request.post<Api.Employee.ImportPreview>({
    url: '/api/admin/employees/import/preview',
    data
  })
}
export function commitEmployeeImport(file: File, previewId: string) {
  const data = new FormData()
  data.append('file', file)
  return request.post<null>({
    url: '/api/admin/employees/import/commit',
    params: { previewId },
    data
  })
}
export function downloadEmployeeTemplate(format: 'csv' | 'xlsx') {
  return request.get<Blob>({
    url: '/api/admin/employees/import/template',
    params: { format },
    responseType: 'blob'
  })
}
