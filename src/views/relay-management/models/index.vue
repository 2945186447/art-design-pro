<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      :model-value="searchForm"
      :items="searchItems"
      :is-expand="true"
      :show-expand="false"
      @update:model-value="Object.assign(searchForm, $event)"
      @search="search"
      @reset="reset"
    />
    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadItems"
      >
        <template #left
          ><ElButton type="primary" @click="openCreate">新增模型</ElButton
          ><ElButton @click="router.push('/relay-management/config')">连接配置</ElButton
          ><ElButton :loading="syncing" @click="syncCatalog">同步模型</ElButton></template
        >
      </ArtTableHeader>
      <ArtTable
        :loading="loading"
        :data="items"
        :columns="columns"
        :pagination="{ current: page, size: pageSize, total }"
        :pagination-options="{ align: 'right' }"
        @pagination:current-change="changePage"
        @pagination:size-change="changeSize"
      />
    </ElCard>

    <ArtDialog
      v-model="visible"
      :title="editingId ? '编辑模型草稿' : '新增模型草稿'"
      width="880px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <ElAlert
        title="保存草稿不会更新线上目录；发布会更新目录并启用模型。"
        type="info"
        :closable="false"
        class="mb-3"
      />
      <ElAlert
        v-if="operationError"
        :title="operationError"
        type="error"
        :closable="false"
        class="mb-3"
      />
      <ElButton v-if="versionConflict" class="mb-3" @click="reloadDraft">
        重新加载最新草稿
      </ElButton>
      <p v-if="editingId" class="mb-3 text-sm text-g-500">
        草稿版本 {{ expectedVersion }}<span v-if="isDirty"> · 有未保存修改</span>
      </p>
      <p class="mb-3 text-sm text-g-500">
        供应商与协议在连接配置维护；能力留空使用协议默认值，明确选择“不支持”表示关闭。参数映射由后端生成。
        <ElButton link type="primary" @click="router.push('/relay-management/config')"
          >打开连接配置</ElButton
        >
      </p>
      <ElForm ref="formRef" :model="form" :rules="rules" :disabled="busy" label-width="125px">
        <ElRow :gutter="16">
          <ElCol :span="12"
            ><ElFormItem label="显示名称" prop="displayName"
              ><ElInput v-model="form.displayName" maxlength="150" /></ElFormItem
          ></ElCol>
          <ElCol :span="12"
            ><ElFormItem label="上游模型 ID" prop="model"
              ><ElInput v-model="form.model" maxlength="150" /></ElFormItem
          ></ElCol>
        </ElRow>
        <ElDivider content-position="left">模型能力覆盖</ElDivider>
        <ModelOverrides
          v-model="form.modelConfigOverrides"
          :issues="fieldIssues"
          path="modelConfigOverrides"
        />
      </ElForm>
      <ElAlert
        v-if="validation"
        class="mt-3"
        :type="validation.publishable ? 'success' : 'warning'"
        :title="
          validation.publishable
            ? isDirty
              ? '预览校验通过，保存草稿后可发布'
              : '校验通过，可以发布'
            : '当前配置不能发布'
        "
        :closable="false"
      >
        <div v-if="validation.issues.length" class="mt-2"
          ><div v-for="(issue, index) in validation.issues" :key="`${issue.path}-${index}`"
            >{{ issue.path || '配置' }} · {{ issue.code }}：{{ issue.message }}</div
          ></div
        >
      </ElAlert>
      <p v-if="validation?.connectionVersion !== undefined" class="mt-2 text-sm text-g-500"
        >本次校验使用连接版本 {{ validation.connectionVersion }}，发布时将使用当前连接配置。</p
      >
      <ElAlert
        v-if="hasConnectionIssues"
        title="连接协议配置需要调整，请打开连接配置处理后重新预览。"
        type="warning"
        :closable="false"
        class="mt-3"
      />
      <template #footer>
        <ElButton @click="visible = false">取消</ElButton>
        <ElButton :loading="previewing" :disabled="busy" @click="preview">预览校验</ElButton>
        <ElButton
          type="primary"
          :loading="saving"
          :disabled="busy || versionConflict"
          @click="saveDraft"
          >保存草稿</ElButton
        >
        <ElButton
          v-if="editingId"
          type="success"
          :disabled="!canPublish"
          :loading="publishing"
          @click="publish"
          >发布</ElButton
        >
      </template>
    </ArtDialog>
  </div>
