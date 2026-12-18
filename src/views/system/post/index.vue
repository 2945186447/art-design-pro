<!-- 岗位管理页面 -->
<template>
  <div class="post-page art-full-height">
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
            <ElButton @click="openDialog()" v-ripple>新增岗位</ElButton>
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
      :title="editing ? '编辑岗位' : '新增岗位'"
      width="480px"
      align-center
    >
      <ElForm label-width="80px">
        <ElFormItem label="岗位名称">
          <ElInput v-model="form.name" placeholder="请输入岗位名称" maxlength="30" />
        </ElFormItem>
        <ElFormItem label="岗位编码">
          <ElInput v-model="form.code" placeholder="请输入岗位编码" />
        </ElFormItem>
        <ElFormItem label="排序">
          <ElInputNumber v-model="form.sort" :min="0" class="w-full" />
        </ElFormItem>
        <ElFormItem label="状态">
          <ElSwitch v-model="form.enabled" />
        </ElFormItem>
        <ElFormItem label="备注">
          <ElInput v-model="form.remark" type="textarea" :rows="2" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取消</ElButton>
        <ElButton type="primary" @click="savePost">确定</ElButton>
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

  defineOptions({ name: 'SystemPost' })

  interface PostItem {
    id: string
    name: string
    code: string
    sort: number
    enabled: boolean
    remark: string
    createdAt: string
  }

  const STORAGE_KEY = 'sys-posts'

  const posts = ref<PostItem[]>(loadPosts())
  const dialogVisible = ref(false)
  const editing = ref<PostItem | null>(null)
  const form = reactive({ name: '', code: '', sort: 0, enabled: true, remark: '' })
  const searchForm = ref({ name: '', code: '' })

  const searchItems = computed(() => [
    {
      label: '岗位名称',
      key: 'name',
      type: 'input',
      props: { clearable: true, placeholder: '请输入岗位名称' }
    },
    {
      label: '岗位编码',
      key: 'code',
      type: 'input',
      props: { clearable: true, placeholder: '请输入岗位编码' }
    }
  ])

  function loadPosts(): PostItem[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? JSON.parse(raw) : []
    } catch {
      return []
    }
  }

  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(posts.value))
    refreshData()
  }

  const localApi = (params: { current?: number; size?: number; name?: string; code?: string }) => {
    let list = [...posts.value]
    if (params.name) list = list.filter((item) => item.name.includes(params.name))
    if (params.code) list = list.filter((item) => item.code.includes(params.code))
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
        { prop: 'name', label: '岗位名称', minWidth: 160 },
        { prop: 'code', label: '岗位编码', minWidth: 140 },
        { prop: 'sort', label: '排序', width: 90 },
        {
          prop: 'enabled',
          label: '状态',
          width: 100,
          formatter: (row: PostItem) =>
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
          formatter: (row: PostItem) =>
            h('div', [
              h(ArtButtonTable, { type: 'edit', onClick: () => openDialog(row) }),
              h(ArtButtonTable, { type: 'delete', onClick: () => removePost(row) })
            ])
        }
      ]
    }
  })

  const handleSearch = (params: { name?: string; code?: string }) => {
    replaceSearchParams(params)
    getData()
  }

  const handleReset = () => resetSearchParams()

  const openDialog = (row?: PostItem) => {
    editing.value = row || null
    Object.assign(
      form,
      row
        ? {
            name: row.name,
            code: row.code,
            sort: row.sort,
            enabled: row.enabled,
            remark: row.remark
          }
        : { name: '', code: '', sort: 0, enabled: true, remark: '' }
    )
    dialogVisible.value = true
  }

  const savePost = () => {
    if (!form.name.trim()) {
      ElMessage.warning('请输入岗位名称')
      return
    }
    if (editing.value) {
      Object.assign(editing.value, { ...form, name: form.name.trim() })
    } else {
      posts.value.unshift({
        id: `${Date.now()}`,
        ...form,
        name: form.name.trim(),
        createdAt: new Date().toLocaleString('zh-CN')
      })
    }
    save()
    dialogVisible.value = false
    ElMessage.success('保存成功')
  }

  const removePost = async (row: PostItem) => {
    try {
      await ElMessageBox.confirm(`确定删除岗位「${row.name}」吗？`, '提示', { type: 'warning' })
      posts.value = posts.value.filter((item) => item.id !== row.id)
      save()
      ElMessage.success('已删除')
    } catch {
      // 取消
    }
  }
</script>
