import type { ModelApiErrorBody } from '@/api/model-catalog'

export function modelErrorBody(error: unknown): ModelApiErrorBody | undefined {
  return (error as { data?: { data?: ModelApiErrorBody } })?.data?.data
}

export function modelErrorMessage(error: unknown, fallback: string) {
  const body = modelErrorBody(error)
  return [
    error instanceof Error ? error.message : fallback,
    body?.errorCode,
    body?.modelId ? `模型：${body.modelId}` : '',
    body?.agentId ? `智能体：${body.agentId}` : '',
    ...(body?.issues || []).map(
      (issue) => `${issue.path || '配置'} · ${issue.code}：${issue.message}`
    )
  ]
    .filter(Boolean)
    .join('；')
}

export function validateModelOverrides(value: Record<string, unknown> = {}) {
  for (const key of ['contextWindow', 'maxOutputTokens']) {
    if (key in value && (!Number.isSafeInteger(value[key]) || Number(value[key]) <= 0))
      throw new Error('上下文窗口和最大输出 Token 必须为正安全整数')
  }
  if (
    Array.isArray(value.inputModalities) &&
    (!value.inputModalities.includes('text') ||
      new Set(value.inputModalities).size !== value.inputModalities.length)
  )
    throw new Error('输入模态覆盖必须包含文本，且不能重复')
  const reasoning = value.reasoning as { mode?: string; levels?: string[] } | undefined
  if (reasoning?.mode === 'levels') {
    const levels = reasoning.levels || []
    if (
      !levels.length ||
      levels.length > 30 ||
      new Set(levels).size !== levels.length ||
      levels.some((level) => !level.trim() || level.length > 50 || level === 'disabled')
    )
      throw new Error('推理等级须为 1–30 个不重复的非空值，每项不超过 50 字符，且不能包含 disabled')
  }
}
