import { getTemplateById } from "@/actions/admin.actions";
import DeleteTemplateForm from "./DeleteTemplateForm";
import { cookies } from "next/headers";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function DeleteTemplatePage({ params }: PageProps) {
  const { id } = await params;
  const token = (await cookies()).get('jwt')?.value || '';
  const template = await getTemplateById(token, parseInt(id));

  return <DeleteTemplateForm initialTemplate={template || null} templateId={parseInt(id)} />;
} 