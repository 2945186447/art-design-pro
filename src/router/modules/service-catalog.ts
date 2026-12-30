import { AppRouteRecord } from '@/types/router'

export const serviceCatalogRoutes: AppRouteRecord = {
  path: '/service-management',
  name: 'ServiceManagement',
  component: '/index/index',
  meta: { title: 'menus.serviceManagement.title', icon: 'ri:links-line', roles: ['R_SUPER'] },
  children: [
    {
      path: 'agents',
      name: 'AgentProfileList',
      component: '/agent-profiles/index',
      meta: { title: 'menus.serviceManagement.agents', keepAlive: true, roles: ['R_SUPER'] }
    },
    {
      path: 'mcp',
      name: 'ServiceCatalogList',
      component: '/service-catalog/index',
      meta: { title: 'menus.serviceManagement.mcp', keepAlive: true, roles: ['R_SUPER'] }
    }
  ]
}
