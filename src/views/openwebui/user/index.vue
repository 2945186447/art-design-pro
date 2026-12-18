<!-- Open WebUI 用户管理 -->
<template>
  <div class="user-page art-full-height">
    <ElCard class="art-table-card">
      <ArtTableHeader :loading="loading" @refresh="loadData">
        <template #left>
          <ElSpace wrap>
            <ElInput
              v-model="keyword"
              placeholder="搜索姓名 / 邮箱"
              clearable
              class="w-56"
              @keyup.enter="loadData"
            />
            <ElButton type="primary" @click="loadData">搜索</ElButton>
          </ElSpace>
        </template>
      </ArtTableHeader>

      <ElTable :data="list" v-loading="loading" stripe height="100%">
        <ElTableColumn label="用户" min-width="200">
          <template #default="{ row }">
            <div class="flex-c gap-2">
              <ElAvatar :size="30">{{ row.name?.charAt(0) }}</ElAvatar>
              <div class="min-w-0">
                <div class="text-sm font-medium">{{ row.name }}</div>
                <div class="text-xs text-g-500">{{ row.email }}</div>
              </div>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="角色" width="120">
          <template #default="{ row }">
            <ElTag :type="row.role === 'admin' ? 'danger' : 'info'" size="small">
              {{ row.role === 'admin' ? '管理员' : '用户' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="创建时间" width="180">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </ElTableColumn>
        <ElTableColumn label="最后活跃" width="180">
          <template #default="{ row }">{{ formatTime(row.last_active_at) }}</template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="editRole(row)">编辑角色</ElButton>
            <ElButton link type="danger" @click="removeUser(row)">删除</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>

      <div class="flex justify-end p-3">
        <ElPagination
          v-model:current-page="page"
          v-model:page-size="limit"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="loadData"
        />
      </div>
    </ElCard>
  </div>
</template>

<script setup lang="ts">
  import { ref, onMounted } from 'vue'
  import { ElMessage, ElMessageBox } from 'element-plus'
  import { owGetUsers, owUpdateUser, owDeleteUser, type OwUserItem } from '@/api/openWebui'

  defineOptions({ name: 'OpenWebuiUser' })

  const loading = ref(false)
  const list = ref<OwUserItem[]>([])
  const keyword = ref('')
  const page = ref(1)
  const limit = ref(20)
  const total = ref(0)

  const formatTime = (seconds?: number) => {
    if (!seconds) return '-'
    return new Date(seconds * 1000).toLocaleString('zh-CN')
  }

  const loadData = async () => {
    loading.value = true
    try {
      const data = await owGetUsers({
        page: page.value,
        limit: limit.value,
        query: keyword.value || undefined
      })
      list.value = Array.isArray(data) ? data : []
      total.value = list.value.length
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '加载用户失败')
    } finally {
      loading.value = false
    }
  }

  const editRole = async (row: OwUserItem) => {
    try {
      const role = row.role === 'admin' ? 'user' : 'admin'
      await ElMessageBox.confirm(
        `确定将 ${row.name} 的角色改为 ${role === 'admin' ? '管理员' : '普通用户'} 吗？`,
        '修改角色',
        { type: 'warning' }
      )
      await owUpdateUser(row.id, { role })
      ElMessage.success('角色已更新')
      loadData()
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') {
        ElMessage.error(error instanceof Error ? error.message : '修改失败')
      }
    }
  }

  const removeUser = async (row: OwUserItem) => {
    try {
      await ElMessageBox.confirm(`确定删除用户 ${row.name} 吗？此操作不可恢复。`, '危险操作', {
        type: 'error',
        confirmButtonText: '确认删除'
      })
      await owDeleteUser(row.id)
      ElMessage.success('用户已删除')
      loadData()
    } catch (error) {
      if (error !== 'cancel' && error !== 'close') {
        ElMessage.error(error instanceof Error ? error.message : '删除失败')
      }
    }
  }

  onMounted(loadData)
</script>
