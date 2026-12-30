<template>
  <div class="space-y-4">
    <ArtSearchBar
      v-show="showSearchBar"
      :model-value="searchForm"
      :items="searchItems"
      :show-expand="false"
      @update:model-value="Object.assign(searchForm, $event)"
      @search="searchEmployees"
      @reset="resetFilters"
    />

    <ElCard class="art-table-card">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadEmployees"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton type="primary" @click="openEditor()" v-ripple>新增员工</ElButton>
            <ElButton @click="importVisible = true">批量导入</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>
      <ArtTable
        height="420px"
        :loading="loading"
        :data="items"
        :columns="columns"
        :pagination="{ current: page, size: pageSize, total }"
        :pagination-options="{ align: 'right' }"
        @pagination:current-change="handleCurrentChange"
        @pagination:size-change="handleSizeChange"
      />
    </ElCard>

    <ArtDialog v-model="editorVisible" :title="editing ? '编辑员工' : '新增员工'" destroy-on-close>
      <ElForm ref="editorRef" :model="form" :rules="formRules" label-width="100px">
        <ElFormItem label="用户名" prop="username"
          ><ElInput v-model="form.username" placeholder="请输入用户名"
        /></ElFormItem>
        <ElFormItem label="真实姓名" prop="realName"
          ><ElInput v-model="form.realName" placeholder="请输入真实姓名"
        /></ElFormItem>
        <ElFormItem v-if="!editing" label="初始密码" prop="password"
          ><ElInput
            v-model="form.password"
            type="password"
            placeholder="请输入初始密码"
            autocomplete="new-password"
            show-password
        /></ElFormItem>
        <ElFormItem label="部门"
          ><ElSelect v-model="form.departmentId" clearable placeholder="请选择部门"
            ><ElOption
              v-for="item in departments"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></ElSelect
        ></ElFormItem>
        <ElFormItem label="岗位"
          ><ElSelect
            v-model="form.positionId"
            clearable
            :disabled="!form.departmentId"
            class="w-full"
            placeholder="请先选择部门"
            ><ElOption
              v-for="item in positions"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></ElSelect
        ></ElFormItem>
      </ElForm>
      <template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="saveEmployee">保存</ElButton></template
      >
    </ArtDialog>

    <ArtDialog
      v-model="passwordVisible"
      title="新员工密码（仅显示一次）"
      width="460px"
      :close-on-click-modal="false"
      @closed="clearOneTimePassword"
    >
      <p class="mb-3">请现在复制并安全转交员工。关闭后不会再次显示。</p>
      <ElInput :model-value="initialPassword" readonly />
      <template #footer
        ><ElButton type="primary" @click="copyAndClose">复制并关闭</ElButton></template
      >
    </ArtDialog>

    <ArtDialog
      v-model="sessionsVisible"
      :title="`${sessionEmployee?.realName || ''} 的 Desktop 会话`"
      width="900px"
    >
      <div class="mb-3"
        ><ElSelect
          v-model="sessionStatus"
          clearable
          placeholder="全部状态"
          class="w-36"
          @change="handleSessionStatusChange"
          ><ElOption label="活动" value="active" /><ElOption
            label="已撤销"
            value="revoked" /></ElSelect
      ></div>
      <ElTable v-loading="sessionsLoading" :data="employeeSessions" border>
        <ElTableColumn prop="deviceName" label="设备" min-width="170" /><ElTableColumn
          prop="platform"
          label="平台"
          min-width="130"
        /><ElTableColumn prop="desktopVersion" label="Desktop 版本" min-width="130" /><ElTableColumn
          prop="createdAt"
          label="登录时间"
          min-width="185"
          ><template #default="{ row }">{{
            formatDateTime(row.createdAt)
          }}</template></ElTableColumn
        ><ElTableColumn prop="lastActivityAt" label="最近活动" min-width="185"
          ><template #default="{ row }">{{
            formatDateTime(row.lastActivityAt)
          }}</template></ElTableColumn
        ><ElTableColumn label="状态" width="100"
          ><template #default="{ row }"
            ><ElTag
              :type="employeeSessionStatusTagType[row.status as Api.Employee.Session['status']]"
              >{{ employeeSessionStatusLabel[row.status as Api.Employee.Session['status']] }}</ElTag
            ></template
          ></ElTableColumn
        ><ElTableColumn label="操作" width="90"
          ><template #default="{ row }"
            ><ArtButtonMore
              v-if="row.status === 'active'"
              :list="[
                {
                  key: 'revoke',
                  label: '撤销会话',
                  icon: 'ri:forbid-line',
                  color: 'var(--el-color-danger)'
                }
              ]"
              @click="revokeSession(row)" /></template
        ></ElTableColumn>
      </ElTable>
      <div class="mt-4 flex justify-end"
        ><ElPagination
          v-model:current-page="sessionPage"
          v-model:page-size="sessionPageSize"
          :total="sessionTotal"
          layout="total, prev, pager, next"
          @current-change="loadSessions"
      /></div>
    </ArtDialog>

    <ArtDialog v-model="importVisible" title="批量导入员工" width="760px" destroy-on-close>
      <ElSpace wrap class="mb-3">
        <span class="text-sm text-g-500">下载模板，填写后上传</span>
        <ElButton @click="downloadTemplate('csv')">CSV 模板</ElButton>
        <ElButton @click="downloadTemplate('xlsx')">XLSX 模板</ElButton>
      </ElSpace>
      <p class="mb-3 text-sm text-g-500"
        >支持 CSV/XLSX，文件不超过 5 MB、最多 1000 行。首行字段：username, realName, departmentId,
        positionId, password。</p
      >
      <ElUpload
        ref="uploadRef"
        :auto-upload="false"
        :limit="1"
        accept=".csv,.xlsx"
        :on-change="onFileChange"
        :on-remove="clearImport"
        ><ElButton>选择 CSV/XLSX 文件</ElButton></ElUpload
      >
      <div v-if="preview" class="mt-4">
        <p class="mb-2"
          >预览校验：{{ preview.items.filter((item) => item.valid).length }} 行通过，{{
            preview.items.filter((item) => !item.valid).length
          }}
          行有错误</p
        >
        <ElTable :data="preview.items" max-height="320" border
          ><ElTableColumn prop="rowNumber" label="行号" width="80" /><ElTableColumn
            prop="username"
            label="用户名"
            min-width="150"
          /><ElTableColumn label="校验结果" min-width="260"
            ><template #default="{ row }"
              ><ElTag :type="row.valid ? 'success' : 'danger'">{{
                row.valid ? '通过' : row.errors.join('；')
              }}</ElTag></template
            ></ElTableColumn
          ></ElTable
        >
      </div>
      <template #footer
        ><ElButton @click="importVisible = false">关闭</ElButton
        ><ElButton :disabled="!selectedFile" :loading="importLoading" @click="runPreview"
          >校验预览</ElButton
        ><ElButton
          type="primary"
          :disabled="!canCommit"
          :loading="importLoading"
          @click="commitImport"
          >整批提交</ElButton
        ></template
      >
    </ArtDialog>
  </div>
