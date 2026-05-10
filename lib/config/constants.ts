export const DEFAULT_API_TIMEOUT_MS = 15_000;

export const ENV_KEYS = {
  apiBaseUrl: "NEXT_PUBLIC_API_BASE_URL",
  apiTimeoutMs: "NEXT_PUBLIC_API_TIMEOUT_MS",
  useMock: "NEXT_PUBLIC_USE_MOCK",
} as const;

export const API_CONTENT_TYPE = "application/json";

export const API_ERROR_MESSAGES = {
  missingBaseUrl: `缺少 ${ENV_KEYS.apiBaseUrl}，无法请求后端服务。`,
  invalidJson: "后端返回了无法解析的 JSON。",
} as const;

export const API_ENDPOINTS = {
  health: "/health",
  generateNovel: "/novels/generate",
  auth: {
    register: "/v1/auth/register",
    login: "/v1/auth/login",
    refresh: "/v1/auth/refresh",
    logout: "/v1/auth/logout",
    me: "/v1/auth/me",
  },
  // 小说业务接口（RESTful 路径前缀 /v1/novel）
  novel: {
    userInfo: "/v1/user/info",
    productList: "/v1/product/list",
    init: "/v1/init",
    modelStateLatest: "/v1/model-state/latest",
    config: "/v1/config",
    // 作品管理（RESTful /v1/novel/books）
    books: "/v1/novel/books",
    bookDetail: (id: number) => `/v1/novel/books/${id}`,
    createBook: "/v1/novel/books",
    updateBook: (id: number) => `/v1/novel/books/${id}`,
    archiveBook: (id: number) => `/v1/novel/books/${id}/archive`,
    deleteBook: (id: number) => `/v1/novel/books/${id}`,
    restoreBook: (id: number) => `/v1/novel/books/${id}/restore`,
    permanentDeleteBook: (id: number) => `/v1/novel/books/${id}/permanent`,
    // 章节管理（RESTful /v1/novel/chapters）
    chapters: (bookId: number) => `/v1/novel/books/${bookId}/chapters`,
    chapterDetail: (id: number) => `/v1/novel/chapters/${id}`,
    chapterOutline: (id: number) => `/v1/novel/chapters/${id}/outline`,
    createChapter: (bookId: number) => `/v1/novel/books/${bookId}/chapters`,
    updateChapter: (id: number) => `/v1/novel/chapters/${id}`,
    deleteChapter: (id: number) => `/v1/novel/chapters/${id}`,
    reorderChapters: (bookId: number) => `/v1/novel/books/${bookId}/chapters/reorder`,
    glossary: "/v1/glossary",
    glossaryDirs: "/v1/glossary/dirs",
    createGlossary: "/v1/create/glossary",
    updateGlossary: "/v1/update/glossary",
    toggleGlossary: "/v1/toggle/glossary",
    moveGlossaryBatch: "/v1/glossary/move/batch",
    characters: "/v1/characters",
    characterDirs: "/v1/character/dirs",
    createCharacter: "/v1/create/character",
    updateCharacter: "/v1/update/character",
    toggleCharacter: "/v1/toggle/character",
    moveCharacterBatch: "/v1/character/move/batch",
    batchChapterSummary: "/v1/batch/chapter/summary",
    batchChapterSummaryRun: (id: string | number) => `/v1/batch-chapter-summary/run/${id}`,
    stopBatchChapterSummary: (id: string | number) => `/v1/batch-chapter-summary/stop/${id}`,
    batchChapterTitle: "/v1/batch/chapter/title",
    batchChapterTitleRun: (id: string | number) => `/v1/batch-chapter-title/run/${id}`,
    stopBatchChapterTitle: (id: string | number) => `/v1/batch-chapter-title/stop/${id}`,
    continueChapter: "/v1/continue/chapter",
    createPoster: "/v2/create/poster",
    createPosterStatus: "/v1/create/poster/status",
    initAsk: "/v1/init/ask",
    askMessages: "/v1/ask/messages",
    editAskMessage: "/v1/ask/edit-msg",
    deleteAskMessage: "/v1/ask/del-msg",
    shortcuts: "/v1/shortcuts",
    shortcut: "/v1/shortcut",
    myShortcut: "/v1/my/shortcut",
    myShortcuts: "/v1/my/shortcuts",
    shortcutApplicationReceived: "/v1/shortcut-application/received",
    shortcutApplicationProcess: "/v1/shortcut-application/process",
    shortcutCollectedUsers: "/v1/shortcut-collected-users",
    shortcutCollectedUsersSearch: "/v1/shortcut-collected-users/search",
    shortcutCollectedByUsers: "/v1/shortcut-collected-by-users",
    myLockedShortcuts: "/v1/my-locked-shortcuts",
    workflow: (id: string | number) => `/v1/workflow/${id}`,
    workflowList: "/v1/workflow/list",
    sharedWorkflowsV1: "/v1/shared-workflows",
    sharedWorkflowDetail: (id: string | number) => `/v1/shared-workflows/${id}`,
    myWorkflowsV1: "/v1/my-workflows",
    workflowRun: "/v1/workflow/run",
    workflowRunDetail: (id: string | number) => `/v1/workflow/run/${id}`,
    stopWorkflowRun: (id: string | number) => `/v1/workflow/run/${id}/stop`,
    continueWorkflowRun: (id: string | number) => `/v1/workflow/run/${id}/continue`,
    restartWorkflowRun: (id: string | number, step: string | number) => `/v1/workflow/run/${id}/restart/${step}`,
    workflowRuns: "/v1/workflow/runs",
    workflowRunGroups: "/v1/workflow/run/groups",
    workflowRunGroup: (id: string | number) => `/v1/workflow/run/group/${id}`,
    workflowFavorites: "/v1/workflow/favorites",
    workflowApplicationReceived: "/v1/workflow-application/received",
    workflowApplicationProcess: "/v1/workflow-application/process",
    workflowCollectedUsers: "/v1/workflow-collected-users",
    workflowCollectedByUsers: "/v1/workflow-collected-by-users",
    caseDetailV1: "/v1/case-detail",
    likeCaseV1: "/v1/like/case",
    aiRankings: "/v1/ai-rankings",
    aiWordsConfig: "/v1/ai-words/config",
    aiInspectRules: "/v1/ai/inspect/rules",
  },
  // 提示词模板
  prompt: {
    list: "/v1/prompts",
    detail: (id: number) => `/v1/prompts/${id}`,
    create: "/v1/prompts",
    update: (id: number) => `/v1/prompts/${id}`,
    delete: (id: number) => `/v1/prompts/${id}`,
    approve: (id: number) => `/v1/prompts/${id}/approve`,
    versions: (id: number) => `/v1/prompts/${id}/versions`,
    versionDetail: (id: number, versionId: number) => `/v1/prompts/${id}/versions/${versionId}`,
    restoreVersion: (id: number, versionId: number) => `/v1/prompts/${id}/versions/${versionId}/restore`,
    categories: "/v1/prompts/categories",
  },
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
  // 创意工具
  creativeTools: {
    list: "/v1/creativetools",
  },
} as const;

