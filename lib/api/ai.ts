import { API_ERROR_MESSAGES, API_ENDPOINTS } from "@/lib/config/constants";
import { appConfig } from "@/lib/config/env";
import {
  mockBindAdminAiModelSlot,
  mockBindAdminModelAccount,
  mockCreateAdminAiModelSlot,
  mockCreateAdminModelDefinition,
  mockCreateAdminProviderAccount,
  mockDeleteAdminAiModelSlot,
  mockDeleteAdminModelAccountBinding,
  mockDeleteAdminModelDefinition,
  mockDeleteAdminProviderAccount,
  mockFetchAdminAiModelSlots,
  mockFetchAdminModelAccountBindings,
  mockFetchAdminModelDefinitions,
  mockFetchAdminProviderAccountHealth,
  mockFetchAdminProviderAccounts,
  mockUpdateAdminAiModelSlot,
  mockUpdateAdminModelAccountBinding,
  mockUpdateAdminModelDefinition,
  mockUpdateAdminProviderAccount,
} from "@/lib/mock/ai";
import type { PaginatedItemsResponse } from "@/types/api";
import type {
  AiContextItem,
  AiContextItemSelectionState,
  AiConversationItem,
  AiGenerationJobItem,
  AiGenerationStreamEvent,
  AiImageGenerationJobItem,
  AiMessageCursorPage,
  AiModelPublicItem,
  AiModelsResponse,
  AiModelSlotAdmin,
  AiModelStateLatest,
  AiPaginatedItems,
  AiPromptStateLatest,
  AiPromptStateLatestItem,
  ArchiveAiConversationRequest,
  BindAiModelSlotRequest,
  BindModelAccountRequest,
  CreateAiConversationRequest,
  CreateAiImageGenerationRequest,
  FetchAiContextItemSelectionStateParams,
  FetchAiContextItemsParams,
  FetchAiConversationsParams,
  FetchAiMessagesParams,
  FetchModelDefinitionsParams,
  FetchProviderAccountHealthParams,
  FetchProviderAccountsParams,
  ModelAccountBindingAdmin,
  ModelDefinitionAdmin,
  ProviderAccountAdmin,
  ProviderAccountHealthAdmin,
  ReorderModelAccountBindingsRequest,
  RetryAiGenerationStreamRequest,
  StartAiGenerationStreamRequest,
  UpdateAiConversationRequest,
  UpdateAiContextItemSelectionStateRequest,
  UpdateAiModelStateRequest,
  UpdateAiPromptStateRequest,
  UpdateModelAccountBindingRequest,
  UpsertAiModelSlotRequest,
  UpsertModelDefinitionRequest,
  UpsertProviderAccountRequest,
} from "@/types/ai";

import { ApiClientError, requestApi, requestApiStream } from "./client";

const { ai, adminAi } = API_ENDPOINTS;

type QueryValue = string | number | boolean | null | undefined;
type QueryParams = Record<string, QueryValue | QueryValue[]>;
type AiModelsResponseData = AiModelsResponse | AiModelPublicItem[];
type AiContextItemsResponseData = PaginatedItemsResponse<AiContextItem> | AiContextItem[];

function normalizeAiModelsResponse(data: AiModelsResponseData): AiModelsResponse {
  if (Array.isArray(data)) {
    return {
      items: data,
      lastSelected: null,
    };
  }

  return {
    items: data.items ?? [],
    lastSelected: data.lastSelected ?? null,
  };
}

function normalizeAiContextItemsResponse(data: AiContextItemsResponseData): PaginatedItemsResponse<AiContextItem> {
  if (Array.isArray(data)) {
    return {
      items: data,
      total: data.length,
      page: 1,
      pageSize: data.length,
    };
  }

  return {
    items: data.items ?? [],
    total: data.total ?? data.items?.length ?? 0,
    page: data.page ?? 1,
    pageSize: data.pageSize ?? data.items?.length ?? 0,
  };
}

function toQueryString(params?: QueryParams) {
  if (!params) return "";

  const searchParams = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) continue;

    if (Array.isArray(value)) {
      const values = value.filter((item) => item !== undefined && item !== null);
      if (values.length > 0) {
        searchParams.set(key, values.map(String).join(","));
      }
      continue;
    }

    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query ? `?${query}` : "";
}

