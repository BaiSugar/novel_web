import type { ApiPrimitiveId } from "./api";

export interface UserQuotaInfo {
  avatar: string;
  nickname: string;
  token: string;
  created_at: string;
  linked_social?: unknown;
  motto?: string;
  uid: ApiPrimitiveId;
  invite_uid?: ApiPrimitiveId | null;
  verify_class?: number;
  phone?: string;
  country_code?: string;
  is_admin?: boolean | number;
  is_recharged?: boolean | number;
  has_bind?: boolean | number;
  has_third?: boolean | number;
  is_toB?: boolean | number;
  money?: number;
  remaining_words: number;
  month_info?: {
    end_date?: string;
    monthly_used_words?: number;
    monthly_max_words?: number;
    max_relate_words?: number;
  };
  free_explode_info?: {
    daily_used?: number;
    daily_free?: number;
  };
  daily_info?: {
    daily_used?: number;
    daily_free?: number;
  };
  remaining_coins_detail?: {
    actual_remaining?: number;
    daily_free_remaining?: number;
    actual_frozen?: number;
    daily_free_frozen?: number;
    total_available?: number;
  };
  workflow_max_concurrency?: number;
  workflow_max_concurrency_permanent?: number;
  workflow_max_concurrency_temp?: number;
  workflow_batch_words_precheck_per_run?: number;
  tob_credit_limit_words?: number;
  tob_current_debt_words?: number;
  tob_available_credit_words?: number;
} 

export interface ProductGroup {
  name: string;
  list: ProductItem[];
}

export interface ProductItem {
  id: ApiPrimitiveId;
  name: string;
  price: number;
  origin_price?: number;
  days?: number;
  stock?: number;
  icon?: string;
  desc?: string;
  max_relate_words?: number;
}