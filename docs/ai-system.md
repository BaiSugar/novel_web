## 7. AI 系统 API

> 路由涉及三个前缀：`/v1/ai/models`（前端模型）、`/v1/ai/conversations`（会话与消息）、`/v1/ai/generation`（文本生成 SSE）、`/v1/ai/images`（图片生成），全部需要登录。
> 管理端路由前缀 `/v1/admin/ai`，需要 `ADMIN` 角色与 `ai.model.manage` 权限。

### 7.1 前端模型

> 路由前缀 `/v1/ai/models`，全部需要登录。模型槽位返回面向前端的展示字段，不包含 `apiKey`、`baseUrl`、`provider account` 等后端敏感配置。

#### 7.1.1 模型列表

```
GET /v1/ai/models
```

**查询参数：** 无。

**响应：** `ApiEnvelope<AiModelPublicItem[]>`

```json
{
  "code": "SUCCESS",
  "data": [
    {
      "id": 1,
      "name": "轻量版",
      "description": "适合短篇脑洞、速写",
      "temperature": 0.7,
      "tags": ["free", "hot"],
      "status": "SMOOTH"
    },
    {
      "id": 2,
      "name": "创作旗舰",
      "description": "长篇叙事推荐",
      "temperature": 0.9,
      "tags": ["hot"],
      "status": "CONGESTED"
    }
  ]
}
```

`status` 取值：`SMOOTH`（流畅）/ `CONGESTED`（拥堵）/ `OUTAGE`（故障）。`OUTAGE` 的条目仍会返回，前端灰化即可。
`enabled=false` 的槽位不出现；列表按 `sortOrder` 升序，二级按 `id` 升序。

#### 7.1.2 模型详情

```
GET /v1/ai/models/:id
```

| 参数  | 类型   | 说明    |
| ----- | ------ | ------- |
| `:id` | number | 槽位 ID |

**响应：** `ApiEnvelope<AiModelPublicItem>`，结构同 7.1.1。

**错误：** 槽位不存在或未启用时返回 `404 / NOT_FOUND`。

---

### 7.2 会话管理

> 路由前缀 `/v1/ai/conversations`，需要 `ai.conversation.manage` 权限。service 层统一校验 `conversationId` 归属当前用户。

#### 7.2.1 创建会话

```
POST /v1/ai/conversations
```

**请求体：**

| 字段           | 类型                   | 必填 | 说明                                                 |
| -------------- | ---------------------- | ---- | ---------------------------------------------------- |
| `title`        | string                 | 否   | 会话标题，≤128 字符；不传时由首条用户消息前 32 字派生 |
| `mode`         | `STANDARD` \| `AGENT`  | 否   | 会话默认模式，默认 `STANDARD`                        |
| `modelId`      | number                 | 是   | 槽位 ID，必须存在且 `enabled=true`                    |
| `systemPrompt` | string \| null         | 否   | 会话级系统提示词，≤8000 字符                         |
| `metadata`     | object \| null         | 否   | 仅允许白名单键：`novelId` / `chapterId` / `scene` |

```json
{
  "title": "新对话",
  "mode": "AGENT",
  "modelId": 1,
  "systemPrompt": null,
  "metadata": { "novelId": 1 }
}
```

**响应：** `ApiEnvelope<AiConversationItem>`，`message` 为 "创建成功"。

**错误：** `404 / NOT_FOUND`（槽位不存在或未启用）、`422 / VALIDATION_ERROR`。

#### 7.2.2 会话列表

```
GET /v1/ai/conversations
```

**查询参数：**

| 参数        | 类型               | 默认     | 说明                                |
| ----------- | ------------------ | -------- | ----------------------------------- |
| `page`      | number             | 1        | 页码                                |
| `pageSize`  | number             | 20       | 每页条数                            |
| `status`    | `ACTIVE` \| `ARCHIVED` | —    | 按状态过滤；不传返回全部非 DELETED  |
| `novelId`   | number             | —        | 按 `metadata.novelId` 精确匹配      |
| `chapterId` | number             | —        | 按 `metadata.chapterId` 精确匹配    |
| `keyword`   | string             | —        | 模糊匹配 `title`                    |

