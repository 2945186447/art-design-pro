/** 将接口 ISO 时间转换为本地 YYYY-MM-DD HH:mm:ss 展示格式。 */
export function formatDateTime(value?: string | number | Date | null): string {
  if (value === undefined || value === null || value === '') return '—'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return String(value)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}
