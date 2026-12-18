import { AppRouteRecord } from '@/types/router'
import { dashboardRoutes } from './dashboard'
import { systemRoutes } from './system'
import { transferRoutes } from './transfer'

/**
 * 导出所有模块化路由
 * 精简版：仪表盘、系统管理与中转站管理
 */
export const routeModules: AppRouteRecord[] = [dashboardRoutes, systemRoutes, transferRoutes]