</template>

<script setup lang="ts">
  import {
    ElMessage,
    ElMessageBox,
    type FormInstance,
    type FormRules,
    type UploadFile
  } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
  import {
    createEmployee,
    fetchEmployeeList,
    fetchEmployeeSessions,
    previewEmployeeImport,
    commitEmployeeImport,
    resetEmployeePassword,
    revokeEmployeeSession,
    updateEmployee,
    updateEmployeeStatus,
    downloadEmployeeTemplate
  } from '@/api/employee'
  import { fetchDepartmentOptions } from '@/api/department'
  import { fetchPositionOptions } from '@/api/position'
  import {
    employeeSessionStatusLabel,
    employeeSessionStatusTagType,
    employeeStatusLabel,
    employeeStatusTagType
  } from '@/enums/employeeEnum'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { formatDateTime } from '@/utils/dateTime'

  defineOptions({ name: 'User' })
  const loading = ref(false)
  const saving = ref(false)
  const items = ref<Api.Employee.Item[]>([])
  const departments = ref<Api.Employee.Department[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const search = ref('')
  const status = ref<Api.Employee.Status>()
  const departmentId = ref('')
  const editorVisible = ref(false)
  const editing = ref(false)
  const editorRef = ref<FormInstance>()
  const editId = ref('')
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'username', label: '用户名', minWidth: 140 },
    { prop: 'realName', label: '真实姓名', minWidth: 140 },
    {
      prop: 'departmentName',
      label: '部门',
      minWidth: 140,
      formatter: (row: Api.Employee.Item) => row.departmentName || '—'
    },
    {
      prop: 'positionName',
      label: '岗位',
      minWidth: 130,
      formatter: (row: Api.Employee.Item) => row.positionName || row.position || '—'
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.Employee.Item) =>
        h(ElTag, { type: employeeStatusTagType[row.status] }, () => employeeStatusLabel[row.status])
    },
    {
      prop: 'createdAt',
      label: '创建时间',
      minWidth: 190,
      formatter: (row: Api.Employee.Item) => formatDateTime(row.createdAt)
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.Employee.Item) =>
        h(ArtButtonMore, {
          list: [
            { key: 'edit', label: '编辑', icon: 'ri:edit-2-line' },
            {
              key: 'status',
              label: row.status === 'active' ? '停用' : '启用',
              icon: row.status === 'active' ? 'ri:pause-circle-line' : 'ri:play-circle-line'
            },
            { key: 'password', label: '重置密码', icon: 'ri:lock-password-line' },
            { key: 'sessions', label: '会话', icon: 'ri:computer-line' }
          ],
          onClick: (action: ButtonMoreItem) => handleRowAction(row, String(action.key))
        })
    }
  ])
  const showSearchBar = ref(true)
  const searchForm = reactive({
    search: '',
    status: undefined as Api.Employee.Status | undefined,
    departmentId: ''
  })
  const searchItems = computed(() => [
    {
      label: '员工',
      key: 'search',
      type: 'input',
      span: 5,
      labelWidth: 60,
      placeholder: '输入用户名或姓名',
      props: { clearable: true }
    },
    {
      label: '状态',
      key: 'status',
      span: 5,
      labelWidth: 60,
      type: 'select',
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
      span: 6,
      labelWidth: 60,
      type: 'select',
      props: {
        clearable: true,
        placeholder: '全部部门',
        options: departments.value.map((item) => ({ label: item.name, value: item.id }))
      }
    }
  ])
  const form = reactive<Api.Employee.CreateParams>({
    username: '',
    realName: '',
    password: '',
    departmentId: null,
    positionId: null
  })
  const positions = ref<Array<{ id: string; name: string; code: string }>>([])
  let initializingForm = false
  const formRules: FormRules = {
    username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
    realName: [{ required: true, message: '请输入真实姓名', trigger: 'blur' }],
    password: [{ required: true, min: 6, message: '密码至少 6 位', trigger: 'blur' }]
  }
  const passwordVisible = ref(false)
  const initialPassword = ref('')
  const sessionsVisible = ref(false)
  const sessionsLoading = ref(false)
  const sessionEmployee = ref<Api.Employee.Item>()
  const employeeSessions = ref<Api.Employee.Session[]>([])
  const sessionPage = ref(1)
  const sessionPageSize = ref(20)
  const sessionTotal = ref(0)
  const sessionStatus = ref<Api.Employee.Session['status']>()
  const importVisible = ref(false)
  const importLoading = ref(false)
  const selectedFile = ref<File>()
  const preview = ref<Api.Employee.ImportPreview>()
  const canCommit = computed(
    () =>
      !!selectedFile.value &&
      !!preview.value?.previewId &&
      preview.value.items.every((item) => item.valid)
  )

  async function loadEmployees() {
    loading.value = true
    try {
      const res = await fetchEmployeeList({
        page: page.value,
        pageSize: pageSize.value,
        search: search.value || undefined,
        status: status.value,
        departmentId: departmentId.value || undefined
      })
      items.value = res.items
      total.value = res.pagination.total
    } finally {
      loading.value = false
    }
  }
  function searchEmployees() {
    search.value = searchForm.search
    status.value = searchForm.status
    departmentId.value = searchForm.departmentId
    page.value = 1
    loadEmployees()
  }
  function resetFilters() {
    searchForm.search = ''
    searchForm.status = undefined
    searchForm.departmentId = ''
    searchEmployees()
  }
  function handleCurrentChange(value: number) {
    page.value = value
    loadEmployees()
  }
  function handleSizeChange(value: number) {
    page.value = 1
    pageSize.value = value
    loadEmployees()
  }
  function openEditor(row?: Api.Employee.Item) {
    initializingForm = true
    editing.value = !!row
    editId.value = row?.id || ''
    Object.assign(form, {
      username: row?.username || '',
      realName: row?.realName || '',
      password: '',
      departmentId: row?.departmentId || null,
      positionId: row?.positionId || null
    })
    positions.value = []
    if (form.departmentId) loadPositionOptions(form.departmentId)
    editorVisible.value = true
    nextTick(() => {
      initializingForm = false
    })
  }
  async function loadPositionOptions(departmentId: string) {
    const result = await fetchPositionOptions(departmentId)
    positions.value = result.items
  }
  watch(
    () => form.departmentId,
    (value) => {
      if (initializingForm) return
      form.positionId = null
      positions.value = []
      if (value) loadPositionOptions(value)
    }
  )
  async function saveEmployee() {
    if (!(await editorRef.value?.validate())) return
    saving.value = true
    try {
      if (editing.value)
        await updateEmployee(editId.value, {
          username: form.username,
          realName: form.realName,
          departmentId: form.departmentId,
          positionId: form.positionId
        })
      else
        await createEmployee({
          ...form,
          departmentId: form.departmentId || null,
          positionId: form.positionId || null
        })
      ElMessage.success(editing.value ? '员工资料已更新' : '员工账号已创建')
      editorVisible.value = false
      await loadEmployees()
    } finally {
      saving.value = false
    }
  }
  async function toggleStatus(row: Api.Employee.Item) {
    const next: Api.Employee.Status = row.status === 'active' ? 'disabled' : 'active'
    await ElMessageBox.confirm(
      `确定${next === 'active' ? '启用' : '停用'}员工 ${row.username} 吗？`,
      '确认'
    )
    await updateEmployeeStatus(row.id, next)
    ElMessage.success('员工状态已更新')
    await loadEmployees()
  }
  async function handleRowAction(row: Api.Employee.Item, action: string) {
    if (action === 'edit') return openEditor(row)
    if (action === 'status') return toggleStatus(row)
    if (action === 'password') return resetPassword(row)
    if (action === 'sessions') return openSessions(row)
  }
  async function resetPassword(row: Api.Employee.Item) {
    await ElMessageBox.confirm(
      `将为 ${row.username} 生成新密码并撤销其活动会话，继续吗？`,
      '重置员工密码'
    )
    const result = await resetEmployeePassword(row.id)
    initialPassword.value = result.initialPassword
    passwordVisible.value = true
  }
  async function copyAndClose() {
    await navigator.clipboard.writeText(initialPassword.value)
    ElMessage.success('新密码已复制')
    initialPassword.value = ''
    passwordVisible.value = false
  }
  function clearOneTimePassword() {
    initialPassword.value = ''
  }
  async function openSessions(row: Api.Employee.Item) {
    sessionEmployee.value = row
    sessionPage.value = 1
    sessionStatus.value = undefined
    sessionsVisible.value = true
    await loadSessions()
  }
  async function loadSessions() {
    if (!sessionEmployee.value) return
    sessionsLoading.value = true
    try {
      const res = await fetchEmployeeSessions(sessionEmployee.value.id, {
        page: sessionPage.value,
        pageSize: sessionPageSize.value,
        status: sessionStatus.value
      })
      employeeSessions.value = res.items
      sessionTotal.value = res.pagination.total
    } finally {
      sessionsLoading.value = false
    }
  }
  async function revokeSession(row: Api.Employee.Session) {
    await ElMessageBox.confirm('撤销后，该 Desktop 会话下次请求将收到 401。继续吗？', '撤销会话')
    await revokeEmployeeSession(row.id)
    ElMessage.success('员工会话已撤销')
    await loadSessions()
  }
  function handleSessionStatusChange() {
    sessionPage.value = 1
    void loadSessions()
  }
  function onFileChange(file: UploadFile) {
    const raw = file.raw
    if (!raw) return
    if (raw.size > 5 * 1024 * 1024) {
      ElMessage.error('文件不能超过 5 MB')
      selectedFile.value = undefined
      return
    }
    if (!/\.(csv|xlsx)$/i.test(raw.name)) {
      ElMessage.error('仅支持 CSV 或 XLSX 文件')
      selectedFile.value = undefined
      return
    }
    selectedFile.value = raw
    preview.value = undefined
  }
  function clearImport() {
    selectedFile.value = undefined
    preview.value = undefined
  }
  async function runPreview() {
    if (!selectedFile.value) return
    importLoading.value = true
    try {
      preview.value = await previewEmployeeImport(selectedFile.value)
    } finally {
      importLoading.value = false
    }
  }
  async function commitImport() {
    if (!selectedFile.value || !preview.value?.previewId) return
    importLoading.value = true
    try {
      await commitEmployeeImport(selectedFile.value, preview.value.previewId)
      ElMessage.success('员工批次导入成功')
      importVisible.value = false
      clearImport()
      await loadEmployees()
    } finally {
      importLoading.value = false
    }
  }
  async function downloadTemplate(format: 'csv' | 'xlsx') {
    const blob = await downloadEmployeeTemplate(format)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `employee-import-template.${format}`
    anchor.click()
    URL.revokeObjectURL(url)
  }
  onMounted(async () => {
    const [deptResult] = await Promise.all([fetchDepartmentOptions()])
    departments.value = deptResult.items
    await loadEmployees()
  })
</script>
