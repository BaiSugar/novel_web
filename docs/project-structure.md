# 项目结构

当前项目面向“AI 生成网文”前端应用，采用 Next.js App Router、TypeScript、Tailwind CSS 和官方 shadcn CLI/registry 管理的本地组件模式。

```text
D:\nodejs\kose
├── app/
│   ├── globals.css                  # 全局样式、主题变量与 Tailwind 入口
│   ├── layout.tsx                   # 根布局与页面元信息
│   ├── page.tsx                     # 首页路由入口（生成器工作台）
│   ├── login/
│   │   └── page.tsx                 # 登录页
│   ├── works/
│   │   └── [id]/
│   │       └── page.tsx             # 动态作品编辑路由入口
│   └── workflows/
│       └── page.tsx                 # 工作流市场页
├── components/
│   ├── case/
│   │   ├── caseCard.tsx             # 案例卡片组件
│   │   ├── caseDetailModal.tsx      # 案例详情弹窗
│   │   └── caseShowcase.tsx         # 用户案例展示区
│   ├── home/
│   │   ├── creativeToolboxPanel.tsx    # 创意工具箱面板
│   │   ├── creative/
│   │   │   └── creativeToolCard.tsx     # 创意工具卡片组件
│   │   ├── homePage.tsx             # 首页组合组件
│   │   ├── prompts/
│   │   │   ├── promptLibraryPanel.tsx   # 提示词广场面板
│   │   │   └── promptTemplateCard.tsx   # 提示词模板卡片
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
│   │   ├── editorCanvas.tsx            # 中间内容编辑区（Tiptap + ProseMirror）
│   │   ├── editorCanvasEmptyState.tsx  # 编辑区空状态占位组件
│   │   ├── editorCanvasToolbar.tsx     # 编辑区工具栏组件
│   │   ├── editorChapterCard.tsx       # 章节卡片组件
│   │   ├── editorLeftPanel.tsx         # 左侧章节列表与操作区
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
│   ├── api-documentation.md         # 后端 API 对接文档
│   ├── development-rules.md         # 开发规则
│   └── project-structure.md         # 项目结构说明
├── lib/
│   ├── api/
│   │   ├── auth.ts                  # 鉴权 API、登录注册、刷新令牌与登出
│   │   ├── authTokenStore.ts        # 浏览器端 accessToken / refreshToken 存取
│   │   ├── case.ts                  # 案例相关 API 方法
│   │   ├── client.ts                # API 请求客户端、Bearer Token 注入与错误处理
│   │   ├── creativeTools.ts         # 创意工具列表与分类 API 方法
│   │   ├── index.ts                 # API 模块出口
│   │   ├── novel.ts                 # 网文生成与小说业务 API 方法
│   │   ├── prompt.ts                # 提示词模板 API 方法
│   │   ├── workflow.ts              # 工作流相关 API 方法
│   │   └── workflows.ts             # 本地工作流 mock 数据兼容出口
│   ├── config/
│   │   ├── constants.ts             # API 端点、默认值与通用常量
│   │   └── env.ts                   # 环境变量解析
│   ├── mock/
│   │   ├── auth.ts                  # 认证 mock 数据
│   │   ├── index.ts                 # mock 统一出口
│   │   ├── workEditor.ts            # 作品编辑页 mock 数据
│   │   ├── workflows.ts             # 工作流 mock 数据
│   │   └── works.ts                 # 作品 mock 数据
│   ├── utils/
│   │   ├── cn.ts                    # className 合并工具
│   │   ├── index.ts                 # 工具模块出口
│   │   └── message.ts               # 全局消息提示触发工具
│   └── siteData.ts                  # 首页展示内容与静态业务数据
├── public/                          # 静态资源
├── types/
│   ├── api.ts                       # 通用后端接口契约类型（含 Book、Chapter、PaginatedItemsResponse）
│   ├── case.ts                      # 案例业务类型
│   ├── novel.ts                     # 小说、章节、词条、AI 生成类型
│   ├── prompt.ts                    # 提示词模板类型（含 PresetOption、版本快照）
│   ├── shortcut.ts                  # 快捷指令、授权与收藏管理类型
│   ├── site.ts                      # 展示数据类型
│   ├── user.ts                      # 用户额度、套餐与商品类型
│   ├── workEditor.ts                # 作品编辑业务类型
│   └── workflow.ts                  # 工作流业务类型
├── .env.example                     # 环境变量示例
├── .gitignore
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
app/page.tsx
└── components/home/homePage.tsx
    ├── components/case/caseShowcase.tsx
    ├── components/welcomeModal.tsx
    ├── components/home/creativeToolboxPanel.tsx
    │   └── components/home/creative/creativeToolCard.tsx
    ├── components/home/prompts/promptLibraryPanel.tsx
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
    ├── components/workEditor/editorTopbar.tsx
    ├── components/workEditor/editorLeftPanel.tsx
    │   └── components/workEditor/editorChapterCard.tsx
    ├── components/workEditor/editorCanvas.tsx
    │   ├── components/workEditor/editorCanvasToolbar.tsx
    │   ├── components/workEditor/editorCanvasEmptyState.tsx
    │   └── components/workEditor/editorSelectionMenu.tsx
    ├── components/workEditor/editorSecondaryPanel.tsx
    ├── components/workEditor/editorResizeHandle.tsx
    ├── components/workEditor/editorRightPanel.tsx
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

lib/api/
├── auth.ts                         # 鉴权 API、登录注册、刷新令牌与登出
├── authTokenStore.ts               # 浏览器端 token 存取
├── novel.ts                        # 生成器与小说业务 API
├── prompt.ts                       # 提示词模板 API
├── creativeTools.ts                # 创意工具 API
├── workflow.ts                     # 工作流相关 API
├── case.ts                         # 案例相关 API
└── client.ts                       # 通用请求客户端、Bearer Token 注入与 401 刷新重试
```

## 路由规划

```text
app/
├── page.tsx                        # 首页 / 工作台入口
├── login/page.tsx                  # 登录页
├── works/[id]/page.tsx             # 作品编辑页
└── workflows/page.tsx              # 工作流市场页
```

## 侧边栏导航

```text
作品 / 创意 / 工作流 / 剧本 / 扫榜 / 提示词 / 课程 / 创作中心 / 收获墙
```

新增、删除或移动文件后，必须同步更新本文件顶部的项目结构树和对应模块边界。
