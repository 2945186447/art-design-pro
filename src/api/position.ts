import request from '@/utils/http'

export function fetchPositionList(params: Api.Position.ListParams) {
  return request.get<Api.Position.ListResponse>({ url: '/api/admin/positions', params })
}
export function fetchPositionDetail(id: string) {
  return request.get<{ position: Api.Position.Detail }>({
    url: `/api/admin/positions/${encodeURIComponent(id)}`
  })
}
export function createPosition(data: Api.Position.CreateParams) {
  return request.post<{ position: Api.Position.Item }>({ url: '/api/admin/positions', data })
}
export function updatePosition(id: string, data: Api.Position.UpdateParams) {
  return request.put<{ position: Api.Position.Item }>({
    url: `/api/admin/positions/${encodeURIComponent(id)}`,
    data
  })
}
export function updatePositionStatus(id: string, status: Api.Position.Status) {
  return request.request<null>({
    method: 'PATCH',
    url: `/api/admin/positions/${encodeURIComponent(id)}/status`,
    data: { status }
  })
}
export function deletePosition(id: string) {
  return request.del<null>({ url: `/api/admin/positions/${encodeURIComponent(id)}` })
}
export function fetchPositionOptions(departmentId: string) {
  return request.get<{ items: Array<{ id: string; name: string; code: string }> }>({
    url: '/api/admin/positions/options',
    params: { departmentId }
  })
}