**响应：** `ApiEnvelope<{ items: AiConversationItem[], total, page, pageSize }>`

```json
{
  "code": "SUCCESS",
  "data": {
    "items": [
      {
        "id": 1,
        "userId": 1,
        "title": "新对话",
        "mode": "AGENT",
        "modelId": 1,
        "systemPrompt": null,
        "metadata": { "novelId": 1 },
        "status": "ACTIVE",
        "messageCount": 5,
        "lastMessageAt": "2026-05-11T10:30:00.000Z",
        "createdAt": "2026-05-11T10:00:00.000Z",
        "updatedAt": "2026-05-11T10:30:00.000Z"
      }
    ],
    "total": 1,
    "page": 1,
    "pageSize": 20
  }
}
```

`DELETED` 状态的会话永不返回。

#### 7.2.3 会话详情

```
GET /v1/ai/conversations/:id
```

| 参数  | 类型   | 说明    |
| ----- | ------ | ------- |
| `:id` | number | 会话 ID |

**响应：** `ApiEnvelope<AiConversationItem>`（含 `modelSlot` 的展示字段快照：`name` / `status`）。

**错误：** `404 / NOT_FOUND`（不存在或非归属当前用户）。

#### 7.2.4 更新会话

```
PATCH /v1/ai/conversations/:id
```

**请求体：** 同 7.2.1，全部字段可选，至少传一项。

**响应：** `ApiEnvelope<AiConversationItem>`，`message` 为 "更新成功"。

**错误：** `404 / NOT_FOUND`、`422 / VALIDATION_ERROR`。

#### 7.2.5 软删除会话

```
DELETE /v1/ai/conversations/:id
```

将会话 `status` 置为 `DELETED`，后续所有查询均过滤。保留审计链，不物理删除。

**响应：** `ApiEnvelope<boolean>`，`message` 为 "删除成功"。

#### 7.2.6 归档/恢复

```
POST /v1/ai/conversations/:id/archive
```

**请求体：**

| 字段       | 类型    | 必填 | 说明                                          |
| ---------- | ------- | ---- | --------------------------------------------- |
| `archived` | boolean | 是   | `true` → `ARCHIVED`，`false` → 恢复为 `ACTIVE` |

**响应：** `ApiEnvelope<AiConversationItem>`，`message` 为 "操作成功"。

---

### 7.3 消息管理

> 路由前缀 `/v1/ai/conversations`，需要 `ai.conversation.manage` 权限。

#### 7.3.1 消息列表

```
GET /v1/ai/conversations/:id/messages
```

**查询参数：**

| 参数                | 类型    | 默认  | 说明                                    |
| ------------------- | ------- | ----- | --------------------------------------- |
| `cursor`            | number  | —     | 游标分页起始消息 ID（取该 ID 之后的消息） |
| `limit`             | number  | 50    | 每页条数，最大 200                       |
| `includeSuperseded` | boolean | false | 是否包含被替代的消息                      |

**响应：** `ApiEnvelope<{ items: AiMessageItem[], cursor: number | null, hasMore: boolean }>`

> 消息列表不返回后端渲染后的用户提示词和工具结果正文：`USER` / `TOOL` 消息的 `content` 为空，并带 `contentRedacted: true`；`ASSISTANT` 消息正文正常返回。

```json
{
  "code": "SUCCESS",
  "data": {
    "items": [
      {
        "id": 10,
        "conversationId": 1,
        "parentMessageId": 9,
        "role": "ASSISTANT",
        "status": "ACTIVE",
        "content": "好的，我来为你续写这段剧情...",
        "toolCalls": null,
        "toolCallId": null,
        "toolName": null,
        "tokenUsage": { "prompt": 1024, "completion": 512, "total": 1536 },
        "modelId": 1,
        "jobId": 3,
        "seq": 4,
        "createdAt": "2026-05-11T10:30:00.000Z",
        "updatedAt": "2026-05-11T10:30:00.000Z"
      }
    ],
    "cursor": 10,
    "hasMore": false
  }
}
```

消息按 `seq` 升序排列；`role` 取值：`SYSTEM` / `USER` / `ASSISTANT` / `TOOL`；`status` 取值：`ACTIVE` / `PENDING` / `SUPERSEDED` / `FAILED`。

