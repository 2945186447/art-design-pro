<template>
  <ElRow :gutter="16">
    <ElCol :xs="24" :sm="12">
      <ElFormItem label="上下文窗口" :error="issueFor('contextWindow')">
        <ElInputNumber
          :model-value="numberValue('contextWindow')"
          :min="1"
          :max="Number.MAX_SAFE_INTEGER"
          :precision="0"
          class="w-full"
          @update:model-value="setValue('contextWindow', $event)"
        />
      </ElFormItem>
    </ElCol>
    <ElCol :xs="24" :sm="12">
      <ElFormItem label="最大输出 Token" :error="issueFor('maxOutputTokens')">
        <ElInputNumber
          :model-value="numberValue('maxOutputTokens')"
          :min="1"
          :max="Number.MAX_SAFE_INTEGER"
          :precision="0"
          class="w-full"
          @update:model-value="setValue('maxOutputTokens', $event)"
        />
      </ElFormItem>
    </ElCol>
    <ElCol :span="24">
      <ElFormItem label="输入模态" :error="issueFor('inputModalities')">
        <ElCheckboxGroup
          :model-value="modalities"
          @update:model-value="setValue('inputModalities', $event.length ? $event : undefined)"
        >
          <ElCheckbox v-for="item in modelModalityOptions" :key="item.value" :value="item.value">{{
            item.label
          }}</ElCheckbox>
        </ElCheckboxGroup>
        <div class="w-full text-xs text-g-500"
          >不选时使用协议默认值。自定义输入模态时必须包含文本。</div
        >
      </ElFormItem>
    </ElCol>
    <ElCol v-for="item in modelBooleanOptions" :key="item.key" :xs="24" :sm="12">
      <ElFormItem :label="item.label" :error="issueFor(item.key)">
        <ElSelect
          :model-value="booleanValue(item.key)"
          class="w-full"
          clearable
          placeholder="协议默认值"
          @update:model-value="setValue(item.key, typeof $event === 'boolean' ? $event : undefined)"
        >
          <ElOption label="支持" :value="true" /><ElOption label="不支持" :value="false" />
        </ElSelect>
      </ElFormItem>
    </ElCol>
    <ElCol :xs="24" :sm="12">
      <ElFormItem label="推理能力" :error="issueFor('reasoning')">
        <ElSelect
          :model-value="reasoning?.mode"
          class="w-full"
          clearable
          placeholder="协议默认值"
          @update:model-value="setReasoningMode"
        >
          <ElOption label="不支持推理" value="none" /><ElOption label="有推理等级" value="levels" />
        </ElSelect>
      </ElFormItem>
    </ElCol>
    <ElCol v-if="reasoning?.mode === 'levels'" :span="24">
      <ElFormItem label="推理等级" :error="issueFor('reasoning.levels')">
        <ElSelect
          :model-value="reasoning.levels"
          class="w-full"
          multiple
          filterable
          allow-create
          default-first-option
          placeholder="输入等级并按回车添加"
          @update:model-value="setValue('reasoning', { mode: 'levels', levels: $event })"
        />
      </ElFormItem>
    </ElCol>
  </ElRow>
</template>

<script setup lang="ts">
  import { computed } from 'vue'
  import type { ModelValidation } from '@/api/model-catalog'
  import { modelBooleanOptions, modelModalityOptions } from '@/enums/modelCatalogEnum'

  const props = withDefaults(
    defineProps<{
      modelValue?: Record<string, unknown>
      issues?: ModelValidation['issues']
      path: string
    }>(),
    { modelValue: () => ({}), issues: () => [] }
  )
  const emit = defineEmits<{ 'update:modelValue': [value: Record<string, unknown>] }>()
  const reasoning = computed(
    () => props.modelValue.reasoning as { mode: 'none' | 'levels'; levels?: string[] } | undefined
  )
  const modalities = computed(() =>
    Array.isArray(props.modelValue.inputModalities)
      ? (props.modelValue.inputModalities as string[])
      : []
  )
  function setValue(key: string, value: unknown) {
    const next = { ...props.modelValue }
    if (value === undefined || value === null || value === '') delete next[key]
    else next[key] = value
    emit('update:modelValue', next)
  }
  function setReasoningMode(mode: string) {
    setValue(
      'reasoning',
      mode === 'none'
        ? { mode: 'none' }
        : mode === 'levels'
          ? { mode: 'levels', levels: [] }
          : undefined
    )
  }
  function numberValue(key: string) {
    return typeof props.modelValue[key] === 'number' ? (props.modelValue[key] as number) : undefined
  }
  function booleanValue(key: string) {
    return typeof props.modelValue[key] === 'boolean'
      ? (props.modelValue[key] as boolean)
      : undefined
  }
  function issueFor(key: string) {
    return props.issues
      .filter(
        (issue) =>
          issue.path === `${props.path}.${key}` || issue.path.startsWith(`${props.path}.${key}.`)
      )
      .map((issue) => `${issue.code}: ${issue.message}`)
      .join('；')
  }
</script>
