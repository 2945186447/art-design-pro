<!-- 中转站管理 - KEY 管理 -->
<template>
  <div class="key-page art-full-height">
    <!-- 搜索栏 -->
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
            <ElButton @click="openDialog()" v-ripple>新增 KEY</ElButton>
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
      :title="editing ? '编辑 KEY' : '新增 KEY'"
      width="480px"
      align-center
    >
      <ElForm label-width="80px">
        <ElFormItem label="名称">
          <ElInput v-model="form.name" placeholder="请输入名称" maxlength="30" />
        </ElFormItem>
        <ElFormItem label="KEY">
          <ElInput v-model="form.value" placeholder="请输入 KEY 值" />
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSwitch v-model="form.enabled" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" @click="saveKey">确定</ElButton>
      </template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
  import { ref, computed } from 'vue'
  import { ElMessage, ElMessageBox, ElTag } from 'element-plus'
  import ArtButtonTable from '@/components/core/forms/art-button-table/index.vue'
  import { useTable } from '@/hooks/core/useTable'
  import { ApiStatus } from '@/utils/http/status'

  defineOptions({ name: 'TransferKey' })

  interface KeyItem {
    id: string
    name: string
    value: string
    masked: string
    enabled: boolean
    createdAt: string
  }

  const STORAGE_KEY = 'sys-transfer-keys'

  const keys = ref<KeyItem[]>(loadKeys())
  const dialogVisible = ref(false)
  const editing = ref<KeyItem | null>(null)
  const form = ref({ name: '', value: '', enabled: true })
  const searchForm = ref({ name: '', enabled: undefined as boolean | undefined })

  const searchItems = computed(() => [
    {
      label: '名称',
      key: 'name',
      type: 'input',
      props: { clearable: true, placeholder: '请输入名称' }
    },
    {
      label: '状态',
      key: 'enabled',
      type: 'select',
      props: {
        clearable: true,
        placeholder: '请选择状态',
        options: [
          { label: '启用', value: true },
          { label: '停用', value: false }
        ]
      }
    }
  ])

  const mask = (value: string) => {
    if (!value) return ''
    if (value.length <= 8) return value
    return `${value.slice(0, 4)}****${value.slice(-4)}`
  }

  function loadKeys(): KeyItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(keys.value))
    refreshData()
  }

  /** 本地数据 apiFn，包装成项目统一响应格式 */
  const localKeyApi = (params: {
    current?: number
    size?: number
    name?: string
    enabled?: boolean
  }) => {
    let list = [...keys.value]
    if (params.name) list = list.filter((item) => item.name.includes(params.name))
    if (params.enabled !== undefined) list = list.filter((item) => item.enabled === params.enabled)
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
      apiFn: localKeyApi,
      apiParams: { current: 1, size: 20 },
      columnsFactory: () => [
        { type: 'index', width: 60, label: '序号' },
        { prop: 'name', label: '名称', minWidth: 180 },
        {
          prop: 'masked',
          label: 'KEY',
          minWidth: 240,
          formatter: (row: KeyItem) =>
            h('div', { class: 'flex items-center gap-2 font-mono' }, [
              h('span', row.masked),
              h(ArtButtonTable, { type: 'copy', onClick: () => copyKey(row) })
            ])
        },
        {
          prop: 'enabled',
          label: '状态',
          width: 110,
          formatter: (row: KeyItem) =>
            h(ElTag, { type: row.enabled ? 'success' : 'info', size: 'small' }, () =>
              row.enabled ? '启用' : '停用'
            )
        },
        { prop: 'createdAt', label: '创建时间', width: 180, sortable: true },
        {
          prop: 'operation',
          label: '操作',
          width: 120,
          fixed: 'right',
          formatter: (row: KeyItem) =>
            h('div', [
              h(ArtButtonTable, { type: 'edit', onClick: () => openDialog(row) }),
              h(ArtButtonTable, { type: 'delete', onClick: () => removeKey(row) })
            ])
        }
      ]
    }
  })

  const handleSearch = (params: { name?: string; enabled?: boolean }) => {
    replaceSearchParams(params)
    getData()
  }

  const handleReset = () => {
    resetSearchParams()
  }

  const openDialog = (row?: KeyItem) => {
    editing.value = row || null
    form.value = row
      ? { name: row.name, value: row.value, enabled: row.enabled }
      : { name: '', value: '', enabled: true }
    dialogVisible.value = true
  }

  const saveKey = () => {
    if (!form.value.name.trim() || !form.value.value.trim()) {
      ElMessage.warning('请填写名称和 KEY')
      return
    }
    if (editing.value) {
      Object.assign(editing.value, {
        name: form.value.name.trim(),
        value: form.value.value.trim(),
        enabled: form.value.enabled,
        masked: mask(form.value.value.trim())
      })
    } else {
      keys.value.unshift({
        id: `${Date.now()}`,
        name: form.value.name.trim(),
        value: form.value.value.trim(),
        masked: mask(form.value.value.trim()),
        enabled: form.value.enabled,
        createdAt: new Date().toLocaleString('zh-CN')
      })
    }
    save()
    dialogVisible.value = false
    ElMessage.success('保存成功')
    refreshData()
  }

  const removeKey = async (row: KeyItem) => {
    try {
      await ElMessageBox.confirm(`确定删除 KEY「${row.name}」吗？`, '提示', { type: 'warning' })
      keys.value = keys.value.filter((item) => item.id !== row.id)
      save()
      ElMessage.success('已删除')
    } catch {
      // 取消
    }
  }

  const copyKey = async (row: KeyItem) => {
    try {
      await navigator.clipboard.writeText(row.value)
      ElMessage.success('已复制完整 KEY')
    } catch {
      ElMessage.warning('复制失败，请手动复制')
    }
  }
</script>