#### 7.3.2 删除用户消息

```
DELETE /v1/ai/conversations/:id/messages/:messageId
```

**约束：**
- 仅允许 `role=USER` 且 `status=ACTIVE` 的消息被删除。
- 级联：将目标消息及其后代全部标记为 `SUPERSEDED`（不物理删除，保留审计链）。

**响应：** `ApiEnvelope<boolean>`，`message` 为 "删除成功"。

**错误：** `409 / CONFLICT`（非 USER 消息或已 SUPERSEDED）。

---

### 7.4 文本生成 SSE

> 路由前缀 `/v1/ai/generation`，需要 `ai.generation.invoke` 权限。生成入口返回 `text/event-stream`，前端应使用 `fetch` + `ReadableStream` 消费（`EventSource` 不支持自定义请求头）；断开连接会通过 `AbortSignal` 中断后端生成链路。
> 频率限制：60 秒内最多 20 次请求。

#### 7.4.1 创建并启动生成（SSE）

```
POST /v1/ai/generation/stream
```

**请求体：**

前端只传生成意图和业务输入：`mode`、`modelId` 必填；`promptTemplateIds` 与 `promptInputs` 是主入口；后端按数组顺序读取提示词模板、替换 `{{变量}}` 后拼接，并只把用户明确选择的 `contextItemIds` 解析为模型上下文。`metadata.novelId` / `metadata.chapterId` 只表示业务关联和筛选条件，不自动注入作品简介或章节正文。`conversationId` 可选，未传时后端会创建会话，并通过 `job.created` SSE 事件返回 `conversationId`。`userMessage` 仅作为兼容补充输入使用。

| 字段               | 类型                   | 必填 | 说明                                                         |
| ------------------ | ---------------------- | ---- | ------------------------------------------------------------ |
| `mode`             | `STANDARD` \| `AGENT`  | 是   | 生成模式                                                     |
| `modelId`          | number                 | 是   | 前端选择的模型槽位 ID                                        |
| `conversationId`   | number                 | 否   | 已有会话 ID；未传时由后端创建新会话                          |
| `promptTemplateIds` | number[]              | 否   | 提示词模板 ID 数组，后端按顺序加载渲染后拼接；未传 `userMessage` 时必须提供 |
| `promptInputs`     | Record<string, unknown> | 否   | 提示词变量键值对，例如模板 `写{{类型}}的物品{{数量}}` 对应 `{ "类型": "玄幻", "数量": 3 }` |
| `userMessage`      | string                 | 否   | 兼容补充输入，1~16000 字符；会追加到模板渲染结果之后          |
| `contextItemIds`   | number[]               | 否   | 用户明确选择要注入模型的上下文素材 ID；生成请求不传、不依赖硬编码 `type` |
| `metadata`         | object                 | 否   | 业务引用：`novelId` / `chapterId` / `scene`；不自动注入模型上下文 |

```json
{
  "mode": "AGENT",
  "modelId": 1,
  "promptTemplateIds": [1, 2],
  "promptInputs": { "类型": "玄幻", "数量": 3 },
  "contextItemIds": [101, 102, 205],
  "metadata": { "novelId": 1, "chapterId": 3 }
}
```

运行控制归后端：`temperature` 来自模型槽位/模型定义配置，AGENT 工具集合由后端内部注册表开放，最大迭代轮数由后端固定控制。文本生成入口不要求前端传幂等键。

**响应：** HTTP 200，`Content-Type: text/event-stream`。

**错误前置（SSE 建立前以 JSON 返回）：**

| HTTP | code                | 说明                              |
| ---- | ------------------- | --------------------------------- |
| 404  | `NOT_FOUND`         | 会话不存在、非归属或 modelId 不合法 |
| 422  | `VALIDATION_ERROR`  | schema 校验失败                   |
| 503  | `MODEL_UNAVAILABLE` | 槽位故障（未绑定/禁用/全量熔断）   |

**SSE 事件类型：**

