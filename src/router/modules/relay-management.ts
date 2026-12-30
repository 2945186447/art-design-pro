import { AppRouteRecord } from '@/types/router'

export const relayManagementRoutes: AppRouteRecord = {
  path: '/relay-management',
  name: 'RelayManagement',
  component: '/index/index',
  meta: { title: 'menus.relayManagement.title', icon: 'ri:key-2-line', roles: ['R_SUPER'] },
  children: [
    {
      path: 'config',
      name: 'RelayConnectionConfig',
      component: '/relay-management/config',
      meta: { title: 'menus.relayManagement.config', keepAlive: false, roles: ['R_SUPER'] }
    },
    {
      path: 'models',
      name: 'RelayModelManagement',
      component: '/relay-management/models',
      meta: { title: 'menus.relayManagement.models', keepAlive: true, roles: ['R_SUPER'] }
    },
    {
      path: 'keys',
      name: 'RelayKeyManagement',
      component: '/relay-management/keys',
      meta: { title: 'menus.relayManagement.keys', keepAlive: true, roles: ['R_SUPER'] }
    }
  ]
}
