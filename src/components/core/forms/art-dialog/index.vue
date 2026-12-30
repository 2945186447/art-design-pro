<template>
  <ElDialog
    v-model="visible"
    :width="width"
    align-center
    append-to-body
    v-bind="$attrs"
    class="art-dialog"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}" />
    </template>
  </ElDialog>
</template>

<script setup lang="ts">
  import { ElDialog } from 'element-plus'

  // 保留 ElDialog 的属性、事件和插槽，业务表单自行处理校验与提交。
  defineOptions({ name: 'ArtDialog', inheritAttrs: false })
  withDefaults(defineProps<{ width?: string | number }>(), { width: 560 })
  const visible = defineModel<boolean>({ default: false })
</script>
