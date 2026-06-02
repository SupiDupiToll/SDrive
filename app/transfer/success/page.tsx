import { TransferSuccessView } from "@/components/transfer-success-view";

type SearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }

  return value ?? null;
}

export default async function TransferSuccessPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const kindValue = firstValue(params.kind);
  const kind = kindValue === "download" ? "download" : kindValue === "drive" ? "drive" : "upload";
  const transferUrl = firstValue(params.transferUrl);
  const downloadUrl = firstValue(params.downloadUrl);
  const expiresAt = firstValue(params.expiresAt);
  const uploadCountValue = firstValue(params.uploadCount);
  const uploadCount =
    uploadCountValue && Number.isFinite(Number(uploadCountValue))
      ? Number(uploadCountValue)
      : null;
  const uploadName = firstValue(params.uploadName);
  const passwordEnabled = firstValue(params.passwordEnabled) === "1";
  const autoDownload = firstValue(params.auto) === "1";

  return (
    <TransferSuccessView
      autoDownload={autoDownload}
      downloadUrl={downloadUrl}
      expiresAt={expiresAt}
      kind={kind}
      uploadCount={uploadCount}
      uploadName={uploadName}
      passwordEnabled={passwordEnabled}
      transferUrl={transferUrl}
    />
  );
}
