import request from '@/utils/http'
import type { releaseChannel, releaseStatus } from '@/enums/desktopReleaseEnum'

export interface ReleaseForm {
  version: string
  platform: string
  channel: keyof typeof releaseChannel
  mandatory: boolean
  releaseNotes: string
}
export interface DesktopRelease extends ReleaseForm {
  id: string
  revision: string
  packageSize: number
  publishedAt: string
  withdrawnAt: string | null
  status: keyof typeof releaseStatus
  downloadUrl: string
  sha256: string
  sha512: string
}
export interface ReleaseQuery {
  current: number
  size: number
  search?: string
  platform?: string
  channel?: DesktopRelease['channel']
  status?: DesktopRelease['status']
}
const url = '/api/admin/desktop-releases'
export function fetchReleases(params: ReleaseQuery) {
  return request.get<Api.Common.PaginatedResponse<DesktopRelease>>({ url, params })
}
export function publishRelease(form: ReleaseForm, file: File, progress: (value: number) => void) {
  const data = new FormData()
  for (const key of ['version', 'platform', 'channel', 'mandatory', 'releaseNotes'] as const)
    data.append(key, String(form[key]))
  data.append('file', file)
  return request.post<DesktopRelease>({
    url,
    data,
    timeout: 0,
    onUploadProgress: (event) => {
      if (event.total) progress(Math.floor((event.loaded / event.total) * 100))
    }
  })
}
export function saveRelease(
  row: DesktopRelease,
  changes: Pick<DesktopRelease, 'channel' | 'mandatory' | 'releaseNotes' | 'status'>
) {
  const { channel, mandatory, releaseNotes, status } = changes
  return request.put<DesktopRelease>({
    url: url + '/' + encodeURIComponent(row.id),
    data: { revision: row.revision, channel, mandatory, releaseNotes, status }
  })
}
export function releaseDownload(url: string) {
  const api = new URL(import.meta.env.VITE_API_URL || '/', window.location.origin)
  const target = new URL(url, api)
  return ['http:', 'https:'].includes(target.protocol) ? target.href : ''
}