function withQuery(path: string, params?: QueryParams) {
  return `${path}${toQueryString(params)}`;
}

function parseStreamEvent(rawEvent: string): AiGenerationStreamEvent | null {
  const lines = rawEvent.split("\n");
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;

    const separatorIndex = line.indexOf(":");
    const field = separatorIndex >= 0 ? line.slice(0, separatorIndex) : line;
    const rawValue = separatorIndex >= 0 ? line.slice(separatorIndex + 1) : "";
    const value = rawValue.startsWith(" ") ? rawValue.slice(1) : rawValue;

    if (field === "event") {
      eventName = value;
    }

    if (field === "data") {
      dataLines.push(value);
    }
  }

  if (!dataLines.length) {
    return null;
  }

  try {
    return {
      event: eventName,
      data: JSON.parse(dataLines.join("\n")) as unknown,
    } as AiGenerationStreamEvent;
  } catch {
    throw new ApiClientError(API_ERROR_MESSAGES.invalidStreamEvent, 0);
  }
}

export async function consumeAiGenerationStream(
  stream: ReadableStream<Uint8Array>,
  onEvent: (event: AiGenerationStreamEvent) => void,
) {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const rawEvents = buffer.split(/\r?\n\r?\n/);
    buffer = rawEvents.pop() ?? "";

    for (const rawEvent of rawEvents) {
      const parsed = parseStreamEvent(rawEvent);
      if (parsed) {
        onEvent(parsed);
      }
    }

    if (done) {
      const parsed = parseStreamEvent(buffer);
      if (parsed) {
        onEvent(parsed);
      }
      return;
    }
  }
}

export async function fetchAiModels() {
  const response = await requestApi<AiModelsResponseData>(ai.models.list);
  return {
    ...response,
    data: normalizeAiModelsResponse(response.data),
  };
}

export function fetchAiModelDetail(id: number) {
  return requestApi<AiModelPublicItem>(ai.models.detail(id));
}

export function fetchModelStateLatest() {
  return requestApi<AiModelStateLatest | null>(ai.modelState.latest);
}

export function updateModelState(payload: UpdateAiModelStateRequest) {
  return requestApi<AiModelStateLatest>(ai.modelState.current, {
    method: "PUT",
    body: payload,
  });
}

export function fetchPromptStateLatest() {
  return requestApi<AiPromptStateLatest>(ai.promptState.latest);
}

export function updatePromptState(payload: UpdateAiPromptStateRequest) {
  return requestApi<AiPromptStateLatestItem>(ai.promptState.current, {
    method: "PUT",
    body: payload,
  });
}

export function createAiConversation(payload: CreateAiConversationRequest) {
  return requestApi<AiConversationItem>(ai.conversations.list, {
    method: "POST",
    body: payload,
  });
}

export function fetchAiConversations(params?: FetchAiConversationsParams) {
  return requestApi<AiPaginatedItems<AiConversationItem>>(
    withQuery(ai.conversations.list, params as QueryParams),
  );
}

export function fetchAiConversationDetail(id: number) {
  return requestApi<AiConversationItem>(ai.conversations.detail(id));
}

export function updateAiConversation(id: number, payload: UpdateAiConversationRequest) {
  return requestApi<AiConversationItem>(ai.conversations.detail(id), {
    method: "PATCH",
    body: payload,
  });
}

export function deleteAiConversation(id: number) {
  return requestApi<boolean>(ai.conversations.detail(id), {
    method: "DELETE",
  });
}

export function archiveAiConversation(id: number, payload: ArchiveAiConversationRequest) {
  return requestApi<AiConversationItem>(ai.conversations.archive(id), {
    method: "POST",
    body: payload,
  });
}

export function fetchAiMessages(conversationId: number, params?: FetchAiMessagesParams) {
  return requestApi<AiMessageCursorPage>(
    withQuery(ai.conversations.messages(conversationId), params as QueryParams),
  );
}

export function deleteAiUserMessage(conversationId: number, messageId: number) {
  return requestApi<boolean>(ai.conversations.message(conversationId, messageId), {
    method: "DELETE",
  });
}

