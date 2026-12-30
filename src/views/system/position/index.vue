<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      :model-value="searchForm"
      :items="searchItems"
      :show-expand="false"
      @update:model-value="Object.assign(searchForm, $event)"
      @search="handleSearch"
      @reset="resetSearch"
    />
    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadPositions"
      >
        <template #left
          ><ElButton type="primary" @click="openEditor()" v-ripple>新增岗位</ElButton></template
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
      :title="editing ? '编辑岗位' : '新增岗位'"
      width="560px"
      destroy-on-close
    >
      <ElForm ref="formRef" :model="form" :rules="rules" label-width="95px">
        <ElFormItem label="岗位名称" prop="name"
          ><ElInput v-model="form.name" maxlength="50" show-word-limit
        /></ElFormItem>
        <ElFormItem label="岗位编码" prop="code"
          ><ElInput
            v-model="form.code"
            :disabled="editing"
            maxlength="20"
            placeholder="可留空，由服务端生成"
        /></ElFormItem>
        <ElFormItem label="关联部门" prop="departmentIds"
          ><ElSelect
            v-model="form.departmentIds"
            multiple
            clearable
            class="w-full"
            placeholder="请选择至少一个部门"
            ><ElOption
              v-for="item in departments"
              :key="item.id"
              :label="item.name"
              :value="item.id" /></ElSelect
        ></ElFormItem>
        <ElFormItem label="备注" prop="remark"
          ><ElInput v-model="form.remark" type="textarea" :rows="3" maxlength="200" show-word-limit
        /></ElFormItem>
      </ElForm>
      <template #footer
        ><ElButton @click="editorVisible = false">取消</ElButton
        ><ElButton type="primary" :loading="saving" @click="savePosition">保存</ElButton></template
      >
    </ArtDialog>
    <ArtDialog v-model="detailVisible" title="岗位详情" width="600px"
      ><ElDescriptions v-if="detail" :column="2" border
        ><ElDescriptionsItem label="岗位名称">{{ detail.name }}</ElDescriptionsItem
        ><ElDescriptionsItem label="岗位编码">{{ detail.code }}</ElDescriptionsItem
        ><ElDescriptionsItem label="状态"
          ><ElTag :type="positionStatusTagType[detail.status]">{{
            positionStatusLabel[detail.status]
          }}</ElTag></ElDescriptionsItem
        ><ElDescriptionsItem label="员工数">{{ detail.employeeCount }}</ElDescriptionsItem
        ><ElDescriptionsItem label="关联部门" :span="2">{{
          detail.departments.map((item) => item.name).join('、')
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="创建时间">{{
          formatDateTime(detail.createdAt)
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="更新时间">{{
          formatDateTime(detail.updatedAt)
        }}</ElDescriptionsItem
        ><ElDescriptionsItem label="备注" :span="2">{{
          detail.remark || '—'
        }}</ElDescriptionsItem></ElDescriptions
      ></ArtDialog
    >
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { computed, onMounted, reactive, ref } from 'vue'
  import {
    createPosition,
    deletePosition,
    fetchPositionDetail,
    fetchPositionList,
    updatePosition,
    updatePositionStatus
  } from '@/api/position'
  import { fetchDepartmentOptions } from '@/api/department'
  import { positionStatusLabel, positionStatusTagType } from '@/enums/positionEnum'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { formatDateTime } from '@/utils/dateTime'

  defineOptions({ name: 'Position' })
  const loading = ref(false)
  const saving = ref(false)
  const items = ref<Api.Position.Item[]>([])
  const departments = ref<Api.Department.Option[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const search = ref('')
  const status = ref<Api.Position.Status>()
  const departmentId = ref('')
  const showSearchBar = ref(true)
  const searchForm = reactive({
    search: '',
    status: undefined as Api.Position.Status | undefined,
    departmentId: ''
  })
  const searchItems = computed(() => [
    {
      label: '岗位',
      key: 'search',
      span: 5,
      labelWidth: 60,
      type: 'input',
      placeholder: '输入名称或编码',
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
  const editorVisible = ref(false)
  const detailVisible = ref(false)
  const editing = ref(false)
  const editId = ref('')
  const detail = ref<Api.Position.Detail>()
  const formRef = ref<FormInstance>()
  const form = reactive<Api.Position.CreateParams>({
    name: '',
    code: '',
    departmentIds: [],
    remark: ''
  })
  const rules: FormRules = {
    name: [{ required: true, message: '请输入岗位名称', trigger: 'blur' }],
    departmentIds: [
      { type: 'array', required: true, min: 1, message: '请选择至少一个部门', trigger: 'change' }
    ]
  }
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: '岗位名称', minWidth: 140 },
    { prop: 'code', label: '岗位编码', minWidth: 140 },
    {
      prop: 'departmentIds',
      label: '关联部门',
      minWidth: 180,
      formatter: (row: Api.Position.Item) =>
        row.departmentIds
          .map((id) => departments.value.find((item) => item.id === id)?.name || id)
          .join('、')
    },
    { prop: 'employeeCount', label: '员工数', width: 90 },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.Position.Item) =>
        h(ElTag, { type: positionStatusTagType[row.status] }, () => positionStatusLabel[row.status])
    },
    {
      prop: 'createdAt',
      label: '创建时间',
      minWidth: 190,
      formatter: (row: Api.Position.Item) => formatDateTime(row.createdAt)
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.Position.Item) =>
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
  async function loadPositions() {
    loading.value = true
    try {
      const res = await fetchPositionList({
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
  function handleSearch() {
    search.value = searchForm.search
    status.value = searchForm.status
    departmentId.value = searchForm.departmentId
    page.value = 1
    loadPositions()
  }
  function resetSearch() {
    searchForm.search = ''
    searchForm.status = undefined
    searchForm.departmentId = ''
    handleSearch()
  }
  function handleCurrentChange(value: number) {
    page.value = value
    loadPositions()
  }
  function handleSizeChange(value: number) {
    page.value = 1
    pageSize.value = value
    loadPositions()
  }
  function openEditor(row?: Api.Position.Item) {
    editing.value = !!row
    editId.value = row?.id || ''
    Object.assign(form, {
      name: row?.name || '',
      code: row?.code || '',
      departmentIds: [...(row?.departmentIds || [])],
      remark: row?.remark || ''
    })
    editorVisible.value = true
  }
  async function savePosition() {
    if (!(await formRef.value?.validate())) return
    saving.value = true
    try {
      if (editing.value)
        await updatePosition(editId.value, {
          name: form.name,
          departmentIds: form.departmentIds,
          remark: form.remark || null
        })
      else
        await createPosition({ ...form, code: form.code || undefined, remark: form.remark || null })
      ElMessage.success(editing.value ? '岗位已更新' : '岗位已创建')
      editorVisible.value = false
      await loadPositions()
    } finally {
      saving.value = false
    }
  }
  async function showDetail(row: Api.Position.Item) {
    const res = await fetchPositionDetail(row.id)
    detail.value = res.position
    detailVisible.value = true
  }
  async function handleRowAction(row: Api.Position.Item, action: string) {
    if (action === 'detail') return showDetail(row)
    if (action === 'edit') return openEditor(row)
    if (action === 'status') return toggleStatus(row)
    if (action === 'delete') return removePosition(row)
  }
  async function toggleStatus(row: Api.Position.Item) {
    const next: Api.Position.Status = row.status === 'active' ? 'disabled' : 'active'
    await ElMessageBox.confirm(
      next === 'disabled'
        ? '岗位有员工使用时后端会拒绝停用，继续吗？'
        : `确定启用岗位“${row.name}”吗？`,
      '确认'
    )
    await updatePositionStatus(row.id, next)
    ElMessage.success('岗位状态已更新')
    await loadPositions()
  }
  async function removePosition(row: Api.Position.Item) {
    if (row.employeeCount > 0) {
      ElMessage.warning('该岗位仍有员工使用，请先调整员工岗位')
      return
    }
    await ElMessageBox.confirm(`确定永久删除岗位“${row.name}”吗？`, '删除岗位', { type: 'warning' })
    await deletePosition(row.id)
    ElMessage.success('岗位已删除')
    await loadPositions()
  }
  onMounted(async () => {
    const res = await fetchDepartmentOptions()
    departments.value = res.items
    await loadPositions()
  })
</script>
