import { cn } from "@/lib/utils";

interface WorksPanelTabsProps {
  tabs: readonly string[];
  activeTab: string;
  onTabChange: (tab: string) => void;
}

export function WorksPanelTabs({ tabs, activeTab, onTabChange }: WorksPanelTabsProps) {
  return (
    <div className="flex h-[52px] items-end gap-2 overflow-x-auto border-b border-[#edf2f7] px-3 md:gap-5 md:px-5 dark:border-white/10">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => onTabChange(tab)}
          className={cn(
            "flex h-[52px] items-center whitespace-nowrap border-b-2 bg-transparent px-4 text-[15px] transition-colors duration-200",
            tab === activeTab
              ? "border-[#10b981] font-bold text-[#10b981] dark:text-emerald-400"
              : "border-transparent text-[#4b5563] hover:text-foreground dark:text-muted-foreground",
          )}
        >
          {tab}
        </button>
      ))}
    </div>
  );
}