export function startAiGenerationStream(payload: StartAiGenerationStreamRequest, signal?: AbortSignal) {
  return requestApiStream(ai.generation.stream, {
    method: "POST",
    body: payload,
    signal,
  });
}

export function retryAiGenerationStream(
  jobId: number,
  payload: RetryAiGenerationStreamRequest,
  signal?: AbortSignal,
) {
  return requestApiStream(ai.generation.retry(jobId), {
    method: "POST",
    body: payload,
    signal,
  });
}

export function cancelAiGenerationJob(jobId: number) {
  return requestApi<AiGenerationJobItem>(ai.generation.cancel(jobId), {
    method: "POST",
  });
}

export function fetchAiGenerationJob(jobId: number) {
  return requestApi<AiGenerationJobItem>(ai.generation.detail(jobId));
}

export async function fetchAiContextItems(params?: FetchAiContextItemsParams) {
  const response = await requestApi<AiContextItemsResponseData>(
    withQuery(ai.contextItems.list, params as unknown as QueryParams),
  );

  return {
    ...response,
    data: normalizeAiContextItemsResponse(response.data),
  };
}

export function fetchAiContextItemSelectionState(params: FetchAiContextItemSelectionStateParams) {
  return requestApi<AiContextItemSelectionState>(withQuery(ai.contextItems.selectionState, params as unknown as QueryParams));
}

export function updateAiContextItemSelectionState(payload: UpdateAiContextItemSelectionStateRequest) {
  return requestApi<AiContextItemSelectionState>(ai.contextItems.selectionState, {
    method: "PUT",
    body: payload,
  });
}

export function createAiImageGenerationJob(payload: CreateAiImageGenerationRequest) {
  return requestApi<AiImageGenerationJobItem>(ai.images.create, {
    method: "POST",
    body: payload,
  });
}

export function fetchAiImageGenerationJob(jobId: number) {
  return requestApi<AiImageGenerationJobItem>(ai.images.detail(jobId));
}

export function fetchAdminAiModelSlots() {
  if (appConfig.useMock) {
    return mockFetchAdminAiModelSlots();
  }

  return requestApi<AiModelSlotAdmin[]>(adminAi.slots.list);
}

export function createAdminAiModelSlot(payload: UpsertAiModelSlotRequest) {
  if (appConfig.useMock) {
    return mockCreateAdminAiModelSlot(payload);
  }

  return requestApi<AiModelSlotAdmin>(adminAi.slots.create, {
    method: "POST",
    body: payload,
  });
}