| 事件                | 触发时机                     | data 字段                                                    |
| ------------------- | ---------------------------- | ------------------------------------------------------------ |
| `job.created`       | 任务创建成功                 | `{ jobId, conversationId }`                                  |
| `message.delta`     | 模型流式输出文本片段（N 次） | `{ jobId, messageId, delta: string }`                        |
| `message.completed` | 一条 assistant 消息完成      | `{ jobId, messageId, content, usage?, toolCalls? }`          |
| `tool.call`         | AGENT 模式工具调用（M 次）   | `{ jobId, toolCallId, name, arguments }`                     |
| `tool.result`       | 工具执行结果（M 次）         | `{ jobId, toolCallId, name, result }`                        |
| `job.iteration`     | AGENT 每轮循环结束           | `{ jobId, iteration, maxIterations }`                        |
| `job.succeeded`     | 任务成功完成                 | `{ jobId, result? }`                                         |
| `job.failed`        | 任务失败                     | `{ jobId, errorCode, message }`                              |
| `job.canceled`      | 任务被取消                   | `{ jobId }`                                                  |
| `keepalive`         | 心跳保活                     | `{ ts }`                                                     |

提示词正文是敏感信息：SSE 不发送后端渲染后的 `USER` 提示词；`prompt.detail` 等 AGENT 工具结果只返回模板元数据和 `presetOptions`，不返回 `content`。

**上下文选择约定：**

- `contextItemIds` 来自后端提供的可选上下文素材列表，不由前端自行构造。
- 生成请求不传 `type`，也不传“人物卡/词条卡/备忘录”等硬编码枚举。
- 后端根据 `ContextItem.sourceId` 关联的 `ContextSource` 配置校验、排序并读取 `renderedText` 注入模型上下文。
- `ContextSource` 是数据库配置；新增“世界观卡”“伏笔卡”等来源不应影响生成接口。

**可选上下文项列表（目标接口，待上下文素材域落地）：**

```
GET /v1/ai/context-items
```

| 参数      | 类型   | 默认 | 说明                                      |
| --------- | ------ | ---- | ----------------------------------------- |
| `novelId` | number | —    | 可选；返回全局可用素材和该作品绑定的素材 |
| `keyword` | string | —    | 可选；按标题/摘要搜索                    |

响应项示例：

```json
{
  "code": "SUCCESS",
  "data": [
    {
      "id": 101,
      "source": { "id": 1, "name": "人物卡" },
      "title": "林秋",
      "summary": "男主，阵修，性格冷静",
      "global": false,
      "bound": true
    }
  ]
}
```

**SSE 典型 STANDARD 流程：**

```
job.created → message.delta × N → message.completed → job.succeeded
```

**SSE 典型 AGENT 流程：**

```
job.created → message.delta × N → tool.call → tool.result → job.iteration
→ message.delta × N → message.completed → job.succeeded
```

若达到 `maxIterations` 仍未收敛 → `job.failed`，`errorCode=AGENT_ITERATION_EXCEEDED`。

**AGENT 工具白名单（当前已实现，均只读且按 userId 校验归属）：**

| 工具名          | 说明                     |
| --------------- | ------------------------ |
| `novel.list`    | 列出当前用户作品列表     |
| `novel.detail`  | 按 bookId 获取作品详情   |
| `chapter.list`  | 按 bookId 列出章节       |
| `chapter.detail`| 按 chapterId 获取章节详情 |
| `prompt.list`   | 列出可访问的提示词模板   |
| `prompt.detail` | 按 id 获取提示词模板详情 |

#### 7.4.2 重试生成（SSE）

```
POST /v1/ai/generation/:jobId/retry
```

对指定 assistant 消息重试。服务端行为：
1. 校验 target 消息归属当前用户且 `status=ACTIVE`；
2. 将 target 及其后代全部标记为 `SUPERSEDED`；
3. 以 `target.parentMessageId` 作为锚点创建新 job 并返回 SSE 流。

**URL 参数：** `:jobId` 为被替代消息关联的 jobId（前端从消息上获取）。

**请求体：**

| 字段              | 类型   | 必填 | 说明                       |
| ----------------- | ------ | ---- | -------------------------- |
| `targetMessageId` | number | 是   | 被重试的 assistant 消息 ID |

**响应：** 同 7.4.1 的 SSE 事件流。

