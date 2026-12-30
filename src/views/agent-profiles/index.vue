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
      <ElAlert v-if="loadError" :title="loadError" type="error" :closable="false" class="mb-3" />
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadItems"
      >
        <template #left
          ><ElButton type="primary" @click="openCreate" v-ripple>新增智能体</ElButton></template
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
      :title="editing ? '编辑智能体' : '新增智能体'"
      width="820px"
      destroy-on-close
    >
      <ElAlert
        v-if="remoteSnapshot"
        title="配置已变化，本地输入已保留。请对照最新详情，关闭后重新编辑。"
        type="warning"
        :closable="false"
      />
      <pre v-if="remoteSnapshot" class="max-h-48 overflow-auto">{{ remoteSnapshot }}</pre
      ><ElForm ref="formRef" :model="form" :rules="rules" label-width="120px">
        <ElFormItem label="名称" prop="name"
          ><ElInput v-model="form.name" :disabled="editing" maxlength="50"
        /></ElFormItem>
        <ElFormItem label="颜色标记">
          <div class="agent-color-picker">
            <button
              v-for="item in agentColorOptions"
              :key="item.value"
              type="button"
              class="agent-color-dot"
              :class="{ 'is-selected': form.color === item.value }"
              :style="{ backgroundColor: agentColorHex[item.value] }"
              :aria-label="item.label"
              @click="form.color = item.value"
            />
          </div>
        </ElFormItem>
        <ElFormItem label="说明" prop="description"
          ><ElInput
            v-model="form.description"
            type="textarea"
            :rows="2"
            maxlength="500"
            show-word-limit
        /></ElFormItem>
        <ElDivider content-position="left">模型策略</ElDivider>
        <ElFormItem label="模型模式"
          ><ElRadioGroup v-model="modelMode"
            ><ElRadio value="inherit">继承当前会话</ElRadio
            ><ElRadio value="fixed">固定模型</ElRadio></ElRadioGroup
          ></ElFormItem
        >
        <template v-if="modelMode === 'fixed'">
          <ElFormItem label="模型" prop="modelCatalogId">
            <ElSelect v-model="form.modelCatalogId" class="w-full" filterable>
              <ElOption
                v-for="model in models"
                :key="model.id"
                :label="model.displayName"
                :value="model.id"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="模型协议" prop="apiType">
            <ElSelect v-model="form.apiType" class="w-full">
              <ElOption
                v-for="apiType in selectedModel?.apiTypes || []"
                :key="apiType"
                :label="apiType"
                :value="apiType"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="推理等级">
            <ElSelect
              v-model="form.reasoningLevel"
              class="w-full"
              clearable
              :disabled="!reasoningLevels.length"
            >
              <ElOption
                v-for="level in reasoningLevels"
                :key="level"
                :label="level"
                :value="level"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="最大输出 Token">
            <ElInputNumber
              v-model="form.maxOutputTokens"
              :disabled="!selectedModelConfig?.optionSpecs?.maxOutputTokens"
              :min="1"
              :max="maxOutputTokensLimit"
            />
          </ElFormItem>
        </template>
        <ElDivider content-position="left">工具和 MCP 策略</ElDivider>
        <ElFormItem label="可用工具模式"
          ><ElSelect v-model="toolMode" class="w-full"
            ><ElOption label="默认所有权限" value="inherit" /><ElOption
              label="自定义可用工具"
              value="allowlist" /></ElSelect
        ></ElFormItem>
        <ElFormItem v-if="toolMode === 'allowlist'" label="可用工具" prop="allowedBuiltInTools"
          ><ElCheckboxGroup v-model="form.allowedBuiltInTools" class="agent-tool-grid"
            ><ElCheckbox
              v-for="tool in capabilities?.builtInTools || []"
              :key="tool"
              :value="tool"
              >{{ tool }}</ElCheckbox
            ></ElCheckboxGroup
          ></ElFormItem
        >
        <ElFormItem label="MCP 策略"
          ><ElRadioGroup v-model="mcpMode"
            ><ElRadio value="none">不继承 MCP</ElRadio
            ><ElRadio value="references">引用指定 MCP</ElRadio></ElRadioGroup
          ></ElFormItem
        >
        <template v-if="mcpMode === 'references'"
          ><ElFormItem label="MCP 服务" prop="mcpIds"
            ><ElSelect v-model="form.mcpIds" multiple class="w-full" placeholder="选择 MCP 服务"
              ><ElOption
                v-for="mcp in mcps"
                :key="mcp.id"
                :label="`${mcp.name}（${mcp.status === 'active' ? '启用' : '停用'}）`"
                :value="mcp.id" /></ElSelect></ElFormItem
          ><div v-for="id in form.mcpIds" :key="id"
            ><ElFormItem :label="mcps.find((mcp) => mcp.id === id)?.name || id"
              ><ElRadioGroup v-model="referenceFor(id).mode"
                ><ElRadio value="all">所有工具</ElRadio
                ><ElRadio value="allowlist">指定工具</ElRadio></ElRadioGroup
              ></ElFormItem
            ><ElFormItem v-if="referenceFor(id).mode === 'allowlist'" label="工具名称"
              ><ElInput
                v-model="referenceFor(id).text"
                type="textarea"
                placeholder="每行一个上游原始工具名称" /></ElFormItem></div
        ></template>
        <ElDivider content-position="left">系统提示词与发布</ElDivider>
        <ElFormItem label="系统提示词" prop="systemPrompt"
          ><ElInput
            v-model="form.systemPrompt"
            type="textarea"
            :rows="5"
            maxlength="100000"
            show-word-limit
            placeholder="描述这个智能体的角色、边界和规则..."
          /><div class="mt-1 text-xs text-g-500"
            >将下发到员工设备，请勿在提示词中保存密钥或凭据。</div
          ></ElFormItem
        >
        <ElFormItem label="注入项目指令"><ElSwitch v-model="form.injectAgentsMd" /></ElFormItem>
        <ElFormItem label="部门发布" prop="departmentIds">
          <ElSelect
            v-model="form.departmentIds"
            multiple
            clearable
            filterable
            class="w-full"
            placeholder="选择可见部门"
          >
            <ElOption v-for="dep in departments" :key="dep.id" :label="dep.name" :value="dep.id" />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="saveItem">保存</ElButton></template
      >
    </ArtDialog>

    <ArtDialog v-model="detailVisible" title="智能体详情" width="700px"
      ><ElDescriptions v-if="detail" :column="2" border
        ><ElDescriptionsItem label="名称">{{ detail.name }}</ElDescriptionsItem
        ><ElDescriptionsItem label="状态">{{ agentStatusLabel[detail.status] }}</ElDescriptionsItem
        ><ElDescriptionsItem label="版本">{{ detail.version }}</ElDescriptionsItem
        ><ElDescriptionsItem label="说明" :span="2">{{
          detail.description || '—'
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="系统提示词" :span="2">
          <pre class="max-h-72 overflow-auto whitespace-pre-wrap break-words">{{
            detail.systemPrompt
          }}</pre></ElDescriptionsItem
        ><ElDescriptionsItem label="模型策略">{{
          JSON.stringify(detail.modelPolicy)
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="内置工具策略">{{
          JSON.stringify(detail.toolPolicy)
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="MCP 策略" :span="2">{{
          JSON.stringify(detail.mcpPolicy)
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="发布部门" :span="2">{{
          departmentNames(detail.departmentIds)
        }}</ElDescriptionsItem></ElDescriptions
      ></ArtDialog
    >

    <ArtDialog v-model="publishVisible" title="部门发布" width="520px"
      ><p class="mb-4 text-sm text-g-500"
        >只可选择已启用部门。发布前请检查智能体依赖和目标部门的 MCP 授权。</p
      ><pre v-if="remoteSnapshot" class="max-h-48 overflow-auto">{{ remoteSnapshot }}</pre
      ><ElSelect v-model="publishDepartmentIds" multiple clearable class="w-full"
        ><ElOption
          v-for="dep in departments"
          :key="dep.id"
          :label="dep.name"
          :value="dep.id" /></ElSelect
      ><template #footer
        ><ElButton @click="publishVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="savePublish"
          >保存发布范围</ElButton
        ></template
      ></ArtDialog
    >

    <ArtDialog v-model="validationVisible" title="静态校验结果" width="680px"
      ><ElResult
        :icon="validation?.valid ? 'success' : 'warning'"
        :title="validation?.valid ? '配置依赖校验通过' : '发现配置问题'"
        sub-title="静态校验不执行模型、MCP 工具或 Desktop 进程。"
      /><ElAlert
        v-for="(item, index) in validation?.errors || []"
        :key="index"
        class="mb-2"
        type="error"
        :closable="false"
        :title="`${item.path}：${item.message}`"
      /><ElAlert
        v-for="(item, index) in validation?.warnings || []"
        :key="`w-${index}`"
        class="mb-2"
        type="warning"
        :closable="false"
        :title="item"
      /><div
        v-for="coverage in validation?.dependencyCoverage || []"
        :key="coverage.departmentId"
        class="mt-2 text-sm"
        >部门
        {{
          departments.find((dep) => dep.id === coverage.departmentId)?.name ||
          coverage.departmentId
        }}：{{
          coverage.missingMcpIds.length
            ? `缺少 MCP ${coverage.missingMcpIds.join('、')}`
            : 'MCP 覆盖完整'
        }}</div
      ></ArtDialog
    >
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules, ElTag } from 'element-plus'
  import { computed, h, onMounted, reactive, ref, watch } from 'vue'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import {
    fetchAgentProfileCapabilities,
    fetchAgentProfileDetail,
    fetchAgentProfileList,
    createAgentProfile,
    updateAgentProfile,
    updateAgentProfileStatus,
    updateAgentProfileDepartments,
    deleteAgentProfile,
    validateAgentProfile,
    fetchMcpServiceList
  } from '@/api/mcp-service'
  import { fetchDepartmentOptions } from '@/api/department'
  import {
    fetchModels,
    fetchPublishedModel,
    type ModelItem,
    type PublishedModelConfig
  } from '@/api/model-catalog'
  import {
    agentColorHex,
    agentColorOptions,
    agentStatusLabel,
    agentStatusTagType
  } from '@/enums/mcpServiceEnum'
  import {
    applyServerFieldIssues,
    handleResourceConflict,
    showResourceError
  } from '@/utils/resourceConfig'

  defineOptions({ name: 'AgentProfileList' })
  type AgentItem = Api.AgentProfile.Item
  const loading = ref(false),
    saving = ref(false),
    page = ref(1),
    pageSize = ref(20),
    total = ref(0)
  const items = ref<AgentItem[]>([]),
    departments = ref<Api.Department.Option[]>([]),
    mcps = ref<Api.McpService.Item[]>([]),
    models = ref<ModelItem[]>([])
  const capabilities = ref<Api.AgentProfile.Capability>()
  const loadError = ref('')
  const showSearchBar = ref(true)
  const searchForm = reactive({
    search: '',
    status: undefined as Api.AgentProfile.Status | undefined,
    departmentId: ''
  })
  const searchItems = computed(() => [
    {
      label: '智能体',
      key: 'search',
      type: 'input',
      span: 7,
      labelWidth: 70,
      placeholder: '输入智能体名称',
      props: { clearable: true }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      span: 5,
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
      span: 6,
      labelWidth: 60,
      props: {
        clearable: true,
        placeholder: '全部部门',
        options: departments.value.map((dep) => ({ label: dep.name, value: dep.id }))
      }
    }
  ])
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: '名称', minWidth: 160 },
    { prop: 'description', label: '说明', minWidth: 200, showOverflowTooltip: true },
    {
      prop: 'modelPolicy',
      label: '模型',
      minWidth: 130,
      formatter: (row: AgentItem) => modelLabel(row)
    },
    {
      prop: 'departmentIds',
      label: '发布部门',
      minWidth: 160,
      formatter: (row: AgentItem) => departmentNames(row.departmentIds)
    },
    {
      prop: 'status',
      label: '状态',
      width: 90,
      formatter: (row: AgentItem) =>
        h(ElTag, { type: agentStatusTagType[row.status] }, () => agentStatusLabel[row.status])
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: AgentItem) =>
        h(ArtButtonMore, {
          list: getActions(row),
          onClick: (action: ButtonMoreItem) => onAction(row, String(action.key))
        })
    }
  ])
  function departmentNames(ids: string[]) {
    return (
      ids.map((id) => departments.value.find((dep) => dep.id === id)?.name || id).join('、') ||
      '未发布'
    )
  }
  function modelLabel(row: AgentItem) {
    const policy = row.modelPolicy
    return policy.mode === 'inherit'
      ? '继承会话'
      : models.value.find((model) => model.id === policy.modelCatalogId)?.displayName ||
          policy.modelCatalogId
  }
  async function loadItems() {
    loading.value = true
    loadError.value = ''
    try {
      const result = await fetchAgentProfileList({
        page: page.value,
        pageSize: pageSize.value,
        search: searchForm.search || undefined,
        status: searchForm.status,
        departmentId: searchForm.departmentId || undefined
      })
      items.value = result.items
      total.value = result.pagination.total
    } catch (error) {
      loadError.value = error instanceof Error ? error.message : '智能体列表加载失败，请刷新重试'
    } finally {
      loading.value = false
    }
  }
  function applySearch() {
    page.value = 1
    void loadItems()
  }
  function resetSearch() {
    searchForm.search = ''
    searchForm.status = undefined
    searchForm.departmentId = ''
    applySearch()
  }
  function changePage(value: number) {
    page.value = value
    void loadItems()
  }
  function changePageSize(value: number) {
    pageSize.value = value
    page.value = 1
    void loadItems()
  }
  const references = ref<Array<{ mcpServiceId: string; mode: 'all' | 'allowlist'; text: string }>>(
    []
  )
  function referenceFor(id: string) {
    let entry = references.value.find((item) => item.mcpServiceId === id)
    if (!entry) {
      entry = { mcpServiceId: id, mode: 'all', text: '' }
      references.value.push(entry)
    }
    return entry
  }
  const editVersion = ref(0),
    publishVersion = ref(0),
    remoteSnapshot = ref('')
  const editorVisible = ref(false),
    editing = ref(false),
    editId = ref(''),
    formRef = ref<FormInstance>()
  const modelMode = ref<'inherit' | 'fixed'>('inherit'),
    toolMode = ref<'inherit' | 'allowlist'>('inherit'),
    mcpMode = ref<'none' | 'references'>('none')
  const form = reactive({
    name: '',
    description: '',
    systemPrompt: '',
    modelCatalogId: '',
    apiType: '' as Api.AgentProfile.ModelApiType | '',
    reasoningLevel: '',
    maxOutputTokens: undefined as number | undefined,
    allowedBuiltInTools: [] as string[],
    mcpIds: [] as string[],
    injectAgentsMd: true,
    color: 'blue' as Api.AgentProfile.Color,
    departmentIds: [] as string[]
  })
  const selectedModel = computed(() =>
    models.value.find((model) => model.id === form.modelCatalogId)
  )
  const selectedModelConfig = ref<PublishedModelConfig | null>(null)
  watch(
    () => [form.modelCatalogId, form.apiType] as const,
    async ([modelId, apiType], _previous, onCleanup) => {
      let cancelled = false
      onCleanup(() => {
        cancelled = true
      })
      selectedModelConfig.value = null
      if (!modelId || !apiType) return
      try {
        const result = await fetchPublishedModel(modelId)
        if (cancelled) return
        selectedModelConfig.value =
          result.model.modelConfigByApiType?.[apiType] || result.model.modelConfig
      } catch {
        if (!cancelled) selectedModelConfig.value = null
      }
    },
    { immediate: true }
  )
  const reasoningLevels = computed(
    () => selectedModelConfig.value?.optionSpecs?.reasoningLevel?.values || []
  )
  const maxOutputTokensLimit = computed(
    () => selectedModelConfig.value?.optionSpecs?.maxOutputTokens?.max || Number.MAX_SAFE_INTEGER
  )
  const rules: FormRules = {
    name: [
      { required: true, message: '请输入名称', trigger: 'blur' },
      {
        pattern: /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/,
        message: '使用 3–50 位小写字母、数字或短横线，首尾为字母或数字',
        trigger: 'blur'
      }
    ],
    description: [{ required: true, whitespace: true, message: '请输入说明', trigger: 'blur' }],
    systemPrompt: [
      { required: true, whitespace: true, message: '请输入系统提示词', trigger: 'blur' }
    ],
    modelCatalogId: [
      {
        validator: (_r, value, callback) =>
          modelMode.value === 'fixed' && !value ? callback(new Error('请选择模型')) : callback(),
        trigger: 'change'
      }
    ],
    apiType: [
      {
        validator: (_r, value, callback) =>
          modelMode.value === 'fixed' && !value
            ? callback(new Error('请选择模型协议'))
            : callback(),
        trigger: 'change'
      }
    ],
    allowedBuiltInTools: [
      {
        validator: (_r, value, callback) =>
          toolMode.value === 'allowlist' && !value?.length
            ? callback(new Error('至少选择一个内置工具'))
            : callback(),
        trigger: 'change'
      }
    ],
    mcpIds: [
      {
        validator: (_r, value, callback) =>
          mcpMode.value === 'references' && !value?.length
            ? callback(new Error('至少选择一个 MCP 服务'))
            : callback(),
        trigger: 'change'
      }
    ]
  }
  function resetForm() {
    Object.assign(form, {
      name: '',
      description: '',
      systemPrompt: '',
      modelCatalogId: '',
      apiType: '',
      reasoningLevel: '',
      maxOutputTokens: undefined,
      allowedBuiltInTools: [],
      mcpIds: [],
      injectAgentsMd: true,
      color: 'blue',
      departmentIds: []
    })
    modelMode.value = 'inherit'
    toolMode.value = 'inherit'
    mcpMode.value = 'none'
    references.value = []
    remoteSnapshot.value = ''
  }
  async function openCreate() {
    editing.value = false
    editId.value = ''
    resetForm()
    editorVisible.value = true
  }
  async function openEdit(row: AgentItem) {
    const { agentProfile } = await fetchAgentProfileDetail(row.id)
    editing.value = true
    editId.value = row.id
    resetForm()
    editVersion.value = agentProfile.version
    Object.assign(form, {
      name: agentProfile.name,
      description: agentProfile.description,
      systemPrompt: agentProfile.systemPrompt || '',
      injectAgentsMd: agentProfile.injectAgentsMd,
      color: agentProfile.color,
      departmentIds: [...agentProfile.departmentIds]
    })
    if (agentProfile.modelPolicy.mode === 'fixed') {
      modelMode.value = 'fixed'
      Object.assign(form, {
        modelCatalogId: agentProfile.modelPolicy.modelCatalogId,
        apiType: agentProfile.modelPolicy.apiType,
        reasoningLevel: agentProfile.modelPolicy.options?.reasoningLevel || '',
        maxOutputTokens: agentProfile.modelPolicy.options?.maxOutputTokens
      })
    }
    toolMode.value = agentProfile.toolPolicy.mode === 'allowlist' ? 'allowlist' : 'inherit'
    if (agentProfile.toolPolicy.mode === 'allowlist')
      form.allowedBuiltInTools = [...agentProfile.toolPolicy.allowedBuiltInTools]
    if (agentProfile.mcpPolicy.mode === 'references') {
      mcpMode.value = 'references'
      form.mcpIds = agentProfile.mcpPolicy.references.map((ref) => ref.mcpServiceId)
      references.value = agentProfile.mcpPolicy.references.map((ref) => ({
        mcpServiceId: ref.mcpServiceId,
        mode: ref.toolAccess.mode,
        text: ref.toolAccess.mode === 'allowlist' ? ref.toolAccess.toolNames.join('\n') : ''
      }))
    }
    editorVisible.value = true
  }
  function buildInput(): Api.AgentProfile.Input {
    if (modelMode.value === 'fixed') {
      if (!selectedModel.value?.apiTypes.includes(form.apiType as Api.AgentProfile.ModelApiType))
        throw new Error('请选择该模型支持的协议')
      if (form.reasoningLevel && !reasoningLevels.value.includes(form.reasoningLevel))
        throw new Error('推理等级不受当前模型协议支持，请重新选择或清空')
      if (
        form.maxOutputTokens != null &&
        (!selectedModelConfig.value?.optionSpecs?.maxOutputTokens ||
          !Number.isInteger(form.maxOutputTokens) ||
          form.maxOutputTokens < 1 ||
          form.maxOutputTokens > maxOutputTokensLimit.value)
      )
        throw new Error('最大输出 Token 不受当前模型协议支持，请调整或清空')
    }
    const modelPolicy: Api.AgentProfile.ModelPolicy =
      modelMode.value === 'inherit'
        ? { mode: 'inherit' }
        : {
            mode: 'fixed',
            modelCatalogId: form.modelCatalogId,
            apiType: form.apiType as Api.AgentProfile.ModelApiType,
            options: {
              ...(form.reasoningLevel ? { reasoningLevel: form.reasoningLevel } : {}),
              ...(form.maxOutputTokens ? { maxOutputTokens: form.maxOutputTokens } : {})
            }
          }
    const toolPolicy: Api.AgentProfile.ToolPolicy =
      toolMode.value === 'inherit'
        ? { mode: 'inherit', deniedBuiltInTools: [] }
        : {
            mode: 'allowlist',
            allowedBuiltInTools: form.allowedBuiltInTools,
            deniedBuiltInTools: []
          }
    const mcpPolicy: Api.AgentProfile.McpPolicy =
      mcpMode.value === 'none'
        ? { mode: 'none' }
        : {
            mode: 'references',
            references: form.mcpIds.map((mcpServiceId) => {
              const entry = referenceFor(mcpServiceId)
              const toolNames = entry.text
                .split(/\r?\n/)
                .map((name) => name.trim())
                .filter(Boolean)
              if (entry.mode === 'allowlist' && !toolNames.length)
                throw new Error('每个 MCP 允许清单至少填写一个工具名称')
              return {
                mcpServiceId,
                toolAccess:
                  entry.mode === 'all' ? { mode: 'all' } : { mode: 'allowlist', toolNames }
              }
            })
          }
    return {
      name: form.name.trim(),
      description: form.description.trim(),
      systemPrompt: form.systemPrompt,
      modelPolicy,
      toolPolicy,
      mcpPolicy,
      injectAgentsMd: form.injectAgentsMd,
      color: form.color,
      departmentIds: [...form.departmentIds]
    }
  }
  async function saveItem() {
    if (!(await formRef.value?.validate().catch(() => false))) return
    saving.value = true
    try {
      const input = buildInput()
      if (editing.value) {
        await updateAgentProfile(editId.value, { ...input, expectedVersion: editVersion.value })
      } else await createAgentProfile(input)
      ElMessage.success(editing.value ? '智能体已更新' : '智能体已创建')
      editorVisible.value = false
      await loadItems()
    } catch (error) {
      applyServerFieldIssues(formRef.value, error)
      if (error instanceof Error && !(error as { code?: number }).code)
        ElMessage.error(error.message)
      else if (
        !(await handleResourceConflict(error, async () => {
          const latest = (await fetchAgentProfileDetail(editId.value)).agentProfile
          remoteSnapshot.value = JSON.stringify(latest, null, 2)
        }))
      )
        showResourceError(error)
    } finally {
      saving.value = false
    }
  }
  const detailVisible = ref(false),
    detail = ref<Api.AgentProfile.Detail>()
  const publishVisible = ref(false),
    publishId = ref(''),
    publishDepartmentIds = ref<string[]>([])
  const validationVisible = ref(false),
    validation = ref<Api.AgentProfile.Validation>()
  function getActions(row: AgentItem): ButtonMoreItem[] {
    return [
      { key: 'detail', label: '查看详情', icon: 'ri:eye-line' },
      { key: 'edit', label: '编辑', icon: 'ri:edit-2-line' },
      { key: 'validate', label: '静态校验', icon: 'ri:shield-check-line' },
      { key: 'publish', label: '部门发布', icon: 'ri:share-line' },
      {
        key: 'status',
        label: row.status === 'active' ? '停用' : '启用',
        icon: row.status === 'active' ? 'ri:pause-circle-line' : 'ri:play-circle-line'
      },
      { key: 'delete', label: '删除', icon: 'ri:delete-bin-line', color: 'var(--el-color-danger)' }
    ]
  }
  async function onAction(row: AgentItem, action: string) {
    try {
      if (action === 'detail') {
        detail.value = (await fetchAgentProfileDetail(row.id)).agentProfile
        detailVisible.value = true
      } else if (action === 'edit') await openEdit(row)
      else if (action === 'validate') {
        const latest = (await fetchAgentProfileDetail(row.id)).agentProfile
        validation.value = (await validateAgentProfile(row.id, latest.version)).validation
        validationVisible.value = true
      } else if (action === 'publish') {
        const latest = (await fetchAgentProfileDetail(row.id)).agentProfile
        remoteSnapshot.value = ''
        publishId.value = row.id
        publishVersion.value = latest.version
        publishDepartmentIds.value = [...latest.departmentIds]
        publishVisible.value = true
      } else if (action === 'status') await toggleStatus(row)
      else if (action === 'delete') await removeItem(row)
    } catch (error) {
      if (
        error !== 'cancel' &&
        error !== 'close' &&
        !(await handleResourceConflict(error, loadItems))
      )
        showResourceError(error)
    }
  }
  async function toggleStatus(row: AgentItem) {
    const next: Api.AgentProfile.Status = row.status === 'active' ? 'disabled' : 'active'
    await ElMessageBox.confirm(
      next === 'active'
        ? '启用前会校验模型、工具和部门 MCP 覆盖。继续吗？'
        : '停用后已发布部门将无法使用该智能体。继续吗？',
      '确认'
    )
    try {
      await updateAgentProfileStatus(row.id, row.version, next)
      ElMessage.success('状态已更新')
      await loadItems()
    } catch (error) {
      if (!(await handleResourceConflict(error, loadItems))) showResourceError(error)
    }
  }
  async function savePublish() {
    saving.value = true
    try {
      await updateAgentProfileDepartments(
        publishId.value,
        publishVersion.value,
        publishDepartmentIds.value
      )
      ElMessage.success('发布范围已更新')
      publishVisible.value = false
      await loadItems()
    } catch (error) {
      if (
        !(await handleResourceConflict(error, async () => {
          const latest = (await fetchAgentProfileDetail(publishId.value)).agentProfile
          remoteSnapshot.value = JSON.stringify(latest, null, 2)
        }))
      )
        showResourceError(error)
    } finally {
      saving.value = false
    }
  }
  async function removeItem(row: AgentItem) {
    await ElMessageBox.confirm(`确定删除“${row.name}”吗？请先解除部门发布。`, '删除智能体', {
      type: 'warning'
    })
    try {
      await deleteAgentProfile(row.id, row.version)
      ElMessage.success('智能体已删除')
      await loadItems()
    } catch (error) {
      if (!(await handleResourceConflict(error, loadItems))) showResourceError(error)
    }
  }
  async function loadOptions() {
    const deps = await fetchDepartmentOptions()
    departments.value = deps.items
    for (let current = 1; ; current++) {
      const result = await fetchMcpServiceList({ page: current, pageSize: 100 })
      mcps.value.push(...result.items)
      if (current * 100 >= result.pagination.total) break
    }
    for (let current = 1; ; current++) {
      const result = await fetchModels({ page: current, pageSize: 100 })
      models.value.push(...result.items)
      if (current * 100 >= result.pagination.total) break
    }
  }
  onMounted(() => {
    void loadItems()
    void fetchAgentProfileCapabilities()
      .then((result) => {
        capabilities.value = result
      })
      .catch(showResourceError)
    void loadOptions().catch(showResourceError)
  })
</script>

<style scoped>
  .agent-color-picker {
    display: flex;
    gap: 8px;
    align-items: center;
    padding: 4px 6px;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
  }

  .agent-color-dot {
    width: 22px;
    height: 22px;
    padding: 0;
    cursor: pointer;
    border: 2px solid transparent;
    border-radius: 7px;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / 55%);
  }

  .agent-color-dot.is-selected {
    border-color: var(--el-text-color-primary);
    outline: 2px solid var(--el-color-primary-light-5);
    outline-offset: 1px;
  }

  .agent-tool-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
    padding: 12px 16px;
    border: 1px solid var(--el-border-color);
    border-radius: 8px;
  }

  @media (width <= 720px) {
    .agent-tool-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
