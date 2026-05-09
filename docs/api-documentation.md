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
10. [小说作品与章节](#10-小说作品与章节)
11. [词条与角色](#11-词条与角色)
12. [AI 生成与对话](#12-ai-生成与对话)
13. [用户额度与商品](#13-用户额度与商品)
14. [快捷指令与授权管理](#14-快捷指令与授权管理)
15. [V1 工作流运行与授权管理](#15-v1-工作流运行与授权管理)
16. [鉴权 API](#16-鉴权-api)
17. [前端类型引用](#17-前端类型引用)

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

需要登录态的接口统一通过请求头传递访问令牌：

```http
Authorization: Bearer <accessToken>
```

前端登录或注册成功后保存 `accessToken` 与 `refreshToken`：

- `accessToken` 存内存，用于普通业务请求。
- `refreshToken` 存 `localStorage`，仅用于刷新令牌。
- 收到 `401 UNAUTHORIZED` 后，使用 `refreshToken` 调用 `POST /v1/auth/refresh`。
- 刷新成功后替换两类 token，并重试原请求。
- 刷新失败后清除本地鉴权状态，并跳转登录页。

刷新令牌接口会签发新的 token 组；旧 `refreshToken` 立即失效，重复使用旧值会撤销整个 token 族。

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
          "nickname": "灵感写作",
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
      "nickname": "灵感写作",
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
          "nickname": "灵感写作",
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

## 10. 小说作品与章节

> 路由前缀 `/v1/novel`，全部需要登录。所有操作验证作品归属权。
>
> 路径统一维护在 `API_ENDPOINTS.novel`。
>
> 响应类型：`Book` 定义于 `types/api.ts`，`Chapter` 定义于 `types/api.ts`。

### 10.1 作品列表

```
GET /v1/novel/books
```

**查询参数：**

| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| `page` | number | 1 | 页码 |
| `pageSize` | number | 20 | 每页条数 |
| `archived` | boolean | false | 是否归档 |
| `isTrash` | number | 0 | 是否回收站（0=否，1=是） |
| `keyword` | string | — | 搜索关键词（匹配名称） |

**响应：** `ApiEnvelope<PaginatedItemsResponse<Book>>`

```json
{
  "code": "SUCCESS",
  "data": {
    "items": [
      {
        "id": 1,
        "userId": 1,
        "name": "阵纹纪元",
        "description": "被驱逐的阵修少年...",
        "type": "NOVEL",
        "totalWords": 0,
        "order": 0,
        "archived": false,
        "isTrash": false,
        "createdAt": "2026-05-09T18:00:00.000Z",
        "updatedAt": "2026-05-09T18:00:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  }
}
```

### 10.2 作品详情

```
GET /v1/novel/books/:id
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `:id` | number | 作品 ID |

**响应：** `ApiEnvelope<Book>`

### 10.3 创建作品

```
POST /v1/novel/books
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | string | 是 | 作品名称，1-255 位 |
| `description` | string | 否 | 作品简介 |
| `type` | string | 否 | 作品类型：`"NOVEL"`（小说）、`"SCRIPT"`（剧本） |

```json
{
  "name": "阵纹纪元",
  "description": "被驱逐的阵修少年，在边境废城发现失落古阵。",
  "type": "NOVEL"
}
```

**响应：** `ApiEnvelope<Book>`，message 为 "创建成功"。

### 10.4 更新作品

```
PUT /v1/novel/books/:id
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `name` | string | 否 | 作品名称，1-255 位 |
| `description` | string | 否 | 作品简介 |
| `type` | string | 否 | 作品类型 |

**响应：** `ApiEnvelope<Book>`，message 为 "更新成功"。

### 10.5 归档/取消归档

```
PUT /v1/novel/books/:id/archive
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `archived` | boolean | 是 | 是否归档 |

**响应：** `ApiEnvelope<Book>`

### 10.6 移入回收站（软删除）

```
DELETE /v1/novel/books/:id
```

**响应：** `ApiEnvelope<null>`，message 为 "已移入回收站"。

> 软删除后作品 `isTrash` 变为 `true`，可通过恢复接口还原。

### 10.7 恢复回收站作品

```
POST /v1/novel/books/:id/restore
```

**响应：** `ApiEnvelope<Book>`，message 为 "已恢复"。

### 10.8 永久删除

```
DELETE /v1/novel/books/:id/permanent
```

> 仅可对回收站中的作品执行。会级联删除所有章节。

**响应：** `ApiEnvelope<null>`，message 为 "已永久删除"。

### 10.9 章节列表

```
GET /v1/novel/books/:bookId/chapters
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `:bookId` | number | 作品 ID |

**响应：** `ApiEnvelope<Chapter[]>`

```json
{
  "code": "SUCCESS",
  "data": [
    {
      "id": 1,
      "bookId": 1,
      "title": "废城觉醒",
      "content": "夜色如墨，林阵站在废城中央...",
      "order": 0,
      "wordCount": 1024,
      "createdAt": "2026-05-09T18:30:00.000Z",
      "updatedAt": "2026-05-09T18:30:00.000Z"
    }
  ]
}
```

### 10.10 章节详情

```
GET /v1/novel/chapters/:id
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `:id` | number | 章节 ID |

**响应：** `ApiEnvelope<Chapter>`

### 10.11 创建章节

```
POST /v1/novel/books/:bookId/chapters
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | string | 是 | 章节标题，1-500 位 |
| `content` | string | 否 | 章节正文 |

路径参数 `:bookId` 指定所属作品。

**响应：** `ApiEnvelope<Chapter>`，message 为 "创建成功"。

> 创建后自动更新作品的 `totalWords` 字数统计。

### 10.12 更新章节

```
PUT /v1/novel/chapters/:id
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `title` | string | 否 | 章节标题，1-500 位 |
| `content` | string | 否 | 章节正文 |

**响应：** `ApiEnvelope<Chapter>`，message 为 "更新成功"。

> 更新正文后自动重算字数并更新作品的 `totalWords`。

### 10.13 删除章节

```
DELETE /v1/novel/chapters/:id
```

**响应：** `ApiEnvelope<null>`，message 为 "删除成功"。

> 删除后自动更新作品的 `totalWords` 字数统计。

### 10.14 章节排序

```
PUT /v1/novel/books/:bookId/chapters/reorder
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `ids` | number[] | 是 | 按新顺序排列的章节 ID 列表 |

```json
{
  "ids": [3, 1, 2]
}
```

**响应：** `ApiEnvelope<null>`，message 为 "排序成功"。

---

## 11. 词条与角色

词条和角色在当前前端统一建模为 `NovelKnowledgeItem`，目录统一建模为 `NovelSimpleDir`。

### 11.1 词条

| 前端方法 | 方法与路径 | 参数 | 响应类型 |
|----------|------------|------|----------|
| `fetchNovelGlossary` | `GET /v1/glossary` | `id`（作品 ID） | `NovelKnowledgeItem[]` |
| `fetchNovelGlossaryDirs` | `GET /v1/glossary/dirs` | `id`（作品 ID） | `NovelSimpleDir[]` |
| `createNovelGlossary` | `POST /v1/create/glossary` | 透传词条创建对象 | `CreateNovelEntityResponse` |
| `updateNovelGlossary` | `POST /v1/update/glossary` | 透传词条更新对象 | `unknown` |

### 11.2 角色

| 前端方法 | 方法与路径 | 参数 | 响应类型 |
|----------|------------|------|----------|
| `fetchNovelCharacters` | `GET /v1/characters` | `id`（作品 ID） | `NovelKnowledgeItem[]` |
| `fetchNovelCharacterDirs` | `GET /v1/character/dirs` | `id`（作品 ID） | `NovelSimpleDir[]` |
| `createNovelCharacter` | `POST /v1/create/character` | 透传角色创建对象 | `CreateNovelEntityResponse` |
| `updateNovelCharacter` | `POST /v1/update/character` | 透传角色更新对象 | `unknown` |

---

## 12. AI 生成与对话

模型调用、鉴权、额度、内容审核与持久化由后端承接。前端只提交参数、展示状态和处理返回结果。

### 12.1 章节续写

```
POST /v1/continue/chapter
```

**前端方法**：`continueNovelChapter`

**请求体**：`ContinueChapterRequest`

| 字段 | 类型 | 说明 |
|------|------|------|
| `book_id` | string\|number | 作品 ID |
| `chapter_id` | string\|number | 当前章节 ID |
| `model` | string | 模型标识 |
| `expand_plot` | string | 扩写方向 |
| `characters` | unknown[] | 关联角色 |
| `glossaries` | unknown[] | 关联词条 |
| `related_chapters` | unknown[] | 关联章节 |
| `related_memos` | unknown[] | 关联备忘录 |
| `continue_requirement_id` | string\|number\|null | 续写要求模板 ID |
| `is_novice` | boolean | 是否新手模式 |
| `continue_requirement` | string | 文字要求 |
| `continue_plot` | string | 续写提示 |
| `temperature` | number | 温度 |
| `related_words` | number | 关联字数上限 |

### 12.2 批量章节生成任务

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `createBatchChapterSummary` | `POST /v1/batch/chapter/summary` | `BatchChapterSummaryRequest` | `unknown` |
| `fetchBatchChapterSummaryRun` | `GET /v1/batch-chapter-summary/run/:id` | `id` | `unknown` |
| `stopBatchChapterSummary` | `POST /v1/batch-chapter-summary/stop/:id` | `id` | `unknown` |
| `createBatchChapterTitle` | `POST /v1/batch/chapter/title` | `BatchChapterTitleRequest` | `unknown` |

### 12.3 封面/海报生成

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `createNovelPoster` | `POST /v2/create/poster` | `PosterGenerationRequest` | `unknown` |
| `fetchNovelPosterStatus` | `GET /v1/create/poster/status` | `task_id` | `unknown` |

### 12.4 AI 对话

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `initAsk` | `POST /v1/init/ask` | `message` | `unknown` |
| `fetchAskMessages` | `GET /v1/ask/messages` | `context_id` | `AskMessage[]` |
| `editAskMessage` | `POST /v1/ask/edit-msg` | `context_id`, `id`, `content` | `unknown` |
| `deleteAskMessage` | `POST /v1/ask/del-msg` | `context_id`, `id` | `unknown` |

---

## 13. 用户额度与商品

### 13.1 用户额度信息

```
POST /user/info
```

**前端方法**：`fetchUserQuotaInfo`

**请求体**：默认 `{}`，也可透传后端支持的查询对象。

**响应**：`ApiEnvelope<UserQuotaInfo>`

当前前端保留的核心字段包括：用户资料、剩余字数、套餐月度信息、免费额度、星币明细、工作流并发额度与 ToB 授信字段。

### 13.2 商品列表

```
GET /v1/product/list
```

**前端方法**：`fetchProductList`

**响应**：`ApiEnvelope<ProductGroup[]>`

`ProductGroup.list[]` 对应 `ProductItem`，包含 `id`、`name`、`price`、`origin_price`、`days`、`stock`、`icon`、`desc`、`max_relate_words`。

---

## 14. 快捷指令与授权管理

### 14.1 快捷指令列表

```
GET /v1/shortcuts
```

**前端方法**：`fetchShortcuts`

**查询参数**：`type`

**响应**：`ApiEnvelope<ShortcutItem[]>`

### 14.2 快捷指令申请

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `fetchShortcutApplications` | `GET /v1/shortcut-application/received` | `page`, `per_page` | `PaginatedResponse<AccessApplicationItem>` |
| `processShortcutApplication` | `POST /v1/shortcut-application/process` | `id`, `status`, `reply_reason?`, `valid_days?` | `unknown` |

### 14.3 快捷指令收藏用户

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `fetchShortcutCollectedUsers` | `GET /v1/shortcut-collected-users` | `shortcut_id`, `page`, `per_page` | `PaginatedResponse<CollectedUser>` |
| `fetchShortcutCollectedByUsers` | `GET /v1/shortcut-collected-by-users` | `uids`（逗号拼接） | `CollectedByUserItem[]` |

---

## 15. V1 工作流运行与授权管理

这里记录的是 `API_ENDPOINTS.novel` 下的 V1 工作流接口，用于兼容已移植的小说业务工作流链路；现有工作流市场仍使用第 3-8 节中的 `/workflows/*` 接口。

### 15.1 工作流详情、列表与收藏

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `fetchNovelWorkflowDetail` | `GET /v1/workflow/:id` | `edit?` | `WorkflowDetail` |
| `fetchNovelWorkflows` | `GET /v1/workflow/list` | 透传查询参数 | `PaginatedResponse<WorkflowDetail>` |
| `fetchNovelWorkflowFavorites` | `GET /v1/workflow/favorites` | 透传查询参数 | `PaginatedResponse<WorkflowDetail>` |

### 15.2 工作流运行

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `runNovelWorkflow` | `POST /v1/workflow/run` | 透传运行参数 | `unknown` |
| `fetchNovelWorkflowRunGroups` | `GET /v1/workflow/run/groups` | `page`, `pageSize`, `onlyRunning?` | `PaginatedResponse<WorkflowRunGroup>` |
| `fetchNovelWorkflowRunGroup` | `GET /v1/workflow/run/group/:id` | `id` | `WorkflowRunGroupDetail` |

### 15.3 工作流授权

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `fetchWorkflowApplications` | `GET /v1/workflow-application/received` | `page`, `per_page` | `PaginatedResponse<AccessApplicationItem>` |
| `processWorkflowApplication` | `POST /v1/workflow-application/process` | `id`, `status`, `reply_reason?`, `valid_days?` | `unknown` |
| `fetchWorkflowCollectedUsers` | `GET /v1/workflow-collected-users` | `workflow_id`, `page`, `per_page` | `PaginatedResponse<CollectedUser>` |
| `fetchWorkflowCollectedByUsers` | `GET /v1/workflow-collected-by-users` | `uids`（逗号拼接） | `CollectedByUserItem<WorkflowDetail>[]` |

### 15.4 V1 案例兼容入口

| 前端方法 | 方法与路径 | 请求/查询 | 响应类型 |
|----------|------------|-----------|----------|
| `fetchPublicCaseDetail` | `GET /v1/case-detail` | `id` | `CaseDetail` |
| `likePublicCase` | `POST /v1/like/case` | `id` | `LikeCaseResponse` |

---

## 16. 鉴权 API

### 16.1 通用约定

鉴权接口基础路径为 `/auth/*`，请求与响应继续遵循第 1 节的通用约定。

需要鉴权的接口必须携带：

```http
Authorization: Bearer <accessToken>
```

通用错误码如下：

| HTTP 状态 | `code` 值 |
|-----------|-----------|
| 400 | `INVALID_PARAMS` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 409 | `CONFLICT` |
| 422 | `VALIDATION_ERROR` |
| 500+ | `INTERNAL_ERROR` |

### 16.2 注册

```
POST /auth/register
```

**请求体**：

```json
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "12345678"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | string | 是 | 3-64 位，仅支持字母、数字、下划线与连字符 |
| `email` | string | 是 | 合法邮箱，长度不超过 255 位 |
| `password` | string | 是 | 8-128 位 |

**响应** `ApiEnvelope<AuthSession>`，HTTP 状态码 `201`：

```json
{
  "code": "SUCCESS",
  "message": "",
  "data": {
    "user": {
      "id": 1,
      "username": "testuser",
      "email": "test@example.com",
      "role": "AUTHOR",
      "status": "ACTIVE",
      "lastLoginAt": null,
      "createdAt": "2026-05-09T10:30:00.000Z",
      "updatedAt": "2026-05-09T10:30:00.000Z"
    },
    "tokens": {
      "accessToken": "eyJhbGci...",
      "refreshToken": "dGhpc0lz...",
      "expiresIn": 900
    }
  },
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

### 16.3 登录

```
POST /auth/login
```

**请求体**：

```json
{
  "account": "testuser",
  "password": "12345678"
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `account` | string | 是 | 用户名或邮箱 |
| `password` | string | 是 | 用户密码 |

**响应** `ApiEnvelope<AuthSession>`，结构同注册接口。

### 16.4 刷新令牌

```
POST /auth/refresh
```

**请求体**：

```json
{
  "refreshToken": "dGhpc0lz..."
}
```

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `refreshToken` | string | 是 | 当前 refresh token |

**响应** `ApiEnvelope<AuthSession>`，返回全新的 `user` 与 `tokens`。

旧 `refreshToken` 在刷新成功后立即失效；若重复使用旧值调用刷新接口，后端会撤销整个 token 族。

### 16.5 登出

```
POST /auth/logout
```

需携带 `Authorization`。

**请求体**：

```json
{
  "refreshToken": "dGhpc0lz..."
}
```

**响应** `ApiEnvelope<boolean>`：

```json
{
  "code": "SUCCESS",
  "message": "",
  "data": true,
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

### 16.6 当前用户

```
GET /auth/me
```

需携带 `Authorization`。

**响应** `ApiEnvelope<AuthUser>`：

```json
{
  "code": "SUCCESS",
  "message": "",
  "data": {
    "id": 1,
    "username": "testuser",
    "email": "test@example.com",
    "role": "ADMIN",
    "status": "ACTIVE",
    "lastLoginAt": "2026-05-09T10:30:00.000Z",
    "createdAt": "2026-05-09T10:30:00.000Z",
    "updatedAt": "2026-05-09T10:30:00.000Z"
  },
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

### 16.7 鉴权错误示例

无 token 或 token 过期：

```json
{
  "code": "UNAUTHORIZED",
  "message": "未登录",
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

角色不足：

```json
{
  "code": "FORBIDDEN",
  "message": "无权限",
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

参数校验失败：

```json
{
  "code": "INVALID_PARAMS",
  "message": "密码长度需为 8-128 位",
  "requestId": "a1b2c3d4-0000-4000-8000-000000000000"
}
```

---

## 17. 前端类型引用

所有接口对应的 TypeScript 类型定义位于：

- `types/api.ts` — 通用响应信封、错误响应、分页结构、通用 ID、首页生成器基础类型、作品（`Book`）与章节（`Chapter`）类型、请求/响应接口契约
- `types/novel.ts` — 小说作品、章节、词条、角色、AI 生成、海报生成、对话消息类型
- `types/user.ts` — 用户额度、套餐、商品列表类型
- `types/shortcut.ts` — 快捷指令、收藏用户、授权申请类型
- `types/workflow.ts` — 工作流市场、V1 工作流详情、运行分组类型
- `types/case.ts` — 案例列表、详情、点赞类型

---

## 变更记录

| 日期 | 说明 |
|------|------|
| 2026-05-09 | 补充鉴权 API 文档、Bearer Token 传递方式、刷新令牌流程与错误示例 |
| 2026-05-09 | 重写第 10 节为新的 RESTful 作品与章节 API（路由前缀 `/v1/novel`），新增 `Book`、`Chapter` 类型及 `API_ENDPOINTS.novel` |
| 2026-03-08 | 初版，包含生成器、工作流、案例全部接口 |