<!-- 中转站管理 - CPAMC -->
<template>
  <div class="cpamc-page art-full-height" v-loading="loading">
    <iframe
      :src="CPAMC_URL"
      frameborder="0"
      class="w-full h-full border-none"
      @load="onLoad"
      @error="onError"
    />
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue'
  import { ElMessage } from 'element-plus'

  defineOptions({ name: 'TransferCpamc' })

  const CPAMC_URL = 'http://192.168.110.43:8090/management.html'
  const loading = ref(true)

  const onLoad = () => {
    loading.value = false
  }

  const onError = () => {
    loading.value = false
    ElMessage.error('CPAMC 页面加载失败，请检查网络连接')
  }
</script>
