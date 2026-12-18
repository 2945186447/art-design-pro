<!-- 部门管理页面 -->
<template>
  <div class="dept-page art-full-height">
    <ArtSearchBar
      v-model="searchForm"
      :items="searchItems"
      :showExpand="false"
      @reset="handleReset"
      @search="handleSearch"
    />

    <ElCard class="art-table-card">
      <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refreshData">
        <template #left>
          <ElSpace wrap>
            <ElButton @click="openDialog()" v-ripple>新增部门</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />
    </ElCard>

    <ElDialog
      v-model="dialogVisible"
      :title="editing ? '编辑部门' : '新增部门'"
      width="480px"
      align-center
    >
      <ElForm label-width="80px">
        <ElFormItem label="部门名称">
          <ElInput v-model="form.name" placeholder="请输入部门名称" maxlength="30" />
        </ElFormItem>
        <ElFormItem label="上级部门">
          <ElSelect v-model="form.parentId" clearable placeholder="请选择上级部门" class="w-full">
            <ElOption
              v-for="item in deptOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="负责人">
          <ElInput v-model="form.leader" placeholder="请输入负责人" />
        </ElFormItem>
        <ElFormItem label="排序">
          <ElInputNumber v-model="form.sort" :min="0" class="w-full" />
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSwitch v-model="form.enabled" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" @click="saveDept">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, reactive, computed, h } from 'vue'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import { useTable } from '@/hooks/core/useTable'
  import { ApiStatus } from '@/utils/http/status'

  defineOptions({ name: 'SystemDept' })

  interface DeptItem {
    id: string
    name: string
    parentId: string
    leader: string
    sort: number
    enabled: boolean
    createdAt: string
  }

  const STORAGE_KEY = 'sys-depts'

  const departments = ref<DeptItem[]>(loadDepts())
  const dialogVisible = ref(false)
  const editing = ref<DeptItem | null>(null)
  const form = reactive({ name: '', parentId: '', leader: '', sort: 0, enabled: true })
  const searchForm = ref({ name: '', leader: '' })

  const searchItems = computed(() => [
    {
      label: '部门名称',
      key: 'name',
      type: 'input',
      props: { clearable: true, placeholder: '请输入部门名称' }
    },
    {
      label: '负责人',
      key: 'leader',
      type: 'input',
      props: { clearable: true, placeholder: '请输入负责人' }
    }
  ])

  const deptOptions = computed(() =>
    departments.value.map((item) => ({ id: item.id, name: item.name }))
  )

  function loadDepts(): DeptItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(departments.value))
    refreshData()
  }

  const localApi = (params: {
    current?: number
    size?: number
    name?: string
    leader?: string
  }) => {
    let list = [...departments.value]
    if (params.name) list = list.filter((item) => item.name.includes(params.name))
    if (params.leader) list = list.filter((item) => item.leader.includes(params.leader))
    const current = params.current ?? 1
    const size = params.size ?? 20
    return Promise.resolve({
      code: ApiStatus.success,
      msg: '',
      data: { records: list.slice((current - 1) * size, current * size), total: list.length }
    })
  }

  const {
    columns,
    columnChecks,
    data,
    loading,
    pagination,
    getData,
    replaceSearchParams,
    resetSearchParams,
    handleSizeChange,
    handleCurrentChange,
    refreshData
  } = useTable({
    core: {
      apiFn: localApi,
      apiParams: { current: 1, size: 20 },
      columnsFactory: () => [
        { prop: 'name', label: '部门名称', minWidth: 180 },
        { prop: 'leader', label: '负责人', minWidth: 140 },
        { prop: 'sort', label: '排序', width: 90 },
        {
          prop: 'enabled',
          label: '状态',
          width: 100,
          formatter: (row: DeptItem) =>
            h(ElTag, { type: row.enabled ? 'success' : 'info', size: 'small' }, () =>
              row.enabled ? '启用' : '停用'
            )
        },
        { prop: 'createdAt', label: '创建时间', width: 180 },
        {
          prop: 'operation',
          label: '操作',
          width: 120,
          fixed: 'right',
          formatter: (row: DeptItem) =>
            h('div', [
              h(ArtButtonTable, { type: 'edit', onClick: () => openDialog(row) }),
              h(ArtButtonTable, { type: 'delete', onClick: () => removeDept(row) })
            ])
        }
      ]
    }
  })

  const handleSearch = (params: { name?: string; leader?: string }) => {
    replaceSearchParams(params)
    getData()
  }

  const handleReset = () => resetSearchParams()

  const openDialog = (row?: DeptItem) => {
    editing.value = row || null
    Object.assign(
      form,
      row
        ? {
            name: row.name,
            parentId: row.parentId,
            leader: row.leader,
            sort: row.sort,
            enabled: row.enabled
          }
        : { name: '', parentId: '', leader: '', sort: 0, enabled: true }
    )
    dialogVisible.value = true
  }

  const saveDept = () => {
    if (!form.name.trim()) {
      ElMessage.warning('请输入部门名称')
      return
    }
    if (editing.value) {
      Object.assign(editing.value, { ...form, name: form.name.trim() })
    } else {
      departments.value.unshift({
        id: `${Date.now()}`,
        ...form,
        name: form.name.trim(),
        parentId: form.parentId || '',
        createdAt: new Date().toLocaleString('zh-CN')
      })
    }
    save()
    dialogVisible.value = false
    ElMessage.success('保存成功')
  }

  const removeDept = async (row: DeptItem) => {
    try {
      await ElMessageBox.confirm(`确定删除部门「${row.name}」吗？`, '提示', { type: 'warning' })
      departments.value = departments.value.filter((item) => item.id !== row.id)
      save()
      ElMessage.success('已删除')
    } catch {
      // 取消
    }
  }
</script>
