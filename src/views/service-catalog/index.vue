<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      :model-value="searchForm"
      :items="searchItems"
      :is-expand="true"
      :show-expand="false"
      @update:model-value="Object.assign(searchForm, $event)"
      @search="applySearch"
      @reset="resetSearch"
    />
    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:showSearchBar="showSearchBar"
        v-model:columns="columnChecks"
        :loading="loading"
        @refresh="loadItems"
      >
        <template #left
          ><ElSpace
            ><ElButton type="primary" @click="openCreate" v-ripple>新增服务</ElButton></ElSpace
          ></template
        >
      </ArtTableHeader>
      <ArtTable
        :loading="loading"
        :data="items"
        :columns="columns"
        :pagination="{ current: page, size: pageSize, total }"
        :pagination-options="{ align: 'right' }"
        @pagination:current-change="changePage"
        @pagination:size-change="changePageSize"
      />
    </ElCard>

    <ArtDialog
      v-model="editorVisible"
      :title="editing ? '编辑服务' : '新增 MCP 服务'"
      width="min(760px, 94vw)"
      align-center
      destroy-on-close
    >
      <ElAlert
        v-if="remoteSnapshot"
        title="配置已变化，本地输入保留。请对照最新详情，关闭后重新编辑。"
        type="warning"
        :closable="false"
      /><pre v-if="remoteSnapshot" class="max-h-48 overflow-auto">{{ remoteSnapshot }}</pre
      ><ElForm ref="formRef" :model="form" :rules="rules" label-width="115px">
        <ElFormItem label="名称" prop="name"
          ><ElInput v-model="form.name" maxlength="100" show-word-limit
        /></ElFormItem>
        <ElFormItem label="编码" prop="code"
          ><ElInput
            v-model="form.code"
            :disabled="editing"
            maxlength="50"
            placeholder="可留空，由服务端生成"
        /></ElFormItem>
        <ElFormItem label="连接类型" prop="connectionType"
          ><ElRadioGroup v-model="form.connectionType" :disabled="editing">
            <ElRadioButton
              v-for="(label, type) in mcpConnectionTypeLabel"
              :key="type"
              :value="type"
              >{{ label }}</ElRadioButton
            >
          </ElRadioGroup></ElFormItem
        >
        <ElFormItem label="说明" prop="description"
          ><ElInput
            v-model="form.description"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
        /></ElFormItem>
        <template v-if="form.connectionType === 'stdio'">
          <ElFormItem label="程序包" prop="artifact" required>
            <div class="w-full">
              <div class="flex flex-wrap items-center gap-2">
                <template v-if="form.artifact"
                  ><span class="break-all">{{ form.artifact.name }}</span
                  ><ElTag>{{ form.artifact.version }}</ElTag></template
                >
                <ElButton type="primary" plain @click="pickerVisible = true">{{
                  form.artifact ? '更换版本' : '选择或上传 ZIP'
                }}</ElButton>
              </div>
              <template v-if="form.artifact"
                ><div class="break-all">{{ form.artifact.fileName }}</div>
                <div class="break-all text-xs text-g-500"
                  >SHA-256 · {{ form.artifact.sha256 }}</div
                ></template
              >
              <div v-else class="text-xs text-g-500"
                >Windows 和 macOS 共用一个程序包，使用 YZCode 内置 Node.js 运行。</div
              >
            </div>
          </ElFormItem>
          <ArtifactPicker
            v-if="editorVisible && pickerVisible"
            :current-id="form.artifact?.id || ''"
            @close="pickerVisible = false"
            @select="selectArtifact"
          />
        </template>
        <template v-else>
          <ElFormItem label="服务地址" prop="url"
            ><ElInput v-model="form.url" placeholder="https://..."
          /></ElFormItem>
          <ElFormItem label="传输协议"
            ><ElSelect v-model="form.transport" class="w-full"
              ><ElOption label="Streamable HTTP" value="streamable_http" /><ElOption
                label="SSE"
                value="sse" /></ElSelect
          ></ElFormItem>
          <ElFormItem label="服务认证"
            ><ElSelect v-model="form.authType" class="w-full"
              ><ElOption label="无" value="none" /><ElOption
                label="Bearer 密钥"
                value="bearer" /><ElOption label="自定义 Header" value="custom_header" /></ElSelect
          ></ElFormItem>
          <ElFormItem label="普通 Headers" prop="headersText"
            ><ElInput
              v-model="form.headersText"
              type="textarea"
              :rows="3"
              placeholder="JSON 对象，不要覆盖 X-YZCode-Authorization"
          /></ElFormItem>
          <ElFormItem label="初始化超时"
            ><ElInputNumber v-model="form.timeoutSeconds" :min="1" :max="60" /><span
              class="ml-2 text-g-500"
              >秒</span
            ></ElFormItem
          >
          <ElFormItem label="工具调用超时"
            ><ElInputNumber v-model="form.toolTimeoutSeconds" :min="1" :max="300" /><span
              class="ml-2 text-g-500"
              >秒，默认 120 秒</span
            ></ElFormItem
          >
        </template>
        <ElFormItem v-if="form.connectionType === 'http'" label="连接超时"
          ><ElInputNumber v-model="connectTimeoutMs" :min="1000" :max="60000" /><span class="ml-2"
            >毫秒</span
          ></ElFormItem
        >
        <ElFormItem label="企业 JWT 验签" prop="enterpriseJwtVerified"
          ><ElCheckbox v-model="form.enterpriseJwtVerified"
            >我已确认目标 MCP 服务支持企业 JWT/JWKS 验签</ElCheckbox
          ></ElFormItem
        >
        <ElFormItem v-if="!editing" label="启用状态"
          ><span class="text-g-500">新建后默认停用；保存后可在列表单独启用</span></ElFormItem
        >
        <ElFormItem label="备注"
          ><ElInput v-model="form.remark" type="textarea" :rows="2" maxlength="200"
        /></ElFormItem>
      </ElForm>
      <template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="saveItem">保存</ElButton></template
      >
    </ArtDialog>

    <ArtDialog
      v-model="secretVisible"
      title="秘密维护"
      width="680px"
      destroy-on-close
      @closed="resetSecretDialog"
    >
      <ElAlert
        title="仅显示配置状态。输入留空保留原值；勾选清除才删除。保存内容是上游凭据，不是管理员登录 Token。"
        type="info"
        :closable="false"
      />
      <div v-for="(entry, index) in secretRows" :key="index" class="mt-3 flex gap-2"
        ><ElInput v-model="entry.name" :disabled="entry.configured" placeholder="字段名" /><ElInput
          v-model="entry.value"
          type="password"
          show-password
          :disabled="entry.clear"
          :placeholder="entry.configured ? '已配置，留空保留' : '秘密值'"
        /><ElCheckbox v-model="entry.clear" :disabled="!entry.configured">清除</ElCheckbox
        ><ElButton v-if="!entry.configured" text @click="secretRows.splice(index, 1)"
          >移除</ElButton
        ></div
      >
      <ElButton
        class="mt-3"
        @click="secretRows.push({ name: '', value: '', clear: false, configured: false })"
        >添加字段</ElButton
      >
      <pre v-if="remoteSnapshot" class="max-h-48 overflow-auto">{{ remoteSnapshot }}</pre>
      <template #footer
        ><ElButton @click="secretVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="saveSecrets">保存</ElButton></template
      >
    </ArtDialog>
    <ArtDialog v-model="exportVisible" title="导出连接配置" width="480px"
      ><ElAlert
        title="员工 Authorization 为占位符，由受信任调用端注入员工短期 Token；不包含当前登录凭据。"
        type="info"
        :closable="false"
      /><ElSelect v-model="exportTarget" class="mt-3 w-full"
        ><ElOption
          v-for="target in ['generic', 'claude', 'cursor', 'vscode']"
          :key="target"
          :label="target"
          :value="target" /></ElSelect
      ><template #footer
        ><ElButton @click="exportVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="downloadConfig"
          >下载</ElButton
        ></template
      ></ArtDialog
    >

    <ArtDialog v-model="detailVisible" title="服务详情" width="680px">
      <ElDescriptions v-if="detailItem" :key="detailItem.id" :column="2" border>
        <ElDescriptionsItem label="名称">{{ detailItem.name }}</ElDescriptionsItem
        ><ElDescriptionsItem label="编码">{{ detailItem.code }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态"
          ><ElTag :type="mcpServiceStatusTagType[detailItem.status]">{{
            mcpServiceStatusLabel[detailItem.status]
          }}</ElTag></ElDescriptionsItem
        ><ElDescriptionsItem label="企业验签">{{
          detailItem.enterpriseJwtVerified ? '已确认' : '未确认'
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="发布部门" :span="2">{{
          detailItem.departmentIds
            .map((id) => departments.find((item) => item.id === id)?.name || id)
            .join('、') || '未发布'
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="连接类型">{{
          mcpConnectionTypeLabel[detailItem.connectionType]
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="管理版本">{{ detailItem.version }}</ElDescriptionsItem
        ><ElDescriptionsItem label="执行版本">{{
          detailItem.executionConfigRevision
        }}</ElDescriptionsItem
        ><ElDescriptionsItem v-if="detailItem.connectionType === 'http'" label="连接超时"
          >{{ detailItem.clientOptions?.connectTimeoutMs }} 毫秒</ElDescriptionsItem
        ><ElDescriptionsItem label="执行位置">{{
          detailItem.executionLocation === 'backend' ? '后端网关' : '员工 Desktop'
        }}</ElDescriptionsItem>
        <ElDescriptionsItem v-if="detailItem.connectionType === 'http'" label="网关地址">{{
          detailItem.gatewayUrl
        }}</ElDescriptionsItem>
        <ElDescriptionsItem v-if="detailPackage" label="程序包" :span="2">
          <span class="break-all">{{ detailPackage.name }}</span
          ><ElTag class="ml-2">{{ detailPackage.version }}</ElTag>
          <div class="break-all">{{ detailPackage.fileName }}</div>
          <div class="break-all text-xs text-g-500">SHA-256 · {{ detailPackage.sha256 }}</div>
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="detailItem.connectionType === 'http'" label="连接配置" :span="2">
          <pre class="max-h-60 overflow-auto whitespace-pre-wrap break-all">{{
            safeConnectionSummary(detailItem)
          }}</pre>
        </ElDescriptionsItem>
        <ElDescriptionsItem v-if="detailItem.connectionType === 'http'" label="秘密字段" :span="2"
          >{{
            Object.keys(detailItem?.secretFields || {})
              .filter((key) => detailItem?.secretFields[key])
              .join('、') || '未配置'
          }}<span class="ml-2 text-g-500">仅显示配置状态，不回显密钥</span></ElDescriptionsItem
        >
        <ElDescriptionsItem label="创建时间">{{
          formatDateTime(detailItem.createdAt)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="说明" :span="2">{{
          detailItem.description || '—'
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="备注" :span="2">{{
          detailItem.remark || '—'
        }}</ElDescriptionsItem>
      </ElDescriptions>
    </ArtDialog>

    <ArtDialog v-model="publishVisible" title="部门发布" width="520px">
      <p class="mb-4 text-sm text-g-500"
        >仅启用部门可选择。清空部门后，该目录项不会出现在员工 Desktop 中。</p
      >
      <pre v-if="remoteSnapshot" class="max-h-48 overflow-auto">{{ remoteSnapshot }}</pre
      ><ElSelect
        v-model="publishDepartmentIds"
        multiple
        clearable
        class="w-full"
        placeholder="选择发布部门"
        ><ElOption
          v-for="department in departments"
          :key="department.id"
          :label="department.name"
          :value="department.id"
      /></ElSelect>
      <template #footer
        ><ElButton @click="publishVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="savePublish"
          >保存发布范围</ElButton
        ></template
      >
    </ArtDialog>

    <ArtDialog v-model="testVisible" title="连接测试结果" width="540px">
      <ElResult
        :icon="testResult?.success ? 'success' : 'error'"
        :title="
          testResult?.success
            ? testResult.validatedOnly
              ? '配置校验通过'
              : '连接成功'
            : '连接失败'
        "
        :sub-title="
          testResult?.errorMessage ||
          (testResult?.validatedOnly ? 'stdio 配置已校验，实际连接由 Desktop 在本机建立' : '')
        "
      >
        <template #extra
          ><div v-if="testResult" class="text-sm text-g-500"
            >耗时 {{ testResult.durationMs }} ms<span v-if="testResult.serverName">
              · {{ testResult.serverName
              }}<template v-if="testResult.serverVersion">
                {{ testResult.serverVersion }}</template
              ></span
            ></div
          ></template
        >
      </ElResult>
    </ArtDialog>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules, ElTag } from 'element-plus'
  import { computed, h, onMounted, reactive, ref } from 'vue'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import {
    writeMcpServiceSecrets,
    createMcpService,
    fetchMcpArtifact,
    deleteMcpService,
    fetchMcpServiceDetail,
    fetchMcpServiceList,
    testMcpServiceConnection,
    exportMcpServiceConfig,
    updateMcpService,
    updateMcpServiceDepartments,
    updateMcpServiceStatus
  } from '@/api/mcp-service'
  import { fetchDepartmentOptions } from '@/api/department'
  import {
    mcpConnectionTypeLabel,
    mcpServiceStatusLabel,
    mcpServiceStatusTagType
  } from '@/enums/mcpServiceEnum'
  import { formatDateTime } from '@/utils/dateTime'
  import { useTableColumns } from '@/hooks/core/useTableColumns'

  import ArtifactPicker from './artifact-picker.vue'
  import {
    applyServerFieldIssues,
    handleResourceConflict,
    parseStringMap,
    showResourceError
  } from '@/utils/resourceConfig'
  defineOptions({ name: 'ServiceCatalog' })
  const showSearchBar = ref(true)
  const loading = ref(false)
  const saving = ref(false)
  const items = ref<Api.McpService.Item[]>([])
  const departments = ref<Api.Department.Option[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const searchForm = reactive({
    search: '',
    status: undefined as Api.McpService.Status | undefined,
    departmentId: ''
  })
  const searchItems = computed(() => [
    {
      label: '服务',
      key: 'search',
      type: 'input',
      span: 5,
      labelWidth: 60,
      placeholder: '输入名称或编码',
      props: { clearable: true }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      span: 4,
      labelWidth: 60,
      props: {
        clearable: true,
        placeholder: '全部状态',
        options: [
          { label: '启用', value: 'active' },
          { label: '停用', value: 'disabled' }
        ]
      }
    },
    {
      label: '部门',
      key: 'departmentId',
      type: 'select',
      span: 5,
      labelWidth: 60,
      props: {
        clearable: true,
        placeholder: '全部部门',
        options: departments.value.map((item) => ({ label: item.name, value: item.id }))
      }
    }
  ])
  const pickerVisible = ref(false),
    editVersion = ref(0),
    publishVersion = ref(0),
    connectTimeoutMs = ref(10000),
    remoteSnapshot = ref('')
  const editorVisible = ref(false)
  const editing = ref(false)
  const editId = ref('')
  const formRef = ref<FormInstance>()
  const detailVisible = ref(false)
  const detailItem = ref<Api.McpService.Detail>()
  const detailPackage = ref<Api.McpService.Artifact>()
  const form = reactive({
    artifact: undefined as Api.McpService.Artifact | undefined,
    code: '',
    name: '',
    description: '',
    connectionType: 'http' as Api.McpService.ConnectionType,
    status: 'disabled' as Api.McpService.Status,
    enterpriseJwtVerified: false,
    remark: '',
    url: '',
    transport: 'streamable_http' as Api.McpService.HttpConnection['transport'],
    authType: 'none' as Api.McpService.HttpConnection['authType'],
    headersText: '{}',
    timeoutSeconds: 10,
    toolTimeoutSeconds: 120
  })
  const rules: FormRules = {
    artifact: [{ required: true, message: '请选择或上传程序包', trigger: 'change' }],
    name: [
      { required: true, whitespace: true, message: '请输入名称', trigger: 'blur' },
      { min: 1, max: 100, message: '名称最多 100 个字符', trigger: 'blur' }
    ],
    code: [
      {
        pattern: /^[A-Za-z0-9-]{1,50}$/,
        message: '编码仅支持字母、数字和短横线，最多 50 位',
        trigger: 'blur'
      }
    ],
    url: [
      {
        validator: (_r, value, callback) =>
          form.connectionType === 'http' && !value?.trim()
            ? callback(new Error('请输入服务地址'))
            : callback(),
        trigger: 'blur'
      }
    ],
    headersText: [
      {
        validator: (_r, value, callback) => {
          try {
            const headers = parseObject(value || '{}', '普通 Headers')
            const protectedNames = ['x-yzcode-authorization']
            if (Object.keys(headers).some((key) => protectedNames.includes(key.toLowerCase())))
              callback(new Error('普通 Headers 不能覆盖 X-YZCode-Authorization'))
            else callback()
          } catch (error) {
            callback(error instanceof Error ? error : new Error('Headers JSON 格式不正确'))
          }
        },
        trigger: 'blur'
      }
    ]
  }
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: '名称', minWidth: 170, showOverflowTooltip: true },
    { prop: 'code', label: '编码', minWidth: 150, showOverflowTooltip: true },
    {
      prop: 'connectionType',
      label: '连接',
      width: 120,
      formatter: (row: Api.McpService.Item) => mcpConnectionTypeLabel[row.connectionType]
    },
    {
      prop: 'departmentIds',
      label: '发布部门',
      showOverflowTooltip: true,
      minWidth: 180,
      formatter: (row: Api.McpService.Item) =>
        row.departmentIds
          .map((id) => departments.value.find((d) => d.id === id)?.name || id)
          .join('、') || '未发布'
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.McpService.Item) =>
        h(
          ElTag,
          { type: mcpServiceStatusTagType[row.status] },
          () => mcpServiceStatusLabel[row.status]
        )
    },
    {
      prop: 'createdAt',
      label: '创建时间',
      minWidth: 180,
      formatter: (row: Api.McpService.Item) => formatDateTime(row.createdAt)
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.McpService.Item) =>
        h(ArtButtonMore, {
          list: getRowActions(row),
          onClick: (item: ButtonMoreItem) => handleRowAction(row, String(item.key))
        })
    }
  ])
  const publishVisible = ref(false)
  const publishId = ref('')
  const publishDepartmentIds = ref<string[]>([])
  const testVisible = ref(false)
  const testResult = ref<Api.McpService.ConnectionTest>()
  function selectArtifact(artifact: Api.McpService.Artifact) {
    form.artifact = artifact
    pickerVisible.value = false
    formRef.value?.clearValidate('artifact')
  }
  async function loadArtifact(item: Api.McpService.Detail) {
    if (item.connectionType !== 'stdio') return
    const id = (item.connection as Api.McpService.StdioConnection).artifactId
    return id ? (await fetchMcpArtifact(id)).artifact : undefined
  }
  let dialogRequest = 0
  function freshForm() {
    pickerVisible.value = false
    form.artifact = undefined
    Object.assign(form, {
      code: '',
      name: '',
      description: '',
      connectionType: 'http',
      status: 'disabled',
      enterpriseJwtVerified: false,
      remark: '',
      url: '',
      transport: 'streamable_http',
      authType: 'none',
      headersText: '{}',
      timeoutSeconds: 10,
      toolTimeoutSeconds: 120
    })
  }
  let listRequest = 0
  async function loadItems() {
    const current = ++listRequest
    loading.value = true
    try {
      const result = await fetchMcpServiceList({
        page: page.value,
        pageSize: pageSize.value,
        search: searchForm.search || undefined,
        status: searchForm.status,
        departmentId: searchForm.departmentId || undefined
      })
      if (current !== listRequest) return
      items.value = result.items
      total.value = result.pagination.total
    } finally {
      if (current === listRequest) loading.value = false
    }
  }
  function applySearch() {
    page.value = 1
    loadItems()
  }
  function resetSearch() {
    searchForm.search = ''
    searchForm.status = undefined
    searchForm.departmentId = ''
    applySearch()
  }
  function getRowActions(row: Api.McpService.Item): ButtonMoreItem[] {
    return [
      { key: 'detail', label: '查看详情', icon: 'ri:eye-line' },
      { key: 'edit', label: '编辑', icon: 'ri:edit-2-line' },
      ...(row.connectionType === 'http'
        ? [
            { key: 'secrets', label: '秘密维护', icon: 'ri:key-line' },
            { key: 'export', label: '导出配置', icon: 'ri:download-line' }
          ]
        : []),
      { key: 'publish', label: '部门发布', icon: 'ri:share-line' },
      {
        key: 'test',
        label: row.connectionType === 'http' ? '连接测试' : '配置校验',
        icon: 'ri:link'
      },
      {
        key: 'status',
        label: row.status === 'active' ? '停用' : '启用',
        icon: row.status === 'active' ? 'ri:pause-circle-line' : 'ri:play-circle-line'
      },
      { key: 'delete', label: '删除', icon: 'ri:delete-bin-line', color: 'var(--el-color-danger)' }
    ]
  }
  async function handleRowAction(row: Api.McpService.Item, action: string) {
    try {
      if (action === 'secrets') return await openSecrets(row)
      if (action === 'export') return await openExport(row)
      if (action === 'detail') return await showDetail(row)
      if (action === 'edit') return await openEdit(row)
      if (action === 'publish') return await openPublish(row)
      if (action === 'test') return await runConnectionTest(row)
      if (action === 'status') return await toggleStatus(row)
      if (action === 'delete') return await removeItem(row)
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') await operationError(error)
    }
  }
  function changePage(value: number) {
    page.value = value
    loadItems()
  }
  function changePageSize(value: number) {
    page.value = 1
    pageSize.value = value
    loadItems()
  }
  function openCreate() {
    dialogRequest++
    freshForm()
    remoteSnapshot.value = ''
    connectTimeoutMs.value = 10000
    editing.value = false
    editorVisible.value = true
  }
  async function openEdit(row: Api.McpService.Item) {
    const request = ++dialogRequest
    const item = (await fetchMcpServiceDetail(row.id)).mcpService
    const artifact = await loadArtifact(item)
    if (request !== dialogRequest) return
    freshForm()
    form.artifact = artifact
    remoteSnapshot.value = ''
    editing.value = true
    editId.value = item.id
    editVersion.value = item.version
    connectTimeoutMs.value = item.clientOptions?.connectTimeoutMs || 10000
    Object.assign(form, {
      code: item.code,
      name: item.name,
      description: item.description || '',
      connectionType: item.connectionType,
      enterpriseJwtVerified: item.enterpriseJwtVerified,
      remark: item.remark || ''
    })
    if (item.connectionType === 'http') {
      const c = item.connection as Api.McpService.HttpConnection
      Object.assign(form, {
        url: c.url,
        transport: c.transport,
        authType: c.authType,
        headersText: JSON.stringify(c.headers || {}, null, 2),
        timeoutSeconds: c.timeoutSeconds || 10,
        toolTimeoutSeconds: c.toolTimeoutSeconds || 120
      })
    }
    editorVisible.value = true
  }
  function parseObject(value: string, label: string): Record<string, string> {
    if (!value.trim()) return {}
    const parsed = JSON.parse(value)
    if (
      !parsed ||
      Array.isArray(parsed) ||
      typeof parsed !== 'object' ||
      Object.values(parsed).some((v) => typeof v !== 'string')
    )
      throw new Error(`${label} 必须是字符串值组成的 JSON 对象`)
    return parsed
  }
  function safeConnectionSummary(item: Api.McpService.Detail): string {
    const connection = { ...item.connection } as Record<string, unknown>
    delete connection.secretHeaders
    return JSON.stringify(connection, null, 2)
  }
  function checkHeaders(headers: Record<string, string>, secret = false) {
    const names = Object.keys(headers).map((name) => name.toLowerCase())
    if (new Set(names).size !== names.length) throw new Error('Header 名称不能大小写重复')
    if (
      names.some((name) =>
        [
          'x-yzcode-authorization',
          'host',
          'content-length',
          'connection',
          'transfer-encoding',
          'mcp-session-id',
          'mcp-protocol-version'
        ].includes(name)
      )
    )
      throw new Error('不能覆盖保留 Header')
    if (!secret && names.some((name) => name === 'authorization' || /api[-_]?key/.test(name)))
      throw new Error('认证 Header 请通过秘密维护保存')
  }
  function makeConnection(): Api.McpService.StdioConnection | Api.McpService.HttpConnection {
    if (form.connectionType === 'stdio') {
      if (!form.artifact) throw new Error('请选择或上传程序包')
      return { artifactId: form.artifact.id }
    }
    const url = new URL(form.url.trim())
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password)
      throw new Error('服务地址必须为不含用户名密码的 HTTP/HTTPS URL')
    const headers = parseStringMap(form.headersText, '普通 Headers')
    checkHeaders(headers)
    return {
      url: form.url.trim(),
      transport: form.transport,
      authType: form.authType,
      headers,
      timeoutSeconds: form.timeoutSeconds,
      toolTimeoutSeconds: form.toolTimeoutSeconds
    }
  }
  async function saveItem() {
    if (saving.value) return
    if (!(await formRef.value?.validate().catch(() => false))) return
    saving.value = true
    try {
      const input = {
        name: form.name.trim(),
        description: form.description,
        connection: makeConnection(),
        enterpriseJwtVerified: form.enterpriseJwtVerified,
        ...(form.connectionType === 'http'
          ? { clientOptions: { connectTimeoutMs: connectTimeoutMs.value } }
          : {}),
        remark: form.remark || null
      }
      if (editing.value)
        await updateMcpService(editId.value, { ...input, expectedVersion: editVersion.value })
      else
        await createMcpService({
          ...input,
          code: form.code.trim() || undefined,
          connectionType: form.connectionType,
          departmentIds: []
        })
      ElMessage.success('配置已保存')
      editorVisible.value = false
      await loadItems()
    } catch (error) {
      applyServerFieldIssues(formRef.value, error)
      if (
        !(await handleResourceConflict(error, async () => {
          remoteSnapshot.value = JSON.stringify(
            (await fetchMcpServiceDetail(editId.value)).mcpService,
            null,
            2
          )
        }))
      )
        resourceError(error)
    } finally {
      saving.value = false
    }
  }
  async function showDetail(row: Api.McpService.Item) {
    const request = ++dialogRequest
    const item = (await fetchMcpServiceDetail(row.id)).mcpService
    const artifact = await loadArtifact(item)
    if (request !== dialogRequest) return
    detailPackage.value = artifact
    detailItem.value = item
    detailVisible.value = true
  }
  async function openPublish(row: Api.McpService.Item) {
    const detail = await fetchMcpServiceDetail(row.id)
    if (!detail.mcpService.enterpriseJwtVerified) {
      ElMessage.warning('确认目标服务支持企业 JWT/JWKS 验签后才能发布')
      return
    }
    remoteSnapshot.value = ''
    publishId.value = row.id
    publishVersion.value = detail.mcpService.version
    publishDepartmentIds.value = [...detail.mcpService.departmentIds]
    publishVisible.value = true
  }
  async function savePublish() {
    saving.value = true
    try {
      await updateMcpServiceDepartments(
        publishId.value,
        publishVersion.value,
        publishDepartmentIds.value
      )
      ElMessage.success('部门发布范围已更新')
      publishVisible.value = false
      await loadItems()
    } catch (error) {
      if (
        !(await handleResourceConflict(error, async () => {
          remoteSnapshot.value = JSON.stringify(
            (await fetchMcpServiceDetail(publishId.value)).mcpService,
            null,
            2
          )
        }))
      )
        resourceError(error)
    } finally {
      saving.value = false
    }
  }
  async function toggleStatus(row: Api.McpService.Item) {
    const next: Api.McpService.Status = row.status === 'active' ? 'disabled' : 'active'
    if (next === 'active') {
      const detail = await fetchMcpServiceDetail(row.id)
      if (!detail.mcpService.enterpriseJwtVerified) {
        ElMessage.warning('该目录项尚未确认企业 JWT/JWKS 验签，请先编辑并确认')
        return
      }
    }
    await ElMessageBox.confirm(
      next === 'active'
        ? '启用后已发布部门的员工可发现该目录项。继续吗？'
        : '停用后员工将无法使用该目录项。继续吗？',
      '确认'
    )
    await updateMcpServiceStatus(row.id, row.version, next)
    ElMessage.success('状态已更新')
    await loadItems()
  }
  async function removeItem(row: Api.McpService.Item) {
    await ElMessageBox.confirm(
      `确定删除“${row.name}”吗？需先解除部门发布和智能体引用。`,
      '删除目录项',
      { type: 'warning' }
    )
    await deleteMcpService(row.id, row.version)
    ElMessage.success('目录项已删除')
    await loadItems()
  }
  async function runConnectionTest(row: Api.McpService.Item) {
    try {
      testResult.value = await testMcpServiceConnection(row.id)
    } catch (error) {
      const payload = (error as { data?: unknown }).data
      const body =
        payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : undefined
      const result =
        body?.data && typeof body.data === 'object'
          ? (body.data as Partial<Api.McpService.ConnectionTest>)
          : undefined
      testResult.value =
        result && typeof result.success === 'boolean'
          ? {
              success: result.success,
              durationMs: result.durationMs || 0,
              serverName: result.serverName ?? null,
              serverVersion: result.serverVersion ?? null,
              errorCode: result.errorCode ?? null,
              errorMessage:
                result.errorMessage || (body?.msg as string | undefined) || '连接测试失败'
            }
          : {
              success: false,
              durationMs: 0,
              serverName: null,
              serverVersion: null,
              errorCode: null,
              errorMessage: error instanceof Error ? error.message : '连接测试失败'
            }
    }
    testVisible.value = true
  }
  const resourceError = showResourceError
  async function operationError(error: unknown) {
    if (!(await handleResourceConflict(error, loadItems))) resourceError(error)
  }
  const secretVisible = ref(false),
    secretItem = ref<Api.McpService.Detail>()
  const secretRows = ref<
    Array<{ name: string; value: string; configured: boolean; clear: boolean }>
  >([])
  function resetSecretDialog() {
    secretRows.value = []
    secretItem.value = undefined
    remoteSnapshot.value = ''
  }
  function resetSecretRows() {
    const configured = secretItem.value?.secretFields
    secretRows.value = Object.entries(configured || {})
      .filter(([, value]) => value)
      .map(([name]) => ({ name, value: '', configured: true, clear: false }))
  }
  async function openSecrets(row: Api.McpService.Item) {
    secretItem.value = (await fetchMcpServiceDetail(row.id)).mcpService
    remoteSnapshot.value = ''
    resetSecretRows()
    secretVisible.value = true
  }
  async function saveSecrets() {
    if (!secretItem.value) return
    saving.value = true
    try {
      const values: Record<string, string> = {},
        clearNames: string[] = []
      const names = new Set<string>()
      for (const entry of secretRows.value) {
        const name = entry.name.trim()
        if (!name) {
          if (entry.value) throw new Error('请填写秘密字段名')
          continue
        }
        const normalized = name.toLowerCase()
        if (names.has(normalized)) throw new Error('秘密字段名不能重复')
        names.add(normalized)
        if (entry.clear) clearNames.push(name)
        else if (entry.value) values[name] = entry.value
      }
      {
        if (
          (secretItem.value.connection as Api.McpService.HttpConnection).authType === 'none' &&
          Object.keys(values).length
        )
          throw new Error('无认证模式不能写入秘密 Header')
        checkHeaders(values, true)
        const headers = (secretItem.value.connection as Api.McpService.HttpConnection).headers || {}
        const ordinary = Object.keys(headers).map((name) => name.toLowerCase())
        if (Object.keys(values).some((name) => ordinary.includes(name.toLowerCase())))
          throw new Error('秘密头与普通头不能重名')
      }
      await writeMcpServiceSecrets(secretItem.value.id, {
        expectedVersion: secretItem.value.version,
        clearNames,
        secretHeaders: values
      })
      ElMessage.success('秘密配置已更新')
      secretVisible.value = false
      secretRows.value = []
      await loadItems()
    } catch (error) {
      if (
        !(await handleResourceConflict(error, async () => {
          remoteSnapshot.value = JSON.stringify(
            (await fetchMcpServiceDetail(secretItem.value!.id)).mcpService,
            null,
            2
          )
        }))
      )
        resourceError(error)
    } finally {
      saving.value = false
    }
  }
  const exportVisible = ref(false),
    exportItem = ref<Api.McpService.Item>(),
    exportTarget = ref<'generic' | 'claude' | 'cursor' | 'vscode'>('generic')
  function openExport(row: Api.McpService.Item) {
    exportItem.value = row
    exportTarget.value = 'generic'
    exportVisible.value = true
  }
  async function downloadConfig() {
    if (!exportItem.value) return
    saving.value = true
    try {
      const blob = await exportMcpServiceConfig(exportItem.value.id, exportTarget.value)
      const href = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = href
      anchor.download =
        'mcp-' +
        exportItem.value.code.replace(/[^a-zA-Z0-9_-]/g, '_') +
        '-' +
        exportTarget.value +
        '.json'
      anchor.click()
      setTimeout(() => URL.revokeObjectURL(href), 1000)
      exportVisible.value = false
    } catch (error) {
      resourceError(error)
    } finally {
      saving.value = false
    }
  }
  onMounted(async () => {
    const result = await fetchDepartmentOptions()
    departments.value = result.items
    await loadItems()
  })
</script>
