<template>
  <div class="space-y-5">
    <ElAlert v-if="loadError" :title="loadError" type="error" :closable="false" />
    <ElCard v-loading="loading">
      <template #header>
        <div class="flex items-center justify-between gap-3">
          <span>CLIProxyAPI 连接</span>
          <ElSpace
            ><ElTag v-if="snapshot">{{
              snapshot.source === 'database' ? '已保存配置' : '部署默认配置'
            }}</ElTag
            ><ElButton :loading="loading" :disabled="saving || testing" @click="reload"
              >刷新</ElButton
            ></ElSpace
          >
        </div>
      </template>
      <ElForm
        ref="formRef"
        :model="form"
        :rules="rules"
        :disabled="loading || saving || testing || !snapshot || !!loadError"
        label-width="165px"
        class="max-w-4xl"
        @submit.prevent="save"
      >
        <ElDivider content-position="left">管理连接 · 生成与撤销员工 Key</ElDivider>
        <ElFormItem label="管理 API 根地址" prop="managementBaseUrl">
          <div class="w-full"
            ><ElInput
              v-model="form.managementBaseUrl"
              placeholder="例如 http://proxy.internal:8090"
              clearable
            /><p class="mt-1 text-sm text-g-500"
              >填写服务根地址，不带 management.html、/v1 或管理 API 路径。</p
            ></div
          >
        </ElFormItem>
        <ElFormItem label="管理密钥" prop="managementKey">
          <div class="w-full"
            ><ElInput
              v-model="form.managementKey"
              type="password"
              autocomplete="new-password"
              :disabled="form.clearManagementKey"
              :placeholder="
                snapshot?.hasManagementKey ? '已配置，留空保留原密钥' : '填写 CLIProxyAPI 管理密钥'
              "
            /><ElCheckbox
              v-if="snapshot?.hasManagementKey"
              v-model="form.clearManagementKey"
              @change="form.managementKey = ''"
              >清除已保存的管理密钥</ElCheckbox
            ></div
          >
        </ElFormItem>
        <ElDivider content-position="left">模型连接 · 模型发现与 Desktop 下发</ElDivider>
        <ElFormItem label="模型 API 地址" prop="publicApiBaseUrl">
          <div class="w-full"
            ><ElInput
              v-model="form.publicApiBaseUrl"
              placeholder="例如 http://proxy.internal:8090/v1"
              clearable
            /><p class="mt-1 text-sm text-g-500"
              >使用 Desktop 与后端均可访问的 OpenAI 兼容地址，通常以 /v1 结尾。</p
            ></div
          >
        </ElFormItem>
        <ElFormItem label="供应商连接标识" prop="providerName">
          <ElInput v-model="form.providerName" maxlength="50" placeholder="例如 cliproxy" />
        </ElFormItem>
        <ElFormItem label="模型协议" prop="protocol" :error="issueFor('protocol')">
          <div class="w-full">
            <ElSelect
              :model-value="form.protocol ?? undefined"
              placeholder="请选择模型协议"
              clearable
              class="w-full"
              @update:model-value="setProtocol"
            >
              <ElOption
                v-for="option in modelProtocolOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
            <p v-if="form.protocol === null" class="mt-1 text-sm text-g-500"
              >尚未配置协议，保存后仍需选择协议才能发布模型。</p
            >
            <p class="mt-1 text-sm text-g-500"
              >每个连接只使用一种协议，模型能力在模型目录维护，参数映射由后端生成。</p
            >
          </div>
        </ElFormItem>
        <ElAlert
          title="协议和供应商标识变更会重新生成所有已发布模型（含停用配置），未发布草稿保持未发布。未配置协议时无法发布模型。"
          type="info"
          :closable="false"
          class="my-3"
        />
        <ElFormItem label="模型发现调用 Key" prop="clientApiKey">
          <div class="w-full"
            ><ElInput
              v-model="form.clientApiKey"
              type="password"
              autocomplete="new-password"
              :disabled="form.clearClientApiKey"
              :placeholder="
                snapshot?.hasClientApiKey
                  ? '已配置，留空保留原 Key'
                  : '填写可读取 /v1/models 的 client key'
              "
            /><p class="mt-1 text-sm text-g-500">用于后端读取模型目录，不会作为员工 Key 下发。</p
            ><ElCheckbox
              v-if="snapshot?.hasClientApiKey"
              v-model="form.clearClientApiKey"
              @change="form.clientApiKey = ''"
              >清除已保存的模型发现 Key</ElCheckbox
            ></div
          >
        </ElFormItem>
        <ElFormItem label="凭据加密状态">
          <div
            ><ElTag :type="snapshot?.encryptionStatus === 'ready' ? 'success' : 'warning'">{{
              encryptionText
            }}</ElTag
            ><p class="mt-1 text-sm text-g-500">{{
              snapshot?.encryptionStatus === 'ready'
                ? '密钥写入后加密保存，页面不会回显。'
                : '请由运维配置 CLI_PROXY_CREDENTIAL_ENCRYPTION_KEY（Base64 编码的 32 字节密钥），然后重启后端。'
            }}</p></div
          >
        </ElFormItem>
        <ElFormItem v-if="snapshot?.updatedAt" label="最近保存">{{
          formatDateTime(snapshot.updatedAt)
        }}</ElFormItem>
        <ElFormItem>
          <ElSpace wrap>
            <ElButton
              type="primary"
              :loading="saving"
              :disabled="!snapshot || loading || testing || versionConflict || !!loadError"
              @click="save"
              >保存配置</ElButton
            >
            <ElButton :loading="testing" :disabled="!snapshot || saving" @click="testConnection"
              >测试连接</ElButton
            >
            <ElButton :disabled="!snapshot || saving || testing" @click="restoreForm"
              >重置修改</ElButton
            >
            <ElButton link type="primary" @click="router.push('/relay-management/models')"
              >返回模型目录</ElButton
            >
          </ElSpace>
        </ElFormItem>
      </ElForm>
      <ElAlert
        title="测试连接使用当前表单，只读取接口，不保存修改；保存配置不会自动导入或启用模型。"
        type="info"
        :closable="false"
      />
      <ElButton v-if="versionConflict" type="primary" link class="mt-3" @click="reload"
        >重新读取最新连接配置</ElButton
      >
      <ElAlert
        v-if="operationError"
        :title="operationError"
        type="error"
        :closable="false"
        class="mt-3"
      />
    </ElCard>
    <ElCard v-if="testResult">
      <template #header
        ><span>连接测试结果 · {{ formatDateTime(testResult.testedAt) }}</span></template
      >
      <ElAlert
        v-for="item in testItems"
        :key="item.label"
        class="mb-3"
        :title="`${item.label}：${item.value.message}`"
        :type="
          item.value.status === 'success'
            ? 'success'
            : item.value.status === 'failed'
              ? 'error'
              : 'warning'
        "
        :closable="false"
        :description="
          item.value.modelCount !== undefined
            ? `可读取 ${item.value.modelCount} 个模型`
            : item.value.httpStatus
              ? `HTTP ${item.value.httpStatus}`
              : undefined
        "
      />
    </ElCard>
  </div>
