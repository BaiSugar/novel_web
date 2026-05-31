/** 提示词隐私设置 */
export type PromptPrivacy = "PRIVATE" | "SHARED" | "AUTHORIZED";

export interface PromptAuthor {
  id?: number;
  uid?: number;
  username?: string | null;
  userName?: string | null;
  nickname?: string | null;
  name?: string | null;
  authorName?: string | null;
}

/** 预制选项控件类型 */
export type PresetOptionType = "text" | "textarea" | "select";

/** 预制输入选项 */
export interface PresetOption {
  key: string;
  label: string;
  type: PresetOptionType;
  options?: string[];
  placeholder?: string | null;
  required: boolean;
  defaultValue: string | null;
}

/** 提示词分类 */
export interface PromptCategory {
  id: number;
  name: string;
}

export interface PromptFavoriteItem {
  id: number;
  name: string;
  userId?: number;
  categoryId: number | null;
  categoryName: string | null;
  author?: PromptAuthor | string | null;
  user?: PromptAuthor | null;
  username?: string | null;
  userName?: string | null;
  nickname?: string | null;
  authorName?: string | null;
  favoritedAt: string;
}

/** 提示词列表项 */
export interface PromptTemplateListItem {
  id: number;
  userId: number;
  name: string;
  description: string;
  privacy: PromptPrivacy;
  usageGuide: string | null;
  isApproved: boolean;
  versionCount: number;
  categoryId: number | null;
  category: string | null;
  author?: PromptAuthor | string | null;
  user?: PromptAuthor | null;
  username?: string | null;
  userName?: string | null;
  nickname?: string | null;
  authorName?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 提示词详情（作者本人查看时含 content，非作者 content 为 null） */
export interface PromptTemplate {
  id: number;
  userId: number;
  name: string;
  content: string | null;
  presetOptions: PresetOption[];
  description: string;
  privacy: PromptPrivacy;
  usageGuide: string | null;
  isApproved: boolean;
  versionCount: number;
  categoryId: number | null;
  category: string | null;
  author?: PromptAuthor | string | null;
  user?: PromptAuthor | null;
  username?: string | null;
  userName?: string | null;
  nickname?: string | null;
  authorName?: string | null;
  createdAt: string;
  updatedAt: string;
}

/** 创建提示词请求 */
export interface CreatePromptRequest {
  name: string;
  content: string;
  categoryId?: number;
  presetOptions?: PresetOption[];
  description?: string;
  privacy: PromptPrivacy;
  usageGuide?: string;
}

/** 更新提示词请求（全部字段可选） */
export type UpdatePromptRequest = Partial<CreatePromptRequest>;

/** 审核提示词请求 */
export interface ApprovePromptRequest {
  approved: boolean;
}

/** 提示词历史版本列表项 */
export interface PromptTemplateVersion {
  id: number;
  version: number;
  name: string;
  description: string;
  usageGuide: string | null;
  changeNote: string | null;
  createdAt: string;
}

/** 提示词历史版本详情（含完整快照字段） */
export interface PromptTemplateVersionDetail extends PromptTemplateVersion {
  content: string;
  presetOptions: PresetOption[];
}