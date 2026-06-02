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
  const kind = firstValue(params.kind) === "download" ? "download" : "upload";
  const transferUrl = firstValue(params.transferUrl);
  const downloadUrl = firstValue(params.downloadUrl);
  const expiresAt = firstValue(params.expiresAt);
  const passwordEnabled = firstValue(params.passwordEnabled) === "1";
  const autoDownload = firstValue(params.auto) === "1";

  return (
    <TransferSuccessView
      autoDownload={autoDownload}
      downloadUrl={downloadUrl}
      expiresAt={expiresAt}
      kind={kind}
      passwordEnabled={passwordEnabled}
      transferUrl={transferUrl}
    />
  );
}