</template>
<script setup lang="ts">
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
  import {
    fetchRelayConfig,
    saveRelayConfig,
    testRelayConfig,
    type RelayConfig,
    type RelayConfigInput,
    type RelayConfigTest
  } from '@/api/relay-config'
  import type { ModelApiType, ModelValidation } from '@/api/model-catalog'
  import { modelProtocolOptions } from '@/enums/modelCatalogEnum'
  import { modelErrorBody, modelErrorMessage } from '@/utils/modelConfig'
  import { applyServerFieldIssues } from '@/utils/resourceConfig'
  import { formatDateTime } from '@/utils/dateTime'
  defineOptions({ name: 'RelayConnectionConfig' })
  const router = useRouter()
  const snapshot = ref<RelayConfig>(),
    testResult = ref<RelayConfigTest>()
  const loading = ref(false),
    saving = ref(false),
    testing = ref(false),
    loadError = ref(''),
    operationError = ref('')
  const formRef = ref<FormInstance>()
  const form = reactive({
    version: 0,
    managementBaseUrl: '',
    publicApiBaseUrl: '',
    providerName: '',
    protocol: null as ModelApiType | null,
    managementKey: '',
    clientApiKey: '',
    clearManagementKey: false,
    clearClientApiKey: false
  })
  const versionConflict = ref(false)
  const serverIssues = ref<ModelValidation['issues']>([])
  const rules: FormRules = {
    managementBaseUrl: [{ validator: urlValidator, trigger: 'blur' }],
    publicApiBaseUrl: [{ validator: urlValidator, trigger: 'blur' }],
    providerName: [
      { required: true, whitespace: true, message: '请填写供应商连接标识', trigger: 'blur' }
    ],
    managementKey: [{ validator: keyValidator, trigger: 'blur' }],
    clientApiKey: [{ validator: keyValidator, trigger: 'blur' }]
  }
  function keyValidator(_rule: unknown, value: string, callback: (error?: Error) => void) {
    callback(
      value.length > 8192 || /[\r\n]/.test(value)
        ? new Error('密钥不能超过 8192 字符或包含换行')
        : undefined
    )
  }
  function urlValidator(_rule: unknown, value: string, callback: (error?: Error) => void) {
    if (!value.trim()) {
      callback()
      return
    }
    try {
      const u = new URL(value.trim())
      if (
        value.trim().length > 2048 ||
        !['http:', 'https:'].includes(u.protocol) ||
        u.username ||
        u.password ||
        u.search ||
        u.hash ||
        /\/management\.html\/?$/i.test(u.pathname)
      )
        throw new Error()
      callback()
    } catch {
      callback(new Error('请填写 HTTP/HTTPS API 地址，不带账号密码、查询参数或 management.html'))
    }
  }
  const encryptionText = computed(() =>
    snapshot.value?.encryptionStatus === 'ready'
      ? '加密已就绪'
      : snapshot.value?.encryptionStatus === 'invalid'
        ? '部署加密配置无效'
        : '部署加密配置缺失'
  )
  const testItems = computed(() =>
    testResult.value
      ? [
          { label: '管理连接', value: testResult.value.management },
          { label: '模型发现连接', value: testResult.value.models }
        ]
      : []
  )
  function restoreForm() {
    if (!snapshot.value) return
    Object.assign(form, {
      version: snapshot.value.version,
      managementBaseUrl: snapshot.value.managementBaseUrl,
      publicApiBaseUrl: snapshot.value.publicApiBaseUrl,
      providerName: snapshot.value.providerName,
      protocol: snapshot.value.protocol,
      managementKey: '',
      clientApiKey: '',
      clearManagementKey: false,
      clearClientApiKey: false
    })
    operationError.value = ''
    serverIssues.value = []
    testResult.value = undefined
    formRef.value?.clearValidate()
  }
  async function reload() {
    loading.value = true
    loadError.value = ''
    try {
      snapshot.value = await fetchRelayConfig()
      versionConflict.value = false
      restoreForm()
    } catch (e) {
      loadError.value = e instanceof Error ? e.message : '读取配置失败'
    } finally {
      loading.value = false
    }
  }
  function payload(): RelayConfigInput {
    if (!snapshot.value || loading.value || loadError.value) throw new Error('请先读取连接配置')
    return {
      version: form.version,
      clearManagementKey: form.clearManagementKey,
      clearClientApiKey: form.clearClientApiKey,
      protocol: form.protocol,
      managementBaseUrl: form.managementBaseUrl.trim(),
      publicApiBaseUrl: form.publicApiBaseUrl.trim(),
      providerName: form.providerName.trim(),
      managementKey: form.managementKey.trim() || undefined,
      clientApiKey: form.clientApiKey.trim() || undefined
    }
  }
  function setProtocol(value: string | number | boolean | undefined) {
    form.protocol =
      value === 'openai-chat-completions' || value === 'openai-responses' ? value : null
  }
  async function save() {
    if (
      !snapshot.value ||
      loading.value ||
      saving.value ||
      testing.value ||
      versionConflict.value ||
      loadError.value
    )
      return
    if (!(await formRef.value?.validate().catch(() => false))) return
    if (form.clearManagementKey || form.clearClientApiKey) {
      try {
        await ElMessageBox.confirm(
          '清除连接密钥会影响模型发现或 Key 同步，确认保存？',
          '确认清除',
          { type: 'warning' }
        )
      } catch {
        return
      }
    }
    saving.value = true
    operationError.value = ''
    serverIssues.value = []
    try {
      snapshot.value = await saveRelayConfig(payload())
      restoreForm()
      ElMessage.success('连接配置已保存并立即生效')
    } catch (e) {
      reportError(e, '保存失败')
    } finally {
      saving.value = false
    }
  }
  async function testConnection() {
    if (!snapshot.value || loading.value || saving.value || testing.value || loadError.value) return
    if (!(await formRef.value?.validate().catch(() => false))) return
    testing.value = true
    operationError.value = ''
    serverIssues.value = []
    testResult.value = undefined
    try {
      testResult.value = await testRelayConfig(payload())
    } catch (e) {
      reportError(e, '测试失败')
    } finally {
      testing.value = false
    }
  }
  function issueFor(path: string) {
    return serverIssues.value
      .filter((item) => item.path === path || item.path.startsWith(path + '.'))
      .map((item) => item.message)
      .join('；')
  }
  function reportError(error: unknown, fallback: string) {
    const body = modelErrorBody(error)
    serverIssues.value = body?.issues || []
    operationError.value = modelErrorMessage(error, fallback)
    applyServerFieldIssues(formRef.value, error)
    if (body?.errorCode === 'RELAY_CONFIG_CONFLICT') versionConflict.value = true
  }
  onMounted(async () => {
    await reload()
  })
</script>
