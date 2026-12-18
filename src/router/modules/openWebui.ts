import { AppRouteRecord } from '@/types/router'

/** Open WebUI 管理端路由（仅管理员可见） */
export const openWebuiRoutes: AppRouteRecord = {
  path: '/openwebui',
  name: 'OpenWebui',
  component: '/index/index',
  meta: {
    title: 'Open WebUI 管理',
    icon: 'ri:bot-line',
    roles: ['R_ADMIN']
  },
  children: [
    {
      path: 'analytics',
      name: 'OpenWebuiAnalytics',
      component: '/openwebui/analytics',
      meta: {
        title: '运营概览',
        icon: 'ri:bar-chart-line',
        keepAlive: true,
        roles: ['R_ADMIN']
      }
    },
    {
      path: 'user',
      name: 'OpenWebuiUser',
      component: '/openwebui/user',
      meta: {
        title: '用户管理',
        icon: 'ri:user-line',
        keepAlive: true,
        roles: ['R_ADMIN']
      }
    },
    {
      path: 'model',
      name: 'OpenWebuiModel',
      component: '/openwebui/model',
      meta: {
        title: '模型管理',
        icon: 'ri:cpu-line',
        keepAlive: true,
        roles: ['R_ADMIN']
      }
    }
  ]
}