**错误：** `404 / NOT_FOUND`、`422 / VALIDATION_ERROR`。

#### 7.4.3 取消任务

```
POST /v1/ai/generation/:jobId/cancel
```

仅允许 `status IN (PENDING, RUNNING)` 的任务。

**响应：** `ApiEnvelope<AiGenerationJobItem>`，`message` 为 "已取消"。

**效果：**
- 触发对应 job 的 `AbortSignal`，正在执行的模型调用和工具调用在可取消边界退出；
- 仍处于 `PENDING` 的 assistant 消息被标记为 `FAILED`，正文为 "已取消"；
- 若 SSE 请求方主动断开，`request.signal` 贯通到模型 adapter，任务按 `CLIENT_DISCONNECTED` 失败。

**错误：** `409 / CONFLICT`（任务已终态）。

#### 7.4.4 查询任务状态

```
GET /v1/ai/generation/:jobId
```

**响应：** `ApiEnvelope<AiGenerationJobItem>`（不含消息正文，仅状态/错误码/用量）。

```json
{
  "code": "SUCCESS",
  "data": {
    "id": 5,
    "conversationId": 1,
    "userId": 1,
    "mode": "STANDARD",
    "modelId": 1,
    "status": "SUCCEEDED",
    "anchorMessageId": 4,
    "retryTargetId": null,
    "clientRequestId": null,
    "iterationCount": 1,
    "maxIterations": 8,
    "errorCode": null,
    "errorMessage": null,
    "tokenUsage": { "prompt": 2048, "completion": 1024, "total": 3072 },
    "startedAt": "2026-05-11T10:30:00.000Z",
    "finishedAt": "2026-05-11T10:30:15.000Z",
    "createdAt": "2026-05-11T10:30:00.000Z",
    "updatedAt": "2026-05-11T10:30:15.000Z"
  }
}
```

**错误：** `404 / NOT_FOUND`。

---

### 7.5 图片生成

> 路由前缀 `/v1/ai/images`，需要 `ai.image.generate` 权限。图片生成走独立任务表，返回普通 JSON（非 SSE）。
> 频率限制：60 秒内最多 10 次请求。

#### 7.5.1 创建图片生成任务

```
POST /v1/ai/images
```

**请求体：**

前端只传结构化输入；后端负责读取提示词模板并组装图片最终 prompt。最终 prompt 只在后端内部使用，响应不返回正文；`prompt` 仅作为兼容补充描述使用。

| 字段               | 类型                   | 必填 | 说明                                    |
| ------------------ | ---------------------- | ---- | --------------------------------------- |
| `modelId`          | number                 | 是   | 槽位 ID，必须支持 `IMAGE_GENERATION`     |
| `promptTemplateId` | number                 | 否   | 提示词模板 ID；未传 `prompt` 时必须提供  |
| `promptInputs`     | Record<string, unknown> | 否   | 提示词变量键值对                        |
| `prompt`           | string                 | 否   | 兼容补充图片描述，1~16000 字符          |
| `metadata`         | object                 | 否   | 业务引用                                |
| `size`             | string                 | 否   | 尺寸，如 `"1024x1024"`                  |
| `quality`          | string                 | 否   | 质量，如 `"standard"` / `"hd"`          |
| `n`                | number                 | 否   | 生成数量                                |
| `clientRequestId`  | string                 | 否   | 幂等键，≤64 字符                        |

```json
{
  "modelId": 1,
  "promptTemplateId": 2,
  "promptInputs": { "类型": "奇幻森林", "数量": 1 },
  "size": "1024x1024",
  "quality": "hd",
  "n": 1,
  "metadata": { "novelId": 1 }
}
```

**响应：** `ApiEnvelope<AiImageGenerationJobItem>`，`message` 为 "生成完成"。

```json
{
  "code": "SUCCESS",
  "data": {
    "id": 1,
    "userId": 1,
    "modelId": 1,
    "status": "SUCCEEDED",
    "clientRequestId": null,
    "prompt": "",
    "promptRedacted": true,
    "promptHash": "a1b2c3...",
    "metadata": { "novelId": 1 },
    "options": { "size": "1024x1024", "quality": "hd", "n": 1 },
    "result": { "urls": ["https://..."] },
    "errorCode": null,
    "errorMessage": null,
    "startedAt": "2026-05-11T10:30:00.000Z",
    "finishedAt": "2026-05-11T10:30:05.000Z",
    "createdAt": "2026-05-11T10:30:00.000Z",
    "updatedAt": "2026-05-11T10:30:05.000Z"
  }
}
```

