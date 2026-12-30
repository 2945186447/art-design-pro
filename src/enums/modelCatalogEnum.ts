export const modelProtocolOptions = [
  { label: 'Chat Completions', value: 'openai-chat-completions' },
  { label: 'Responses', value: 'openai-responses' }
] as const
export const modelModalityOptions = [
  { label: '文本', value: 'text' },
  { label: '图片', value: 'image' },
  { label: '视频', value: 'video' },
  { label: 'PDF', value: 'pdf' }
]
export const modelBooleanOptions = [
  { key: 'supportsToolCall', label: '工具调用' },
  { key: 'requiresMfjsToolSchema', label: 'MFJS 工具格式' },
  { key: 'supportsJsonSchemaOutput', label: '结构化输出' },
  { key: 'supportsNativeWebSearch', label: '原生网页搜索' },
  { key: 'supportsMidConversationSystem', label: '中途系统消息' }
]