</template>

<script setup lang="ts">
  import { computed, h, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { modelErrorBody, modelErrorMessage, validateModelOverrides } from '@/utils/modelConfig'
  import ModelOverrides from './model-overrides.vue'
  import { HttpError } from '@/utils/http/error'
  import { applyServerFieldIssues } from '@/utils/resourceConfig'
  import { ElMessage, ElMessageBox, ElTag, type FormInstance, type FormRules } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import {
    createModelDraft,
    deleteModel,
    fetchModelForm,
    fetchModels,
    previewModelDraft,
    previewNewModel,
    publishModel,
    setModelEnabled,
    syncModels,
    updateModelDraft,
    type ModelForm,
    type ModelItem,
    type ModelValidation
  } from '@/api/model-catalog'
  import { formatDateTime } from '@/utils/dateTime'

  defineOptions({ name: 'RelayModelManagement' })
  const router = useRouter()
  const loading = ref(false),
    saving = ref(false),
    previewing = ref(false),
    publishing = ref(false),
    syncing = ref(false),
    visible = ref(false)
  const page = ref(1),
    pageSize = ref(20),
    total = ref(0),
    items = ref<ModelItem[]>([])
  const editingId = ref(''),
    expectedVersion = ref(0)
  const savedDraftSnapshot = ref('')
  const operationError = ref('')
  const versionConflict = ref(false)
  const serverIssues = ref<ModelValidation['issues']>([])
  const fieldIssues = computed(() => [...serverIssues.value, ...(validation.value?.issues || [])])
  const hasConnectionIssues = computed(() =>
    fieldIssues.value.some(
      (issue) => issue.path === 'protocol' || issue.path.startsWith('protocol.')
    )
  )
  const validation = ref<ModelValidation>(),
    formRef = ref<FormInstance>()
  const showSearchBar = ref(true)
  const searchForm = reactive({ search: '', provider: '', enabled: '' })
  const applied = reactive({ search: '', provider: '', enabled: '' })
  const searchItems = computed(() => [
    {
      label: '模型',
      key: 'search',
      type: 'input',
      span: 7,
      props: { clearable: true, placeholder: '名称或上游模型 ID' }
    },
    { label: '供应商', key: 'provider', type: 'input', span: 6, props: { clearable: true } },
    {
      label: '状态',
      key: 'enabled',
      type: 'select',
      span: 5,
      props: {
        clearable: true,
        options: [
          { label: '已启用', value: 'true' },
          { label: '停用', value: 'false' }
        ]
      }
    }
  ])
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'displayName', label: '名称', minWidth: 160, showOverflowTooltip: true },
    { prop: 'model', label: '上游模型 ID', minWidth: 180, showOverflowTooltip: true },
    { prop: 'provider', label: '供应商', minWidth: 120 },
    {
      prop: 'apiTypes',
      label: '协议',
      minWidth: 180,
      formatter: (row: ModelItem) =>
        (row.apiTypes || [])
          .map((value) => (value === 'openai-responses' ? 'Responses' : 'Chat'))
          .join('、') || '待配置'
    },
    {
      prop: 'hasUnpublishedChanges',
      label: '草稿',
      width: 100,
      formatter: (row: ModelItem) =>
        h(ElTag, { type: row.hasUnpublishedChanges ? 'warning' : 'info' }, () =>
          row.hasUnpublishedChanges ? '未发布' : row.formManaged ? '已同步' : '待配置'
        )
    },
    {
      prop: 'enabled',
      label: '状态',
      width: 100,
      formatter: (row: ModelItem) =>
        h(ElTag, { type: row.enabled ? 'success' : 'info' }, () =>
          row.enabled ? '已启用' : '停用'
        )
    },
    {
      prop: 'updatedAt',
      label: '更新时间',
      minWidth: 180,
      formatter: (row: ModelItem) => formatDateTime(row.updatedAt)
    },
    {
      prop: 'operation',
      label: '操作',
      width: 90,
      fixed: 'right',
      formatter: (row: ModelItem) =>
        h(ArtButtonMore, {
          list: [
            { key: 'edit', label: '编辑草稿', icon: 'ri:edit-line' },
            ...(row.hasUnpublishedChanges
              ? [{ key: 'publish', label: '发布', icon: 'ri:upload-cloud-line' }]
              : []),
            ...(row.enabled || !row.hasUnpublishedChanges
              ? [{ key: 'status', label: row.enabled ? '停用' : '启用', icon: 'ri:toggle-line' }]
              : []),
            { key: 'delete', label: '删除', icon: 'ri:delete-bin-line' }
          ],
          onClick: (action: ButtonMoreItem) => runAction(row, String(action.key))
        })
    }
  ])
  const form = reactive<ModelForm>(emptyForm())
  const editorFingerprint = computed(() => JSON.stringify(form))
  const isDirty = computed(() => savedDraftSnapshot.value !== editorFingerprint.value)
  const busy = computed(() => saving.value || previewing.value || publishing.value)
  const canPublish = computed(
    () =>
      !!editingId.value &&
      !isDirty.value &&
      !versionConflict.value &&
      !!validation.value?.publishable &&
      !busy.value
  )
  const rules: FormRules = {
    model: [{ required: true, whitespace: true, message: '请填写上游模型 ID', trigger: 'blur' }],
    displayName: [{ required: true, whitespace: true, message: '请填写显示名称', trigger: 'blur' }]
  }
  function reportModelApiError(error: unknown, fallback: string) {
    const body = modelErrorBody(error)
    const message = modelErrorMessage(error, fallback)
    operationError.value = message
    serverIssues.value = body?.issues || []
    applyServerFieldIssues(formRef.value, error)
    if (body?.errorCode === 'MODEL_VERSION_CONFLICT') versionConflict.value = true
    if (!(error instanceof HttpError)) ElMessage.error(message)
  }
  async function reloadDraft() {
    if (!editingId.value) return
    try {
      await ElMessageBox.confirm('重新加载将替换当前未保存的输入，是否继续？', '重新加载草稿', {
        type: 'warning'
      })
      await openEdit({ id: editingId.value } as ModelItem)
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') reportModelApiError(error, '加载失败')
    }
  }
  function emptyForm(): ModelForm {
    return {
      model: '',
      displayName: '',
      modelConfigOverrides: {}
    }
  }
  function buildPayload(): ModelForm {
    validateModelOverrides(form.modelConfigOverrides)
    return JSON.parse(
      JSON.stringify({
        model: form.model.trim(),
        displayName: form.displayName.trim(),
        ...(form.modelConfigOverrides && Object.keys(form.modelConfigOverrides).length
          ? { modelConfigOverrides: form.modelConfigOverrides }
          : {})
      })
    ) as ModelForm
  }
  async function openCreate() {
    Object.assign(form, emptyForm())
    editingId.value = ''
    operationError.value = ''
    versionConflict.value = false
    serverIssues.value = []
    savedDraftSnapshot.value = ''
    expectedVersion.value = 0
    validation.value = undefined
    visible.value = true
  }
  async function openEdit(row: ModelItem) {
    const result = await fetchModelForm(row.id)
    editingId.value = row.id
    operationError.value = ''
    versionConflict.value = false
    serverIssues.value = []
    expectedVersion.value = result.version
    validation.value = result.validation
    Object.assign(form, emptyForm(), result.editorConfig)
    savedDraftSnapshot.value = editorFingerprint.value
    visible.value = true
  }
  async function preview() {
    if (!(await formRef.value?.validate().catch(() => false))) return
    operationError.value = ''
    previewing.value = true
    serverIssues.value = []
    try {
      const payload = buildPayload()
      validation.value = editingId.value
        ? await previewModelDraft(editingId.value, payload)
        : await previewNewModel(payload)
    } catch (error) {
      validation.value = undefined
      reportModelApiError(error, '预览失败')
    } finally {
      previewing.value = false
    }
  }
  async function saveDraft() {
    if (!(await formRef.value?.validate().catch(() => false))) return
    if (versionConflict.value) return
    operationError.value = ''
    saving.value = true
    serverIssues.value = []
    try {
      const payload = buildPayload()
      const result = editingId.value
        ? await updateModelDraft(editingId.value, {
            ...payload,
            expectedVersion: expectedVersion.value
          })
        : await createModelDraft(payload)
      editingId.value = result.id
      expectedVersion.value = result.version
      Object.assign(form, emptyForm(), result.editorConfig)
      savedDraftSnapshot.value = editorFingerprint.value
      validation.value = result.validation
      ElMessage.success('模型草稿已保存')
      await loadItems()
    } catch (error) {
      reportModelApiError(error, '保存草稿失败')
    } finally {
      saving.value = false
    }
  }
  async function publish() {
    if (!canPublish.value) return
    const modelId = editingId.value
    const version = expectedVersion.value
    const snapshot = editorFingerprint.value
    publishing.value = true
    try {
      await ElMessageBox.confirm('发布此模型配置、更新线上目录并启用？', '确认发布', {
        type: 'warning'
      })
      if (snapshot !== editorFingerprint.value) {
        ElMessage.warning('表单已修改，请先保存草稿再发布')
        return
      }
      await publishModel(modelId, version)
      ElMessage.success('模型已发布')
      visible.value = false
      await loadItems()
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') reportModelApiError(error, '发布失败')
    } finally {
      publishing.value = false
    }
  }
  async function loadItems() {
    loading.value = true
    try {
      const result = await fetchModels({
        page: page.value,
        pageSize: pageSize.value,
        search: applied.search || undefined,
        provider: applied.provider || undefined,
        enabled: applied.enabled || undefined
      })
      items.value = result.items
      total.value = result.pagination.total
    } finally {
      loading.value = false
    }
  }
  async function syncCatalog() {
    syncing.value = true
    try {
      const result = await syncModels()
      ElMessage.success(
        `同步完成：发现 ${result.discovered} 个模型，新增 ${result.created} 个停用草稿`
      )
      await loadItems()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '模型同步失败，请稍后重试')
    } finally {
      syncing.value = false
    }
  }
  function search() {
    Object.assign(applied, searchForm)
    page.value = 1
    void loadItems()
  }
  function reset() {
    Object.assign(searchForm, { search: '', provider: '', enabled: '' })
    search()
  }
  function changePage(value: number) {
    page.value = value
    void loadItems()
  }
  function changeSize(value: number) {
    pageSize.value = value
    page.value = 1
    void loadItems()
  }
  async function runAction(row: ModelItem, action: string) {
    try {
      if (action === 'edit') {
        await openEdit(row)
        return
      }
      if (action === 'publish') {
        await openEdit(row)
        if (!validation.value?.publishable) {
          ElMessage.warning('当前配置未通过发布校验，请打开草稿查看校验项')
          return
        }
        await publish()
        return
      }
      if (action === 'status' && !row.enabled && row.hasUnpublishedChanges) {
        ElMessage.warning('模型存在未发布草稿，请先发布草稿')
        return
      }
      await ElMessageBox.confirm(
        action === 'delete'
          ? `删除模型“${row.displayName}”？`
          : `${row.enabled ? '停用' : '启用'}模型“${row.displayName}”？`,
        '确认操作',
        { type: 'warning' }
      )
      if (action === 'delete') await deleteModel(row.id, row.version)
      else await setModelEnabled(row.id, !row.enabled, row.version)
      ElMessage.success('操作成功')
      await loadItems()
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') reportModelApiError(error, '模型操作失败')
    }
  }
  onMounted(async () => {
    await loadItems()
  })
</script>
