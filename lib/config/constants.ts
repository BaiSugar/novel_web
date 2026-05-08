export const DEFAULT_API_TIMEOUT_MS = 15_000;

export const ENV_KEYS = {
  apiBaseUrl: "NEXT_PUBLIC_API_BASE_URL",
  apiTimeoutMs: "NEXT_PUBLIC_API_TIMEOUT_MS",
} as const;

export const API_CONTENT_TYPE = "application/json";

export const API_ERROR_MESSAGES = {
  missingBaseUrl: `缺少 ${ENV_KEYS.apiBaseUrl}，无法请求后端服务。`,
  invalidJson: "后端返回了无法解析的 JSON。",
} as const;

export const API_ENDPOINTS = {
  health: "/health",
  generateNovel: "/novels/generate",
  // 工作流
  sharedWorkflows: "/workflows/shared",
  workflowDetail: (id: number) => `/workflows/shared/${id}`,
  workflowRate: (id: number) => `/workflows/shared/${id}/rate`,
  myWorkflows: "/workflows/my",
  myWorkflowDetail: (id: number) => `/workflows/my/${id}`,
  toggleFavorite: (id: number) => `/workflows/${id}/favorite`,
  deleteWorkflow: (id: number) => `/workflows/my/${id}`,
  submitWorkflow: (id: number) => `/workflows/my/${id}/submit`,
  togglePreset: (id: number) => `/workflows/shared/${id}/preset`,
  favoriteWorkflows: "/workflows/favorites",
  workflowRunHistory: "/workflows/runs",
  // 案例
  casesList: "/cases",
  caseDetail: (id: number) => `/cases/${id}`,
  caseLike: (id: number) => `/cases/${id}/like`,
  workflowCategories: "/workflows/categories",
} as const;

export const EDITOR_UI_TEXT = {
  emptyEditorTitle: "这里空空如也",
  emptyEditorDescription: "当前作品还没有章节，先从左侧新建章节开始。",
  emptyEditorAction: "新建章节",
  workNotFoundTitle: "没有找到对应作品",
  workNotFoundDescription: "请返回作品区重新选择要进入的作品。",
} as const;