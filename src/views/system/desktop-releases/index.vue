<template>
  <div class="art-full-height">
    <ArtSearchBar
      v-show="showSearchBar"
      v-model="filters"
      :items="searchItems"
      :is-expand="true"
      :show-expand="false"
      @search="search"
      @reset="reset"
    />
    <ElCard class="art-table-card" :style="{ marginTop: showSearchBar ? '12px' : '0' }">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="refreshData"
      >
        <template #left>
          <ElButton type="primary" v-ripple @click="openEditor()">发布版本</ElButton>
        </template>
      </ArtTableHeader>
      <ArtTable
        :loading="loading"
        :data="data"
        :columns="columns"
        :pagination="pagination"
        :pagination-options="{ align: 'right' }"
        @pagination:size-change="handleSizeChange"
        @pagination:current-change="handleCurrentChange"
      />
    </ElCard>
    <ReleaseEditor v-if="editorVisible" v-model="editorVisible" :release="editing" @saved="saved" />
    <ArtDialog v-model="detailVisible" title="版本详情" width="min(640px, 94vw)" destroy-on-close>
      <ElDescriptions v-if="detail" :column="2" label-width="98px" border>
        <ElDescriptionsItem label="版本号">{{ detail.version }}</ElDescriptionsItem>
        <ElDescriptionsItem label="平台">{{
          releasePlatformName(detail.platform)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="渠道">{{
          releaseChannel[detail.channel].label
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="状态">{{
          releaseStatus[detail.status].label
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="更新策略">{{ policy(detail).label }}</ElDescriptionsItem>
        <ElDescriptionsItem label="安装包">{{ formatSize(detail.packageSize) }}</ElDescriptionsItem>
        <ElDescriptionsItem label="发布时间" :span="2">{{
          formatDateTime(detail.publishedAt)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem v-if="detail.withdrawnAt" label="撤回时间" :span="2">{{
          formatDateTime(detail.withdrawnAt)
        }}</ElDescriptionsItem>
        <ElDescriptionsItem label="更新说明" :span="2"
          ><div class="max-h-40 overflow-y-auto whitespace-pre-wrap break-all">{{
            detail.releaseNotes || '—'
          }}</div></ElDescriptionsItem
        >
        <ElDescriptionsItem label="SHA-256" :span="2"
          ><code class="break-all">{{ detail.sha256 }}</code></ElDescriptionsItem
        >
        <ElDescriptionsItem label="SHA-512" :span="2"
          ><code class="break-all">{{ detail.sha512 }}</code></ElDescriptionsItem
        >
      </ElDescriptions>
      <template #footer>
        <ElButton @click="detailVisible = false">关闭</ElButton>
        <ElButton
          v-if="detail?.status === 'published'"
          tag="a"
          :href="releaseDownload(detail.downloadUrl)"
          :download="detail.downloadUrl.startsWith('/') ? '' : undefined"
          :target="detail.downloadUrl.startsWith('/') ? undefined : '_blank'"
          rel="noopener noreferrer"
          type="primary"
          >下载安装包</ElButton
        >
      </template>
    </ArtDialog>
  </div>
</template>
<script setup lang="ts">
  import { h, ref } from 'vue'
  import { ElTag, ElMessageBox, ElMessage } from 'element-plus'
  import ArtButtonMore, {
    type ButtonMoreItem
  } from '@/components/core/forms/art-button-more/index.vue'
  import { useTable } from '@/hooks/core/useTable'
  import { formatDateTime } from '@/utils/dateTime'
  import {
    fetchReleases,
    saveRelease,
    releaseDownload,
    type DesktopRelease,
    type ReleaseQuery
  } from '@/api/desktop-release'
  import {
    releaseChannel,
    releaseStatus,
    releasePlatforms,
    releasePolicy,
    releasePlatformName
  } from '@/enums/desktopReleaseEnum'
  import ReleaseEditor from './release-editor.vue'
  defineOptions({ name: 'DesktopReleases' })
  const showSearchBar = ref(true)
  const editorVisible = ref(false)
  const detailVisible = ref(false)
  const detail = ref<DesktopRelease>()
  const editing = ref<DesktopRelease>()
  const filters = ref<Partial<ReleaseQuery>>({})
  const searchItems = [
    {
      key: 'search',
      label: '版本',
      type: 'input',
      span: 6,
      labelWidth: 52,
      props: { clearable: true, placeholder: '版本号或更新说明', maxlength: 100 }
    },
    {
      key: 'platform',
      label: '平台',
      type: 'select',
      span: 5,
      labelWidth: 52,
      props: {
        clearable: true,
        placeholder: '全部平台',
        options: releasePlatforms.map(({ value, label }) => ({ value, label }))
      }
    },
    {
      key: 'channel',
      label: '渠道',
      type: 'select',
      span: 4,
      labelWidth: 52,
      props: {
        clearable: true,
        placeholder: '全部渠道',
        options: Object.entries(releaseChannel).map(([value, item]) => ({
          value,
          label: item.label
        }))
      }
    },
    {
      key: 'status',
      label: '状态',
      type: 'select',
      span: 4,
      labelWidth: 52,
      props: {
        clearable: true,
        placeholder: '全部状态',
        options: Object.entries(releaseStatus).map(([value, item]) => ({
          value,
          label: item.label
        }))
      }
    }
  ]
  const policy = (row: DesktopRelease) =>
    row.mandatory ? releasePolicy.mandatory : releasePolicy.optional
  const tag = (item: {
    type: 'success' | 'primary' | 'info' | 'warning' | 'danger'
    label: string
  }) => h(ElTag, { type: item.type }, () => item.label)
  const formatSize = (size: number) =>
    size < 1024
      ? size + ' B'
      : size < 1024 ** 2
        ? (size / 1024).toFixed(1) + ' KiB'
        : (size / 1024 ** 2).toFixed(1) + ' MiB'
  const {
    columns,
    columnChecks,
    loading,
    data,
    pagination,
    getData,
    replaceSearchParams,
    resetSearchParams,
    refreshData,
    handleSizeChange,
    handleCurrentChange
  } = useTable({
    core: {
      apiFn: fetchReleases,
      apiParams: { current: 1, size: 20 },
      columnsFactory: () => [
        { prop: 'version', label: '版本号', minWidth: 105, showOverflowTooltip: true },
        {
          prop: 'platform',
          label: '平台',
          minWidth: 145,
          formatter: (row) => releasePlatformName(row.platform)
        },
        {
          prop: 'channel',
          label: '渠道',
          width: 95,
          formatter: (row) => tag(releaseChannel[row.channel])
        },
        { prop: 'mandatory', label: '更新策略', width: 112, formatter: (row) => tag(policy(row)) },
        {
          prop: 'status',
          label: '状态',
          width: 95,
          formatter: (row) => tag(releaseStatus[row.status])
        },
        {
          prop: 'packageSize',
          label: '安装包大小',
          minWidth: 115,
          formatter: (row) => formatSize(row.packageSize)
        },
        {
          prop: 'releaseNotes',
          label: '更新说明',
          minWidth: 180,
          showOverflowTooltip: true,
          formatter: (row) => row.releaseNotes || '—'
        },
        {
          prop: 'publishedAt',
          label: '发布时间',
          minWidth: 176,
          formatter: (row) => formatDateTime(row.publishedAt)
        },
        {
          prop: 'operation',
          label: '操作',
          fixed: 'right',
          width: 80,
          formatter: (row) =>
            h(ArtButtonMore, {
              list: [
                { key: 'detail', label: '查看详情', icon: 'ri:eye-line' },
                { key: 'edit', label: '编辑版本', icon: 'ri:edit-2-line' },
                row.status === 'published'
                  ? {
                      key: 'withdraw',
                      label: '撤回版本',
                      icon: 'ri:arrow-go-back-line',
                      color: 'var(--el-color-danger)'
                    }
                  : { key: 'publish', label: '重新发布', icon: 'ri:upload-cloud-line' }
              ],
              onClick: (action: ButtonMoreItem) => handleAction(row, String(action.key))
            })
        }
      ]
    }
  })
  function search() {
    const { search, platform, status, channel } = filters.value
    replaceSearchParams({
      search: search?.trim() || undefined,
      platform: platform || undefined,
      status: status || undefined,
      channel: channel || undefined
    })
    getData()
  }
  function reset() {
    filters.value = {}
    resetSearchParams()
  }
  function openEditor(row?: DesktopRelease) {
    editing.value = row
    editorVisible.value = true
  }
  function saved() {
    if (editing.value) refreshData()
    else reset()
  }
  const updating = ref(false)
  async function handleAction(row: DesktopRelease, action: string) {
    if (action === 'detail') {
      detail.value = row
      detailVisible.value = true
      return
    }
    if (action === 'edit') {
      openEditor(row)
      return
    }
    if (updating.value || !['withdraw', 'publish'].includes(action)) return
    const withdraw = action === 'withdraw'
    const title = withdraw ? '撤回版本' : '重新发布'
    const note = withdraw
      ? '客户端下次检查时将不再收到此版本，托管安装包也将停止下载。'
      : row.mandatory
        ? '当前版本已启用强制更新，低于此版本的客户端启动时将被要求升级。'
        : '客户端下次检查时可获取此版本。'
    updating.value = true
    try {
      const confirmed = await ElMessageBox.confirm(
        '确认' + title + ' ' + releasePlatformName(row.platform) + ' ' + row.version + '？' + note,
        title,
        { type: 'warning', confirmButtonText: title, cancelButtonText: '取消' }
      ).then(
        () => true,
        () => false
      )
      if (!confirmed) return
      await saveRelease(row, { ...row, status: withdraw ? 'withdrawn' : 'published' })
      ElMessage.success(withdraw ? '版本已撤回' : '版本已重新发布')
      await refreshData()
    } catch {
      await refreshData()
    } finally {
      updating.value = false
    }
  }
</script>
