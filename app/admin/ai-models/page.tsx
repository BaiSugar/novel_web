"use client";

import dynamic from "next/dynamic";

const AiModelsPanel = dynamic(
  () =>
    import("@/components/admin/aiModels/aiModelsPanel").then(
      (m) => m.AiModelsPanel,
    ),
  { ssr: false },
);

export default function AdminAiModelsPage() {
  return <AiModelsPanel />;
}