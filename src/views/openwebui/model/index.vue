<!-- Open WebUI 模型管理 -->
<template>
  <div class="model-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="loadData">
        <template #left>
          <ElSpace wrap>
            <ElInput v-model="keyword" placeholder="搜索模型 ID" clearable class="w-56" />
            <ElButton type="primary" :loading="syncing" @click="syncModels">同步模型</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ElTable :data="filteredModels" v-loading="loading" stripe height="100%">
        <ElTableColumn label="模型 ID" min-width="260" prop="id" show-overflow-tooltip />
        <ElTableColumn label="名称" min-width="180">
          <template #default="{ row }">{{ row.info?.name || row.name || '-' }}</template>
        </ElTableColumn>
        <ElTableColumn label="来源" width="140" prop="owned_by" />
        <ElTableColumn label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <ElButton link type="danger" @click="removeModel(row)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { owGetAllModels, owSyncModels, owDeleteModel, type OwModel } from '@/api/openWebui'

  defineOptions({ name: 'OpenWebuiModel' })

  const loading = ref(false)
  const syncing = ref(false)
  const models = ref<OwModel[]>([])
  const keyword = ref('')

  const filteredModels = computed(() => {
    const key = keyword.value.trim().toLowerCase()
    if (!key) return models.value
    return models.value.filter((item) => item.id.toLowerCase().includes(key))
  })

  const loadData = async () => {
    loading.value = true
    try {
      const data = await owGetAllModels()
      models.value = Array.isArray(data) ? data : []
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载模型失败')
    } finally {
      loading.value = false
    }
  }

  const syncModels = async () => {
    syncing.value = true
    try {
      await owSyncModels()
      ElMessage.success('模型同步已触发')
      loadData()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '同步失败')
    } finally {
      syncing.value = false
    }
  }

  const removeModel = async (row: OwModel) => {
    try {
      await ElMessageBox.confirm(`确定删除模型 ${row.id} 吗？`, '危险操作', {
        type: 'error',
        confirmButtonText: '确认删除'
      })
      await owDeleteModel(row.id)
      ElMessage.success('模型已删除')
      loadData()
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') {
        ElMessage.error(error instanceof Error ? error.message : '删除失败')
      }
    }
  }

  onMounted(loadData)
</script>
