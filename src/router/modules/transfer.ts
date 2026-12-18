import { AppRouteRecord } from '@/types/router'

/** 中转站管理 */
export const transferRoutes: AppRouteRecord = {
  path: '/transfer',
  name: 'Transfer',
  component: '/index/index',
  meta: {
    title: '中转站管理',
    icon: 'ri:route-line'
  },
  children: [
    {
      path: 'cpamc',
      name: 'TransferCpamc',
      component: '/transfer/cpamc',
      meta: {
        title: 'CPAMC',
        keepAlive: true
      }
    },
    {
      path: 'key',
      name: 'TransferKey',
      component: '/transfer/key',
      meta: {
        title: 'KEY 管理',
        keepAlive: true
      }
    }
  ]
}
