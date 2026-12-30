---
name: art-design-pro-crud-standard
description: '在 art-design-pro 项目中创建或改造业务 CRUD 管理页，使页面结构和交互复用角色管理页的 Vue 组件风格。适用于用户、部门、角色、菜单、配置等列表页，不适用于看板和图表页。'
---

# Art Design Pro CRUD 页面规范

## 项目基准

项目是 Vue 3 + Element Plus。参考页面是 `src/views/system/role/index.vue`，不得引入 React、Ant Design 或新的 UI 依赖。

## 固定页面结构

管理页按以下顺序组织：

1. 页面标题和简短说明（`art-full-height`、标题使用 `mb-3`）。
2. 搜索区：优先使用 `ArtSearchBar` 或角色页同类搜索模块；筛选项横向排列，查询和重置由搜索组件放在行末，回车触发查询，重置后刷新列表。
3. 表格卡片：使用 `<ElCard class="art-table-card">`。
4. 工具栏：使用 `ArtTableHeader`。新增、批量操作放 `#left`，刷新、列设置、密度、全屏等由组件提供；主操作使用 `type="primary"`。
5. 数据表格：优先使用 `ArtTable`，不要在普通 CRUD 页直接拼装 `ElTable + ElPagination`。列通过 `useTable` 或 `useTableColumns` 配置，操作列 `fixed: 'right'`，状态使用 `ElTag`。
6. 分页：使用 `ArtTable` 的 `pagination` 和 `pagination:size-change`、`pagination:current-change` 事件；统一靠右或跟随项目默认配置。

## 实现约定

- 列配置必须支持 `columnChecks` 并绑定到 `ArtTableHeader`：`v-model:columns="columnChecks"`。
- 列表请求、加载状态、分页参数和刷新优先通过 `useTable` 管理；接口特殊时可手动维护，但仍复用 `ArtTable`。
- 新增、编辑、详情使用 `ElDialog`，底部放取消和确认按钮，表单使用 `ElForm` 校验。
- 长文本设置 `showOverflowTooltip` 或等效省略；空数据交给 `ArtTable` 的统一空状态。
- 标签、枚举、状态颜色放在项目枚举文件中，页面只做映射。
- 搜索标签保持简短（例如“员工”“部门”“状态”），完整搜索范围写在 placeholder 中，避免使用过长标签或斜杠堆叠。
- 有树形数据、拖拽排序或特殊导入流程时，只保留必要的 `ElTable`/自定义交互，并仍复用 `ArtTableHeader`、卡片和项目分页视觉。

## 修改前检查

- 先查看角色页及目标页现有 API、枚举、弹窗和请求封装。
- 不凭空添加后端字段；接口不完整时先提问。
- 完成后运行 `pnpm exec vue-tsc --noEmit`，并在本地浏览器检查搜索、刷新、分页、空状态和弹窗交互。
