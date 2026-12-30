import request from '@/utils/http'
import type { ModelApiType } from './model-catalog'
export interface RelayConfig {
  version: number
  source: 'database' | 'environment'
  managementBaseUrl: string
  publicApiBaseUrl: string
  providerName: string
  protocol: ModelApiType | null
  hasManagementKey: boolean
  hasClientApiKey: boolean
  encryptionStatus: 'ready' | 'missing' | 'invalid'
  updatedAt: string | null
}
export interface RelayConfigInput {
  version: number
  managementBaseUrl: string
  publicApiBaseUrl: string
  providerName: string
  protocol: ModelApiType | null
  managementKey?: string
  clientApiKey?: string
  clearManagementKey?: boolean
  clearClientApiKey?: boolean
}
export interface ConnectionTestItem {
  status: 'success' | 'failed' | 'not-configured'
  message: string
  httpStatus?: number
  modelCount?: number
}
export interface RelayConfigTest {
  testedAt: string
  management: ConnectionTestItem
  models: ConnectionTestItem
  encryptionStatus: RelayConfig['encryptionStatus']
}
export function fetchRelayConfig() {
  return request.get<RelayConfig>({ url: '/api/admin/relay-config' })
}
export function saveRelayConfig(data: RelayConfigInput) {
  return request.put<RelayConfig>({ url: '/api/admin/relay-config', data })
}
export function testRelayConfig(data: RelayConfigInput) {
  return request.post<RelayConfigTest>({
    url: '/api/admin/relay-config/test',
    data,
    timeout: 25000
  })
}
