import request from '@/utils/http'

export function fetchDepartmentList(params: Api.Department.ListParams) {
  return request.get<Api.Department.ListResponse>({ url: '/api/admin/departments', params })
}
export function fetchDepartmentDetail(id: string) {
  return request.get<{ department: Api.Department.Detail }>({
    url: `/api/admin/departments/${encodeURIComponent(id)}`
  })
}
export function createDepartment(data: Api.Department.CreateParams) {
  return request.post<{ department: Api.Department.Item }>({ url: '/api/admin/departments', data })
}
export function updateDepartment(id: string, data: Api.Department.UpdateParams) {
  return request.put<{ department: Api.Department.Item }>({
    url: `/api/admin/departments/${encodeURIComponent(id)}`,
    data
  })
}
export function updateDepartmentStatus(id: string, status: Api.Department.Status) {
  return request.request<null>({
    method: 'PATCH',
    url: `/api/admin/departments/${encodeURIComponent(id)}/status`,
    data: { status }
  })
}
export function deleteDepartment(id: string) {
  return request.del<null>({ url: `/api/admin/departments/${encodeURIComponent(id)}` })
}
export function fetchDepartmentOptions() {
  return request.get<{ items: Api.Department.Option[] }>({ url: '/api/admin/departments/options' })
}
