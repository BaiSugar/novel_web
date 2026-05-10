import type { HomePageContent } from "@/types/site";

export const WORKBENCH_NAV_ITEMS = [
  { label: "作品", icon: "file-text", href: "#works" },
  { label: "创意", icon: "lightbulb", href: "#idea" },
  { label: "工作流", icon: "workflow", href: "/workflows" },
  { label: "剧本", icon: "clapperboard", href: "#script" },
  { label: "扫榜", icon: "trending-up", href: "#rank" },
  { label: "提示词", icon: "message-square", href: "#prompts" },
  { label: "课程", icon: "graduation-cap", href: "#courses" },
  { label: "创作中心", icon: "pen-tool", href: "#creator" },
  { label: "收获墙", icon: "trophy", href: "#rewards" },
] as const;

export const WORKBENCH_WORKS = [
  { title: "阵纹纪元", author: "你", status: "连载中", chapters: 42, words: "12.8万" },
  { title: "都市推演手", author: "你", status: "已完结", chapters: 88, words: "28.4万" },
  { title: "旧火重燃", author: "你", status: "大纲中", chapters: 0, words: "1.2万" },
  { title: "星海遗民", author: "你", status: "连载中", chapters: 25, words: "7.6万" },
] as const;

export const WORKBENCH_WORKFLOWS = [
  { title: "生成章节方案", desc: "输入题材→输出大纲", stepCount: 4 },
  { title: "AI 润色优化", desc: "选段→自动优化文笔", stepCount: 3 },
  { title: "批量导出 TXT", desc: "勾选章节→一次导出", stepCount: 2 },
  { title: "封面生图", desc: "输入描述→AI 出图", stepCount: 3 },
] as const;

