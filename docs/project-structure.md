# 项目结构

当前项目面向“AI 生成网文”前端应用，采用 Next.js App Router、TypeScript、Tailwind CSS 和官方 shadcn CLI/registry 管理的本地组件模式。

```text
D:\nodejs\kose
├── app/
│   ├── globals.css                  # 全局样式、主题变量与 Tailwind 入口
│   ├── layout.tsx                   # 根布局与页面元信息
│   ├── page.tsx                     # 首页路由入口（生成器工作台）
│   ├── admin/
│   │   └── ai-models/
│   │       └── page.tsx             # 管理端 AI 模型配置页
│   ├── login/
│   │   └── page.tsx                 # 登录页
│   ├── works/
│   │   └── [id]/
│   │       └── page.tsx             # 动态作品编辑路由入口
│   └── workflows/
│       └── page.tsx                 # 工作流市场页
├── components/
│   ├── ai/
│   │   ├── aiContextAssociationSelector.tsx # AI 关联上下文多选器，供作品区和工具箱复用
│   │   ├── aiGenerationResultDialog.tsx     # AI 生成结果预览、编辑与回看弹窗
│   │   ├── aiGenerationResultPushDialog.tsx # AI 生成结果推送到作品 / 备忘录弹窗
│   │   ├── aiHistoryDialog.tsx              # 通用 AI 历史记录查询、筛选与对话预览大窗口
│   │   ├── aiMarkdownContent.tsx            # 安全的 AI 生成内容 Markdown 展示组件
│   │   ├── aiModelSettingDialog.tsx # 普通用户通用 AI 模型设置弹窗
│   │   └── aiToolCallList.tsx       # AI 工具调用折叠展示列表，供历史记录和对话面板复用
│   ├── admin/
│   │   └── aiModels/
│   │       ├── aiModelsPanel.tsx              # AI 模型管理面板
│   │       ├── deleteConfirmDialog.tsx        # 管理端删除 / 解绑确认弹窗
│   │       ├── modelAccountBindingsPanel.tsx  # 模型与供应账号绑定面板
│   │       ├── modelDefinitionCard.tsx        # 模型定义卡片
│   │       ├── modelDefinitionFormDialog.tsx  # 添加模型定义弹窗
│   │       ├── modelSlotCard.tsx              # 模型槽位卡片
│   │       ├── providerAccountCard.tsx        # 供应账号卡片
│   │       └── providerAccountFormDialog.tsx  # 添加供应账号弹窗
│   ├── case/
│   │   ├── caseCard.tsx             # 案例卡片组件
│   │   ├── caseDetailModal.tsx      # 案例详情弹窗
│   │   └── caseShowcase.tsx         # 用户案例展示区
│   ├── home/
│   │   ├── creativeToolboxPanel.tsx    # 创意工具箱面板
│   │   ├── creative/
│   │   │   ├── creativeToolCard.tsx     # 创意工具卡片组件
│   │   │   └── creativeToolPromptDialog.tsx  # 创意工具分类提示词弹窗
│   │   ├── homePage.tsx             # 首页组合组件
│   │   ├── prompts/
│   │   │   ├── createPromptDialog.tsx    # 创建提示词弹窗
│   │   │   ├── favoritePromptSelector.tsx # 我的收藏提示词快捷选择器
│   │   │   ├── morePromptDialog.tsx      # 通用更多提示词选择弹窗
│   │   │   ├── promptLibraryPanel.tsx    # 提示词广场面板
│   │   │   ├── promptPreviewDialog.tsx   # 提示词详情预览弹窗
│   │   │   └── promptTemplateCard.tsx    # 提示词模板卡片
│   │   ├── sidebar.tsx              # 左侧导航菜单
│   │   ├── workbenchLayout.tsx      # 工作台布局容器
│   │   ├── worksPanel.tsx           # 作品面板组合容器
│   │   └── works/
│   │       ├── createWorkCard.tsx       # 创建 / 导入作品入口卡片
│   │       ├── worksCard.tsx            # 作品卡片组件
│   │       ├── worksPanelContent.tsx    # 作品面板内容区
│   │       ├── worksPanelTabs.tsx       # 作品面板标签区
│   │       ├── worksPanelToolbar.tsx    # 作品面板工具栏
│   │       └── dialogs/
│   │           └── createWorkDialog.tsx # 创建作品弹窗
│   ├── workEditor/
│   │   ├── aiGeneratePanel.tsx         # AI 写作生成配置面板
│   │   ├── aiQuickResultPopover.tsx    # 作品编辑器 AI 快捷写作结果浮层
│   │   ├── aiShortcutSettingsDialog.tsx # 作品编辑器 AI 快捷键设置弹窗
│   │   ├── chapterSummaryDialog.tsx    # 章节概要编辑、生成与保存弹窗
│   │   ├── contextLibraryDialog.tsx    # 上下文素材库弹窗，供词条库与后续角色库复用
│   │   ├── editorAiChatPanel.tsx       # 右侧 AI 对话面板组件
│   │   ├── editorAiChatPromptDialog.tsx # 右侧 AI 对话面板提示词分类选择弹窗
│   │   ├── editorAiInlineCompletion.ts # 编辑器 AI 续写行内补全 ProseMirror 扩展
│   │   ├── editorCanvas.tsx            # 中间内容编辑区（Tiptap + ProseMirror）
│   │   ├── editorCanvasEmptyState.tsx  # 编辑区空状态占位组件
│   │   ├── editorCanvasToolbar.tsx     # 编辑区工具栏组件
│   │   ├── editorChapterCard.tsx       # 章节卡片组件
│   │   ├── editorLeftPanel.tsx         # 左侧章节列表与操作区
│   │   ├── editorMemoPanel.tsx         # 顶部备忘录按钮打开的可拖动悬浮窗
│   │   ├── editorPage.tsx              # 作品编辑页整体组合容器
│   │   ├── editorResizeHandle.tsx      # 左中 / 中右拖拽分隔条
│   │   ├── editorRightPanel.tsx        # 右侧作品信息与 AI 面板（含窄栏标签切换）
│   │   ├── editorRightWorkCard.tsx     # 右侧作品面板信息卡片
│   │   ├── editorSecondaryPanel.tsx    # 双栏模式右侧副面板
│   │   ├── editorSelectionMenu.tsx     # 选中文字后的浮动操作菜单
│   │   └── editorTopbar.tsx            # 顶部工具栏
│   ├── workflow/
│   │   ├── favoriteWorkflowCard.tsx # 收藏工作流卡片
│   │   ├── myWorkflowCard.tsx       # 我的工作流卡片
│   │   ├── runHistoryPanel.tsx      # 运行历史侧边面板
│   │   ├── sharedWorkflowCard.tsx   # 共享工作流卡片
│   │   ├── workflowDetailModal.tsx  # 工作流详情弹窗
│   │   └── workflowPanel.tsx        # 工作流面板主页
│   ├── ui/
│   │   ├── avatar.tsx               # shadcn Avatar
│   │   ├── badge.tsx                # shadcn Badge
│   │   ├── button.tsx               # shadcn Button
│   │   ├── card.tsx                 # shadcn Card
│   │   ├── checkbox.tsx             # shadcn Checkbox
│   │   ├── dialog.tsx               # shadcn Dialog
│   │   ├── input.tsx                # shadcn Input
│   │   ├── label.tsx                # shadcn Label
│   │   ├── popover.tsx              # shadcn Popover
│   │   ├── scrollArea.tsx           # shadcn ScrollArea
│   │   ├── select.tsx               # shadcn Select
│   │   ├── separator.tsx            # shadcn Separator
│   │   ├── skeleton.tsx             # shadcn Skeleton
│   │   ├── switch.tsx               # shadcn Switch
│   │   ├── tabs.tsx                 # shadcn Tabs
│   │   ├── textarea.tsx             # shadcn Textarea
│   │   └── tooltip.tsx              # shadcn Tooltip
│   ├── messageProvider.tsx          # 全局消息提示展示层
│   └── welcomeModal.tsx             # 新用户欢迎弹窗
├── docs/
│   ├── ai-system.md                # AI 模型配置与生成系统 API 文档
│   ├── api-documentation.md         # 后端 API 对接文档
│   ├── development-rules.md         # 开发规则
│   └── project-structure.md         # 项目结构说明
├── lib/
│   ├── api/
│   │   ├── ai.ts                    # AI 模型、会话、生成、图片与管理端配置 API 方法
│   │   ├── auth.ts                  # 鉴权 API、登录注册、刷新令牌与登出
│   │   ├── authTokenStore.ts        # 浏览器端 accessToken / refreshToken 存取
│   │   ├── case.ts                  # 案例相关 API 方法
│   │   ├── client.ts                # API 请求客户端、Bearer Token 注入、错误处理与 SSE 流式请求
│   │   ├── contextLibrary.ts        # 上下文素材库来源、文件夹与素材 API 方法
│   │   ├── creativeTools.ts         # 创意工具列表与分类 API 方法
│   │   ├── index.ts                 # API 模块出口
│   │   ├── memo.ts                  # 备忘录文件夹与备忘录 API 方法
│   │   ├── novel.ts                 # 网文生成与小说业务 API 方法
│   │   ├── prompt.ts                # 提示词模板、提示词收藏 API 方法
│   │   ├── userPreferences.ts       # 用户偏好设置 API 方法
│   │   ├── workflow.ts              # 工作流相关 API 方法
│   │   └── workflows.ts             # 本地工作流 mock 数据兼容出口
│   ├── config/
│   │   ├── constants.ts             # API 端点、默认值与通用常量
│   │   └── env.ts                   # 环境变量解析
│   ├── mock/
│   │   ├── ai.ts                    # AI 模型、管理端配置与生成相关 mock 数据
│   │   ├── auth.ts                  # 认证 mock 数据
│   │   ├── index.ts                 # mock 统一出口
│   │   ├── workEditor.ts            # 作品编辑页 mock 数据
│   │   ├── workflows.ts             # 工作流 mock 数据
│   │   └── works.ts                 # 作品 mock 数据
│   ├── utils/
│   │   ├── aiConversationMessages.ts  # AI 会话历史消息归一化与 generationInput 提取工具
│   │   ├── aiEditorDiff.ts            # 作品编辑器 AI 改文提案快照、校验与多段替换工具
│   │   ├── aiEditorQuickGeneration.ts # 作品编辑器 AI 快捷写作流式生成运行层
│   │   ├── aiEditorShortcutStore.ts   # 作品编辑器 AI 快捷键配置归一化、冲突检测与请求转换
│   │   ├── aiToolEvents.ts            # AI 工具调用事件解析、合并与展示数据归一化工具
│   │   ├── cn.ts                    # className 合并工具
│   │   ├── index.ts                 # 工具模块出口
│   │   └── message.ts               # 全局消息提示触发工具
│   ├── utils.ts                     # 编辑器文本处理、字数统计与 AI 章节上下文选择工具
│   └── siteData.ts                  # 首页展示内容与静态业务数据
├── public/                          # 静态资源
├── types/
│   ├── ai.ts                        # AI 模型、会话、消息、生成任务与管理端配置类型
│   ├── api.ts                       # 通用后端接口契约类型（含 Book、Chapter、PaginatedItemsResponse）
│   ├── case.ts                      # 案例业务类型
│   ├── contextLibrary.ts            # 上下文素材库来源、文件夹、素材与请求类型
│   ├── memo.ts                      # 备忘录文件夹、备忘录与请求类型
│   ├── novel.ts                     # 小说、章节、词条、AI 生成类型
│   ├── prompt.ts                    # 提示词模板与收藏类型（含 PresetOption、版本快照）
│   ├── shortcut.ts                  # 快捷指令、授权与收藏管理类型
│   ├── site.ts                      # 展示数据类型
│   ├── user.ts                      # 用户额度、套餐与商品类型
│   ├── workEditor.ts                # 作品编辑业务类型
│   └── workflow.ts                  # 工作流业务类型
├── .env.example                     # 环境变量示例
├── .gitignore
├── LICENSE                          # AGPLv3 开源协议文件
├── components.json                  # shadcn 配置
├── eslint.config.mjs                # ESLint 配置
├── next-env.d.ts
├── next.config.mjs
├── package-lock.json
├── package.json
├── postcss.config.js
├── README.md
├── tailwind.config.ts
└── tsconfig.json
```

