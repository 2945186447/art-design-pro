import request from '@/utils/http'

/**
 * 登录
 * @param params 登录参数
 * @returns 登录响应
 */
export function fetchLogin(params: Api.Auth.LoginParams) {
  return request.post<Api.Auth.LoginResponse>({
    url: '/api/admin/auth/login',
    params
    // showSuccessMessage: true // 显示成功消息
    // showErrorMessage: false // 不显示错误消息
  })
}

/**
 * 获取用户信息
 * @returns 用户信息
 */
export function fetchGetUserInfo() {
  return request.get<{ admin: Api.Auth.UserInfo }>({
    url: '/api/admin/auth/me'
    // 自定义请求头
    // headers: {
    //   'X-Custom-Header': 'your-custom-value'
    // }
  })
}

export function fetchLogout() {
  return request.post<null>({ url: '/api/admin/auth/logout', showErrorMessage: false })
}

export function fetchChangeAdminPassword(params: Api.Auth.PasswordParams) {
  return request.put<null>({ url: '/api/admin/auth/password', data: params })
}

export function fetchAdminSessions(params: Api.Auth.SessionListParams) {
  return request.get<Api.Auth.SessionListResponse>({ url: '/api/admin/sessions', params })
}

export function fetchRevokeAdminSession(sessionId: string) {
  return request.del<null>({ url: `/api/admin/sessions/${encodeURIComponent(sessionId)}` })
}
