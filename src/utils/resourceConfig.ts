import { ElMessage } from 'element-plus'
import { HttpError } from '@/utils/http/error'
import type { FormInstance } from 'element-plus'

export function applyServerFieldIssues(form: FormInstance | undefined, error: unknown) {
  const issues =
    (error as { data?: { data?: { issues?: Array<{ path: unknown; message: string }> } } })?.data
      ?.data?.issues || []
  const aliases: Record<string, string> = {
    'connection.url': 'url',
    'connection.headers': 'headersText',
    'modelPolicy.modelCatalogId': 'modelCatalogId',
    'modelPolicy.apiType': 'apiType',
    'modelPolicy.options.reasoningLevel': 'reasoningLevel',
    'modelPolicy.options.maxOutputTokens': 'maxOutputTokens',
    'toolPolicy.allowedBuiltInTools': 'allowedBuiltInTools',
    'toolPolicy.deniedBuiltInTools': 'deniedBuiltInTools',
    'mcpPolicy.references': 'mcpIds'
  }
  for (const issue of issues) {
    const path = Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path)
    const name = aliases[path] || path
    const field = form?.fields.find((item) => item.prop === name)
    if (field) {
      field.validateState = 'error'
      field.validateMessage = issue.message
    }
  }
}

export function showResourceError(error: unknown) {
  const body = (
    error as {
      data?: {
        data?: {
          issues?: Array<{ path: unknown; message: string }>
          errors?: Array<{ path: unknown; message: string }>
          dependencyCoverage?: Array<{ departmentId: string; missingMcpIds: string[] }>
        }
      }
    }
  )?.data?.data
  const messages = [...(body?.issues || []), ...(body?.errors || [])].map(
    (issue) => String(issue.path) + '：' + issue.message
  )
  for (const coverage of body?.dependencyCoverage || []) {
    if (coverage.missingMcpIds.length)
      messages.push(
        '部门 ' + coverage.departmentId + ' 缺少 MCP：' + coverage.missingMcpIds.join('、')
      )
  }
  if (messages.length)
    ElMessage({ type: 'error', message: messages.join('；'), duration: 10000, showClose: true })
  else if (error instanceof Error && !(error instanceof HttpError)) ElMessage.error(error.message)
}

/** Reload a conflicting resource without resubmitting stale form data. */
export async function handleResourceConflict(error: unknown, reload: () => Promise<void>) {
  if (!(error instanceof HttpError) || error.code !== 409) return false
  const body = error.data as { data?: { errorCode?: string }; errorCode?: string } | undefined
  if ((body?.data?.errorCode || body?.errorCode) !== 'CONFIG_VERSION_CONFLICT') return false
  await reload()
  ElMessage.warning('配置已被其他操作修改，已刷新最新详情，请核对后重试')
  return true
}

export function parseStringMap(text: string, label: string): Record<string, string> {
  let value: unknown
  try {
    value = JSON.parse(text || '{}')
  } catch {
    throw new Error(`${label}必须是有效 JSON 对象`)
  }
  if (
    !value ||
    Array.isArray(value) ||
    typeof value !== 'object' ||
    Object.values(value).some((item) => typeof item !== 'string')
  ) {
    throw new Error(`${label}必须是字符串值组成的 JSON 对象`)
  }
  return value as Record<string, string>
}
