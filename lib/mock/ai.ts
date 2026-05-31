import type {
  AiModelSlotAdmin,
  AiPaginatedItems,
  BindAiModelSlotRequest,
  BindModelAccountRequest,
  FetchModelDefinitionsParams,
  FetchProviderAccountHealthParams,
  FetchProviderAccountsParams,
  ModelAccountBindingAdmin,
  ModelDefinitionAdmin,
  ProviderAccountAdmin,
  ProviderAccountHealthAdmin,
  UpsertAiModelSlotRequest,
  UpsertModelDefinitionRequest,
  UpsertProviderAccountRequest,
  UpdateModelAccountBindingRequest,
} from "@/types/ai";
import type { ApiEnvelope } from "@/types/api";

export const MOCK_MODEL_DEFINITIONS: ModelDefinitionAdmin[] = [
  {
    id: 1,
    identifier: "gpt-4o",
    displayName: "GPT-4o",
    contextWindow: 128000,
    maxOutputTokens: 16384,
    defaultTemperature: 0.7,
    reasoningEffort: "MEDIUM",
    extraParams: null,
    capabilities: ["TEXT_CHAT", "TOOL_CALLING", "STREAMING", "JSON_MODE"],
    enabled: true,
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 2,
    identifier: "claude-3.5-sonnet",
    displayName: "Claude 3.5 Sonnet",
    contextWindow: 200000,
    maxOutputTokens: 8192,
    defaultTemperature: 0.5,
    reasoningEffort: "HIGH",
    extraParams: null,
    capabilities: ["TEXT_CHAT", "TOOL_CALLING", "STREAMING", "MULTI_MODAL_INPUT"],
    enabled: true,
    createdAt: "2026-04-05T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 3,
    identifier: "deepseek-v3",
    displayName: "DeepSeek V3",
    contextWindow: 65536,
    maxOutputTokens: 8192,
    defaultTemperature: 0.6,
    reasoningEffort: "MEDIUM",
    extraParams: null,
    capabilities: ["TEXT_CHAT", "STREAMING"],
    enabled: false,
    createdAt: "2026-04-10T08:00:00.000Z",
    updatedAt: "2026-04-10T08:00:00.000Z",
  },
];

export const MOCK_MODEL_SLOTS: AiModelSlotAdmin[] = [
  {
    id: 1,
    displayName: "默认模型",
    description: "写作与对话通用默认槽位",
    tags: ["hot", "free"],
    sortOrder: 1,
    enabled: true,
    failoverStrategy: "SEQUENTIAL",
    defaultTemperature: 0.7,
    boundModelId: 1,
    boundModel: {
      id: 1,
      identifier: "gpt-4o",
      displayName: "GPT-4o",
      enabled: true,
    },
    status: "SMOOTH",
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 2,
    displayName: "长文写作",
    description: "大上下文窗口，适合长篇章节生成",
    tags: ["new"],
    sortOrder: 2,
    enabled: true,
    failoverStrategy: "ROUND_ROBIN",
    defaultTemperature: 0.5,
    boundModelId: 2,
    boundModel: {
      id: 2,
      identifier: "claude-3.5-sonnet",
      displayName: "Claude 3.5 Sonnet",
      enabled: true,
    },
    status: "CONGESTED",
    createdAt: "2026-04-05T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 3,
    displayName: "备用低开销",
    description: "轻量低成本备用通道",
    tags: ["beta"],
    sortOrder: 3,
    enabled: false,
    failoverStrategy: "SEQUENTIAL",
    defaultTemperature: 0.8,
    boundModelId: null,
    boundModel: null,
    status: "OUTAGE",
    createdAt: "2026-04-10T08:00:00.000Z",
    updatedAt: "2026-04-10T08:00:00.000Z",
  },
];

export const MOCK_PROVIDER_ACCOUNTS: ProviderAccountAdmin[] = [
  {
    id: 1,
    platform: "openai",
    label: "OpenAI 主账号",
    baseUrl: "https://api.openai.com/v1",
    apiKeyMasked: "sk-****-main",
    extraHeaders: null,
    extraParams: null,
    priority: 1,
    weight: 80,
    enabled: true,
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 2,
    platform: "anthropic",
    label: "Anthropic 长文账号",
    baseUrl: "https://api.anthropic.com/v1",
    apiKeyMasked: "sk-ant-****-long",
    extraHeaders: null,
    extraParams: null,
    priority: 1,
    weight: 60,
    enabled: true,
    createdAt: "2026-04-05T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    id: 3,
    platform: "deepseek",
    label: "DeepSeek 备用账号",
    baseUrl: "https://api.deepseek.com/v1",
    apiKeyMasked: "sk-ds-****-backup",
    extraHeaders: null,
    extraParams: null,
    priority: 2,
    weight: 40,
    enabled: false,
    createdAt: "2026-04-10T08:00:00.000Z",
    updatedAt: "2026-04-10T08:00:00.000Z",
  },
];

