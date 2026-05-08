# 审查示例

## 硬编码

### 错误：接口地址直接写在组件中

```tsx
// ❌ components/home/worksPanel.tsx
const res = await fetch("/api/works/list");
if (!res.ok) throw new Error("请求失败，请稍后重试");
```

### 正确：通过 lib/api 封装

```tsx
// ✅ components/home/worksPanel.tsx
import { getWorksList } from "@/lib/api/works";
const works = await getWorksList();
```

```typescript
// ✅ lib/api/works.ts
import { API_ENDPOINTS } from "@/lib/config/constants";
import { request } from "@/lib/api/client";

export async function getWorksList() {
  return request<WorksListResponse>(API_ENDPOINTS.WORKS_LIST);
}
```

### 错误：页面文案散落在 JSX 中

```tsx
// ❌ 大段中文直接写在 return 中
<div>
  <h2>恭喜你，作品已成功保存！</h2>
  <p>你可以返回作品区查看，或继续编辑。如需帮助请查看教程。</p>
</div>
```

### 正确：文案提取到数据文件

```tsx
// ✅ 组件中引用
import { SAVE_SUCCESS } from "@/lib/siteData";

<div>
  <h2>{SAVE_SUCCESS.title}</h2>
  <p>{SAVE_SUCCESS.description}</p>
</div>
```

## 无意义内容

### 错误：占位组件 / 无用注释

```tsx
// ❌ 占位组件
export function FutureFeature() {
  return <div>待开发</div>;
}

// ❌ 无用注释
const name = "hello";  // 设置 name 的值
```

### 错误：unused import

```tsx
// ❌ 引入了但未使用
import { unused } from "some-lib";
import type { NeverUsed } from "@/types/api";
```

## 最小实现

### 错误：缺少类型和错误处理

```tsx
// ❌ any 逃逸、无错误处理
async function getData(url: string): Promise<any> {
  const res = await fetch(url);
  return res.json();
}
```

### 正确：完整类型和错误处理

```typescript
// ✅ types/api.ts
export interface WorksData {
  id: number;
  title: string;
  status: WorksStatus;
}

// ✅ lib/api/works.ts
export async function getData(): Promise<ApiEnvelope<WorksData[]>> {
  try {
    return await request<WorksData[]>(API_ENDPOINTS.WORKS);
  } catch (error) {
    throw new ApiError("获取作品列表失败", { cause: error });
  }
}
```

## 组件拆分

### 错误：单个文件混杂多种职责

```tsx
// ❌ 200+ 行单文件：数据请求 + 表单逻辑 + UI 渲染 + 状态管理
export function EditorPage() {
  // 30 行数据请求
  // 50 行表单逻辑
  // 80 行 UI 渲染
  // 40 行状态管理
  return <div>...</div>;
}
```

### 正确：拆分后各司其职

```
components/workEditor/
├── editorPage.tsx          # 路由入口，组合渲染，50 行以内
├── editorCanvas.tsx        # 编辑区
├── editorLeftPanel.tsx     # 左侧面板
├── editorRightPanel.tsx    # 右侧面板
├── editorTopbar.tsx        # 顶部工具栏
├── editorResizeHandle.tsx  # 拖拽手柄
└── editorSelectionMenu.tsx # 选中菜单
```

## 项目结构同步

### 正确做法

新增 `components/workEditor/editorFooter.tsx` 后，在 `docs/project-structure.md` 的目录树中追加：

```text
│   ├── workEditor/
│   │   ├── ...
│   │   ├── editorFooter.tsx         # 底部状态栏
```

## 文件命名

### 错误：kebab-case

```
❌ components/work-editor/shared-workflow-card.tsx
```

### 正确：camelCase（目录 PascalCase + 文件 camelCase）

```
✅ components/workEditor/sharedWorkflowCard.tsx
```