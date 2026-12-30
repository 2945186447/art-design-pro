<template>
  <div class="space-y-5">
    <div class="art-card-sm p-5">
      <h2 class="mb-4 text-lg">修改管理员密码</h2>
      <p class="mb-4 text-sm text-g-500"
        >密码修改成功后，所有管理员会话都会立即失效，需要重新登录。</p
      >
      <ElForm
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="110px"
        class="max-w-xl"
      >
        <ElFormItem label="当前密码" prop="currentPassword"
          ><ElInput v-model="passwordForm.currentPassword" type="password" show-password
        /></ElFormItem>
        <ElFormItem label="新密码" prop="newPassword"
          ><ElInput v-model="passwordForm.newPassword" type="password" show-password
        /></ElFormItem>
        <ElFormItem label="确认新密码" prop="confirmPassword"
          ><ElInput v-model="passwordForm.confirmPassword" type="password" show-password
        /></ElFormItem>
        <ElButton type="primary" :loading="passwordLoading" @click="changePassword"
          >修改密码</ElButton
        >
      </ElForm>
    </div>

    <div v-show="showSearchBar" class="art-card-sm p-4">
      <ElForm inline @submit.prevent="applySessionFilters">
        <ElFormItem label="会话状态" class="!mb-0">
          <ElSelect v-model="status" clearable placeholder="全部状态" class="w-36">
            <ElOption label="活动" value="active" />
            <ElOption label="已撤销" value="revoked" />
            <ElOption label="已过期" value="expired" />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="登录时间" class="!mb-0">
          <ElDatePicker v-model="from" type="datetime" placeholder="开始时间" />
        </ElFormItem>
        <ElFormItem label="至" class="!mb-0">
          <ElDatePicker v-model="to" type="datetime" placeholder="结束时间" />
        </ElFormItem>
        <div class="ml-auto flex gap-2">
          <ElButton type="primary" @click="applySessionFilters">查询</ElButton>
          <ElButton @click="resetSessionFilters">重置</ElButton>
        </div>
      </ElForm>
    </div>

    <div class="art-card-sm p-5">
      <ArtTableHeader
        v-model:columns="columnChecks"
        v-model:showSearchBar="showSearchBar"
        :loading="loading"
        @refresh="loadSessions"
      >
        <template #left
          ><span class="text-sm text-g-500">共 {{ total }} 条管理员会话</span></template
        >
      </ArtTableHeader>
      <div class="mb-4 rounded bg-g-100 px-4 py-3 text-sm text-g-600">
        会话从登录时间起固定有效 7 天，不会因请求自动续期；登录时间按后端倒序返回。
      </div>
      <ArtTable
        height="420px"
        :loading="loading"
        :data="sessions"
        :columns="columns"
        :pagination="{ current: page, size: pageSize, total }"
        :pagination-options="{ align: 'right' }"
        @pagination:current-change="handleCurrentChange"
        @pagination:size-change="handleSizeChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import ArtButtonMore from '@/components/core/forms/art-button-more/index.vue'
  import { fetchAdminSessions, fetchChangeAdminPassword, fetchRevokeAdminSession } from '@/api/auth'
  import { adminSessionStatusLabel, adminSessionStatusTagType } from '@/enums/authEnum'
  import { useUserStore } from '@/store/modules/user'
  import { formatDateTime } from '@/utils/dateTime'
  import { useTableColumns } from '@/hooks/core/useTableColumns'

  defineOptions({ name: 'AdminSecurity' })
  const showSearchBar = ref(true)
  const userStore = useUserStore()
  const passwordFormRef = ref<FormInstance>()
  const passwordForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const passwordRules: FormRules = {
    currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
    newPassword: [{ required: true, min: 6, message: '新密码至少 6 位', trigger: 'blur' }],
    confirmPassword: [
      {
        required: true,
        validator: (_rule, value, callback) =>
          passwordForm.newPassword.length < 6
            ? callback(new Error('新密码至少 6 位'))
            : value !== passwordForm.newPassword
              ? callback(new Error('确认密码必须一致'))
              : callback(),
        trigger: 'blur'
      }
    ]
  }
  const passwordLoading = ref(false)
  const loading = ref(false)
  const sessions = ref<Api.Auth.Session[]>([])
  const page = ref(1)
  const pageSize = ref(20)
  const total = ref(0)
  const status = ref<Api.Auth.SessionListParams['status']>()
  const from = ref<Date>()
  const to = ref<Date>()
  const statusLabel = adminSessionStatusLabel
  const statusType = adminSessionStatusTagType
  const { columns, columnChecks } = useTableColumns(() => [
    { prop: 'deviceName', label: '设备', minWidth: 180 },
    { prop: 'browser', label: '浏览器', minWidth: 130 },
    { prop: 'platform', label: '平台', minWidth: 120 },
    { prop: 'sourceIp', label: '来源 IP', minWidth: 120 },
    {
      prop: 'loginAt',
      label: '登录时间',
      minWidth: 180,
      formatter: (row: Api.Auth.Session) => formatDateTime(row.loginAt)
    },
    {
      prop: 'lastActivityAt',
      label: '最后活动',
      minWidth: 180,
      formatter: (row: Api.Auth.Session) => formatDateTime(row.lastActivityAt)
    },
    {
      prop: 'expiresAt',
      label: '过期时间',
      minWidth: 180,
      formatter: (row: Api.Auth.Session) => formatDateTime(row.expiresAt)
    },
    { prop: 'revokeReason', label: '撤销原因', minWidth: 140 },
    {
      prop: 'status',
      label: '状态',
      width: 100,
      formatter: (row: Api.Auth.Session) =>
        h(ElTag, { type: statusType[row.status] }, () => statusLabel[row.status])
    },
    {
      prop: 'operation',
      label: '操作',
      width: 80,
      fixed: 'right',
      formatter: (row: Api.Auth.Session) =>
        row.status === 'active'
          ? h(ArtButtonMore, {
              list: [
                {
                  key: 'revoke',
                  label: '撤销会话',
                  icon: 'ri:forbid-line',
                  color: 'var(--el-color-danger)'
                }
              ],
              onClick: () => revokeSession(row.id)
            })
          : ''
    }
  ])

  async function changePassword() {
    if (!(await passwordFormRef.value?.validate())) return
    passwordLoading.value = true
    try {
      await fetchChangeAdminPassword(passwordForm)
      ElMessage.success('密码已修改，请重新登录')
      userStore.logOut()
    } finally {
      passwordLoading.value = false
    }
  }
  async function loadSessions() {
    loading.value = true
    try {
      const result = await fetchAdminSessions({
        page: page.value,
        pageSize: pageSize.value,
        status: status.value,
        from: from.value ? from.value.toISOString() : undefined,
        to: to.value ? to.value.toISOString() : undefined
      })
      sessions.value = result.items
      total.value = result.pagination.total
    } finally {
      loading.value = false
    }
  }
  function applySessionFilters() {
    page.value = 1
    loadSessions()
  }
  function resetSessionFilters() {
    status.value = undefined
    from.value = undefined
    to.value = undefined
    applySessionFilters()
  }
  function handleCurrentChange(value: number) {
    page.value = value
    loadSessions()
  }
  function handleSizeChange(value: number) {
    page.value = 1
    pageSize.value = value
    loadSessions()
  }
  async function revokeSession(id: string) {
    await ElMessageBox.confirm('确定撤销该会话吗？', '提示')
    await fetchRevokeAdminSession(id)
    ElMessage.success('会话已撤销')
    loadSessions()
  }
  onMounted(loadSessions)
</script>
