/**
 * API 接口类型定义模块
 *
 * 提供所有后端接口的类型定义
 *
 * ## 主要功能
 *
 * - 通用类型（分页参数、响应结构等）
 * - 认证类型（登录、用户信息等）
 * - 系统管理类型（用户、角色等）
 * - 全局命名空间声明
 *
 * ## 使用场景
 *
 * - API 请求参数类型约束
 * - API 响应数据类型定义
 * - 接口文档类型同步
 *
 * ## 注意事项
 *
 * - 在 .vue 文件使用需要在 eslint.config.mjs 中配置 globals: { Api: 'readonly' }
 * - 使用全局命名空间，无需导入即可使用
 *
 * ## 使用方式
 *
 * ```typescript
 * const params: Api.Auth.LoginParams = { userName: 'admin', password: '123456' }
 * const response: Api.Auth.UserInfo = await fetchUserInfo()
 * ```
 *
 * @module types/api/api
 * @author Art Design Pro Team
 */

declare namespace Api {
  /** 通用类型 */
  namespace Common {
    /** 分页参数 */
    interface PaginationParams {
      /** 当前页码 */
      current: number
      /** 每页条数 */
      size: number
      /** 总条数 */
      total: number
    }

    /** 通用搜索参数 */
    type CommonSearchParams = Pick<PaginationParams, 'current' | 'size'>

    /** 分页响应基础结构 */
    interface PaginatedResponse<T = any> {
      records: T[]
      current: number
      size: number
      total: number
    }

    /** 启用状态 */
    type EnableStatus = '1' | '2'
  }

  /** 认证类型 */
  namespace Auth {
    /** 登录参数 */
    interface LoginParams {
      username: string
      password: string
      browser: string
      platform: string
    }

    /** 登录响应 */
    interface LoginResponse {
      tokenType: 'Bearer'
      accessToken: string
      expiresAt: string
      admin: UserInfo
    }

    /** 用户信息 */
    interface UserInfo {
      id: string
      username: string
      /** Legacy template compatibility; administrator auth does not return authorization fields. */
      roles?: string[]
      buttons?: string[]
    }

    interface Session {
      id: string
      deviceName: string
      browser: string
      platform: string
      sourceIp: string
      loginAt: string
      lastActivityAt: string
      expiresAt: string
      revokedAt: string | null
      revokeReason: string | null
      status: 'active' | 'revoked' | 'expired'
    }

    interface SessionListParams {
      page: number
      pageSize: number
      status?: 'active' | 'revoked' | 'expired'
      from?: string
      to?: string
    }

    interface SessionListResponse {
      items: Session[]
      pagination: { page: number; pageSize: number; total: number }
    }

    interface PasswordParams {
      currentPassword: string
      newPassword: string
      confirmPassword: string
    }
  }

  namespace Employee {
    type Status = 'active' | 'disabled'
    interface Department {
      id: string
      name: string
      code?: string
    }
    interface Item {
      id: string
      username: string
      realName: string
      departmentId: string | null
      departmentName: string | null
      positionId: string | null
      positionName: string | null
      position?: string | null
      status: Status
      createdAt: string
      updatedAt: string
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      status?: Status
      departmentId?: string
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface CreateParams {
      username: string
      realName: string
      password: string
      departmentId: string | null
      positionId: string | null
    }
    interface UpdateParams {
      username: string
      realName: string
      departmentId: string | null
      positionId: string | null
    }
    interface Session {
      id: string
      deviceName: string
      platform: string
      desktopVersion: string
      lastActivityAt: string
      createdAt: string
      revokedAt: string | null
      status: 'active' | 'revoked'
    }
    interface SessionListParams {
      page: number
      pageSize: number
      status?: Session['status']
    }
    interface SessionListResponse {
      items: Session[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface ImportPreview {
      previewId?: string
      items: Array<{ rowNumber: number; username: string; valid: boolean; errors: string[] }>
    }
  }

