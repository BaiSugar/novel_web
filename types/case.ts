/** 案例审核状态 */
export type CaseStatus = 0 | 1 | -1;

/** 案例审核状态常量 */
export const CaseStatusEnum = {
  Approved: 0 as CaseStatus,
  Pending: 1 as CaseStatus,
  Rejected: -1 as CaseStatus,
} as const;

/** 状态标签映射 */
export const CaseStatusLabel: Record<CaseStatus, string> = {
  0: "已过审",
  1: "审核中",
  [-1]: "已拒绝",
};

/** 案例审核状态颜色映射 */
export const CaseStatusVariant: Record<CaseStatus, "default" | "secondary" | "destructive"> = {
  0: "default",
  1: "secondary",
  [-1]: "destructive",
};

/** 案例作者 */
export interface CaseAuthor {
  nickname: string;
  avatar?: string;
  uid?: number;
  is_official?: boolean;
  verify_class?: number;
}

/** 案例卡片数据 */
export interface CaseItem {
  id: number;
  title: string;
  content: string;
  cover: string;
  author: CaseAuthor;
  publish_time: string;
  views: number;
  likes: number;
  is_liked?: boolean;
  likes_count?: number;
  featured: boolean;
  status: CaseStatus;
  reason?: string;
}

/** 案例详情（含完整内容） */
export interface CaseDetail extends CaseItem {
  content: string;
}

/** 案例列表分页响应 */
export interface CaseListResponse {
  data: CaseItem[];
  total: number;
  current_page: number;
  last_page: number;
}

/** 点赞参数 */
export interface LikeCaseParams {
  id: number;
}

/** 点赞响应 */
export interface LikeCaseResponse {
  likes_count: number;
  is_liked: boolean;
}