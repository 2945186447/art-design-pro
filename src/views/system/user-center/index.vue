<template>
  <div class="w-full p-0">
    <div class="art-card-sm p-6">
      <h1 class="mb-5 border-b border-g-300 pb-4 text-xl font-normal">管理员信息</h1>
      <div class="grid max-w-2xl grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <div class="mb-2 text-sm text-g-500">管理员账号</div>
          <ElInput :model-value="userInfo.username || '—'" disabled />
        </div>
        <div>
          <div class="mb-2 text-sm text-g-500">管理员 ID</div>
          <ElInput :model-value="userInfo.id || '—'" disabled />
        </div>
      </div>
      <p class="mt-5 text-sm text-g-500">管理员资料由认证接口提供，当前仅支持查看，不支持编辑。</p>
    </div>

    <div class="art-card-sm my-5 p-6">
      <h1 class="mb-5 border-b border-g-300 pb-4 text-xl font-normal">修改密码</h1>
      <ElForm
        ref="pwdFormRef"
        :model="pwdForm"
        :rules="pwdRules"
        class="max-w-xl"
        label-position="top"
      >
        <ElFormItem label="当前密码" prop="currentPassword">
          <ElInput v-model="pwdForm.currentPassword" type="password" show-password />
        </ElFormItem>
        <ElFormItem label="新密码" prop="newPassword">
          <ElInput v-model="pwdForm.newPassword" type="password" show-password />
        </ElFormItem>
        <ElFormItem label="确认新密码" prop="confirmPassword">
          <ElInput v-model="pwdForm.confirmPassword" type="password" show-password />
        </ElFormItem>
        <ElButton type="primary" :loading="pwdLoading" @click="changePassword">修改密码</ElButton>
      </ElForm>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ElMessage } from 'element-plus'
  import type { FormInstance, FormRules } from 'element-plus'
  import { fetchChangeAdminPassword } from '@/api/auth'
  import { useUserStore } from '@/store/modules/user'

  defineOptions({ name: 'UserCenter' })

  const userStore = useUserStore()
  const userInfo = computed(() => userStore.getUserInfo)
  const pwdFormRef = ref<FormInstance>()
  const pwdLoading = ref(false)
  const pwdForm = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
  const pwdRules: FormRules = {
    currentPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
    newPassword: [{ required: true, min: 6, message: '新密码至少 6 位', trigger: 'blur' }],
    confirmPassword: [
      {
        required: true,
        validator: (_rule, value, callback) => {
          if (value.length < 6) callback(new Error('确认密码至少 6 位'))
          else if (value !== pwdForm.newPassword) callback(new Error('确认密码必须一致'))
          else callback()
        },
        trigger: 'blur'
      }
    ]
  }

  const changePassword = async () => {
    if (!(await pwdFormRef.value?.validate())) return
    pwdLoading.value = true
    try {
      await fetchChangeAdminPassword({ ...pwdForm })
      ElMessage.success('密码已修改，请重新登录')
      userStore.logOut()
    } finally {
      pwdLoading.value = false
    }
  }
</script>
