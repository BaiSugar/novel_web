/** 工作流审核状态 */
export type WorkflowStatus = 0 | 1 | -1;

/** 审核状态常量 */
export const WorkflowStatusEnum = {
  /** 已过审 */
  Approved: 0 as WorkflowStatus,
  /** 审核中 */
  Pending: 1 as WorkflowStatus,
  /** 已拒绝 */
  Rejected: -1 as WorkflowStatus,
} as const;

/** 状态标签映射 */
export const WorkflowStatusLabel: Record<WorkflowStatus, string> = {
  0: "已过审",
  1: "审核中",
  [-1]: "已拒绝",
};

/** 状态颜色映射 */
export const WorkflowStatusVariant: Record<WorkflowStatus, "default" | "secondary" | "destructive"> = {
  0: "default",
  1: "secondary",
  [-1]: "destructive",
};

/** 工作流分类 */
export interface WorkflowCategory {
  label: string;
  value: string;
}

/** 共享工作流 */
export interface SharedWorkflow {
  id: number;
  name: string;
  description: string;
  category: string;
  rating: number;
  rating_display: string;
  usage_count: number;
  author: WorkflowAuthor;
  is_preset: boolean;
  is_favorited: boolean;
  created_at: string;
  updated_at: string;
}

/** 我的工作流 */
export interface MyWorkflow {
  id: number;
  shared_id?: number;
  name: string;
  description: string;
  author: WorkflowAuthor;
  category: string;
  rating: number;
  rating_display: string;
  usage_count: number;
  is_shared: boolean;
  is_preset: boolean;
  is_favorited: boolean;
  latest_submission_status: WorkflowStatus;
  latest_submission_status_text: string;
  can_submit_review: boolean;
  rejected_note?: string;
  created_at: string;
  updated_at: string;
}

/** 工作流作者 */
export interface WorkflowAuthor {
  nickname: string;
  avatar: string;
  uid: number;
  is_official: boolean;
  verify_class: number;
}

/** 收藏工作流 */
export interface FavoriteWorkflow {
  id: number;
  shared_id?: number;
  name: string;
  description: string;
  author?: WorkflowAuthor;
  is_shared: boolean;
  is_preset: boolean;
  rating: number;
  usage_count: number;
  favorited_at: string;
}

/** 工作流列表分页响应 */
export interface WorkflowListResponse {
  data: SharedWorkflow[];
  next_page_url: string | null;
  categories?: WorkflowCategory[];
}

/** 工作流详情 */
export interface WorkflowDetail {
  id: number;
  workflow_id?: number;
  name: string;
  description: string;
  author: WorkflowAuthor;
  rating: number;
  rating_display: string;
  usage_count: number;
  is_favorited: boolean;
  inputs: WorkflowInput[];
  created_at: string;
  updated_at: string;
  is_my_workflow?: boolean;
  is_locked?: boolean;
}

/** 工作流输入参数 */
export interface WorkflowInput {
  name: string;
  type: string;
  label: string;
  required: boolean;
  default?: string;
}

/** 工作流运行历史 */
export interface WorkflowRunRecord {
  id: number;
  workflow_id: number;
  status: string;
  result?: string;
  created_at: string;
  finished_at?: string;
}

/** 预设切换参数 */
export interface TogglePresetParams {
  id: number;
  value: boolean;
}

/** 收藏切换响应 */
export interface FavoriteToggleResponse {
  is_favorited: boolean;
  message: string;
}

export interface WorkflowRunGroup {
  id: string | number;
  workflow_id: string | number;
  batch_count: number;
  total_runs: number;
  pending_runs?: number;
  running_runs?: number;
  completed_runs?: number;
  failed_runs?: number;
  status_text: string;
  created_at?: string;
  workflow?: Pick<WorkflowDetail, "name">;
}

export interface WorkflowRunGroupDetail {
  group_id: string | number;
  workflow_id: string | number;
  workflow_name: string;
  batch_count: number;
  total_runs: number;
  status_text: string;
  runs: Array<{
    run_id: string | number;
    status: string | number;
    status_text: string;
    created_at?: string;
    updated_at?: string;
    error_message?: string | null;
  }>;
}