import { AppRouteRecord } from '@/types/router'

export const systemRoutes: AppRouteRecord = {
  path: '/system',
  name: 'System',
  component: '/index/index',
  meta: {
    title: 'menus.system.title',
    icon: 'ri:user-3-line',
    roles: ['R_SUPER', 'R_ADMIN']
  },
  children: [
    {
      path: 'user',
      name: 'User',
      component: '/system/user',
      meta: {
        title: 'menus.system.user',
        keepAlive: true,
        roles: ['R_SUPER', 'R_ADMIN']
      }
    },
    {
      path: 'role',
      name: 'Role',
      component: '/system/role',
      meta: {
        title: 'menus.system.role',
        keepAlive: true,
        roles: ['R_SUPER']
      }
    },
    {
      path: 'department',
      name: 'Department',
      component: '/system/department',
      meta: { title: 'menus.system.department', keepAlive: true }
    },
    {
      path: 'position',
      name: 'Position',
      component: '/system/position',
      meta: { title: 'menus.system.position', keepAlive: true, roles: ['R_SUPER'] }
    },
    {
      path: 'desktop-releases',
      name: 'DesktopReleases',
      component: '/system/desktop-releases',
      meta: { title: 'menus.system.desktopReleases', keepAlive: true, roles: ['R_SUPER'] }
    },
    {
      path: 'admin-security',
      name: 'AdminSecurity',
      component: '/system/admin-security',
      meta: {
        title: '管理员安全与会话',
        isHide: true,
        keepAlive: false,
        isHideTab: true
      }
    },
    {
      path: 'user-center',
      name: 'UserCenter',
      component: '/system/user-center',
      meta: {
        title: 'menus.system.userCenter',
        isHide: true,
        keepAlive: true,
        isHideTab: true
      }
    },
    {
      path: 'menu',
      name: 'Menus',
      component: '/system/menu',
      meta: {
        title: 'menus.system.menu',
        keepAlive: true,
        roles: ['R_SUPER'],
        authList: [
          { title: '新增', authMark: 'add' },
          { title: '编辑', authMark: 'edit' },
          { title: '删除', authMark: 'delete' }
        ]
      }
    }
  ]
}
