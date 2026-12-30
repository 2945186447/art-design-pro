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

    <ElAlert
      v-if="apiContractMismatch"
      class="mt-3"
      title="Key 主表接口尚未切换到新版数据结构，列表暂不可用。请部署新版后端接口后刷新页面。"
      type="warning"
      :closable="false"
    />

    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadItems"
      >
        <template #left>
          <ElButton type="primary" v-ripple @click="openCreateDialog">批量创建 Key</ElButton>
        </template>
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

    <ArtDialog v-model="createVisible" title="批量创建 Key" width="460px" destroy-on-close>
      <ElForm ref="createFormRef" :model="createForm" :rules="createRules" label-width="100px">
        <ElFormItem label="创建数量" prop="count">
          <ElInputNumber v-model="createForm.count" :min="1" :max="100" :precision="0" />
          <span class="ml-3 text-sm text-g-500">1–100 把，创建后均为未绑定状态</span>
        </ElFormItem>
      </ElForm>
      <ElAlert
        title="Key 明文不会返回管理端；员工绑定后由其 Desktop 凭据接口读取。"
        type="info"
        :closable="false"
      />
      <template #footer>
        <ElButton @click="createVisible = false">取消</ElButton>
        <ElButton type="primary" :loading="saving" @click="createKeys">创建</ElButton>
      </template>
    </ArtDialog>

    <ArtDialog
      v-model="bindingVisible"
      :title="bindingKey?.bindingStatus === 'bound' ? '换绑 Key' : '绑定 Key'"
      width="560px"
      destroy-on-close
    >
      <ElDescriptions v-if="bindingKey" :column="1" border class="mb-4">
        <ElDescriptionsItem label="Key 指纹">{{ bindingKey.fingerprint }}</ElDescriptionsItem>
        <ElDescriptionsItem v-if="bindingKey.employee" label="当前员工">
          {{ employeeLabel(bindingKey.employee) }}
        </ElDescriptionsItem>
      </ElDescriptions>
      <ElForm label-width="90px">
        <ElFormItem label="目标员工">
          <ElSelect
            v-model="selectedEmployeeId"
            class="w-full"
            filterable
            remote
            clearable
            :remote-method="searchBindableEmployees"
            :loading="employeesLoading"
            placeholder="搜索启用且尚未绑定 Key 的员工"
            @change="setSelectedEmployee"
          >
            <ElOption
              v-for="employee in bindableEmployees"
              :key="employee.id"
              :label="employeeLabel(employee)"
              :value="employee.id"
            />
          </ElSelect>
        </ElFormItem>
      </ElForm>
      <div class="mb-3 flex justify-end">
        <ElPagination
          v-model:current-page="employeePage"
          :page-size="employeePageSize"
          :total="bindableEmployeeTotal"
          layout="total, prev, pager, next"
          small
          @current-change="loadBindableEmployees"
        />
      </div>
      <p class="text-sm text-g-500"
        >换绑只更改企业后台发放关系，不会撤销此 Key 在 CLIProxyAPI 中的有效性。</p
      >
      <template #footer>
        <ElButton @click="bindingVisible = false">取消</ElButton>
        <ElButton
          type="primary"
          :disabled="!selectedEmployeeId"
          :loading="saving"
          @click="saveBinding"
          >确认绑定</ElButton
        >
      </template>
    </ArtDialog>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, ElTag, type FormInstance, type FormRules } from 'element-plus'
  import { computed, h, onMounted, reactive, ref } from 'vue'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import {
    bindRelayKey,
    createRelayKeys,
    deleteRelayKey,
    fetchBindableEmployees,
    fetchRelayKeyList,
    unbindRelayKey
  } from '@/api/relay-key'
  import { relayKeyBindingLabel, relayKeyBindingTagType } from '@/enums/relayKeyEnum'
  import { formatDateTime } from '@/utils/dateTime'
  import { useTableColumns } from '@/hooks/core/useTableColumns'

  defineOptions({ name: 'RelayKeyManagement' })

  const loading = ref(false)
  const saving = ref(false)
  const apiContractMismatch = ref(false)
  const items = ref<Api.RelayKey.Item[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const search = ref('')
  const bindingStatus = ref<Api.RelayKey.BindingStatus>()
  const showSearchBar = ref(true)
  const searchForm = reactive({
    search: '',
    bindingStatus: undefined as Api.RelayKey.BindingStatus | undefined
  })
  const searchItems = computed(() => [
    {
      label: '搜索',
      key: 'search',
      span: 7,
      labelWidth: 60,
      type: 'input',
      placeholder: 'Key 指纹、用户名或姓名',
      props: { clearable: true }
    },
    {
      label: '绑定状态',
      key: 'bindingStatus',
      span: 5,
      labelWidth: 75,
      type: 'select',
      props: {
        clearable: true,
        placeholder: '全部状态',
        options: [
          { label: relayKeyBindingLabel.bound, value: 'bound' },
          { label: relayKeyBindingLabel.unbound, value: 'unbound' }
        ]
      }
    }
  ])

  const createVisible = ref(false)
  const createFormRef = ref<FormInstance>()
  const createForm = reactive({ count: 1 })
  const createRules: FormRules = {
    count: [
      { required: true, message: '请输入创建数量', trigger: 'change' },
      { type: 'number', min: 1, max: 100, message: '创建数量必须在 1–100 之间', trigger: 'change' },
      {
        validator: (_rule, value, callback) =>
          Number.isInteger(value) ? callback() : callback(new Error('请输入整数')),
        trigger: 'change'
      }
    ]
  }

  const bindingVisible = ref(false)
  const bindingKey = ref<Api.RelayKey.Item>()
  const selectedEmployeeId = ref('')
  const selectedEmployee = ref<Api.RelayKey.BindableEmployee>()
  const bindableEmployees = ref<Api.RelayKey.BindableEmployee[]>([])
  const employeePage = ref(1)
  const employeePageSize = 20
  const bindableEmployeeTotal = ref(0)
  const bindableEmployeeSearch = ref('')
  const employeesLoading = ref(false)

  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'fingerprint', label: 'Key 指纹', minWidth: 150 },
    {
      prop: 'bindingStatus',
      label: '绑定状态',
      width: 110,
      formatter: (row: Api.RelayKey.Item) =>
        h(
          ElTag,
          { type: relayKeyBindingTagType[row.bindingStatus] },
          () => relayKeyBindingLabel[row.bindingStatus]
        )
    },
    {
      prop: 'employee',
      label: '绑定员工',
      minWidth: 240,
      showOverflowTooltip: true,
      formatter: (row: Api.RelayKey.Item) =>
        row.employee
          ? `${row.employee.realName}（${row.employee.username}） · ${row.employee.departmentName || '未分配'}`
          : '未绑定'
    },
    {
      prop: 'createdAt',
      label: '创建时间',
      minWidth: 180,
      formatter: (row: Api.RelayKey.Item) => formatDateTime(row.createdAt)
    },
    {
      prop: 'boundAt',
      label: '绑定时间',
      minWidth: 180,
      formatter: (row: Api.RelayKey.Item) => (row.boundAt ? formatDateTime(row.boundAt) : '—')
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.RelayKey.Item) =>
        h(ArtButtonMore, {
          list: getRowActions(row),
          onClick: (item: ButtonMoreItem) => handleRowAction(row, String(item.key))
        })
    }
  ])

  async function loadItems() {
    loading.value = true
    try {
      const result = await fetchRelayKeyList({
        page: page.value,
        pageSize: pageSize.value,
        search: search.value || undefined,
        bindingStatus: bindingStatus.value
      })
      if (
        !result ||
        !Array.isArray(result.items) ||
        !result.pagination ||
        !result.items.every(isRelayKeyItem)
      ) {
        apiContractMismatch.value = true
        items.value = []
        total.value = 0
        return
      }
      apiContractMismatch.value = false
      items.value = result.items
      total.value = result.pagination.total
    } finally {
      loading.value = false
    }
  }

  function isRelayKeyItem(value: unknown): value is Api.RelayKey.Item {
    if (!value || typeof value !== 'object') return false
    const item = value as Partial<Api.RelayKey.Item>
    return (
      typeof item.id === 'string' &&
      typeof item.fingerprint === 'string' &&
      (item.bindingStatus === 'bound' || item.bindingStatus === 'unbound') &&
      (item.employee === null || typeof item.employee === 'object') &&
      typeof item.createdAt === 'string'
    )
  }

  function applySearch() {
    search.value = searchForm.search.trim()
    bindingStatus.value = searchForm.bindingStatus
    page.value = 1
    loadItems()
  }

  function resetSearch() {
    searchForm.search = ''
    searchForm.bindingStatus = undefined
    applySearch()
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

  function getRowActions(row: Api.RelayKey.Item): ButtonMoreItem[] {
    return [
      row.bindingStatus === 'bound'
        ? { key: 'rebind', label: '换绑', icon: 'ri:user-follow-line' }
        : { key: 'bind', label: '绑定员工', icon: 'ri:user-add-line' },
      ...(row.bindingStatus === 'bound'
        ? [{ key: 'unbind', label: '解绑', icon: 'ri:user-unfollow-line' }]
        : []),
      {
        key: 'delete',
        label: '永久删除',
        icon: 'ri:delete-bin-line',
        color: 'var(--el-color-danger)'
      }
    ]
  }

  async function handleRowAction(row: Api.RelayKey.Item, action: string) {
    if (action === 'bind' || action === 'rebind') {
      await openBinding(row)
      return
    }
    if (action === 'unbind') {
      await removeBinding(row)
      return
    }
    if (action === 'delete') await removeKey(row)
  }

  function employeeLabel(
    employee: Pick<Api.RelayKey.Employee, 'username' | 'realName' | 'departmentName'>
  ) {
    return `${employee.realName}（${employee.username}） · ${employee.departmentName || '未分配'}`
  }

  async function openBinding(row: Api.RelayKey.Item) {
    bindingKey.value = row
    selectedEmployeeId.value = ''
    selectedEmployee.value = undefined
    bindableEmployees.value = []
    employeePage.value = 1
    bindableEmployeeSearch.value = ''
    bindingVisible.value = true
    await loadBindableEmployees()
  }

  async function searchBindableEmployees(query: string) {
    bindableEmployeeSearch.value = query
    employeePage.value = 1
    await loadBindableEmployees()
  }

  async function loadBindableEmployees() {
    employeesLoading.value = true
    try {
      const result = await fetchBindableEmployees({
        page: employeePage.value,
        pageSize: employeePageSize,
        search: bindableEmployeeSearch.value.trim() || undefined
      })
      bindableEmployees.value = result.items
      bindableEmployeeTotal.value = result.pagination.total
    } finally {
      employeesLoading.value = false
    }
  }

  function setSelectedEmployee(employeeId: string) {
    selectedEmployeeId.value = employeeId
    selectedEmployee.value = bindableEmployees.value.find((item) => item.id === employeeId)
  }

  async function saveBinding() {
    const row = bindingKey.value
    const employee = selectedEmployee.value
    if (!row || !employee) return
    const oldEmployee = row.employee ? employeeLabel(row.employee) : '未绑定'
    try {
      await ElMessageBox.confirm(
        `Key ${row.fingerprint}\n原员工：${oldEmployee}\n目标员工：${employeeLabel(employee)}\n\n确认${row.bindingStatus === 'bound' ? '更换绑定' : '绑定'}吗？`,
        row.bindingStatus === 'bound' ? '确认换绑' : '确认绑定',
        { type: 'warning', confirmButtonText: '确认', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
    saving.value = true
    try {
      await bindRelayKey(row.id, employee.id)
      ElMessage.success(row.bindingStatus === 'bound' ? 'Key 已换绑' : 'Key 已绑定')
      bindingVisible.value = false
      await loadItems()
    } finally {
      saving.value = false
    }
  }

  async function removeBinding(row: Api.RelayKey.Item) {
    const employee = row.employee ? employeeLabel(row.employee) : '当前员工'
    try {
      await ElMessageBox.confirm(
        `确定解绑 Key ${row.fingerprint} 与 ${employee} 的关系吗？Key 会保留在 CLIProxyAPI，员工客户端已缓存的 Key 仍可能继续调用模型。`,
        '解绑 Key',
        { type: 'warning', confirmButtonText: '确认解绑', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
    await unbindRelayKey(row.id)
    ElMessage.success('Key 已解绑，Key 本身仍保留')
    await loadItems()
  }

  async function removeKey(row: Api.RelayKey.Item) {
    const employee = row.employee ? employeeLabel(row.employee) : '未绑定员工'
    try {
      await ElMessageBox.confirm(
        `确定永久删除 Key ${row.fingerprint} 吗？当前绑定员工：${employee}。Key 将从 CLIProxyAPI allowlist 撤销并删除；员工已缓存的 Key 可能仍可调用一段时间。`,
        '永久删除 Key',
        { type: 'warning', confirmButtonText: '确认删除', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
    await deleteRelayKey(row.id)
    ElMessage.success('Key 已从 CLIProxyAPI 撤销并删除')
    await loadItems()
  }

  async function openCreateDialog() {
    createForm.count = 1
    createVisible.value = true
  }

  async function createKeys() {
    if (!(await createFormRef.value?.validate())) return
    saving.value = true
    try {
      const result = await createRelayKeys(createForm.count)
      ElMessage.success(`已创建 ${result.count} 把 Key，全部处于未绑定状态`)
      createVisible.value = false
      searchForm.search = ''
      searchForm.bindingStatus = 'unbound'
      search.value = ''
      bindingStatus.value = 'unbound'
      page.value = 1
      await loadItems()
    } finally {
      saving.value = false
    }
  }

  onMounted(loadItems)
</script>
