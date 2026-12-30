import request from '@/utils/http'
import type { MenuKind, MenuStatus } from '@/enums/menuEnum'

export interface MenuInput {
  parentId: string | null
  kind: MenuKind
  title: string
  code: string
  path: string
  component: string
  icon: string
  link: string
  sort: number
  status: MenuStatus
  hidden: boolean
  keepAlive: boolean
}

export interface MenuItem extends MenuInput {
  id: string
  builtin: boolean
  required: boolean
}

const url = '/api/admin/menus'
export function fetchMenus() {
  return request.get<{ items: MenuItem[] }>({ url })
}
export function saveMenu(id: string | undefined, data: MenuInput) {
  return id
    ? request.put<{ menu: MenuItem }>({ url: `${url}/${encodeURIComponent(id)}`, data })
    : request.post<{ menu: MenuItem }>({ url, data })
}
export function deleteMenu(id: string) {
  return request.del<null>({ url: `${url}/${encodeURIComponent(id)}` })
}