export const homePageContent: HomePageContent = {
  hero: {
    eyebrow: "AI Novel Studio · 网文生成工作台",
    title: "从一个脑洞生成可连载的网文方案",
    description: "当前演示页已切换为 shadcn 组件搭建的生成器工作台，展示题材选择、主角设定、提示词输入、后端状态和模拟生成结果。",
    ctas: [
      {
        label: "查看生成器演示",
        href: "#generator-demo",
        variant: "default",
      },
      {
        label: "查看后端对接",
        href: "#backend-contract",
        variant: "outline",
      },
    ],
  },
  creativeToolbox: {
    title: "创作工具箱",
    modeLabel: "小说",
    smartLabel: "剧本",
    description: "突破基础边界，发挥你的想象力开启之旅",
    tools: [],
  },
  promptLibrary: {
    title: "提示词广场",
    eyebrow: "Prompt Library",
    description: "",
    searchPlaceholder: "搜索题材、用途或作者",
    primaryActionLabel: "创建提示词",
    secondaryActionLabel: "我的收藏",
    categoryTitle: "分类筛选",
    categories: [],
    activeCategory: "all",
    sortTitle: "排序",
    sortOptions: ["热门", "最新", "收藏", "已购买"],
    activeSort: "热门",
    metrics: [],
    guideTitle: "使用建议",
    guideItems: [
      "先选创作阶段，再按题材微调参数。",
      "复杂模板应拆成设定、人物、章节和风格四类输入。",
      "收藏高频模板，避免在章节编辑时反复搜索。",
    ],
    featuredLabel: "推荐",
    templateActionLabel: "查看模板",
    templates: [],
  },
  generatorDemo: {
    badge: "Live Demo · shadcn UI",
    title: "AI 网文生成器演示",
    description: "这是前端对接后端前的可视化演示态：字段、提示词、输出结构和接口状态都按真实业务边界组织。",
    formTitle: "生成参数",
    formDescription: "表单组件由官方 shadcn registry 生成，用于后续接入真实 API 请求。",
    submitLabel: "生成章节方案",
    textFields: [
      {
        id: "premise",
        label: "故事一句话梗概",
        value: "被宗门除名的阵法天才，在边境废城发现失落古阵。",
        placeholder: "输入故事核心梗概",
      },
      {
        id: "protagonist",
        label: "主角设定",
        value: "谨慎、擅长推演阵纹、目标是重建师门名誉。",
        placeholder: "输入主角身份、能力与目标",
      },
    ],
    selectFields: [
      {
        id: "genre",
        label: "题材类型",
        value: "fantasy",
        placeholder: "选择题材",
        options: [
          { label: "东方玄幻", value: "fantasy" },
          { label: "都市逆袭", value: "urban" },
          { label: "悬疑长线", value: "suspense" },
          { label: "科幻废土", value: "sci-fi" },
          { label: "言情成长", value: "romance" },
        ],
      },
      {
        id: "tone",
        label: "叙事风格",
        value: "fast-paced",
        placeholder: "选择文风",
        options: [
          { label: "快节奏爽文", value: "fast-paced" },
          { label: "悬念递进", value: "suspenseful" },
          { label: "群像史诗", value: "ensemble" },
        ],
      },
      {
        id: "targetLength",
        label: "规划篇幅",
        value: "first-volume",
        placeholder: "选择篇幅",
        options: [
          { label: "前三章", value: "first-three" },
          { label: "第一卷", value: "first-volume" },
          { label: "完整长线", value: "long-series" },
        ],
      },
    ],
    promptField: {
      id: "prompt",
      label: "提示词模板",
      value: "请基于题材、主角设定和核心冲突，输出世界观、主要人物、第一卷大纲、前三章钩子，并标注每章爽点。",
      placeholder: "输入希望模型遵循的生成要求",
    },
    outputTitle: "模拟生成结果",
    outputDescription: "后续接入 `lib/api/novel.ts` 后，这里将展示真实后端返回的 `NovelGenerationResult`。",
    outputSections: [
      {
        title: "世界观",
        items: ["边境废城由上古护城阵残骸构成。", "阵纹可记录修士执念，成为主角破局线索。"],
      },
      {
        title: "人物关系",
        items: ["主角与旧宗门大师姐存在信任裂痕。", "反派长老暗中寻找完整古阵图。"],
      },
      {
        title: "前三章钩子",
        items: ["第一章：主角被逐，废城阵纹突然响应。", "第二章：小队遇袭，主角用残阵反制。", "第三章：古阵投影揭露师门旧案。"],
      },
    ],
    statusItems: [
      {
        label: "API",
        title: "待接入后端",
        description: "生成按钮后续会调用 `generateNovel`，当前展示静态演示数据。",
      },
      {
        label: "Schema",
        title: "类型已预留",
        description: "请求和响应结构已放入 `types/api.ts`，页面不直接猜字段。",
      },
      {
        label: "Config",
        title: "环境变量驱动",
        description: "后端地址和超时配置通过 `lib/config` 统一读取。",
      },
    ],
  },
  sections: {
    workflowEyebrow: "Workflow",
    workflowTitle: "从输入参数到章节方案",
    promptsTitle: "提示词模板示例",
  },
  backend: {
    title: "为后端 API 对接预留清晰边界",
    description: "前端只负责界面、输入校验、请求封装和状态展示；模型调用、鉴权、额度、内容审核与持久化由后端承接。",
    items: [
      {
        label: "API Client",
        title: "统一请求出口",
        description: "所有后端请求集中经过 `lib/api`，统一处理基础地址、超时、错误结构和响应 envelope。",
      },
      {
        label: "Typed Contract",
        title: "接口类型先行",
        description: "生成请求、生成结果和错误响应放在 `types/api.ts`，避免页面层猜测后端字段。",
      },
      {
        label: "Runtime Config",
        title: "环境变量配置",
        description: "后端地址和请求超时通过 `.env` 注入，禁止在组件里硬编码接口地址。",
      },
    ],
  },
  features: [
    {
      label: "01 · 参数采集",
      title: "题材、人设、风格分离",
      description: "把生成输入拆成可维护字段，便于后续对接后端校验和提示词拼装。",
    },
    {
      label: "02 · 结果预览",
      title: "输出结构可视化",
      description: "将世界观、人物关系和章节钩子拆分展示，避免模型返回内容难以消费。",
    },
    {
      label: "03 · 接口边界",
      title: "前后端职责清晰",
      description: "前端演示真实交互形态，模型调用、鉴权和持久化由后端实现。",
    },
  ],
  workflowSteps: [
    {
      title: "填写参数",
      description: "输入题材、主角、篇幅、文风和提示词模板。",
    },
    {
      title: "提交请求",
      description: "后续通过统一 API 客户端调用后端生成接口。",
    },
    {
      title: "结构化返回",
      description: "按世界观、角色、章节大纲和钩子拆分响应。",
    },
    {
      title: "迭代成稿",
      description: "根据读者反馈继续调整节奏、爽点密度和角色弧光。",
    },
  ],
  samplePrompts: [
    {
      title: "玄幻开篇",
      content: "请生成一个东方玄幻网文开篇设定：主角被宗门误判废体，拥有可修复古阵的能力。输出世界观、主角动机、前三章剧情钩子。",
    },
    {
      title: "都市爽文",
      content: "请设计一部都市逆袭网文：主角从外卖员起步，意外获得商业推演系统。输出核心爽点、主要反派、前十章节奏。",
    },
    {
      title: "悬疑长线",
      content: "请构思一部悬疑网文：每个案件都指向二十年前的同一场火灾。输出主线谜团、关键证人、阶段性反转。",
    },
  ],
};