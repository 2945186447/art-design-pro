<template>
  <div class="space-y-4">
    <ArtSearchBar
      v-show="showSearchBar"
      :model-value="searchForm"
      :items="searchItems"
      :show-expand="false"
      @update:model-value="Object.assign(searchForm, $event)"
      @search="searchDepartments"
      @reset="resetFilters"
    />

    <ElCard class="art-table-card">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadDepartments"
      >
        <template #left
          ><ElButton type="primary" @click="openEditor()" v-ripple>新增部门</ElButton></template
        >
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

    <ArtDialog
      v-model="editorVisible"
      :title="editing ? '编辑部门' : '新增部门'"
      width="520px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-width="95px">
        <ElFormItem label="部门名称" prop="name"
          ><ElInput v-model="form.name" maxlength="50" show-word-limit
        /></ElFormItem>
        <ElFormItem label="部门编码" prop="code"
          ><ElInput
            v-model="form.code"
            :disabled="editing"
            maxlength="20"
            placeholder="可留空，由服务端根据名称生成"
        /></ElFormItem>
        <ElFormItem label="备注" prop="remark"
          ><ElInput v-model="form.remark" type="textarea" :rows="3" maxlength="200" show-word-limit
        /></ElFormItem>
      </ElForm>
      <template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="saveDepartment"
          >保存</ElButton
        ></template
      >
    </ArtDialog>

    <ArtDialog v-model="detailVisible" title="部门详情" width="560px">
      <ElDescriptions v-if="detail" :column="2" border>
        <ElDescriptionsItem label="部门名称">{{ detail.name }}</ElDescriptionsItem>
        <ElDescriptionsItem label="部门编码">{{ detail.code }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态"
          ><ElTag :type="departmentStatusTagType[detail.status]">{{
            departmentStatusLabel[detail.status]
          }}</ElTag></ElDescriptionsItem
        >
        <ElDescriptionsItem label="员工归属数">{{ detail.employeeCount }}</ElDescriptionsItem>
        <ElDescriptionsItem label="创建时间">{{
          formatDateTime(detail.createdAt)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="更新时间">{{
          formatDateTime(detail.updatedAt)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="备注" :span="2">{{ detail.remark || '—' }}</ElDescriptionsItem>
      </ElDescriptions>
    </ArtDialog>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import {
    createDepartment,
    deleteDepartment,
    fetchDepartmentDetail,
    fetchDepartmentList,
    updateDepartment,
    updateDepartmentStatus
  } from '@/api/department'
  import { departmentStatusLabel, departmentStatusTagType } from '@/enums/departmentEnum'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { formatDateTime } from '@/utils/dateTime'

  defineOptions({ name: 'Department' })
  const loading = ref(false)
  const saving = ref(false)
  const items = ref<Api.Department.Item[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const search = ref('')
  const status = ref<Api.Department.Status>()
  const editorVisible = ref(false)
  const detailVisible = ref(false)
  const editing = ref(false)
  const editId = ref('')
  const formRef = ref<FormInstance>()
  const form = reactive({ name: '', code: '', remark: '' })
  const rules: FormRules = {
    name: [
      { required: true, message: '请输入部门名称', trigger: 'blur' },
      { min: 1, max: 50, message: '部门名称最多 50 个字符', trigger: 'blur' }
    ],
    code: [
      {
        pattern: /^[A-Z0-9-]{0,20}$/,
        message: '编码仅允许大写字母、数字和短横线，最多 20 位',
        trigger: 'blur'
      }
    ],
    remark: [{ max: 200, message: '备注最多 200 个字符', trigger: 'blur' }]
  }
  const detail = ref<Api.Department.Detail>()
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: '部门名称', minWidth: 160 },
    { prop: 'code', label: '部门编码', minWidth: 140 },
    {
      prop: 'remark',
      label: '备注',
      minWidth: 180,
      formatter: (row: Api.Department.Item) => row.remark || '—'
    },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.Department.Item) =>
        h(
          ElTag,
          { type: departmentStatusTagType[row.status] },
          () => departmentStatusLabel[row.status]
        )
    },
    {
      prop: 'createdAt',
      label: '创建时间',
      minWidth: 190,
      formatter: (row: Api.Department.Item) => formatDateTime(row.createdAt)
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.Department.Item) =>
        h(ArtButtonMore, {
          list: [
            { key: 'detail', label: '查看详情', icon: 'ri:eye-line' },
            { key: 'edit', label: '编辑', icon: 'ri:edit-2-line' },
            {
              key: 'status',
              label: row.status === 'active' ? '停用' : '启用',
              icon: row.status === 'active' ? 'ri:pause-circle-line' : 'ri:play-circle-line'
            },
            {
              key: 'delete',
              label: '删除',
              icon: 'ri:delete-bin-line',
              color: 'var(--el-color-danger)'
            }
          ],
          onClick: (action: ButtonMoreItem) => handleRowAction(row, String(action.key))
        })
    }
  ])
  const showSearchBar = ref(true)
  const searchForm = reactive({
    search: '',
    status: undefined as Api.Department.Status | undefined
  })
  const searchItems = computed(() => [
    {
      label: '部门',
      key: 'search',
      type: 'input',
      span: 6,
      labelWidth: 60,
      placeholder: '输入名称或编码',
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
    }
  ])

  async function loadDepartments() {
    loading.value = true
    try {
      const result = await fetchDepartmentList({
        page: page.value,
        pageSize: pageSize.value,
        search: search.value || undefined,
        status: status.value
      })
      items.value = result.items
      total.value = result.pagination.total
    } finally {
      loading.value = false
    }
  }
  function searchDepartments() {
    search.value = searchForm.search
    status.value = searchForm.status
    page.value = 1
    loadDepartments()
  }
  function resetFilters() {
    searchForm.search = ''
    searchForm.status = undefined
    searchDepartments()
  }
  function handleCurrentChange(value: number) {
    page.value = value
    loadDepartments()
  }
  function handleSizeChange(value: number) {
    page.value = 1
    pageSize.value = value
    loadDepartments()
  }
  function openEditor(row?: Api.Department.Item) {
    editing.value = !!row
    editId.value = row?.id || ''
    Object.assign(form, { name: row?.name || '', code: row?.code || '', remark: row?.remark || '' })
    editorVisible.value = true
  }
  async function saveDepartment() {
    if (!(await formRef.value?.validate())) return
    saving.value = true
    try {
      if (editing.value)
        await updateDepartment(editId.value, { name: form.name, remark: form.remark || null })
      else
        await createDepartment({
          name: form.name,
          code: form.code || undefined,
          remark: form.remark || null
        })
      ElMessage.success(editing.value ? '部门已更新' : '部门已创建')
      editorVisible.value = false
      await loadDepartments()
    } finally {
      saving.value = false
    }
  }
  async function showDetail(row: Api.Department.Item) {
    const result = await fetchDepartmentDetail(row.id)
    detail.value = result.department
    detailVisible.value = true
  }
  async function handleRowAction(row: Api.Department.Item, action: string) {
    if (action === 'detail') return showDetail(row)
    if (action === 'edit') return openEditor(row)
    if (action === 'status') return toggleStatus(row)
    if (action === 'delete') return removeDepartment(row)
  }
  async function toggleStatus(row: Api.Department.Item) {
    const next: Api.Department.Status = row.status === 'active' ? 'disabled' : 'active'
    await ElMessageBox.confirm(
      next === 'disabled'
        ? '停用后该部门不能用于员工归属；存在员工时后端会拒绝操作。继续吗？'
        : `确定启用部门“${row.name}”吗？`,
      '确认'
    )
    await updateDepartmentStatus(row.id, next)
    ElMessage.success('部门状态已更新')
    await loadDepartments()
  }
  async function removeDepartment(row: Api.Department.Item) {
    const result = await fetchDepartmentDetail(row.id)
    if (result.department.employeeCount > 0) {
      ElMessage.warning(
        `该部门仍有 ${result.department.employeeCount} 名员工，请先调整员工部门归属`
      )
      return
    }
    await ElMessageBox.confirm(`确定永久删除部门“${row.name}”吗？`, '删除部门', { type: 'warning' })
    await deleteDepartment(row.id)
    ElMessage.success('部门已删除')
    if (items.value.length === 1 && page.value > 1) page.value--
    await loadDepartments()
  }
  onMounted(loadDepartments)
</script>
