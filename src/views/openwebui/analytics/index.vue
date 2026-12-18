<!-- Open WebUI 统计概览 -->
<template>
  <div class="analytics-page art-full-height overflow-y-auto">
    <div class="flex-cb mb-4">
      <div>
        <h2 class="text-lg font-semibold">Open WebUI 运营概览</h2>
        <p class="text-sm text-g-500 mt-1">数据来自 Open WebUI 管理端统计接口</p>
      </div>
      <ElButton :loading="loading" @click="loadData">刷新</ElButton>
    </div>

    <ElRow :gutter="16">
      <ElCol :span="6" v-for="card in cards" :key="card.label">
        <ElCard class="mb-4">
          <div class="flex-c gap-4">
            <div class="size-12 flex-cc rounded-lg bg-theme/10">
              <ArtSvgIcon :icon="card.icon" class="text-xl text-theme" />
            </div>
            <div>
              <div class="text-2xl font-semibold">{{ card.value }}</div>
              <div class="text-sm text-g-500 mt-1">{{ card.label }}</div>
            </div>
          </div>
        </ElCard>
      </ElCol>
    </ElRow>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, onMounted } from 'vue'
  import { ElMessage } from 'element-plus'
  import { owGetAnalyticsSummary } from '@/api/openWebui'

  defineOptions({ name: 'OpenWebuiAnalytics' })

  const loading = ref(false)
  const summary = ref<{
    total_messages?: number
    total_chats?: number
    total_models?: number
    total_users?: number
  }>({})

  const cards = computed(() => [
    { label: '消息总数', value: summary.value.total_messages ?? 0, icon: 'ri:message-3-line' },
    { label: '会话总数', value: summary.value.total_chats ?? 0, icon: 'ri:chat-3-line' },
    { label: '模型总数', value: summary.value.total_models ?? 0, icon: 'ri:bot-line' },
    { label: '用户总数', value: summary.value.total_users ?? 0, icon: 'ri:user-line' }
  ])

  const loadData = async () => {
    loading.value = true
    try {
      summary.value = await owGetAnalyticsSummary()
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载统计失败')
    } finally {
      loading.value = false
    }
  }

  onMounted(loadData)
</script>
