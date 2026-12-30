<template>
  <ArtDialog
    v-model="visible"
    :title="release ? '编辑版本' : '发布版本'"
    width="min(620px, 94vw)"
    :close-on-click-modal="false"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    destroy-on-close
  >
    <ElForm
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="94px"
      :disabled="saving"
      @submit.prevent
    >
      <ElFormItem label="平台" prop="platform">
        <ElSelect v-model="form.platform" :disabled="!!release" @change="clearFile">
          <ElOption
            v-for="item in releasePlatforms"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="版本号" prop="version">
        <ElInput
          v-model.trim="form.version"
          placeholder="例如 4.3.1"
          :disabled="!!release"
          maxlength="26"
        />
      </ElFormItem>
      <ElFormItem label="发布渠道" prop="channel">
        <ElRadioGroup v-model="form.channel" @change="form.mandatory = false">
          <ElRadio v-for="(item, key) in releaseChannel" :key="key" :value="key">{{
            item.label
          }}</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="强制更新">
        <ElSwitch v-model="form.mandatory" :disabled="form.channel === 'preview'" />
        <span class="ml-3 text-sm text-g-500">{{
          form.channel === 'preview'
            ? '预览版仅支持可选更新'
            : '启用后，低于此版本的正式客户端启动时必须升级'
        }}</span>
      </ElFormItem>
      <ElFormItem v-if="!release" label="安装包" prop="file">
        <ElUpload
          ref="uploadRef"
          class="w-full"
          action="#"
          :auto-upload="false"
          :limit="1"
          :accept="platform.accept"
          :on-change="choose"
          :on-remove="clearFile"
          :on-exceed="replace"
          :disabled="saving"
          drag
        >
          <ArtSvgIcon icon="ri:upload-cloud-2-line" class="mb-2 text-3xl text-theme" />
          <div class="text-sm"
            >拖拽安装包到此处，或<span class="text-theme">点击选择文件</span></div
          >
          <div class="mt-1 text-xs text-g-500"
            >支持 {{ platform.accept.replaceAll(',', '、') }}，最大 2 GiB</div
          >
        </ElUpload>
        <div class="text-xs text-g-500">请上传已签名的安装包。发布后不能替换同一版本的文件。</div>
      </ElFormItem>
      <ElFormItem label="更新说明" prop="releaseNotes">
        <ElInput
          v-model="form.releaseNotes"
          type="textarea"
          :rows="4"
          maxlength="65536"
          placeholder="简要说明本次更新内容，支持换行"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem v-if="saving && !release" :label="progress === 100 ? '正在发布' : '正在上传'">
        <ElProgress class="w-full" :percentage="progress" />
      </ElFormItem>
      <ElAlert
        v-if="release?.status === 'withdrawn'"
        type="info"
        :closable="false"
        title="保存后仍为已撤回状态，可在列表中重新发布。"
      />
    </ElForm>
    <template #footer>
      <ElButton :disabled="saving" @click="visible = false">取消</ElButton>
      <ElButton type="primary" :loading="saving" @click="submit">{{
        release ? '保存' : '确认发布'
      }}</ElButton>
    </template>
  </ArtDialog>
</template>
<script setup lang="ts">
  import { ref, reactive, computed } from 'vue'
  import {
    ElMessage,
    ElMessageBox,
    genFileId,
    type FormInstance,
    type FormRules,
    type UploadFile,
    type UploadInstance,
    type UploadRawFile
  } from 'element-plus'
  import {
    publishRelease,
    saveRelease,
    type DesktopRelease,
    type ReleaseForm
  } from '@/api/desktop-release'
  import { releasePlatforms, releaseChannel, maxReleaseBytes } from '@/enums/desktopReleaseEnum'
  const visible = defineModel<boolean>({ required: true })
  const { release } = defineProps<{ release?: DesktopRelease }>()
  const emit = defineEmits<{ saved: [] }>()
  const formRef = ref<FormInstance>()
  const uploadRef = ref<UploadInstance>()
  const saving = ref(false)
  const progress = ref(0)
  const form = reactive<ReleaseForm & { file?: File }>({
    platform: release?.platform ?? 'windows-x86_64',
    version: release?.version ?? '',
    channel: release?.channel ?? 'stable',
    mandatory: release?.mandatory ?? false,
    releaseNotes: release?.releaseNotes ?? ''
  })
  const platform = computed(
    () => releasePlatforms.find((item) => item.value === form.platform) ?? releasePlatforms[0]
  )
  const rules: FormRules = {
    platform: [{ required: true, message: '请选择平台' }],
    version: [
      { required: true, message: '请输入版本号', trigger: 'blur' },
      {
        pattern: /^(?!0\.0\.0$)(0|[1-9]\d{0,7})(\.(0|[1-9]\d{0,7})){2}$/,
        message: '请输入三段数字版本号，例如 4.3.1',
        trigger: 'blur'
      }
    ],
    channel: [{ required: true, message: '请选择渠道' }],
    file: [{ required: true, message: '请选择安装包', trigger: 'change' }]
  }
  function clearFile() {
    form.file = undefined
    uploadRef.value?.clearFiles()
  }
  function choose(item: UploadFile) {
    const file = item.raw
    if (!file || file.size === 0 || file.size > maxReleaseBytes) {
      clearFile()
      ElMessage.warning('请选择非空且不超过 2 GiB 的安装包')
      return
    }
    if (
      !platform.value.accept
        .split(',')
        .some((s) => file.name.toLowerCase().endsWith(s.toLowerCase()))
    ) {
      clearFile()
      ElMessage.warning('安装包格式与所选平台不匹配')
      return
    }
    form.file = file
    formRef.value?.clearValidate('file')
  }
  function replace(files: File[]) {
    clearFile()
    const file = files[0] as UploadRawFile
    file.uid = genFileId()
    uploadRef.value?.handleStart(file)
  }
  async function submit() {
    if (saving.value || !(await formRef.value?.validate().catch(() => false))) return
    if (form.mandatory && !release?.mandatory && release?.status !== 'withdrawn') {
      const ok = await ElMessageBox.confirm(
        '低于 ' + form.version + ' 的正式客户端下次启动时必须升级。确认启用强制更新？',
        '启用强制更新',
        { type: 'warning', confirmButtonText: '确认启用', cancelButtonText: '取消' }
      ).then(
        () => true,
        () => false
      )
      if (!ok) return
    }
    progress.value = 0
    saving.value = true
    try {
      if (release) await saveRelease(release, { ...form, status: release.status })
      else if (form.file) await publishRelease(form, form.file, (n) => (progress.value = n))
      else return
      ElMessage.success(release ? '版本已保存' : '版本已发布')
      visible.value = false
      emit('saved')
    } catch {
      // 请求封装展示具体错误，保留已选文件和输入内容供管理员修正。
    } finally {
      saving.value = false
    }
  }
</script>
