import { notFound } from "next/navigation";
import DocumentViewer from "@/components/document-viewer";
import { getCurrentUser } from "@/lib/auth";
import { getFileAccess } from "@/lib/drive";

export const dynamic = "force-dynamic";

export default async function OfficeEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    notFound();
  }

  const access = await getFileAccess(id, user.id);

  if (!access) {
    notFound();
  }

  return (
    <DocumentViewer
      backHref="/"
      downloadUrl={`/api/files/${access.file.id}/download?disposition=attachment`}
      file={{
        id: access.file.id,
        mimeType: access.file.mimeType,
        name: access.file.name,
      }}
    />
  );
}
