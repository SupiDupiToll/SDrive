import { redirect } from "next/navigation";
import { DriveUploadView } from "@/components/drive-upload-view";
import { DriveUploadWaitView } from "@/components/drive-upload-wait-view";
import { getCurrentUser } from "@/lib/auth";
import { listOwnedFolders } from "@/lib/drive";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

export default async function DriveUploadPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const sessionId = firstValue(params.session);

  if (sessionId) {
    return <DriveUploadWaitView sessionId={sessionId} />;
  }

  const user = await getCurrentUser();

  if (!user) {
    redirect("/handler/sign-in");
  }

  const folders = await listOwnedFolders(user.id);
  const folderId = firstValue(params.folder);

  return (
    <DriveUploadView
      currentUserName={user.displayName}
      folders={folders.map((folder) => ({
        id: folder.id,
        name: folder.name,
        parentId: folder.parentId,
        createdAt: folder.createdAt.toISOString(),
        updatedAt: folder.updatedAt.toISOString(),
      }))}
      initialFolderId={folderId && folders.some((folder) => folder.id === folderId) ? folderId : null}
    />
  );
}
