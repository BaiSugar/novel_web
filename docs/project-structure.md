# 项目结构

当前项目面向"AI 生成网文"前端应用，采用 Next.js App Router、TypeScript、Tailwind CSS 和官方 shadcn CLI/registry 管理的本地组件模式。

```text
D:\nodejs\kose
├── app/
│   ├── globals.css              # 全局样式、主题变量与 Tailwind 入口
│   ├── layout.tsx               # 根布局与页面元信息
│   ├── page.tsx                 # 首页路由入口（生成器工作台）
│   ├── login/
│   │   └── page.tsx             # 登录页面（左侧宣传+右侧表单）
│   ├── works/
│   │   └── [id]/
│   │       └── page.tsx         # 作品创作页路由
│   └── workflows/
│       └── page.tsx             # 工作流市场页面
├── components/
│   ├── case/
│   │   ├── caseCard.tsx         # 案例卡片组件
│   │   ├── caseDetailModal.tsx  # 案例详情弹窗
│   │   └── caseShowcase.tsx     # 用户案例展示区
│   ├── home/
│   │   ├── homePage.tsx         # 首页组合组件（含欢迎弹窗）
│   │   ├── sidebar.tsx          # 左侧导航菜单（支持 Next.js 路由）
│   │   ├── workbenchLayout.tsx  # 工作台布局容器
│   │   ├── worksCard.tsx        # 作品卡片组件（封面/状态/字数）
│   │   └── worksPanel.tsx       # 作品面板（新建/导入/搜索/网格）
│   ├── workEditor/
│   │   ├── editorCanvas.tsx     # 作品创作中间编辑区
│   │   ├── editorLeftPanel.tsx  # 作品创作左侧章节面板
│   │   ├── editorPage.tsx       # 作品创作页组合容器
│   │   ├── editorResizeHandle.tsx # 左中/中右拖拽分隔条
│   │   ├── editorRightPanel.tsx # 作品创作右侧信息与 AI 面板
│   │   └── editorTopbar.tsx     # 作品创作顶部工具栏
│   ├── workflow/
│   │   ├── favoriteWorkflowCard.tsx  # 收藏工作流卡片
│   │   ├── myWorkflowCard.tsx        # 我的工作流卡片（含操作按钮）
│   │   ├── runHistoryPanel.tsx       # 运行历史侧边面板
│   │   ├── sharedWorkflowCard.tsx    # 共享工作流卡片
│   │   ├── workflowDetailModal.tsx   # 工作流详情弹窗
│   │   └── workflowPanel.tsx         # 工作流面板主页（Tab+搜索+筛选+无限滚动）
│   ├── ui/
│   │   ├── avatar.tsx           # shadcn Avatar
│   │   ├── badge.tsx            # shadcn Badge
│   │   ├── button.tsx           # shadcn Button
│   │   ├── card.tsx             # shadcn Card
│   │   ├── checkbox.tsx         # shadcn Checkbox
│   │   ├── dialog.tsx           # shadcn Dialog
│   │   ├── input.tsx            # shadcn Input
│   │   ├── label.tsx            # shadcn Label
│   │   ├── popover.tsx          # shadcn Popover
│   │   ├── scrollArea.tsx       # shadcn ScrollArea
│   │   ├── select.tsx           # shadcn Select
│   │   ├── separator.tsx        # shadcn Separator
│   │   ├── skeleton.tsx         # shadcn Skeleton
│   │   ├── switch.tsx           # shadcn Switch
│   │   ├── tabs.tsx             # shadcn Tabs
│   │   ├── textarea.tsx         # shadcn Textarea
│   │   └── tooltip.tsx          # shadcn Tooltip
│   └── welcomeModal.tsx         # 新用户欢迎弹窗
├── docs/
│   ├── api-documentation.md     # 后端 API 对接文档
│   ├── development-rules.md     # 开发规则
│   └── project-structure.md     # 项目结构说明
├── lib/
│   ├── api/
│   │   ├── case.ts              # 案例相关 API 方法
│   │   ├── client.ts            # API 请求客户端与错误处理
│   │   ├── index.ts             # API 模块出口
│   │   ├── novel.ts             # 网文生成相关 API 方法
│   │   └── workflow.ts          # 工作流相关 API 方法
│   ├── config/
│   │   ├── constants.ts         # API 端点、默认值和通用常量
│   │   └── env.ts               # 环境变量解析
│   ├── mock/
│   │   ├── auth.ts              # 认证 mock 数据
│   │   ├── index.ts             # mock 数据统一出口
│   │   ├── workEditor.ts        # 作品创作页 mock 数据
│   │   ├── workflows.ts         # 工作流 mock 数据与类型
│   │   └── works.ts             # 作品 mock 数据
│   ├── utils/
│   │   ├── cn.ts                # className 合并工具
│   │   └── index.ts             # 工具模块出口
│   └── siteData.ts              # 首页展示内容和静态业务数据
├── public/                      # 静态资源
├── types/
│   ├── api.ts                   # 后端接口契约类型（生成器、作品）
│   ├── case.ts                  # 案例业务类型
│   ├── site.ts                  # 页面展示数据类型
│   ├── workEditor.ts            # 作品创作页业务类型
│   └── workflow.ts              # 工作流业务类型
├── .env.example                 # 后端对接环境变量示例
├── .gitignore
├── components.json              # shadcn CLI/registry 配置
├── eslint.config.mjs            # ESLint flat config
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
    ├── components/home/sidebar.tsx
    ├── components/home/workbenchLayout.tsx
    ├── components/home/worksPanel.tsx
    │   └── components/home/worksCard.tsx
    ├── components/ui/*
    ├── lib/siteData.ts
    ├── lib/mock/works.ts
    └── types/api.ts

app/works/[id]/page.tsx
└── components/workEditor/editorPage.tsx
    ├── components/workEditor/editorTopbar.tsx
    ├── components/workEditor/editorLeftPanel.tsx
    ├── components/workEditor/editorCanvas.tsx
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
    ├── lib/mock/
    └── components/ui/*

lib/api/
├── novel.ts      # 生成器相关 API
├── workflow.ts   # 工作流相关 API
├── case.ts       # 案例相关 API
└── client.ts     # 通用请求客户端
```

## 路由规划

```text
app/
├── page.tsx                    # 营销首页 / 工作台入口（含欢迎弹窗、案例展示）
├── login/page.tsx              # 登录页面（左侧宣传区 + 右侧登录表单）
├── works/[id]/page.tsx         # 作品创作页（顶部工具栏 + 三栏创作区）
└── workflows/page.tsx          # 工作流市场（共享/我的/收藏/热门/精选/最新）
```

## 侧边栏导航

```text
作品 / 创意 / 工作流 / 剧本 / 扫榜 / 提示词 / 课程 / 创作中心 / 收获墙
```

新增、删除或移动文件后，必须同步更新本文件。
## 2026-05-08 补充

```text
components/workEditor/editorSelectionMenu.tsx  # 选中文字后的浮动操作菜单

app/works/[id]/page.tsx
鈹斺攢鈹€ components/workEditor/editorPage.tsx
    鈹溾攢鈹€ components/workEditor/editorSelectionMenu.tsx
```