export const AUTH_UI_TEXT = {
  mockInvalidCredentials: "账号或密码错误",
  loginRequiredAccount: "请输入邮箱或用户名。",
  loginRequiredPassword: "请输入密码。",
  loginRequiredAccountAndPassword: "请输入邮箱/用户名和密码。",
  loginPasswordTooShort: "密码至少需要 8 位。",
  loginFailed: "登录失败，请稍后重试。",
  logoutSuccess: "已退出登录",
  logoutFailed: "退出登录失败，请稍后重试。",
} as const;

export const MOCK_AUTH_ACCOUNT = {
  username: "本地Mock",
  email: "test@test.com",
  password: "12345678",
} as const;

export const AUTH_STORAGE_KEYS = {
  accessToken: "kose_access_token",
  refreshToken: "kose_refresh_token",
  expiresAt: "kose_token_expires_at",
  rememberedCredentials: "kose_remembered_credentials",
} as const;

export const UI_MESSAGE_TEXT = {
  loading: "处理中，请稍后",
  success: "操作成功",
  error: "操作失败，请稍后重试",
  info: "请稍后",
} as const;

export const WORKS_UI_TEXT = {
  createSuccess: "作品创建成功",
  createFailed: "创建作品失败，请稍后重试",
} as const;

export const WORK_FORM_LIMITS = {
  nameMaxLength: 30,
  descriptionMaxLength: 500,
} as const;

export const WORK_TYPE_OPTIONS = [
  {
    value: "NOVEL",
    label: "小说",
    description: "章纲·正文·续写",
  },
  {
    value: "SCRIPT",
    label: "剧本",
    description: "集纲·场景·对白",
  },
] as const;

export const UI_MESSAGE_DEFAULTS = {
  durationMs: 2400,
  dismissAnimationMs: 180,
  maxToastCount: 6,
} as const;

export const EDITOR_UI_TEXT = {
  emptyEditorTitle: "这里空空如也",
  emptyEditorDescription: "当前作品还没有章节，先从新建章节开始。",
  emptyEditorAction: "新建章节",
  workNotFoundTitle: "没有找到对应作品",
  workNotFoundDescription: "请返回作品区重新选择要进入的作品。",
} as const;

export const EDITOR_AUTOSAVE = {
  delayMs: 100,
} as const;

export const EDITOR_SAVE_STATUS_TEXT = {
  idle: "",
  saving: "保存中",
  saved: "已保存",
  failed: "保存失败，继续编辑后重试",
} as const;

export const EDITOR_LAYOUT = {
  titleFontSizePx: 26,
  titleLineHeightPx: 28,
  contentFontSizePx: 20,
  contentLineHeight: 1.45,
  paragraphSpacingPx: 0,
} as const;

export type EditorLayoutSettings = typeof EDITOR_LAYOUT;