<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      v-model="filters"
      :items="searchItems"
      :show-expand="false"
      @search="search"
      @reset="reset"
    />
    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="load(true)"
      >
        <template #left>
          <ElSpace wrap>
            <ElButton
              type="primary"
              v-auth="'add'"
              v-ripple
              :disabled="loading || failed"
              @click="open()"
              >新增菜单</ElButton
            >
            <ElButton v-ripple :disabled="!rows.length" @click="toggleExpand">{{
              expanded ? '全部收起' : '全部展开'
            }}</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>
      <ArtTable
        row-key="id"
        :data="rows"
        :loading="loading"
        :columns="columns"
        :expand-row-keys="expandedKeys"
        :empty-text="failed ? '菜单加载失败，请刷新重试' : '暂无数据'"
        :pagination="pagination"
        :pagination-options="{ pageSizes: [2, 5, 10, 20], align: 'right' }"
        @pagination:size-change="changeSize"
        @pagination:current-change="current = $event"
      />
    </ElCard>
    <MenuDialog v-model="visible" :item="editing" :parent="parent" :items="items" @saved="saved" />
  </div>
</template>

<script setup lang="ts">
  import { ElTag, ElMessageBox } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import type { RouteMeta } from '@/types/router'
  import { fetchMenus, deleteMenu, type MenuItem } from '@/api/menu'
  import { menuKinds, menuStatuses } from '@/enums/menuEnum'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { refreshMenuRoutes } from '@/router/guards/beforeEach'
  import { buildMenuTree, type MenuNode } from '@/utils/menuTree'
  import MenuDialog from './modules/menu-dialog.vue'

  defineOptions({ name: 'Menus' })
  const router = useRouter()
  const route = useRoute()
  const showSearchBar = ref(true)
  const filters = ref({ name: '', route: '', status: '' })
  const applied = ref({ ...filters.value })
  const searchItems = [
    {
      label: '菜单',
      key: 'name',
      type: 'input',
      props: { placeholder: '名称或权限标识', clearable: true }
    },
    {
      label: '路由',
      key: 'route',
      type: 'input',
      props: { placeholder: '路由地址或链接', clearable: true }
    },
    {
      label: '状态',
      key: 'status',
      type: 'select',
      props: {
        placeholder: '全部状态',
        clearable: true,
        options: Object.entries(menuStatuses).map(([value, { label }]) => ({ value, label }))
      }
    }
  ]
  const items = ref<MenuItem[]>([])
  const loading = ref(false)
  const failed = ref(false)
  const expanded = ref(true)
  const current = ref(1)
  const size = ref(10)
  const visible = ref(false)
  const editing = ref<MenuItem>()
  const parent = ref<MenuItem>()
  const tree = computed(() => buildMenuTree(items.value))

  const filtered = computed(() => {
    const name = applied.value.name?.trim().toLowerCase()
    const path = applied.value.route?.trim().toLowerCase()
    const status = applied.value.status
    if (!name && !path && !status) return tree.value
    function filter(nodes: MenuNode[]): MenuNode[] {
      return nodes.flatMap((node) => {
        const match =
          (!name || [node.title, node.code].some((text) => text.toLowerCase().includes(name))) &&
          (!path || [node.fullPath, node.link].some((text) => text.toLowerCase().includes(path))) &&
          (!status || node.status === status)
        const children = filter(node.children)
        return match || children.length ? [{ ...node, children }] : []
      })
    }
    return filter(tree.value)
  })
  // 按一级菜单分页，避免子项与上级分离。
  const pagination = computed(() => ({
    current: current.value,
    size: size.value,
    total: filtered.value.length
  }))
  const rows = computed(() =>
    filtered.value.slice((current.value - 1) * size.value, current.value * size.value)
  )
  const expandedKeys = computed(() => (expanded.value ? items.value.map((item) => item.id) : []))
  function toggleExpand() {
    expanded.value = !expanded.value
  }
  function changeSize(value: number) {
    size.value = value
    current.value = 1
  }
  function search() {
    applied.value = { ...filters.value }
    current.value = 1
    expanded.value = true
  }
  function reset() {
    filters.value = { name: '', route: '', status: '' }
    search()
    void load(true)
  }

  let requestId = 0
  async function load(sync = false) {
    const id = ++requestId
    loading.value = true
    try {
      const result = await fetchMenus()
      if (id !== requestId) return
      items.value = result.items
      failed.value = false
      current.value = Math.min(
        current.value,
        Math.max(1, Math.ceil(filtered.value.length / size.value))
      )
      if (sync) refreshMenuRoutes(result.items, router)
    } catch {
      if (id === requestId) failed.value = true
    } finally {
      if (id === requestId) loading.value = false
    }
  }
  onMounted(() => load())
  function open(item?: MenuItem, owner?: MenuItem) {
    editing.value = item
    parent.value = owner
    visible.value = true
  }
  async function saved(item: MenuItem) {
    await load(true)
    if (failed.value) return
    if (!editing.value) {
      filters.value = { name: '', route: '', status: '' }
      search()
    }
    let root = item
    while (root.parentId) {
      const owner = items.value.find((row) => row.id === root.parentId)
      if (!owner) break
      root = owner
    }
    const index = filtered.value.findIndex((row) => row.id === root.id)
    if (index >= 0) current.value = Math.floor(index / size.value) + 1
    expanded.value = true
  }
  async function remove(row: MenuNode) {
    if (row.children.length || items.value.some((item) => item.parentId === row.id)) {
      ElMessage.warning('请先移除下级菜单或按钮')
      return
    }
    const confirmed = await ElMessageBox.confirm(
      `确定删除「${row.title}」吗？删除后无法恢复。`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '删除',
        cancelButtonText: '取消'
      }
    ).then(
      () => true,
      () => false
    )
    if (!confirmed) return
    loading.value = true
    try {
      await deleteMenu(row.id)
      ElMessage.success('删除成功')
      await load(true)
    } catch {
      loading.value = false
    }
  }

  // 与工具栏 v-auth 一致，使用当前菜单的按钮权限。
  const permissions = computed(() => {
    const authList = route.meta.authList as RouteMeta['authList']
    return new Set(authList?.map((item) => item.authMark))
  })

  function rowActions(row: MenuNode): ButtonMoreItem[] {
    const actions: ButtonMoreItem[] = []
    if (permissions.value.has('edit')) {
      actions.push({ key: 'edit', label: '编辑', icon: 'ri:edit-2-line' })
    }
    if (permissions.value.has('add') && (row.kind === 'directory' || row.kind === 'page')) {
      actions.push({
        key: 'add',
        label: row.kind === 'page' ? '新增按钮' : '新增下级',
        icon: 'ri:add-line'
      })
    }
    if (permissions.value.has('delete') && !row.builtin) {
      actions.push({
        key: 'delete',
        label: '删除',
        icon: 'ri:delete-bin-4-line',
        color: 'var(--el-color-danger)',
        disabled: loading.value
      })
    }
    return actions
  }

  const { columnChecks, columns } = useTableColumns<MenuNode>(() => [
    { prop: 'title', label: '菜单名称', minWidth: 200, showOverflowTooltip: true },
    {
      prop: 'kind',
      label: '类型',
      width: 86,
      formatter: (row) => {
        const tag = menuKinds[row.kind]
        return h(ElTag, { type: tag.type }, () => tag.label)
      }
    },
    {
      prop: 'path',
      label: '路由地址',
      minWidth: 195,
      showOverflowTooltip: true,
      formatter: (row) => (row.kind === 'button' ? '—' : row.link || row.fullPath)
    },
    { prop: 'code', label: '权限标识', minWidth: 136, showOverflowTooltip: true },
    { prop: 'sort', label: '排序', width: 74 },
    {
      prop: 'status',
      label: '状态',
      width: 90,
      formatter: (row) => {
        const tag = menuStatuses[row.status]
        return h(ElTag, { type: tag.type }, () => tag.label)
      }
    },
    {
      prop: 'hidden',
      label: '导航显示',
      width: 100,
      formatter: (row) => (row.kind === 'button' ? '—' : row.hidden ? '隐藏' : '显示')
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row) =>
        h(ArtButtonMore, {
          list: rowActions(row),
          onClick: (action: ButtonMoreItem) => {
            if (action.key === 'edit') open(row)
            if (action.key === 'add') open(undefined, row)
            if (action.key === 'delete') void remove(row)
          }
        })
    }
  ])
</script>
