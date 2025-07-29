import { getTemplateById } from "@/actions/admin.actions";
import EditTemplateForm from "./EditTemplateForm";
import { cookies } from "next/headers";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditTemplatePage({ params }: PageProps) {
  const { id } = await params;
  
  const token = (await cookies()).get('jwt')?.value || '';
  const template = await getTemplateById(token, parseInt(id));

  return <EditTemplateForm initialTemplate={template || null} />;
} 