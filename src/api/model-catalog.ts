import request from '@/utils/http'

export type ModelApiType = 'openai-chat-completions' | 'openai-responses'
export interface ModelForm {
  model: string
  displayName: string
  modelConfigOverrides?: Record<string, unknown>
}
export interface ModelValidation {
  publishable: boolean
  issues: Array<{ path: string; code: string; message: string }>
  fieldSources: Record<string, 'protocol' | 'model'>
  resolvedByApiType: Record<string, Record<string, unknown> | null>
  connectionVersion?: number
}
export interface ModelApiErrorBody {
  errorCode?: string
  issues?: ModelValidation['issues']
  modelId?: string
  agentId?: string
}
export interface ModelApiErrorResponse {
  code: number
  msg: string
  data?: ModelApiErrorBody
}
export interface ModelEditorResult {
  id: string
  version: number
  publishedVersion: number | null
  hasUnpublishedChanges: boolean
  source?: 'form'
  editorConfig: ModelForm
  validation: ModelValidation
}
export interface ModelItem {
  id: string
  provider: string
  model: string
  displayName: string
  apiTypes: ModelApiType[]
  enabled: boolean
  version: number
  publishedVersion: number | null
  formManaged: boolean
  hasUnpublishedChanges: boolean
  capabilities?: string[]
  createdAt: string
  updatedAt: string
}
export interface PublishedModelConfig {
  enabled?: boolean | null
  properties?: {
    contextWindow?: number | null
    requiresMfjsToolSchema?: boolean | null
    inputFormat?: Record<string, boolean | null>
    outputFormat?: Record<string, boolean | null>
    supportsToolCall?: boolean | null
    supportsJsonSchemaOutput?: boolean | null
    supportsNativeWebSearch?: boolean | null
    supportsMidConversationSystem?: boolean | null
  } | null
  optionSpecs?: {
    reasoningLevel?: { values?: string[]; map?: string } | null
    maxOutputTokens?: { max?: number; map?: string } | null
  } | null
}
export interface PublishedModelDetail extends ModelItem {
  modelConfig: PublishedModelConfig | null
  modelConfigByApiType: Partial<Record<ModelApiType, PublishedModelConfig>> | null
}
export interface ModelListParams {
  page: number
  pageSize: number
  search?: string
  provider?: string
  enabled?: string
}
export function fetchModels(params: ModelListParams) {
  return request.get<{
    items: ModelItem[]
    pagination: { page: number; pageSize: number; total: number }
  }>({ url: '/api/admin/models', params })
}
export interface ModelSyncResult {
  discovered: number
  created: number
  existing: number
}
export function syncModels() {
  return request.post<ModelSyncResult>({ url: '/api/admin/models/sync' })
}
export function fetchPublishedModel(id: string) {
  return request.get<{ model: PublishedModelDetail }>({
    url: `/api/admin/models/${encodeURIComponent(id)}`
  })
}
export function previewNewModel(data: ModelForm) {
  return request.post<ModelValidation>({ url: '/api/admin/models/preview', data })
}
export function createModelDraft(data: ModelForm) {
  return request.post<ModelEditorResult>({ url: '/api/admin/models/form', data })
}
export function fetchModelForm(id: string) {
  return request.get<ModelEditorResult>({ url: `/api/admin/models/${encodeURIComponent(id)}/form` })
}
export function updateModelDraft(id: string, data: ModelForm & { expectedVersion: number }) {
  return request.put<ModelEditorResult>({
    url: `/api/admin/models/${encodeURIComponent(id)}/form`,
    data
  })
}
export function previewModelDraft(id: string, data: ModelForm) {
  return request.post<ModelValidation>({
    url: `/api/admin/models/${encodeURIComponent(id)}/preview`,
    data
  })
}
export function publishModel(id: string, expectedVersion: number) {
  return request.post<{ model: ModelItem }>({
    url: `/api/admin/models/${encodeURIComponent(id)}/publish`,
    data: { expectedVersion }
  })
}
export function setModelEnabled(id: string, enabled: boolean, expectedVersion: number) {
  return request.request<{ model: ModelItem }>({
    url: `/api/admin/models/${encodeURIComponent(id)}/status`,
    method: 'PATCH',
    data: { enabled, expectedVersion }
  })
}
export function deleteModel(id: string, expectedVersion: number) {
  return request.del<null>({
    url: `/api/admin/models/${encodeURIComponent(id)}?expectedVersion=${expectedVersion}`
  })
}
