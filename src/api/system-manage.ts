/**
 * 系统管理 API
 *
 * 已剥离 mock 接口，全部基于 Open WebUI 真实后端数据。
 * - 用户列表：/api/v1/users
 * - 角色列表：由 Open WebUI 用户角色（admin/user）派生
 * - 菜单列表：前端权限模式下的本地真实路由（asyncRoutes）
 */
import { owGetUsers, type OwUserItem } from './openWebui'
import type { AppRouteRecord } from '@/types/router'
import {
  getDynamicMenus,
  saveDynamicMenus,
  addMenu,
  updateMenu,
  removeMenu
} from '@/utils/sys/dynamicMenu'

/** 将 Open WebUI 用户转换为系统管理用户列表项 */
function toUserListItem(item: OwUserItem): Api.SystemManage.UserListItem {
  return {
    id: item.id,
    avatar: item.profile_image_url || '',
    status: '1',
    userName: item.name,
    userGender: '-',
    nickName: item.name,
    userPhone: '-',
    userEmail: item.email,
    userRoles: [item.role === 'admin' ? 'R_ADMIN' : 'R_USER'],
    createBy: 'Open WebUI',
    createTime: item.created_at ? new Date(item.created_at * 1000).toLocaleString('zh-CN') : '-',
    updateBy: '-',
    updateTime: item.updated_at ? new Date(item.updated_at * 1000).toLocaleString('zh-CN') : '-'
  }
}

/** 获取用户列表（真实 Open WebUI 用户） */
export async function fetchGetUserList(
  params?: Api.SystemManage.UserSearchParams
): Promise<Api.Common.PaginatedResponse<Api.SystemManage.UserListItem>> {
  const data = await owGetUsers({
    page: params?.current,
    limit: params?.size,
    query: params?.userName || params?.userEmail || undefined
  })
  const records = (Array.isArray(data) ? data : []).map(toUserListItem)
  return {
    records,
    total: records.length,
    current: params?.current ?? 1,
    size: params?.size ?? 20
  }
}

/** 获取角色列表（由 Open WebUI 用户角色派生） */
export async function fetchGetRoleList(): Promise<
  Api.Common.PaginatedResponse<Api.SystemManage.RoleListItem>
> {
  const users = (await owGetUsers({ limit: 1000 })) || []
  const adminCount = users.filter((u) => u.role === 'admin').length
  const userCount = users.filter((u) => u.role !== 'admin').length
  const records: Api.SystemManage.RoleListItem[] = [
    {
      roleId: 1,
      roleName: '管理员',
      roleCode: 'R_ADMIN',
      description: `Open WebUI 管理员（${adminCount} 人）`,
      enabled: true,
      createTime: '-'
    },
    {
      roleId: 2,
      roleName: '普通用户',
      roleCode: 'R_USER',
      description: `Open WebUI 普通用户（${userCount} 人）`,
      enabled: true,
      createTime: '-'
    }
  ]
  return { records, total: records.length, current: 1, size: records.length }
}

/** 获取菜单列表（动态菜单数据源） */
export async function fetchGetMenuList(): Promise<AppRouteRecord[]> {
  return getDynamicMenus()
}

/** 新增菜单（parentPath 为空或 '/' 时作为一级菜单） */
export async function fetchAddMenu(
  menu: AppRouteRecord,
  parentPath?: string
): Promise<AppRouteRecord[]> {
  const menus = getDynamicMenus()
  addMenu(menus, parentPath || '/', menu)
  saveDynamicMenus(menus)
  return menus
}

/** 编辑菜单 */
export async function fetchUpdateMenu(menu: AppRouteRecord): Promise<AppRouteRecord[]> {
  const menus = getDynamicMenus()
  if (menu.path) updateMenu(menus, menu.path, menu)
  saveDynamicMenus(menus)
  return menus
}

/** 删除菜单 */
export async function fetchDeleteMenu(path: string): Promise<AppRouteRecord[]> {
  const menus = getDynamicMenus()
  removeMenu(menus, path)
  saveDynamicMenus(menus)
  return menus
}
