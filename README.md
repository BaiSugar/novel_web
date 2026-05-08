# AI 生成网文

基于 Next.js 的前端项目，用于构建 AI 网文生成、剧情规划和提示词管理相关界面，并预留清晰的后端 API 对接边界。

## 技术栈

- Next.js App Router
- React
- TypeScript
- Tailwind CSS
- 官方 shadcn CLI/registry 管理的本地 UI 组件

## 本地开发

```bash
npm install
npm run dev
```

访问 `http://localhost:3000`。

## 后端环境变量

复制 `.env.example` 为 `.env.local`，按后端实际地址配置：

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:3001
NEXT_PUBLIC_API_TIMEOUT_MS=15000
```

## 常用命令

```bash
npm run dev      # 启动开发服务
npm run build    # 生产构建
npm run start    # 启动生产服务
npm run lint     # 代码检查
```

## 项目结构

```text
app/                 Next.js App Router 页面、布局和全局样式
components/home/     首页组合组件
components/ui/       官方 shadcn CLI/registry 管理的本地 UI 组件
lib/api/             后端 API 请求封装
lib/config/          环境变量、端点和常量配置
lib/utils/           通用工具函数
lib/site-data.ts     首页展示数据
types/               页面数据和接口契约类型
public/              静态资源
docs/                开发规则、结构说明和项目文档
```

更多约定见 `docs/development-rules.md` 和 `docs/project-structure.md`。