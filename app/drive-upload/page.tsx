import { DriveUploadWaitView } from "@/components/drive-upload-wait-view";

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

  return <DriveUploadWaitView sessionId={firstValue(params.session)} />;
}
