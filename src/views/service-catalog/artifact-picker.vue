<template>
  <ArtDialog
    :model-value="true"
    title="选择程序包"
    append-to-body
    width="min(780px, 95vw)"
    align-center
    :close-on-click-modal="false"
    @close="emit('close')"
  >
    <ElTabs v-model="tab">
      <ElTabPane label="选择已有版本" name="list">
        <ArtTableHeader v-model:columns="columnChecks" :loading="loading" @refresh="refresh">
          <template #left
            ><span class="text-sm text-g-500">选择历史版本并保存服务即可回滚。</span></template
          >
        </ArtTableHeader>
        <ArtTable
          :data="items"
          :columns="columns"
          :loading="loading"
          :height="280"
          :pagination="{ current: page, size: pageSize, total }"
          :pagination-options="{ align: 'right' }"
          @pagination:size-change="resize"
          @pagination:current-change="changePage"
        />
      </ElTabPane>
      <ElTabPane label="上传新版本" name="upload">
        <ElForm ref="form" :model="upload" label-width="80px" :disabled="saving" @submit.prevent>
          <ElFormItem
            label="ZIP 文件"
            prop="file"
            :rules="[{ required: true, message: '请选择 ZIP 文件' }]"
          >
            <ElUpload
              class="w-full"
              drag
              accept=".zip"
              :auto-upload="false"
              :show-file-list="false"
              :on-change="pick"
            >
              <div v-if="upload.file" class="break-all"
                >{{ upload.file.name }} · {{ sizeLabel(upload.file.size) }}</div
              >
              <div v-else>拖入 ZIP 文件或<em class="text-theme">点击选择</em></div>
              <template #tip
                ><div class="el-upload__tip"
                  >ZIP 不超过 64 MiB，根目录仅放 manifest.json 和已打包依赖的
                  index.cjs。名称和版本从清单自动读取。</div
                ></template
              >
            </ElUpload>
            <ElProgress v-if="saving" class="mt-2 w-full" :percentage="progress" />
          </ElFormItem>
        </ElForm>
      </ElTabPane>
    </ElTabs>
    <template #footer>
      <ElButton @click="emit('close')">{{ saving ? '取消上传' : '取消' }}</ElButton>
      <ElButton v-if="tab === 'upload'" type="primary" :loading="saving" @click="submit">{{
        saving && progress === 100 ? '正在校验' : '上传并选用'
      }}</ElButton>
    </template>
  </ArtDialog>
</template>
<script setup lang="ts">
  import { h, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
  import { ElButton, ElMessage, type UploadFile, type FormInstance } from 'element-plus'
  import { fetchMcpArtifacts, uploadMcpArtifact } from '@/api/mcp-service'
  import { useTableColumns } from '@/hooks/core/useTableColumns'
  import { formatDateTime } from '@/utils/dateTime'
  import { showResourceError } from '@/utils/resourceConfig'
  type Artifact = Api.McpService.Artifact
  const props = defineProps<{
    currentId: string
  }>()
  const emit = defineEmits<{ close: []; select: [artifact: Artifact] }>()
  const tab = ref('list')
  const items = ref<Artifact[]>([])
  const page = ref(1),
    pageSize = ref(10),
    total = ref(0)
  const loading = ref(false),
    saving = ref(false),
    progress = ref(0)
  const form = ref<FormInstance>()
  const upload = reactive<{ file?: File }>({})
  const controller = new AbortController()
  const sizeLabel = (bytes: number) =>
    bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KiB' : (bytes / 1048576).toFixed(1) + ' MiB'
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'name', label: '名称', minWidth: 110, showOverflowTooltip: true },
    { prop: 'fileName', label: '文件名', minWidth: 140, showOverflowTooltip: true },
    { prop: 'version', label: '版本', minWidth: 100, showOverflowTooltip: true },
    {
      prop: 'sizeBytes',
      label: '大小',
      width: 95,
      formatter: (row: Artifact) => sizeLabel(row.sizeBytes)
    },
    { prop: 'sha256', label: 'SHA-256', width: 110, showOverflowTooltip: true },
    {
      prop: 'createdAt',
      label: '上传时间',
      minWidth: 170,
      formatter: (row: Artifact) => formatDateTime(row.createdAt)
    },
    {
      prop: 'operation',
      label: '操作',
      fixed: 'right',
      width: 82,
      formatter: (row: Artifact) =>
        h(ElButton, { link: true, type: 'primary', onClick: () => emit('select', row) }, () =>
          row.id === props.currentId ? '已选用' : '选用'
        )
    }
  ])
  let requestId = 0
  async function refresh() {
    const current = ++requestId
    loading.value = true
    try {
      const result = await fetchMcpArtifacts({
        page: page.value,
        pageSize: pageSize.value
      })
      if (current !== requestId) return
      items.value = result.items
      total.value = result.pagination.total
    } catch (error) {
      showResourceError(error)
    } finally {
      if (current === requestId) loading.value = false
    }
  }
  function changePage(n: number) {
    page.value = n
    void refresh()
  }
  function resize(n: number) {
    pageSize.value = n
    changePage(1)
  }
  function pick(file: UploadFile) {
    const raw = file.raw
    upload.file = undefined
    if (!raw || !/\.zip$/i.test(raw.name) || !raw.size || raw.size > 64 * 1024 * 1024) {
      ElMessage.warning('请选择不超过 64 MiB 的 ZIP 文件')
      return
    }
    upload.file = raw
    form.value?.clearValidate('file')
  }
  async function submit() {
    if (saving.value || !(await form.value?.validate().catch(() => false)) || !upload.file) return
    saving.value = true
    progress.value = 0
    try {
      const data = new FormData()
      data.set('file', upload.file)
      const { artifact } = await uploadMcpArtifact(data, controller.signal, (n) => {
        progress.value = n
      })
      if (!controller.signal.aborted) emit('select', artifact)
    } catch (error) {
      if (!controller.signal.aborted) showResourceError(error)
    } finally {
      saving.value = false
    }
  }
  onMounted(refresh)
  onBeforeUnmount(() => {
    requestId++
    controller.abort()
  })
</script>