#### 7.5.2 查询图片任务

```
GET /v1/ai/images/:jobId
```

| 参数    | 类型   | 说明       |
| ------- | ------ | ---------- |
| `:jobId` | number | 图片任务 ID |

**响应：** `ApiEnvelope<AiImageGenerationJobItem>`，结构同 7.5.1。

**错误：** `404 / NOT_FOUND`。

---

### 7.6 管理端 AI 配置

> 路由前缀 `/v1/admin/ai`，需要 `ai.model.manage` 权限，仅 `ADMIN` 可用。
> 管理端接口对 `apiKey` 做脱敏，返回 `apiKeyMasked`（如 `sk-****abcd`），明文永不返回。
> 所有写操作归属 `system` 类审计，永不包含明文 Key。

#### 7.6.1 模型槽位

| 方法   | 路径                          | 说明                                                         |
| ------ | ----------------------------- | ------------------------------------------------------------ |
| GET    | `/slots`                      | 列出全部槽位（含 `enabled=false`）                            |
| POST   | `/slots`                      | 新建槽位；`id` 必填（如 `4`），作为前端后续引用的固定契约     |
| PUT    | `/slots/:id`                  | 修改槽位元信息                                               |
| DELETE | `/slots/:id`                  | 删除槽位；若前端仍在用该 ID 会返回 404，需审慎操作            |
| PUT    | `/slots/:id/bind`             | 换绑底层模型：`{ modelId: number \| null }`，`null` 为解绑    |

**POST / PUT 请求体：**

| 字段                 | 类型                            | 必填       | 说明                                       |
| -------------------- | ------------------------------- | ---------- | ------------------------------------------ |
| `id`                 | number                          | POST 必填  | 前端可见的 modelId，正整数                  |
| `displayName`        | string                          | POST 必填  | ≤64 字符                                   |
| `description`        | string                          | 否         | ≤500 字符                                  |
| `tags`               | string[]                        | 否         | 受控集合：`hot` / `free` / `new` / `beta`  |
| `sortOrder`          | number                          | 否         | 列表排序，默认 0                            |
| `enabled`            | boolean                         | 否         | 对前端可见，默认 true                       |
| `failoverStrategy`   | `SEQUENTIAL` \| `ROUND_ROBIN`   | 否         | 账号调度策略，默认 `SEQUENTIAL`             |
| `defaultTemperature` | number \| null                  | 否         | 0~2，两位小数                               |
| `boundModelId`       | number \| null                  | 否         | 创建时即可绑定                              |

**响应：** `ApiEnvelope<AiModelSlotAdmin>`（含扁平嵌入的 `boundModel` 与聚合连通性 `status`）。

#### 7.6.2 模型定义

| 方法   | 路径             | 说明                                                        |
| ------ | ---------------- | ----------------------------------------------------------- |
| GET    | `/models`        | 分页列表，支持 `keyword` 过滤                              |
| POST   | `/models`        | 创建模型定义                                                 |
| GET    | `/models/:id`    | 详情                                                        |
| PUT    | `/models/:id`    | 更新                                                        |
| DELETE | `/models/:id`    | 删除；被槽位绑定时返回 `409 / CONFLICT`，提示先解绑          |

**POST 必填请求体：**

| 字段                | 类型                              | 说明                                                         |
| ------------------- | --------------------------------- | ------------------------------------------------------------ |
| `identifier`        | string                            | 传给底层 API 的模型名，如 `"gpt-4o-mini"`，≤128 字符         |
| `displayName`       | string                            | 管理端显示名，≤128 字符                                      |
| `contextWindow`     | number                            | 上下文窗口 token 数                                          |
| `maxOutputTokens`   | number                            | 单次最大输出 token 数                                        |
| `defaultTemperature`| number                            | 默认温度，0~2                                                |

