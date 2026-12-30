import type { MenuItem } from '@/api/menu'
import type { AppRouteRecord } from '@/types/router'
import { asyncRoutes } from '@/router/routes/asyncRoutes'
import zh from '@/locales/langs/zh.json'

export interface MenuNode extends MenuItem {
  fullPath: string
  children: MenuNode[]
}

// 列表和导航使用相同的层级、同级排序和完整路径。
export function buildMenuTree(items: MenuItem[]) {
  const groups = new Map<string | null, MenuItem[]>()
  for (const item of items) {
    const group = groups.get(item.parentId) ?? []
    group.push(item)
    groups.set(item.parentId, group)
  }
  function visit(parentId: string | null, prefix: string): MenuNode[] {
    return (groups.get(parentId) ?? []).map((item) => {
      const fullPath =
        item.kind === 'button' ? prefix : prefix ? prefix + '/' + item.path : item.path
      return { ...item, fullPath, children: visit(item.id, fullPath) }
    })
  }
  return visit(null, '')
}

// 保留内置页面的国际化标题、角色与工作标签配置，管理员改名后优先显示自定义名称。
const routes = asyncRoutes.flatMap((route) => [route, ...(route.children ?? [])])
function menuTitle(title: string, key?: string) {
  if (!key?.startsWith('menus.')) return title
  const [, group, name] = key.split('.')
  const labels = zh.menus as Record<string, Record<string, string>>
  return labels[group]?.[name] === title ? key : title
}

export function menuRoutes(items: MenuItem[]): AppRouteRecord[] {
  function visit(nodes: MenuNode[]): AppRouteRecord[] {
    const result: AppRouteRecord[] = []
    for (const item of nodes) {
      if (item.status !== 'active' || item.kind === 'button') continue
      const directory = item.kind === 'directory'
      const children = directory ? visit(item.children) : undefined
      if (directory && !children?.length) continue
      const meta = item.builtin ? routes.find((r) => r.name === item.code)?.meta : undefined
      result.push({
        id: item.id,
        name: item.code,
        path: item.path,
        component: directory && !item.parentId ? '/index/index' : item.component || undefined,
        children,
        meta: {
          ...meta,
          title: menuTitle(item.title, meta?.title),
          icon: item.icon,
          isHide: item.hidden || !!children?.every((child) => child.meta.isHide),
          link: item.link,
          isIframe: item.kind === 'iframe',
          keepAlive: item.keepAlive,
          authList: item.children
            .filter((c) => c.kind === 'button' && c.status === 'active')
            .map((c) => ({ title: c.title, authMark: c.code }))
        }
      })
    }
    return result
  }
  return [
    ...visit(buildMenuTree(items)),
    ...asyncRoutes.filter((r) => ['Result', 'Exception'].includes(String(r.name)))
  ]
}
