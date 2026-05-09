// 工作流 API：根据环境变量 NEXT_PUBLIC_USE_MOCK 切换 mock / 真实 API
//
// 关键设计：
//   1. mock 数据直接内联在 USE_MOCK 条件分支中，不使用 import("@/lib/mock")
//      确保生产构建时 lib/mock/ 目录不被引用
//   2. 默认走 mock：只有显式设置 NEXT_PUBLIC_USE_MOCK=false 时才走真实 API
//   3. process.env.NEXT_PUBLIC_USE_MOCK 在构建时被内联为常量
//      当值为 "false" 时，所有 mock 数据赋值块为 dead code
//   4. 类型定义始终导出（运行时零开销），mock 数据仅在 USE_MOCK=true 时填充
//
// 本地开发：  不设置或 NEXT_PUBLIC_USE_MOCK=true  → 返回 mock 数据
// 生产构建：  NEXT_PUBLIC_USE_MOCK=false → 返回空数组，mock 数据被 tree-shaking 剔除

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

// -- 类型定义（始终导出，运行时零开销） ------------------------------------------------

export interface SharedWorkflow {
  id: number;
  name: string;
  desc: string;
  cat: string;
  rating: string;
  usage: number;
  author: string;
}

export interface MyWorkflow {
  id: number;
  name: string;
  desc: string;
  status: 0 | 1 | -1;
  statusText: string;
  updatedAt: string;
  reason?: string;
  isShared?: boolean;
  sharedId?: number;
  author?: string;
  rating?: string;
  usage?: number;
}

export interface FavoriteWorkflow {
  id: number;
  name: string;
  desc: string;
  cat: string;
  rating: string;
  usage: number;
  author: string;
  isShared: boolean;
  favoritedAt: string;
}

// -- mock 数据（生产构建时 tree-shaking 剔除） ------------------------------------------------

function createSharedWorkflows(): SharedWorkflow[] {
  if (!USE_MOCK) return [];
  return [
    { id: 1, name: "玄幻开篇生成", desc: "自动生成东方玄幻小说开篇设定与大纲，包含世界观、人物、前三章钩子。", cat: "创作", rating: "4.8", usage: 1234, author: "灵感写作" },
    { id: 2, name: "都市爽文大纲", desc: "生成都市逆袭网文大纲，包含爽点设计、节奏控制和反派出场时机。", cat: "大纲", rating: "4.6", usage: 987, author: "写作达人" },
    { id: 3, name: "悬疑主线设计", desc: "设计悬疑类网文主线谜团、阶段性反转与证人网络。", cat: "创作", rating: "4.7", usage: 756, author: "推理君" },
    { id: 4, name: "AI 润色优化", desc: "选段→自动优化文笔，支持多种风格切换和对比预览。", cat: "润色", rating: "4.9", usage: 2103, author: "灵感写作" },
    { id: 5, name: "言情人物塑造", desc: "自动生成言情小说人物关系网、性格弧光和情感冲突点。", cat: "创作", rating: "4.5", usage: 654, author: "甜文选手" },
    { id: 6, name: "批量导出 TXT", desc: "勾选章节→一键导出 TXT，支持自定义排版和章节编号。", cat: "工具", rating: "4.3", usage: 432, author: "工具控" },
    { id: 7, name: "科幻世界观构建", desc: "基于科学原理自动生成硬科幻世界设定，包含科技树和文明演化。", cat: "创作", rating: "4.4", usage: 321, author: "科幻迷" },
    { id: 8, name: "章节分析报告", desc: "自动分析章节节奏、爽点密度和读者情绪曲线。", cat: "工具", rating: "4.6", usage: 543, author: "数据分析师" },
  ];
}

function createMyWorkflows(): MyWorkflow[] {
  if (!USE_MOCK) return [];
  return [
    { id: 101, name: "我的玄幻生成器", desc: "基于玄幻开篇生成的自定义版本，增加了独特的阵法体系。", status: 0, statusText: "已过审", updatedAt: "2026-03-05" },
    { id: 102, name: "定制都市大纲", desc: "在都市爽文大纲基础上加入了自己的特色设定和人物关系。", status: 1, statusText: "审核中", updatedAt: "2026-03-07" },
    { id: 103, name: "实验性悬疑线", desc: "尝试设计多线并行的悬疑网文结构，融合科学元素。", status: -1, statusText: "已拒绝", updatedAt: "2026-03-01", reason: "内容包含违规提示词" },
    { id: 104, name: "仙侠世界生成器", desc: "创建完整的仙侠世界观，包含宗门体系、修炼境界和法宝系统。", status: 0, statusText: "已过审", updatedAt: "2026-03-10", isShared: true, sharedId: 201 },
  ];
}

function createFavoriteWorkflows(): FavoriteWorkflow[] {
  if (!USE_MOCK) return [];
  return [
    { id: 4, name: "AI 润色优化", desc: "选段→自动优化文笔，支持多种风格切换和对比预览。", cat: "润色", rating: "4.9", usage: 2103, author: "灵感写作", isShared: true, favoritedAt: "2026-03-08" },
    { id: 104, name: "仙侠世界生成器", desc: "创建完整的仙侠世界观，包含宗门体系、修炼境界和法宝系统。", cat: "创作", rating: "4.2", usage: 89, author: "我自己", isShared: false, favoritedAt: "2026-03-12" },
  ];
}

function createCategories() {
  if (!USE_MOCK) return [];
  return [
    { label: "全部分类", value: "all" },
    { label: "创作", value: "creation" },
    { label: "大纲", value: "outline" },
    { label: "润色", value: "polish" },
    { label: "工具", value: "tool" },
  ] as const;
}

// 导出为顶层常量（homePage 等组件依赖）
export const MOCK_SHARED = createSharedWorkflows();
export const MOCK_MY = createMyWorkflows();
export const MOCK_FAVORITES = createFavoriteWorkflows();
export const CATEGORIES = createCategories();