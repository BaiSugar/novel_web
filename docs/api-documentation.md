# 后端 API 对接文档

## 目录

1. [通用约定](#1-通用约定)
2. [网文生成](#2-网文生成)
3. [共享工作流](#3-共享工作流)
4. [我的工作流](#4-我的工作流)
5. [收藏](#5-收藏)
6. [预设管理](#6-预设管理)
7. [工作流分类](#7-工作流分类)
8. [运行历史](#8-运行历史)
9. [用户案例](#9-用户案例)

---

## 1. 通用约定

### 1.1 基础地址

前端通过环境变量 `NEXT_PUBLIC_API_BASE_URL` 配置后端地址，所有请求路径均相对于此基础地址拼接。

### 1.2 请求格式

- **Content-Type**: `application/json`
- **超时时间**: 由 `NEXT_PUBLIC_API_TIMEOUT_MS` 配置，默认 `15000ms`

### 1.3 响应信封

所有业务响应统一包裹在 `ApiEnvelope<T>` 结构中：

```json
{
  "code": "string",       // 业务状态码，如 "SUCCESS"、"INVALID_PARAMS"
  "message": "string",    // 人类可读的描述信息
  "data": {},             // 具体业务数据，类型为 T
  "requestId": "string"   // 可选，请求追踪 ID
}
```

### 1.4 错误响应

HTTP 状态码非 2xx 时，响应体为 `ApiErrorBody`：

```json
{
  "code": "string",       // 错误码
  "message": "string",    // 错误描述
  "requestId": "string",  // 可选，请求追踪 ID
  "details": {}           // 可选，额外错误详情（如字段校验失败列表）
}
```

### 1.5 鉴权

（待定。根据后续需求补充 Cookie/Token 传递方式。）

### 1.6 分页规范

列表接口统一使用以下查询参数：

| 参数 | 类型 | 说明 |
|------|------|------|
| `page` | number | 页码，从 1 开始 |
| `per_page` / `page_size` | number | 每页条数，默认 20 |

分页响应包含 `next_page_url` 字段，为 `null` 时表示没有更多数据。

---

## 2. 网文生成

### 2.1 健康检查

```
GET /health
```

**响应** `ApiEnvelope<{ status: string }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "status": "healthy"
  }
}
```

### 2.2 生成章节方案

```
POST /novels/generate
```

**请求体** `NovelGenerationRequest`：

```json
{
  "genre": "fantasy",
  "premise": "被宗门除名的阵法天才，在边境废城发现失落古阵。",
  "protagonist": "谨慎、擅长推演阵纹、目标是重建师门名誉。",
  "tone": "fast-paced",
  "targetLength": "first-volume"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `genre` | string | 是 | 题材：`fantasy` \| `urban` \| `suspense` \| `sci-fi` \| `romance` |
| `premise` | string | 是 | 故事一句话梗概 |
| `protagonist` | string | 是 | 主角设定（身份、能力、目标） |
| `tone` | string | 是 | 叙事风格：`fast-paced` \| `suspenseful` \| `ensemble` |
| `targetLength` | string | 是 | 篇幅：`first-three` \| `first-volume` \| `long-series` |

**响应** `ApiEnvelope<NovelGenerationResult>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "title": "阵纹纪元",
    "synopsis": "被驱逐的阵修少年，在边境废城......",
    "worldBuilding": [
      "边境废城由上古护城阵残骸构成。",
      "阵纹可记录修士执念，成为主角破局线索。"
    ],
    "characters": [
      {
        "name": "林阵",
        "role": "主角",
        "motivation": "重建师门名誉"
      }
    ],
    "chapterOutline": [
      {
        "chapter": 1,
        "title": "废城觉醒",
        "hook": "主角被逐，废城阵纹突然响应。"
      }
    ]
  }
}
```

---

## 3. 共享工作流

### 3.1 获取共享工作流列表

```
GET /workflows/shared
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `page` | number | 是 | 页码，从 1 开始 |
| `per_page` | number | 是 | 每页条数，建议 20 |
| `category` | string | 否 | 按分类筛选 |
| `search` | string | 否 | 按名称搜索 |
| `order_by` | string | 否 | 排序字段：`usage_count`（最热）、`created_at`（最新） |
| `is_preset` | number | 否 | 筛选预制工作流，传 `1` 表示仅返回预制 |

**响应** `ApiEnvelope<WorkflowListResponse>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      {
        "id": 1,
        "name": "玄幻开篇生成",
        "description": "自动生成东方玄幻小说开篇设定与大纲",
        "category": "creation",
        "rating": 4.8,
        "rating_display": "4.8",
        "usage_count": 1234,
        "author": {
          "nickname": "星月写作",
          "avatar": "https://cdn.example.com/avatar/1.png",
          "uid": 1,
          "is_official": true,
          "verify_class": 0
        },
        "is_preset": false,
        "is_favorited": false,
        "created_at": "2026-01-15T10:30:00Z",
        "updated_at": "2026-03-01T08:00:00Z"
      }
    ],
    "next_page_url": "/workflows/shared?page=2&per_page=20",
    "categories": [
      { "label": "创作", "value": "creation" },
      { "label": "润色", "value": "polish" }
    ]
  }
}
```

**说明**：首次请求（`page=1`）时，响应可附带 `categories` 字段供前端渲染分类筛选下拉框。

### 3.2 获取共享工作流详情

```
GET /workflows/shared/:id
```

**路径参数**：`id` - 工作流 ID

**响应** `ApiEnvelope<WorkflowDetail>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "id": 1,
    "name": "玄幻开篇生成",
    "description": "自动生成东方玄幻小说开篇设定与大纲",
    "author": {
      "nickname": "星月写作",
      "avatar": "https://cdn.example.com/avatar/1.png",
      "uid": 1,
      "is_official": true,
      "verify_class": 0
    },
    "rating": 4.8,
    "rating_display": "4.8",
    "usage_count": 1234,
    "is_favorited": false,
    "inputs": [
      {
        "name": "genre",
        "type": "select",
        "label": "题材类型",
        "required": true,
        "default": "fantasy"
      }
    ],
    "created_at": "2026-01-15T10:30:00Z",
    "updated_at": "2026-03-01T08:00:00Z",
    "is_my_workflow": false,
    "is_locked": false
  }
}
```

### 3.3 评分工作流

```
POST /workflows/shared/:id/rate
```

**请求体**：

```json
{
  "rating": 5
}
```

**响应** `ApiEnvelope<{ rating: number }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "rating": 4.9
  }
}
```

---

## 4. 我的工作流

### 4.1 获取我的工作流列表

```
GET /workflows/my
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `page` | number | 是 | 页码 |
| `page_size` | number | 是 | 每页条数 |
| `search` | string | 否 | 搜索关键词 |

**响应** `ApiEnvelope<{ data: MyWorkflow[]; next_page_url: string | null }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      {
        "id": 10,
        "shared_id": 5,
        "name": "我的玄幻生成器",
        "description": "自定义玄幻小说工作流",
        "author": {
          "nickname": "我的昵称",
          "avatar": "https://cdn.example.com/avatar/100.png",
          "uid": 100,
          "is_official": false,
          "verify_class": 0
        },
        "category": "creation",
        "rating": 4.2,
        "rating_display": "4.2",
        "usage_count": 56,
        "is_shared": true,
        "is_preset": false,
        "is_favorited": false,
        "latest_submission_status": 0,
        "latest_submission_status_text": "已过审",
        "can_submit_review": false,
        "rejected_note": null,
        "created_at": "2026-02-10T12:00:00Z",
        "updated_at": "2026-03-05T09:00:00Z"
      }
    ],
    "next_page_url": null
  }
}
```

**字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `latest_submission_status` | number | 审核状态：`0` 已过审，`1` 审核中，`-1` 已拒绝 |
| `can_submit_review` | boolean | 是否可以提交审核 |
| `is_shared` | boolean | 是否已发布到共享区 |
| `shared_id` | number\|null | 发布后的共享工作流 ID |
| `rejected_note` | string\|null | 拒绝原因（仅状态为 -1 时可能有值） |

### 4.2 删除我的工作流

```
DELETE /workflows/my/:id
```

**路径参数**：`id` - 我的工作流 ID

**响应** `ApiEnvelope<null>`

### 4.3 提交审核

```
POST /workflows/my/:id/submit
```

**路径参数**：`id` - 工作流 ID

**响应** `ApiEnvelope<MyWorkflow>` — 返回更新后的工作流数据

---

## 5. 收藏

### 5.1 切换收藏状态

```
POST /workflows/:id/favorite
```

**路径参数**：`id` - 工作流 ID（可以是我的工作流 ID 或共享工作流 ID）

**响应** `ApiEnvelope<FavoriteToggleResponse>`：

```json
{
  "code": "SUCCESS",
  "message": "已收藏",
  "data": {
    "is_favorited": true,
    "message": "已收藏"
  }
}
```

### 5.2 查询收藏状态

```
GET /workflows/:id/favorite/status
```

**响应** `ApiEnvelope<{ is_favorited: boolean }>`

### 5.3 获取收藏工作流列表

```
GET /workflows/favorites
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `page` | number | 是 | 页码 |
| `page_size` | number | 是 | 每页条数 |

**响应** `ApiEnvelope<{ data: FavoriteWorkflow[]; next_page_url: string | null }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      {
        "id": 5,
        "shared_id": 5,
        "name": "玄幻开篇生成",
        "description": "自动生成东方玄幻小说开篇设定与大纲",
        "author": {
          "nickname": "星月写作",
          "avatar": "https://cdn.example.com/avatar/1.png",
          "uid": 1,
          "is_official": true,
          "verify_class": 0
        },
        "is_shared": true,
        "is_preset": false,
        "rating": 4.8,
        "usage_count": 1234,
        "favorited_at": "2026-03-01T10:00:00Z"
      }
    ],
    "next_page_url": null
  }
}
```

---

## 6. 预设管理

### 6.1 切换预制状态

> 仅管理员调用

```
POST /workflows/shared/:id/preset
```

**请求体**：

```json
{
  "is_preset": true
}
```

**响应** `ApiEnvelope<{ is_preset: boolean }>`

---

## 7. 工作流分类

### 7.1 获取分类列表

```
GET /workflows/categories
```

**响应** `ApiEnvelope<{ data: WorkflowCategory[] }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      { "label": "创作", "value": "creation" },
      { "label": "润色", "value": "polish" },
      { "label": "大纲", "value": "outline" },
      { "label": "分析", "value": "analysis" }
    ]
  }
}
```

---

## 8. 运行历史

### 8.1 获取运行记录

```
GET /workflows/runs
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `workflow_id` | number | 是 | 工作流 ID |

**响应** `ApiEnvelope<{ data: WorkflowRunRecord[] }>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      {
        "id": 42,
        "workflow_id": 1,
        "status": "success",
        "result": "生成的章节内容...",
        "created_at": "2026-03-08T14:00:00Z",
        "finished_at": "2026-03-08T14:05:00Z"
      }
    ]
  }
}
```

---

## 9. 用户案例

### 9.1 获取案例列表

```
GET /cases
```

**查询参数**：

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `page` | number | 是 | 页码 |
| `per_page` | number | 是 | 每页条数 |

**响应** `ApiEnvelope<CaseListResponse>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "data": [
      {
        "id": 1,
        "title": "我用AI写了一部玄幻小说",
        "content": "<p>简要摘要...</p>",
        "cover": "https://cdn.example.com/covers/1.jpg",
        "author": {
          "nickname": "用户A",
          "avatar": "https://cdn.example.com/avatar/2.png",
          "uid": 2,
          "is_official": false,
          "verify_class": 0
        },
        "publish_time": "2026-03-01",
        "views": 567,
        "likes": 89,
        "is_liked": false,
        "featured": false,
        "status": 0,
        "reason": null
      }
    ],
    "total": 1,
    "current_page": 1,
    "last_page": 1
  }
}
```

**字段说明**：

| 字段 | 类型 | 说明 |
|------|------|------|
| `content` | string | 案例内容（HTML 格式，列表接口可截断；详情接口返回完整内容） |
| `status` | number | 审核状态：`0` 已过审，`1` 审核中，`-1` 已拒绝 |
| `featured` | boolean | 是否置顶 |
| `reason` | string\|null | 拒绝原因 |

### 9.2 获取案例详情

```
GET /cases/:id
```

**路径参数**：`id` - 案例 ID

**响应** `ApiEnvelope<CaseDetail>` — 与列表项结构相同，`content` 返回完整 HTML

### 9.3 点赞案例

```
POST /cases/:id/like
```

**响应** `ApiEnvelope<LikeCaseResponse>`：

```json
{
  "code": "SUCCESS",
  "message": "ok",
  "data": {
    "likes_count": 90,
    "is_liked": true
  }
}
```

---

## 前端类型引用

所有接口对应的 TypeScript 类型定义位于：

- `types/api.ts` — 网文生成请求/响应类型
- `types/workflow.ts` — 工作流相关全部类型
- `types/case.ts` — 案例相关全部类型

---

## 变更记录

| 日期 | 说明 |
|------|------|
| 2026-03-08 | 初版，包含生成器、工作流、案例全部接口 |