  namespace Department {
    type Status = 'active' | 'disabled'
    interface Item {
      id: string
      name: string
      code: string
      status: Status
      remark: string | null
      createdAt: string
      updatedAt: string
    }
    interface Detail extends Item {
      employeeCount: number
    }
    interface Option {
      id: string
      name: string
      code: string
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      status?: Status
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface CreateParams {
      name: string
      code?: string
      remark: string | null
    }
    interface UpdateParams {
      name: string
      remark: string | null
    }
  }

  namespace Position {
    type Status = 'active' | 'disabled'
    interface Department {
      id: string
      name: string
      code: string
      status: Status
    }
    interface Item {
      id: string
      name: string
      code: string
      departmentIds: string[]
      status: Status
      remark: string | null
      employeeCount: number
      createdAt: string
      updatedAt: string
    }
    interface Detail extends Item {
      departments: Department[]
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      status?: Status
      departmentId?: string
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface CreateParams {
      name: string
      code?: string
      departmentIds: string[]
      remark: string | null
    }
    interface UpdateParams {
      name: string
      departmentIds: string[]
      remark: string | null
    }
  }

  namespace McpService {
    type ConnectionType = 'stdio' | 'http'
    type Status = 'active' | 'disabled'
    interface Artifact {
      id: string
      name: string
      fileName: string
      version: string
      sha256: string
      sizeBytes: number
      format: 'zip'
      createdAt: string
    }
    interface StdioConnection {
      artifactId: string
    }
    interface HttpConnection {
      url: string
      transport: 'streamable_http' | 'sse'
      authType: 'none' | 'bearer' | 'custom_header'
      headers?: Record<string, string>
      timeoutSeconds?: number
      toolTimeoutSeconds?: number
    }
    interface Item {
      id: string
      code: string
      name: string
      connectionType: ConnectionType
      executionLocation?: 'backend' | 'desktop'
      gatewayUrl?: string | null
      description: string
      status: Status
      departmentIds: string[]
      remark: string | null
      version: number
      createdAt: string
      updatedAt: string
    }
    interface Detail extends Item {
      connection: StdioConnection | HttpConnection | Record<string, unknown>
      secretFields: Record<string, boolean>
      clientOptions?: { connectTimeoutMs: number }
      executionConfigRevision: number
      enterpriseJwtVerified: boolean
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      status?: Status
      departmentId?: string
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface CreateParams {
      code?: string
      name: string
      description: string
      connectionType: ConnectionType
      connection: StdioConnection | HttpConnection
      clientOptions?: { connectTimeoutMs: number }
      enterpriseJwtVerified: boolean
      remark: string | null
      departmentIds: string[]
    }
    interface UpdateParams extends Omit<CreateParams, 'code' | 'connectionType' | 'departmentIds'> {
      expectedVersion: number
    }
    interface ConnectionTest {
      success: boolean
      durationMs: number
      serverName: string | null
      serverVersion: string | null
      errorCode: string | null
      errorMessage: string | null
      validatedOnly?: boolean
    }
  }

  namespace AgentProfile {
    type Status = 'active' | 'disabled'
    type ModelApiType = 'openai-chat-completions' | 'openai-responses'
    type Color = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'pink' | 'cyan'
    type ModelPolicy =
      | { mode: 'inherit' }
      | {
          mode: 'fixed'
          modelCatalogId: string
          apiType: ModelApiType
          options?: { reasoningLevel?: string; maxOutputTokens?: number }
        }
    type ToolPolicy =
      | { mode: 'none' }
      | { mode: 'inherit'; deniedBuiltInTools?: string[] }
      | { mode: 'allowlist'; allowedBuiltInTools: string[]; deniedBuiltInTools?: string[] }
    type McpReference = {
      mcpServiceId: string
      toolAccess: { mode: 'all' } | { mode: 'allowlist'; toolNames: string[] }
    }
    type McpPolicy = { mode: 'none' } | { mode: 'references'; references: McpReference[] }
    interface Item {
      id: string
      name: string
      description: string
      status: Status
      modelPolicy: ModelPolicy
      toolPolicy: ToolPolicy
      mcpPolicy: McpPolicy
      injectAgentsMd: boolean
      color: Color
      departmentIds: string[]
      version: number
      createdAt: string
      updatedAt: string
    }
    interface Detail extends Item {
      systemPrompt: string
    }
    interface Input {
      name: string
      color: Color
      modelPolicy: ModelPolicy
      description: string
      toolPolicy: ToolPolicy
      mcpPolicy: McpPolicy
      systemPrompt: string
      injectAgentsMd: boolean
      departmentIds: string[]
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      status?: Status
      departmentId?: string
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface Capability {
      builtInTools: string[]
    }
    interface Validation {
      valid: boolean
      errors: Array<{ path: string; code: string; message: string }>
      warnings: string[]
      dependencyCoverage: Array<{ departmentId: string; missingMcpIds: string[] }>
    }
  }

