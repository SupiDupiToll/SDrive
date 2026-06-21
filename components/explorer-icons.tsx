import {
  isAudioLikeFile,
  isImageLikeFile,
  isPdfLikeFile,
  isRichTextLikeFile,
  isTextLikeFile,
  isVideoLikeFile,
} from "@/lib/file-types";

type FileLike = {
  mimeType: string | null;
  name: string;
};

function getOfficeKind(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = file.name.toLowerCase();

  if (
    mime.includes("spreadsheet") ||
    name.endsWith(".xlsx") ||
    name.endsWith(".xls") ||
    name.endsWith(".csv") ||
    name.endsWith(".ods")
  ) {
    return "spreadsheet" as const;
  }

  if (
    mime.includes("presentation") ||
    name.endsWith(".ppt") ||
    name.endsWith(".pptx") ||
    name.endsWith(".odp")
  ) {
    return "presentation" as const;
  }

  if (
    mime.includes("document") ||
    mime.includes("msword") ||
    mime.includes("officedocument") ||
    name.endsWith(".doc") ||
    name.endsWith(".docx") ||
    name.endsWith(".odt")
  ) {
    return "document" as const;
  }

  return null;
}

function isArchive(file: FileLike) {
  const name = file.name.toLowerCase();
  return (
    name.endsWith(".zip") ||
    name.endsWith(".rar") ||
    name.endsWith(".tar") ||
    name.endsWith(".gz") ||
    name.endsWith(".7z")
  );
}

function getIconKind(file: FileLike) {
  if (isImageLikeFile(file)) return "image" as const;
  if (isVideoLikeFile(file)) return "video" as const;
  if (isAudioLikeFile(file)) return "audio" as const;
  if (isPdfLikeFile(file)) return "pdf" as const;
  if (isRichTextLikeFile(file)) return "document" as const;
  const office = getOfficeKind(file);
  if (office) return office;
  if (isArchive(file)) return "archive" as const;
  if (isTextLikeFile(file)) return "text" as const;
  return "file" as const;
}

const COMMON_PROPS = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function FolderIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M3 7.5a2 2 0 0 1 2-2h4.2a2 2 0 0 1 1.4.58l1.06 1.06a2 2 0 0 0 1.4.58H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7.5Z" />
      <path d="M3.5 10.5h17" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="8.5" cy="9.5" r="1.5" />
      <path d="m4 17 4.5-4.5a2 2 0 0 1 2.7-.1l3.3 2.9a2 2 0 0 0 2.6-.05L20 13" />
    </svg>
  );
}

function VideoIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m10.5 9.5 4 2.5-4 2.5v-5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function AudioIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M9 18V7l10-2v11" />
      <circle cx="7" cy="18" r="2.4" />
      <circle cx="17" cy="16" r="2.4" />
    </svg>
  );
}

function PdfIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="M8.5 13.2v3.6M8.5 13.2h1.1a1 1 0 0 1 0 2H8.5M12.4 13.2v3.6h1.1a1.1 1.1 0 0 0 1.1-1.1v-1.4a1.1 1.1 0 0 0-1.1-1.1h-1.1ZM17 13.2v3.6h1.3a1 1 0 0 0 1-1v-1.6a1 1 0 0 0-1-1H17Z" strokeWidth={1.2} />
    </svg>
  );
}

function DocumentIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="M8.5 13h7M8.5 16h7M8.5 10h3" />
    </svg>
  );
}

function SpreadsheetIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="M8 13h8M8 16.5h8M11 12v6" />
    </svg>
  );
}

function PresentationIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M12 16v4M9 20h6M8 8l3 3 2-2 3 3" />
    </svg>
  );
}

function ArchiveIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M12 9v2.5M12 13v2" />
    </svg>
  );
}

function TextIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="m16.5 11-3.5 7h2M14 11h3" strokeWidth={1.3} />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg {...COMMON_PROPS}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

export function ExplorerFileIcon({ file }: { file: FileLike }) {
  switch (getIconKind(file)) {
    case "image":
      return <ImageIcon />;
    case "video":
      return <VideoIcon />;
    case "audio":
      return <AudioIcon />;
    case "pdf":
      return <PdfIcon />;
    case "document":
      return <DocumentIcon />;
    case "spreadsheet":
      return <SpreadsheetIcon />;
    case "presentation":
      return <PresentationIcon />;
    case "archive":
      return <ArchiveIcon />;
    case "text":
      return <TextIcon />;
    default:
      return <FileIcon />;
  }
}

export function ExplorerFolderIcon() {
  return <FolderIcon />;
}

export { getIconKind };
