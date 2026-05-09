import type { ApiPrimitiveId } from "./api";
import type { WorkflowAuthor, WorkflowDetail } from "./workflow";

export interface ShortcutItem {
  id: ApiPrimitiveId;
  name: string;
  intro?: string;
  description?: string;
  collect_count?: number;
}

export interface CollectedByUserItem<TItem = ShortcutItem> {
  uid: ApiPrimitiveId;
  total: number;
  items: TItem[];
}

export interface CollectedUser {
  uid: ApiPrimitiveId;
  created_at?: string;
  expires_at?: string | null;
  user?: WorkflowAuthor;
}

export interface AccessApplicationItem {
  id: ApiPrimitiveId;
  uid: ApiPrimitiveId;
  status: string | number;
  reason?: string;
  reply_reason?: string;
  created_at?: string;
  applicant?: WorkflowAuthor;
  shortcut_id?: ApiPrimitiveId;
  workflow_id?: ApiPrimitiveId;
}

export type WorkflowCollectionItem = WorkflowDetail;