## 当前模块边界

```text
components/ai/
├── aiContextAssociationSelector.tsx # AI 关联上下文多选器，统一作品区与工具箱的上下文选择体验
├── aiGenerationResultDialog.tsx     # AI 生成结果预览、编辑与回看弹窗
├── aiGenerationResultPushDialog.tsx # AI 生成结果推送到作品 / 备忘录弹窗
├── aiHistoryDialog.tsx              # 通用 AI 历史记录查询、筛选与对话预览大窗口
├── aiMarkdownContent.tsx            # 安全的 AI 生成内容 Markdown 展示组件
├── aiModelSettingDialog.tsx        # 普通用户通用 AI 模型设置弹窗，可由工具箱、编辑器与生成面板复用
└── aiToolCallList.tsx              # AI 工具调用折叠展示列表，供历史记录和对话面板复用

app/page.tsx
└── components/home/homePage.tsx
    ├── components/case/caseShowcase.tsx
    ├── components/welcomeModal.tsx
    ├── components/home/creativeToolboxPanel.tsx
    │   ├── components/home/creative/creativeToolCard.tsx
    │   └── components/home/creative/creativeToolPromptDialog.tsx
    ├── components/home/prompts/promptLibraryPanel.tsx
    │   ├── components/home/prompts/morePromptDialog.tsx
    │   └── components/home/prompts/promptTemplateCard.tsx
    ├── components/home/sidebar.tsx
    ├── components/home/workbenchLayout.tsx
    ├── components/home/worksPanel.tsx
    │   ├── components/home/works/worksPanelTabs.tsx
    │   ├── components/home/works/worksPanelToolbar.tsx
    │   ├── components/home/works/worksPanelContent.tsx
    │   │   ├── components/home/works/createWorkCard.tsx
    │   │   └── components/home/works/worksCard.tsx
    │   └── components/home/works/dialogs/createWorkDialog.tsx
    ├── components/ui/*
    ├── lib/siteData.ts
    ├── lib/mock/works.ts
    └── types/api.ts

app/works/[id]/page.tsx
└── components/workEditor/editorPage.tsx
    ├── components/workEditor/aiGeneratePanel.tsx
    ├── components/workEditor/aiQuickResultPopover.tsx
    ├── components/workEditor/aiShortcutSettingsDialog.tsx
    ├── components/workEditor/chapterSummaryDialog.tsx
    ├── components/workEditor/contextLibraryDialog.tsx
    ├── components/workEditor/editorTopbar.tsx
    │   └── components/workEditor/editorMemoPanel.tsx
    ├── components/workEditor/editorLeftPanel.tsx
    │   └── components/workEditor/editorChapterCard.tsx
    ├── components/workEditor/editorCanvas.tsx
    │   ├── components/workEditor/editorAiInlineCompletion.ts
    │   ├── components/workEditor/editorCanvasToolbar.tsx
    │   ├── components/workEditor/editorCanvasEmptyState.tsx
    │   └── components/workEditor/editorSelectionMenu.tsx
    ├── components/workEditor/editorSecondaryPanel.tsx
    ├── components/workEditor/editorResizeHandle.tsx
    ├── components/workEditor/editorRightPanel.tsx
    ├── lib/utils/aiConversationMessages.ts
    ├── lib/utils/aiEditorQuickGeneration.ts
    ├── lib/utils/aiEditorShortcutStore.ts
    ├── lib/utils/aiToolEvents.ts
    ├── lib/mock/workEditor.ts
    ├── lib/mock/works.ts
    ├── types/api.ts
    └── types/workEditor.ts

app/workflows/page.tsx
└── components/workflow/workflowPanel.tsx
    ├── components/workflow/sharedWorkflowCard.tsx
    ├── components/workflow/myWorkflowCard.tsx
    ├── components/workflow/favoriteWorkflowCard.tsx
    ├── components/workflow/workflowDetailModal.tsx
    ├── components/workflow/runHistoryPanel.tsx
    ├── lib/mock/*
    └── components/ui/*

app/admin/ai-models/page.tsx
└── components/admin/aiModels/aiModelsPanel.tsx
    ├── components/admin/aiModels/modelDefinitionCard.tsx
    ├── components/admin/aiModels/modelDefinitionFormDialog.tsx
    ├── components/admin/aiModels/modelSlotCard.tsx
    ├── components/admin/aiModels/providerAccountCard.tsx
    ├── components/admin/aiModels/providerAccountFormDialog.tsx
    ├── components/admin/aiModels/modelAccountBindingsPanel.tsx
    ├── components/ui/*
    ├── lib/api/ai.ts
    ├── lib/mock/ai.ts
    ├── lib/config/constants.ts
    └── types/ai.ts

lib/api/
├── ai.ts                           # AI 模型、会话、生成、图片与管理端配置 API
├── auth.ts                         # 鉴权 API、登录注册、刷新令牌与登出
├── authTokenStore.ts               # 浏览器端 token 存取
├── contextLibrary.ts               # 上下文素材库来源、文件夹与素材 API
├── novel.ts                        # 生成器与小说业务 API
├── prompt.ts                       # 提示词模板 API
├── creativeTools.ts                # 创意工具 API
├── workflow.ts                     # 工作流相关 API
├── case.ts                         # 案例相关 API
└── client.ts                       # 通用请求客户端、Bearer Token 注入、401 刷新重试与 SSE 流式请求
```

## 路由规划

```text
app/
├── page.tsx                        # 首页 / 工作台入口
├── admin/ai-models/page.tsx        # 管理端 AI 模型配置页
├── login/page.tsx                  # 登录页
├── works/[id]/page.tsx             # 作品编辑页
└── workflows/page.tsx              # 工作流市场页
```

## 侧边栏导航

```text
作品 / 创意 / 工作流 / 剧本 / 扫榜 / 提示词 / 课程 / 创作中心 / 收获墙
```

新增、删除或移动文件后，必须同步更新本文件顶部的项目结构树和对应模块边界。
