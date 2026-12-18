/**
 * Open WebUI 管理端 API
 *
 * 统一使用项目封装的 axios（@/utils/http），通过 /owapi 代理访问 Open WebUI 后端。
 * - rawResponse: Open WebUI 返回裸 JSON，跳过项目 {code,msg,data} 包装解析
 * - bearer: Authorization 自动加 Bearer 前缀
 */
import request from '@/utils/http'

/** 所有 Open WebUI 请求的公共配置 */
const ow = {
  get<T>(url: string, params?: object) {
    return request.get<T>({ url: `/owapi${url}`, params, rawResponse: true, bearer: true })
  },
  post<T>(url: string, data?: object, options?: { silent?: boolean }) {
    return request.post<T>({
      url: `/owapi${url}`,
      data,
      rawResponse: true,
      bearer: true,
      showErrorMessage: !options?.silent
    })
  },
  put<T>(url: string, data?: object) {
    return request.put<T>({ url: `/owapi${url}`, data, rawResponse: true, bearer: true })
  },
  del<T>(url: string, data?: object) {
    return request.del<T>({ url: `/owapi${url}`, data, rawResponse: true, bearer: true })
  }
}

/** 登录响应 */
export interface OwSigninResponse {
  token: string
  token_type: string
  id: string
  email: string
  name: string
  role: string
  profile_image_url?: string
}

/** 当前用户 */
export interface OwUser {
  id: string
  name: string
  email: string
  role: string
  profile_image_url?: string
}

/** 用户管理列表项 */
export interface OwUserItem {
  id: string
  name: string
  email: string
  role: string
  last_active_at?: number
  created_at?: number
  updated_at?: number
  profile_image_url?: string
}

/** 模型列表项 */
export interface OwModel {
  id: string
  name?: string
  owned_by?: string
  object?: string
  created?: number
  info?: {
    id?: string
    name?: string
    base_model_id?: string
    params?: Record<string, unknown>
    meta?: Record<string, unknown>
  }
  tags?: string[]
}

/** 统计概览 */
export interface OwAnalyticsSummary {
  total_messages: number
  total_chats: number
  total_models: number
  total_users: number
}

// ==================== 认证 ====================

/** 管理员登录 */
export function owSignin(email: string, password: string, silent = false) {
  return ow.post<OwSigninResponse>('/api/v1/auths/signin', { email, password }, { silent })
}

/** 获取当前用户（校验 admin） */
export function owGetMe() {
  return ow.get<OwUser>('/api/v1/auths/')
}

// ==================== 用户管理 ====================

/** 用户列表（分页） */
export function owGetUsers(params?: { page?: number; limit?: number; query?: string }) {
  return ow.get<OwUserItem[]>('/api/v1/users/', params)
}

/** 更新用户 */
export function owUpdateUser(id: string, data: object) {
  return ow.post<OwUserItem>(`/api/v1/users/${id}/update`, data)
}

/** 删除用户 */
export function owDeleteUser(id: string) {
  return ow.del(`/api/v1/users/${id}`)
}

/** 归档用户 */
export function owArchiveUser(id: string) {
  return ow.post(`/api/v1/users/${id}/archive`)
}

// ==================== 模型管理 ====================

/** 模型列表（admin 的 /all） */
export function owGetAllModels() {
  return ow.get<OwModel[]>('/api/v1/models/all')
}

/** 基础模型标签 */
export function owGetBaseModelTags() {
  return ow.get<string[]>('/api/v1/models/base/tags')
}

/** 同步模型 */
export function owSyncModels() {
  return ow.post('/api/v1/models/sync')
}

/** 删除模型 */
export function owDeleteModel(modelId: string) {
  return ow.del(`/api/v1/models/delete`, { model_id: modelId })
}

// ==================== 统计 ====================

/** 统计概览 */
export function owGetAnalyticsSummary() {
  return ow.get<OwAnalyticsSummary>('/api/v1/analytics/summary')
}

/** 模型用量统计 */
export function owGetAnalyticsModels() {
  return ow.get<unknown[]>('/api/v1/analytics/models')
}
