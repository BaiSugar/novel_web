import { FlaskConical } from "lucide-react";

import { Sidebar } from "@/components/home/sidebar";
import { WorkbenchLayout } from "@/components/home/workbenchLayout";
import { WorkflowPanel } from "@/components/workflow/workflowPanel";
import { Button } from "@/components/ui/button";

const WORKFLOW_NAV_ITEMS = [
  { label: "智能生成", icon: "wand", href: "/" },
  { label: "工作流", icon: "list-ordered", href: "#workflows" },
  { label: "提示词库", icon: "book-open", href: "#prompts" },
  { label: "作品管理", icon: "folder", href: "#projects" },
  { label: "历史记录", icon: "clock", href: "#history" },
] as const;

export default function WorkflowsPage() {
  return (
    <WorkbenchLayout
      sidebar={<Sidebar items={WORKFLOW_NAV_ITEMS} activeHref="#workflows" className="hidden md:flex" />}
      mobileNavigation={<Sidebar variant="bottombar" items={WORKFLOW_NAV_ITEMS} activeHref="#workflows" />}
      title="工作流市场"
      badge="工作流"
      toolbar={
        <>
          <Button variant="ghost" size="sm" className="flex-1 sm:flex-none">
            <FlaskConical className="mr-1 size-3" />
            演示模式
          </Button>
          <Button size="sm" className="flex-1 sm:flex-none">
            管理
          </Button>
        </>
      }
    >
      <WorkflowPanel />
    </WorkbenchLayout>
  );
}
