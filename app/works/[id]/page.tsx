import { EditorPage } from "@/components/workEditor/editorPage";

interface WorkEditorRouteProps {
  params: Promise<{ id: string }>;
}

export default async function WorkEditorRoute({ params }: WorkEditorRouteProps) {
  const { id } = await params;

  return <EditorPage workId={Number(id)} />;
}