export function updateAdminAiModelSlot(id: number, payload: UpsertAiModelSlotRequest) {
  if (appConfig.useMock) {
    return mockUpdateAdminAiModelSlot(id, payload);
  }

  return requestApi<AiModelSlotAdmin>(adminAi.slots.detail(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteAdminAiModelSlot(id: number) {
  if (appConfig.useMock) {
    return mockDeleteAdminAiModelSlot(id);
  }

  return requestApi<boolean>(adminAi.slots.detail(id), {
    method: "DELETE",
  });
}

export function bindAdminAiModelSlot(id: number, payload: BindAiModelSlotRequest) {
  if (appConfig.useMock) {
    return mockBindAdminAiModelSlot(id, payload);
  }

  return requestApi<AiModelSlotAdmin>(adminAi.slots.bind(id), {
    method: "PUT",
    body: payload,
  });
}

export function fetchAdminModelDefinitions(params?: FetchModelDefinitionsParams) {
  if (appConfig.useMock) {
    return mockFetchAdminModelDefinitions(params);
  }

  return requestApi<AiPaginatedItems<ModelDefinitionAdmin>>(
    withQuery(adminAi.models.list, params as QueryParams),
  );
}

export function createAdminModelDefinition(payload: UpsertModelDefinitionRequest) {
  if (appConfig.useMock) {
    return mockCreateAdminModelDefinition(payload);
  }

  return requestApi<ModelDefinitionAdmin>(adminAi.models.create, {
    method: "POST",
    body: payload,
  });
}

export function fetchAdminModelDefinitionDetail(id: number) {
  return requestApi<ModelDefinitionAdmin>(adminAi.models.detail(id));
}

export function updateAdminModelDefinition(id: number, payload: UpsertModelDefinitionRequest) {
  if (appConfig.useMock) {
    return mockUpdateAdminModelDefinition(id, payload);
  }

  return requestApi<ModelDefinitionAdmin>(adminAi.models.detail(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteAdminModelDefinition(id: number) {
  if (appConfig.useMock) {
    return mockDeleteAdminModelDefinition(id);
  }

  return requestApi<boolean>(adminAi.models.detail(id), {
    method: "DELETE",
  });
}

export function fetchAdminProviderAccounts(params?: FetchProviderAccountsParams) {
  if (appConfig.useMock) {
    return mockFetchAdminProviderAccounts(params);
  }

  return requestApi<AiPaginatedItems<ProviderAccountAdmin>>(
    withQuery(adminAi.accounts.list, params as QueryParams),
  );
}

export function createAdminProviderAccount(payload: UpsertProviderAccountRequest) {
  if (appConfig.useMock) {
    return mockCreateAdminProviderAccount(payload);
  }

  return requestApi<ProviderAccountAdmin>(adminAi.accounts.create, {
    method: "POST",
    body: payload,
  });
}

export function fetchAdminProviderAccountDetail(id: number) {
  return requestApi<ProviderAccountAdmin>(adminAi.accounts.detail(id));
}

export function updateAdminProviderAccount(id: number, payload: UpsertProviderAccountRequest) {
  if (appConfig.useMock) {
    return mockUpdateAdminProviderAccount(id, payload);
  }

  return requestApi<ProviderAccountAdmin>(adminAi.accounts.detail(id), {
    method: "PUT",
    body: payload,
  });
}

export function deleteAdminProviderAccount(id: number) {
  if (appConfig.useMock) {
    return mockDeleteAdminProviderAccount(id);
  }

  return requestApi<boolean>(adminAi.accounts.detail(id), {
    method: "DELETE",
  });
}

export function fetchAdminModelAccountBindings(modelId: number) {
  if (appConfig.useMock) {
    return mockFetchAdminModelAccountBindings(modelId);
  }

  return requestApi<ModelAccountBindingAdmin[]>(adminAi.models.accounts(modelId));
}

export function bindAdminModelAccount(modelId: number, payload: BindModelAccountRequest) {
  if (appConfig.useMock) {
    return mockBindAdminModelAccount(modelId, payload);
  }

  return requestApi<ModelAccountBindingAdmin[]>(adminAi.models.accounts(modelId), {
    method: "POST",
    body: payload,
  });
}

export function updateAdminModelAccountBinding(
  modelId: number,
  accountId: number,
  payload: UpdateModelAccountBindingRequest,
) {
  if (appConfig.useMock) {
    return mockUpdateAdminModelAccountBinding(modelId, accountId, payload);
  }

  return requestApi<ModelAccountBindingAdmin[]>(adminAi.models.account(modelId, accountId), {
    method: "PUT",
    body: payload,
  });
}

export function deleteAdminModelAccountBinding(modelId: number, accountId: number) {
  if (appConfig.useMock) {
    return mockDeleteAdminModelAccountBinding(modelId, accountId);
  }

  return requestApi<ModelAccountBindingAdmin[]>(adminAi.models.account(modelId, accountId), {
    method: "DELETE",
  });
}

export function reorderAdminModelAccountBindings(
  modelId: number,
  payload: ReorderModelAccountBindingsRequest,
) {
  return requestApi<ModelAccountBindingAdmin[]>(adminAi.models.reorderAccounts(modelId), {
    method: "PUT",
    body: payload,
  });
}

export function fetchAdminProviderAccountHealth(params?: FetchProviderAccountHealthParams) {
  if (appConfig.useMock) {
    return mockFetchAdminProviderAccountHealth(params);
  }

  return requestApi<ProviderAccountHealthAdmin[]>(
    withQuery(adminAi.health.list, params as QueryParams),
  );
}

export function resetAdminProviderAccountHealth(modelId: number, accountId: number) {
  return requestApi<boolean>(adminAi.health.reset(modelId, accountId), {
    method: "POST",
  });
}