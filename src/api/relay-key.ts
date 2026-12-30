import request from '@/utils/http'

export function fetchRelayKeyList(params: Api.RelayKey.ListParams) {
  return request.get<Api.RelayKey.ListResponse>({ url: '/api/admin/relay-keys', params })
}

export function createRelayKeys(count: number) {
  return request.post<Api.RelayKey.BatchCreateResponse>({
    url: '/api/admin/relay-keys',
    data: { count },
    timeout: 45000
  })
}

export function fetchBindableEmployees(params: Api.RelayKey.BindableEmployeeListParams) {
  return request.get<Api.RelayKey.BindableEmployeeListResponse>({
    url: '/api/admin/relay-keys/bindable-employees',
    params
  })
}

export function bindRelayKey(keyId: string, employeeId: string) {
  return request.put<Api.RelayKey.BindResponse>({
    url: `/api/admin/relay-keys/${encodeURIComponent(keyId)}/binding`,
    data: { employeeId }
  })
}

export function unbindRelayKey(keyId: string) {
  return request.del<null>({ url: `/api/admin/relay-keys/${encodeURIComponent(keyId)}/binding` })
}

export function deleteRelayKey(keyId: string) {
  return request.del<null>({ url: `/api/admin/relay-keys/${encodeURIComponent(keyId)}` })
}