  namespace RelayKey {
    type EmployeeStatus = 'active' | 'disabled'
    type BindingStatus = 'bound' | 'unbound'
    interface Employee {
      id: string
      username: string
      realName: string
      departmentName: string | null
      status: EmployeeStatus
    }
    interface Item {
      id: string
      fingerprint: string
      bindingStatus: BindingStatus
      employee: Employee | null
      createdAt: string
      boundAt: string | null
      updatedAt: string
    }
    interface ListParams {
      page: number
      pageSize: number
      search?: string
      bindingStatus?: BindingStatus
    }
    interface ListResponse {
      items: Item[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface BatchCreateParams {
      count: number
    }
    interface BatchCreateItem {
      id: string
      fingerprint: string
      bindingStatus: 'unbound'
      createdAt: string
    }
    interface BatchCreateResponse {
      count: number
      items: BatchCreateItem[]
    }
    interface AssignmentPreview {
      availableKeys: number
      eligibleEmployees: number
      assignable: number
      planId: string
    }
    interface AssignmentResult {
      assigned: number
      remainingKeys: number
      remainingEmployees: number
    }
    interface BindableEmployee {
      id: string
      username: string
      realName: string
      departmentName: string | null
      status: 'active'
    }
    interface BindableEmployeeListParams {
      page: number
      pageSize: number
      search?: string
    }
    interface BindableEmployeeListResponse {
      items: BindableEmployee[]
      pagination: { page: number; pageSize: number; total: number }
    }
    interface BindParams {
      employeeId: string
    }
    interface BindResponse {
      keyId: string
      bindingStatus: 'bound'
      employee: Pick<Employee, 'id' | 'username' | 'realName'>
      boundAt: string
      configRevision: number
    }
  }

  /** 系统管理类型 */
  namespace SystemManage {
    /** 用户列表 */
    type UserList = Api.Common.PaginatedResponse<UserListItem>

    /** 用户列表项 */
    interface UserListItem {
      id: number
      avatar: string
      status: string
      userName: string
      userGender: string
      nickName: string
      userPhone: string
      userEmail: string
      userRoles: string[]
      createBy: string
      createTime: string
      updateBy: string
      updateTime: string
    }

    /** 用户搜索参数 */
    type UserSearchParams = Partial<
      Pick<UserListItem, 'id' | 'userName' | 'userGender' | 'userPhone' | 'userEmail' | 'status'> &
        Api.Common.CommonSearchParams
    >

    /** 角色列表 */
    type RoleList = Api.Common.PaginatedResponse<RoleListItem>

    /** 角色列表项 */
    interface RoleListItem {
      roleId: number
      roleName: string
      roleCode: string
      description: string
      enabled: boolean
      createTime: string
    }

    /** 角色搜索参数 */
    type RoleSearchParams = Partial<
      Pick<RoleListItem, 'roleId' | 'roleName' | 'roleCode' | 'description' | 'enabled'> &
        Api.Common.CommonSearchParams & {
          startTime: string | null
          endTime: string | null
        }
    >
  }
}
