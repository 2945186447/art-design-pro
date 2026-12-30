<template>
  <ArtDialog
    v-model="visible"
    :title="
      item ? '编辑' + menuKinds[form.kind].label : form.kind === 'button' ? '新增按钮' : '新增菜单'
    "
    width="min(680px, 94vw)"
    align-center
    destroy-on-close
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
  >
    <ElForm
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="92px"
      :disabled="saving"
      @submit.prevent
    >
      <ElFormItem label="菜单类型" prop="kind">
        <ElRadioGroup
          v-model="form.kind"
          :disabled="!!item || parent?.kind === 'page'"
          @change="kindChanged"
        >
          <ElRadioButton
            v-for="(option, kind) in menuKinds"
            :key="kind"
            :value="kind"
            :disabled="parent?.kind === 'directory' && kind === 'button'"
            >{{ option.label }}</ElRadioButton
          >
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem :label="isButton ? '所属页面' : '上级目录'" prop="parentId" :required="isButton">
        <ElSelect
          v-model="form.parentId"
          :disabled="item?.builtin"
          filterable
          :clearable="!isButton"
          :placeholder="isButton ? '请选择按钮所属页面' : '顶级菜单'"
          :value-on-clear="null"
          @change="changeParent"
        >
          <ElOption
            v-for="option in parents"
            :key="option.id"
            :label="option.label"
            :value="option.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElRow :gutter="16">
        <ElCol :xs="24" :sm="12">
          <ElFormItem :label="isButton ? '按钮名称' : '菜单名称'" prop="title">
            <ElInput v-model.trim="form.title" maxlength="50" placeholder="请输入名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :xs="24" :sm="12">
          <ElFormItem label="权限标识" prop="code">
            <ElInput
              v-model.trim="form.code"
              :disabled="item?.builtin"
              maxlength="64"
              :placeholder="isButton ? '例如 export' : '唯一的路由名称，如 Reports'"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <template v-if="!isButton">
        <ElFormItem label="路由地址" prop="path">
          <ElInput
            v-model.trim="form.path"
            :disabled="item?.builtin"
            maxlength="100"
            :placeholder="form.parentId ? '子路由，如 reports' : '一级路由，如 /reports'"
          >
            <template v-if="form.parentId" #prepend>{{ prefix }}/</template>
          </ElInput>
        </ElFormItem>
        <ElFormItem v-if="form.kind === 'page'" label="页面组件" prop="component">
          <ElSelect
            v-model="form.component"
            filterable
            :disabled="item?.builtin"
            placeholder="选择已注册页面"
          >
            <ElOption
              v-for="page in components"
              :key="page.id"
              :value="page.component"
              :label="page.title + ' · ' + page.component"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="isLink" label="链接地址" prop="link">
          <ElInput v-model.trim="form.link" maxlength="2048" placeholder="https://example.com" />
        </ElFormItem>
        <ElFormItem label="图标" prop="icon">
          <ElInput
            v-model.trim="form.icon"
            maxlength="80"
            clearable
            placeholder="例如 ri:folder-line"
          />
        </ElFormItem>
      </template>
      <ElRow :gutter="16">
        <ElCol :xs="24" :sm="12">
          <ElFormItem label="排序" prop="sort">
            <ElInputNumber
              v-model="form.sort"
              :min="0"
              :max="99999"
              :precision="0"
              controls-position="right"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :xs="24" :sm="12">
          <ElFormItem label="启用" prop="status">
            <ElSwitch
              v-model="form.status"
              active-value="active"
              inactive-value="disabled"
              :disabled="item?.required"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="!isButton" :xs="24" :sm="12">
          <ElFormItem label="隐藏菜单">
            <ElSwitch v-model="form.hidden" :disabled="item?.required && !item.hidden" />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="form.kind === 'page'" :xs="24" :sm="12">
          <ElFormItem label="页面缓存"><ElSwitch v-model="form.keepAlive" /></ElFormItem>
        </ElCol>
      </ElRow>
      <p class="text-sm text-g-500">{{
        item?.builtin
          ? '内置菜单保留原有层级、标识和路由。'
          : isButton
            ? '按钮标识在所属页面内唯一，由页面按标识控制操作。'
            : '排序值越小越靠前。隐藏后仍可通过地址访问，停用后不再注册路由。'
      }}</p>
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="submit">确定</ElButton>
    </template>
  </ArtDialog>
</template>