**可选字段：** `reasoningEffort`（`NONE`/`LOW`/`MEDIUM`/`HIGH`/`XHIGH`）、`extraParams`、`capabilities`（`TEXT_CHAT`/`TOOL_CALLING`/`STREAMING`/`IMAGE_GENERATION`/`MULTI_MODAL_INPUT`/`JSON_MODE`）、`enabled`。供应商平台、基础地址和鉴权信息由 Provider 账号维护。

**响应：** `ApiEnvelope<ModelDefinitionAdmin>`。

#### 7.6.3 Provider 账号

| 方法   | 路径              | 说明                                                        |
| ------ | ----------------- | ----------------------------------------------------------- |
| GET    | `/accounts`       | 分页列表，支持 `platform` / `enabled` 过滤                   |
| POST   | `/accounts`       | 创建账号，`apiKey` 明文入参，服务端加密存储                   |
| GET    | `/accounts/:id`   | 详情（不返回 Key 明文）                                      |
| PUT    | `/accounts/:id`   | 更新；`apiKey` 传空字符串视为不改，传非空视为全量替换        |
| DELETE | `/accounts/:id`   | 删除；被模型绑定时返回 `409 / CONFLICT`，提示先解绑          |

**POST 必填请求体：**

| 字段       | 类型   | 说明                                       |
| ---------- | ------ | ------------------------------------------ |
| `platform` | string | 供应商协议族或平台，如 `openai` / `anthropic` / `deepseek`，≤32 字符 |
| `label`    | string | 管理端显示名，≤64 字符                     |
| `baseUrl`  | string | 接口基础地址，≤255 字符                     |
| `apiKey`   | string | 明文 API Key，≤4096 字符，加密后永不返回    |

**可选字段：** `extraHeaders`、`extraParams`、`priority`、`weight`、`enabled`。

**响应：** `ApiEnvelope<ProviderAccountAdmin>`（`apiKeyMasked` 形式，如 `sk-****abcd`）。

#### 7.6.4 模型账号绑定

| 方法   | 路径                                          | 说明                               |
| ------ | --------------------------------------------- | ---------------------------------- |
| GET    | `/models/:modelId/accounts`                    | 列出该模型的候选账号                |
| POST   | `/models/:modelId/accounts`                    | 绑定账号                           |
| PUT    | `/models/:modelId/accounts/:accountId`          | 调整 `priority` / `enabled`        |
| DELETE | `/models/:modelId/accounts/:accountId`          | 解绑                               |
| PUT    | `/models/:modelId/accounts/reorder`             | 批量重排优先级                      |

**POST 请求体：** `{ accountId: number, priority?: number, enabled?: boolean }`

**批量重排请求体：** `{ orders: [{ accountId: number, priority: number }] }`

**响应：** `ApiEnvelope<ModelAccountBindingAdmin[]>`（含扁平嵌入的 `account` 与 `health`）。

#### 7.6.5 健康度

| 方法 | 路径                                | 说明                                |
| ---- | ----------------------------------- | ----------------------------------- |
| GET  | `/health`                           | 查询健康度，支持 `modelId` / `accountId` / `platform` 组合过滤 |
| POST | `/health/:modelId/:accountId/reset` | 清零统计与熔断                      |

**响应：** `ApiEnvelope<ProviderAccountHealthAdmin[]>`（GET）/ `ApiEnvelope<boolean>`（POST reset）。

**健康度字段：**

| 字段                  | 类型           | 说明                              |
| --------------------- | -------------- | --------------------------------- |
| `modelId`             | number         | 模型 ID                           |
| `accountId`           | number         | 账号 ID                           |
| `successCount`        | number         | 窗口内成功次数                    |
| `failureCount`        | number         | 窗口内失败次数                    |
| `p95LatencyMs`        | number \| null | 窗口内 p95 延迟                   |
| `consecutiveFailures` | number         | 连续失败计数                      |
| `circuitOpenUntil`    | string \| null | 熔断截止时间                      |
| `lastSuccessAt`       | string \| null | 最近成功时间                      |
| `lastFailureAt`       | string \| null | 最近失败时间                      |
| `lastErrorCode`       | string \| null | 最近错误归类码                    |
| `updatedAt`           | string         | 更新时间                          |
