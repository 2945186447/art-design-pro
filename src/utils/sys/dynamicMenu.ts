/**
 * 动态菜单存储
 *
 * 参照若依的后端菜单模式：菜单数据可增删改，存于 localStorage（本地数据源），
 * 登录初始化时由 MenuProcessor 读取并动态注册路由。
 */
import type { AppRouteRecord } from '@/types/router'
import { asyncRoutes } from '@/router/routes/asyncRoutes'

const STORAGE_KEY = 'sys-dynamic-menus'

/** 读取菜单列表；首次从内置 asyncRoutes 初始化 */
export function getDynamicMenus(): AppRouteRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length) {
        // 迁移：补充新增的内置目录（如中转站管理），不影响用户已有菜单
        const defaults = JSON.parse(JSON.stringify(asyncRoutes)) as AppRouteRecord[]
        let changed = false
        defaults.forEach((def) => {
          const existing = parsed.find((item: AppRouteRecord) => item.path === def.path)
          if (!existing) {
            parsed.push(def)
            changed = true
          } else {
            // 同步内置菜单的标题与样式：子菜单不显示 icon（统一风格）
            const syncChildren = (
              defChildren: AppRouteRecord[] | undefined,
              existingChildren: AppRouteRecord[] | undefined
            ) => {
              defChildren?.forEach((defChild) => {
                const existingChild = existingChildren?.find((c) => c.path === defChild.path)
                if (!existingChild) {
                  // 补充新增的内置子菜单
                  if (existingChildren) {
                    existingChildren.push(defChild)
                    changed = true
                  }
                  return
                }
                if (existingChild.meta?.title !== defChild.meta?.title) {
                  existingChild.meta.title = defChild.meta.title
                  changed = true
                }
                if (existingChild.meta?.icon && !defChild.meta?.icon) {
                  delete existingChild.meta?.icon
                  changed = true
                }
                syncChildren(defChild.children, existingChild.children)
              })
            }
            existing.children = existing.children || []
            syncChildren(def.children, existing.children)
          }
        })
        if (changed) saveDynamicMenus(parsed)
        return parsed
      }
    }
  } catch {
    // 解析失败时回退到默认菜单
  }
  const defaults = JSON.parse(JSON.stringify(asyncRoutes)) as AppRouteRecord[]
  saveDynamicMenus(defaults)
  return defaults
}

/** 保存菜单列表 */
export function saveDynamicMenus(menus: AppRouteRecord[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(menus))
}

/** 重置为内置默认菜单 */
export function resetDynamicMenus(): AppRouteRecord[] {
  const defaults = JSON.parse(JSON.stringify(asyncRoutes)) as AppRouteRecord[]
  saveDynamicMenus(defaults)
  return defaults
}

/** 在菜单树中按 path 查找父级并插入子菜单 */
export function addMenu(
  menus: AppRouteRecord[],
  parentPath: string,
  menu: AppRouteRecord
): boolean {
  if (!parentPath || parentPath === '/') {
    menus.push(menu)
    return true
  }
  for (const item of menus) {
    if (item.path === parentPath) {
      item.children = item.children || []
      item.children.push(menu)
      return true
    }
    if (item.children?.length && addMenu(item.children, parentPath, menu)) {
      return true
    }
  }
  return false
}

/** 在菜单树中按 path 查找并替换菜单 */
export function updateMenu(menus: AppRouteRecord[], path: string, menu: AppRouteRecord): boolean {
  for (let i = 0; i < menus.length; i++) {
    if (menus[i].path === path) {
      menus[i] = menu
      return true
    }
    if (menus[i].children?.length && updateMenu(menus[i].children!, path, menu)) {
      return true
    }
  }
  return false
}

/** 在菜单树中按 path 删除菜单 */
export function removeMenu(menus: AppRouteRecord[], path: string): boolean {
  const index = menus.findIndex((item) => item.path === path)
  if (index !== -1) {
    menus.splice(index, 1)
    return true
  }
  for (const item of menus) {
    if (item.children?.length && removeMenu(item.children, path)) {
      return true
    }
  }
  return false
}