export const MOCK_PROVIDER_ACCOUNT_HEALTH: ProviderAccountHealthAdmin[] = [
  {
    modelId: 1,
    accountId: 1,
    successCount: 1268,
    failureCount: 12,
    p95LatencyMs: 1320,
    consecutiveFailures: 0,
    circuitOpenUntil: null,
    lastSuccessAt: "2026-05-10T10:00:00.000Z",
    lastFailureAt: "2026-05-08T12:20:00.000Z",
    lastErrorCode: null,
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    modelId: 2,
    accountId: 2,
    successCount: 856,
    failureCount: 28,
    p95LatencyMs: 2480,
    consecutiveFailures: 1,
    circuitOpenUntil: null,
    lastSuccessAt: "2026-05-10T09:30:00.000Z",
    lastFailureAt: "2026-05-10T09:40:00.000Z",
    lastErrorCode: "RATE_LIMITED",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
];

export const MOCK_MODEL_ACCOUNT_BINDINGS: ModelAccountBindingAdmin[] = [
  {
    modelId: 1,
    accountId: 1,
    priority: 1,
    enabled: true,
    account: MOCK_PROVIDER_ACCOUNTS[0],
    health: MOCK_PROVIDER_ACCOUNT_HEALTH[0],
    createdAt: "2026-04-01T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
  {
    modelId: 2,
    accountId: 2,
    priority: 1,
    enabled: true,
    account: MOCK_PROVIDER_ACCOUNTS[1],
    health: MOCK_PROVIDER_ACCOUNT_HEALTH[1],
    createdAt: "2026-04-05T08:00:00.000Z",
    updatedAt: "2026-05-10T10:00:00.000Z",
  },
];

function createEnvelope<T>(data: T): ApiEnvelope<T> {
  return { code: "OK", message: "ok", data };
}

function createPage<T>(items: T[], page = 1, pageSize = 50): AiPaginatedItems<T> {
  const start = (page - 1) * pageSize;
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    pageSize,
  };
}

function nowIso() {
  return new Date().toISOString();
}

function nextId<T extends { id: number }>(items: T[]) {
  return Math.max(0, ...items.map((item) => item.id)) + 1;
}

function toModelSummary(model: ModelDefinitionAdmin) {
  return {
    id: model.id,
    identifier: model.identifier,
    displayName: model.displayName,
    enabled: model.enabled,
  };
}

function applySlotBinding(slot: AiModelSlotAdmin, modelId: number | null) {
  const model = modelId ? MOCK_MODEL_DEFINITIONS.find((item) => item.id === modelId) ?? null : null;
  const timestamp = nowIso();
  slot.boundModelId = model?.id ?? null;
  slot.boundModel = model ? toModelSummary(model) : null;
  slot.updatedAt = timestamp;
  return slot;
}

function normalizeSlotPayload(payload: UpsertAiModelSlotRequest, fallback?: AiModelSlotAdmin) {
  const hasBoundModel = Object.prototype.hasOwnProperty.call(payload, "boundModelId");
  const hasDescription = Object.prototype.hasOwnProperty.call(payload, "description");
  const hasDefaultTemperature = Object.prototype.hasOwnProperty.call(payload, "defaultTemperature");
  const modelId = hasBoundModel ? payload.boundModelId ?? null : fallback?.boundModelId ?? null;
  const model = modelId ? MOCK_MODEL_DEFINITIONS.find((item) => item.id === modelId) ?? null : null;

  return {
    displayName: payload.displayName ?? fallback?.displayName ?? "自定义槽位",
    description: hasDescription ? payload.description ?? null : fallback?.description ?? null,
    tags: payload.tags ?? fallback?.tags ?? [],
    sortOrder: payload.sortOrder ?? fallback?.sortOrder ?? MOCK_MODEL_SLOTS.length + 1,
    enabled: payload.enabled ?? fallback?.enabled ?? true,
    failoverStrategy: payload.failoverStrategy ?? fallback?.failoverStrategy ?? "SEQUENTIAL",
    defaultTemperature: hasDefaultTemperature
      ? payload.defaultTemperature ?? null
      : fallback?.defaultTemperature ?? null,
    boundModelId: model?.id ?? null,
    boundModel: model ? toModelSummary(model) : null,
  } satisfies Pick<
    AiModelSlotAdmin,
    | "displayName"
    | "description"
    | "tags"
    | "sortOrder"
    | "enabled"
    | "failoverStrategy"
    | "defaultTemperature"
    | "boundModelId"
    | "boundModel"
  >;
}

function getAccountHealth(modelId: number, accountId: number) {
  return (
    MOCK_PROVIDER_ACCOUNT_HEALTH.find(
      (item) => item.modelId === modelId && item.accountId === accountId,
    ) ?? null
  );
}

function getModelBindings(modelId: number) {
  return MOCK_MODEL_ACCOUNT_BINDINGS.filter((item) => item.modelId === modelId)
    .map((item) => ({
      ...item,
      account: MOCK_PROVIDER_ACCOUNTS.find((account) => account.id === item.accountId) ?? item.account,
      health: getAccountHealth(modelId, item.accountId),
    }))
    .sort((a, b) => a.priority - b.priority);
}

export function mockFetchAdminAiModelSlots() {
  return Promise.resolve(createEnvelope(MOCK_MODEL_SLOTS));
}

export function mockCreateAdminAiModelSlot(payload: UpsertAiModelSlotRequest) {
  const timestamp = nowIso();
  const normalized = normalizeSlotPayload(payload);
  const slot: AiModelSlotAdmin = {
    id: payload.id ?? nextId(MOCK_MODEL_SLOTS),
    ...normalized,
    status: normalized.boundModel ? "SMOOTH" : "OUTAGE",
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  MOCK_MODEL_SLOTS.unshift(slot);
  return Promise.resolve(createEnvelope(slot));
}

export function mockUpdateAdminAiModelSlot(id: number, payload: UpsertAiModelSlotRequest) {
  const slot = MOCK_MODEL_SLOTS.find((item) => item.id === id);
  if (!slot) {
    return Promise.resolve(createEnvelope(MOCK_MODEL_SLOTS[0]));
  }

  const normalized = normalizeSlotPayload(payload, slot);
  Object.assign(slot, {
    ...normalized,
    status: normalized.boundModel ? slot.status : "OUTAGE",
    updatedAt: nowIso(),
  });

  return Promise.resolve(createEnvelope(slot));
}

export function mockDeleteAdminAiModelSlot(id: number) {
  const index = MOCK_MODEL_SLOTS.findIndex((item) => item.id === id);
  if (index >= 0) {
    MOCK_MODEL_SLOTS.splice(index, 1);
  }

  return Promise.resolve(createEnvelope(true));
}

export function mockBindAdminAiModelSlot(id: number, payload: BindAiModelSlotRequest) {
  const slot = MOCK_MODEL_SLOTS.find((item) => item.id === id);
  if (!slot) {
    return Promise.resolve(createEnvelope(MOCK_MODEL_SLOTS[0]));
  }

  return Promise.resolve(createEnvelope(applySlotBinding(slot, payload.modelId)));
}

export function mockFetchAdminModelDefinitions(params?: FetchModelDefinitionsParams) {
  const keyword = params?.keyword?.trim().toLowerCase();
  const filtered = MOCK_MODEL_DEFINITIONS.filter((item) =>
    keyword ? `${item.identifier} ${item.displayName}`.toLowerCase().includes(keyword) : true,
  );

  return Promise.resolve(createEnvelope(createPage(filtered, params?.page, params?.pageSize)));
}

export function mockCreateAdminModelDefinition(payload: UpsertModelDefinitionRequest) {
  const timestamp = nowIso();
  const model: ModelDefinitionAdmin = {
    id: nextId(MOCK_MODEL_DEFINITIONS),
    identifier: payload.identifier ?? "custom-model",
    displayName: payload.displayName ?? payload.identifier ?? "Custom Model",
    contextWindow: payload.contextWindow ?? 128000,
    maxOutputTokens: payload.maxOutputTokens ?? 8192,
    defaultTemperature: payload.defaultTemperature ?? 0.7,
    reasoningEffort: payload.reasoningEffort ?? "MEDIUM",
    extraParams: payload.extraParams ?? null,
    capabilities: payload.capabilities ?? ["TEXT_CHAT"],
    enabled: payload.enabled ?? true,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  MOCK_MODEL_DEFINITIONS.unshift(model);
  return Promise.resolve(createEnvelope(model));
}

export function mockUpdateAdminModelDefinition(id: number, payload: UpsertModelDefinitionRequest) {
  const model = MOCK_MODEL_DEFINITIONS.find((item) => item.id === id);
  if (!model) {
    return Promise.resolve(createEnvelope(MOCK_MODEL_DEFINITIONS[0]));
  }

  Object.assign(model, {
    identifier: payload.identifier ?? model.identifier,
    displayName: payload.displayName ?? model.displayName,
    contextWindow: payload.contextWindow ?? model.contextWindow,
    maxOutputTokens: payload.maxOutputTokens ?? model.maxOutputTokens,
    defaultTemperature: payload.defaultTemperature ?? model.defaultTemperature,
    reasoningEffort: payload.reasoningEffort ?? model.reasoningEffort,
    extraParams: Object.prototype.hasOwnProperty.call(payload, "extraParams")
      ? payload.extraParams ?? null
      : model.extraParams,
    capabilities: payload.capabilities ?? model.capabilities,
    enabled: payload.enabled ?? model.enabled,
    updatedAt: nowIso(),
  });

  const summary = toModelSummary(model);
  MOCK_MODEL_SLOTS.forEach((slot) => {
    if (slot.boundModelId === id) {
      slot.boundModel = summary;
    }
  });

  return Promise.resolve(createEnvelope(model));
}

export function mockDeleteAdminModelDefinition(id: number) {
  const index = MOCK_MODEL_DEFINITIONS.findIndex((item) => item.id === id);
  if (index >= 0) {
    MOCK_MODEL_DEFINITIONS.splice(index, 1);
  }

  MOCK_MODEL_SLOTS.forEach((slot) => {
    if (slot.boundModelId === id) {
      applySlotBinding(slot, null);
    }
  });

  for (let index = MOCK_MODEL_ACCOUNT_BINDINGS.length - 1; index >= 0; index -= 1) {
    if (MOCK_MODEL_ACCOUNT_BINDINGS[index].modelId === id) {
      MOCK_MODEL_ACCOUNT_BINDINGS.splice(index, 1);
    }
  }

  return Promise.resolve(createEnvelope(true));
}

export function mockFetchAdminProviderAccounts(params?: FetchProviderAccountsParams) {
  const platform = params?.platform?.trim().toLowerCase();
  const filtered = MOCK_PROVIDER_ACCOUNTS.filter((item) => {
    const platformMatched = platform ? item.platform.toLowerCase() === platform : true;
    const enabledMatched = params?.enabled === undefined ? true : item.enabled === params.enabled;
    return platformMatched && enabledMatched;
  });

  return Promise.resolve(createEnvelope(createPage(filtered, params?.page, params?.pageSize)));
}

export function mockCreateAdminProviderAccount(payload: UpsertProviderAccountRequest) {
  const timestamp = nowIso();
  const account: ProviderAccountAdmin = {
    id: nextId(MOCK_PROVIDER_ACCOUNTS),
    platform: payload.platform ?? "custom",
    label: payload.label ?? "Custom Provider",
    baseUrl: payload.baseUrl ?? "https://example.com/v1",
    apiKeyMasked: payload.apiKey ? `${payload.apiKey.slice(0, 4)}****${payload.apiKey.slice(-4)}` : "****",
    extraHeaders: payload.extraHeaders ?? null,
    extraParams: payload.extraParams ?? null,
    priority: payload.priority ?? 1,
    weight: payload.weight ?? 1,
    enabled: payload.enabled ?? true,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  MOCK_PROVIDER_ACCOUNTS.unshift(account);
  return Promise.resolve(createEnvelope(account));
}

export function mockUpdateAdminProviderAccount(id: number, payload: UpsertProviderAccountRequest) {
  const account = MOCK_PROVIDER_ACCOUNTS.find((item) => item.id === id);
  if (!account) {
    return Promise.resolve(createEnvelope(MOCK_PROVIDER_ACCOUNTS[0]));
  }

  Object.assign(account, {
    platform: payload.platform ?? account.platform,
    label: payload.label ?? account.label,
    baseUrl: payload.baseUrl ?? account.baseUrl,
    apiKeyMasked: payload.apiKey
      ? `${payload.apiKey.slice(0, 4)}****${payload.apiKey.slice(-4)}`
      : account.apiKeyMasked,
    extraHeaders: Object.prototype.hasOwnProperty.call(payload, "extraHeaders")
      ? payload.extraHeaders ?? null
      : account.extraHeaders,
    extraParams: Object.prototype.hasOwnProperty.call(payload, "extraParams")
      ? payload.extraParams ?? null
      : account.extraParams,
    priority: payload.priority ?? account.priority,
    weight: payload.weight ?? account.weight,
    enabled: payload.enabled ?? account.enabled,
    updatedAt: nowIso(),
  });

  MOCK_MODEL_ACCOUNT_BINDINGS.forEach((binding) => {
    if (binding.accountId === id) {
      binding.account = account;
    }
  });

  return Promise.resolve(createEnvelope(account));
}

export function mockDeleteAdminProviderAccount(id: number) {
  const index = MOCK_PROVIDER_ACCOUNTS.findIndex((item) => item.id === id);
  if (index >= 0) {
    MOCK_PROVIDER_ACCOUNTS.splice(index, 1);
  }

  for (let index = MOCK_MODEL_ACCOUNT_BINDINGS.length - 1; index >= 0; index -= 1) {
    if (MOCK_MODEL_ACCOUNT_BINDINGS[index].accountId === id) {
      MOCK_MODEL_ACCOUNT_BINDINGS.splice(index, 1);
    }
  }

  return Promise.resolve(createEnvelope(true));
}

export function mockFetchAdminModelAccountBindings(modelId: number) {
  return Promise.resolve(createEnvelope(getModelBindings(modelId)));
}

export function mockBindAdminModelAccount(modelId: number, payload: BindModelAccountRequest) {
  const account = MOCK_PROVIDER_ACCOUNTS.find((item) => item.id === payload.accountId);
  const timestamp = nowIso();
  if (!account) {
    return Promise.resolve(createEnvelope(getModelBindings(modelId)));
  }

  const current = MOCK_MODEL_ACCOUNT_BINDINGS.find(
    (item) => item.modelId === modelId && item.accountId === payload.accountId,
  );

  if (current) {
    current.priority = payload.priority ?? current.priority;
    current.enabled = payload.enabled ?? current.enabled;
    current.updatedAt = timestamp;
  } else {
    MOCK_MODEL_ACCOUNT_BINDINGS.push({
      modelId,
      accountId: account.id,
      priority: payload.priority ?? 1,
      enabled: payload.enabled ?? true,
      account,
      health: getAccountHealth(modelId, account.id),
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  return Promise.resolve(createEnvelope(getModelBindings(modelId)));
}

export function mockUpdateAdminModelAccountBinding(
  modelId: number,
  accountId: number,
  payload: UpdateModelAccountBindingRequest,
) {
  const binding = MOCK_MODEL_ACCOUNT_BINDINGS.find(
    (item) => item.modelId === modelId && item.accountId === accountId,
  );

  if (!binding) {
    return Promise.resolve(createEnvelope(getModelBindings(modelId)));
  }

  binding.priority = payload.priority ?? binding.priority;
  binding.enabled = payload.enabled ?? binding.enabled;
  binding.updatedAt = nowIso();
  return Promise.resolve(createEnvelope(getModelBindings(modelId)));
}

export function mockDeleteAdminModelAccountBinding(modelId: number, accountId: number) {
  const index = MOCK_MODEL_ACCOUNT_BINDINGS.findIndex(
    (item) => item.modelId === modelId && item.accountId === accountId,
  );

  if (index >= 0) {
    MOCK_MODEL_ACCOUNT_BINDINGS.splice(index, 1);
  }

  return Promise.resolve(createEnvelope(getModelBindings(modelId)));
}

export function mockFetchAdminProviderAccountHealth(params?: FetchProviderAccountHealthParams) {
  const filtered = MOCK_PROVIDER_ACCOUNT_HEALTH.filter((item) => {
    const modelMatched = params?.modelId === undefined ? true : item.modelId === params.modelId;
    const accountMatched = params?.accountId === undefined ? true : item.accountId === params.accountId;
    const account = MOCK_PROVIDER_ACCOUNTS.find((accountItem) => accountItem.id === item.accountId);
    const platformMatched = params?.platform ? account?.platform === params.platform : true;
    return modelMatched && accountMatched && platformMatched;
  });

  return Promise.resolve(createEnvelope(filtered));
}
