import PracticePageClient from "@/components/PracticePageClient";
import { RouteParams } from "@/types/type";

export default async function PracticePage({ params }: RouteParams) {
  const { id } = await params;
  const templateId = parseInt(id);

  return <PracticePageClient templateId={templateId} />;
}
