import { API_ENDPOINTS } from "@/lib/config/constants";
import {
  createEditorAiShortcutConfigRequest,
  normalizeEditorAiShortcutConfig,
} from "@/lib/utils/aiEditorShortcutStore";
import type {
  EditorAiQuickActionPreferenceResponse,
  EditorAiShortcutConfig,
} from "@/types/workEditor";

import { requestApi } from "./client";

const { userPreferences } = API_ENDPOINTS;

export async function fetchEditorAiQuickActionPreference() {
  const response = await requestApi<EditorAiQuickActionPreferenceResponse>(userPreferences.editorAiQuickActions);
  return {
    ...response,
    data: normalizeEditorAiShortcutConfig(response.data),
  };
}

export async function updateEditorAiQuickActionPreference(config: EditorAiShortcutConfig) {
  const response = await requestApi<EditorAiQuickActionPreferenceResponse>(userPreferences.editorAiQuickActions, {
    method: "PUT",
    body: createEditorAiShortcutConfigRequest(config),
  });

  return {
    ...response,
    data: normalizeEditorAiShortcutConfig(response.data),
  };
}