<script setup lang="ts">
  import type { FormInstance, FormRules } from 'element-plus'
  import { saveMenu, type MenuInput, type MenuItem } from '@/api/menu'
  import { menuKinds } from '@/enums/menuEnum'
  import { buildMenuTree, type MenuNode } from '@/utils/menuTree'

  const props = defineProps<{ item?: MenuItem; parent?: MenuItem; items: MenuItem[] }>()
  const visible = defineModel<boolean>({ required: true })
  const emit = defineEmits<{ saved: [item: MenuItem] }>()
  const formRef = ref<FormInstance>()
  const saving = ref(false)
  function initial(): MenuInput {
    const row = props.item
    return {
      kind:
        row?.kind ??
        (props.parent?.kind === 'page' ? 'button' : props.parent ? 'page' : 'directory'),
      parentId: row?.parentId ?? props.parent?.id ?? null,
      title: row?.title ?? '',
      code: row?.code ?? '',
      path: row?.path ?? '',
      component: row?.component ?? '',
      link: row?.link ?? '',
      icon: row?.icon ?? '',
      status: row?.status ?? 'active',
      sort: row?.sort ?? 10,
      hidden: row?.hidden ?? false,
      keepAlive: row?.keepAlive ?? false
    }
  }
  const form = ref(initial())
  watch(visible, (open) => {
    if (open) form.value = initial()
  })
  const isButton = computed(() => form.value.kind === 'button')
  const isLink = computed(() => ['link', 'iframe'].includes(form.value.kind))
  const components = computed(() =>
    props.items.filter((item) => item.builtin && item.kind === 'page')
  )
  const parents = computed(() => {
    const options: { id: string; label: string; path: string }[] = []
    function collect(nodes: MenuNode[], prefix = '') {
      for (const node of nodes) {
        if (node.id === props.item?.id) continue
        const label = prefix + node.title
        if (node.kind === (isButton.value ? 'page' : 'directory'))
          options.push({ id: node.id, label, path: node.fullPath })
        if (node.kind === 'directory') collect(node.children, label + ' / ')
      }
    }
    collect(buildMenuTree(props.items))
    return options
  })
  const prefix = computed(
    () => parents.value.find((option) => option.id === form.value.parentId)?.path
  )
  function changeParent() {
    if (!form.value.path) return
    const path = form.value.path.replace(/^\//, '')
    form.value.path = form.value.parentId ? path : '/' + path
  }
  function kindChanged() {
    if (!parents.value.some((option) => option.id === form.value.parentId))
      form.value.parentId = null
    if (isButton.value) Object.assign(form.value, { hidden: false, path: '', icon: '' })
    if (!isLink.value) form.value.link = ''
    if (form.value.kind !== 'page') Object.assign(form.value, { component: '', keepAlive: false })
    formRef.value?.clearValidate()
  }

  const rules = computed<FormRules<MenuInput>>(() => ({
    parentId: [{ required: isButton.value, message: '请选择所属页面', trigger: 'change' }],
    title: [{ required: true, message: '请输入名称', trigger: 'blur' }],
    code: [
      { required: true, message: '请输入权限标识', trigger: 'blur' },
      {
        pattern: /^[A-Za-z][A-Za-z0-9_-]*$/,
        message: '以字母开头，支持数字、下划线和短横线',
        trigger: 'blur'
      }
    ],
    path: [
      { required: true, message: '请输入路由地址', trigger: 'blur' },
      {
        pattern: form.value.parentId ? /^[A-Za-z0-9_-]+$/ : /^\/[A-Za-z0-9_-]+$/,
        message: form.value.parentId ? '请填写单个子路由，不含 /' : '请以 / 开头，后接单个路径段',
        trigger: 'blur'
      }
    ],
    component: [{ required: true, message: '请选择页面组件', trigger: 'change' }],
    link: [
      { required: true, message: '请输入链接地址', trigger: 'blur' },
      { pattern: /^https?:\/\/[^\s]+$/i, message: '请输入 HTTP 或 HTTPS 链接', trigger: 'blur' }
    ],
    sort: [{ required: true, type: 'number', message: '请输入排序值', trigger: 'blur' }]
  }))
  async function submit() {
    if (saving.value || !(await formRef.value?.validate().catch(() => false))) return
    saving.value = true
    try {
      const { menu } = await saveMenu(props.item?.id, form.value)
      ElMessage.success(props.item ? '编辑成功' : '新增成功')
      visible.value = false
      emit('saved', menu)
    } catch {
      // 请求封装已显示服务端错误，保留弹窗和输入。
    } finally {
      saving.value = false
    }
  }
</script>
