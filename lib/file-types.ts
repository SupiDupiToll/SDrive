type FileLike = {
  mimeType: string | null;
  name: string;
};

function getLowerName(file: FileLike) {
  return file.name.toLowerCase();
}

export function isTextLikeFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  return (
    mime.startsWith("text/") ||
    mime.includes("json") ||
    mime.includes("xml") ||
    mime.includes("csv") ||
    mime.includes("javascript") ||
    mime.includes("typescript") ||
    mime.includes("markdown") ||
    name.endsWith(".txt") ||
    name.endsWith(".md") ||
    name.endsWith(".csv") ||
    name.endsWith(".json") ||
    name.endsWith(".xml") ||
    name.endsWith(".yml") ||
    name.endsWith(".yaml") ||
    name.endsWith(".ini") ||
    name.endsWith(".toml") ||
    name.endsWith(".log") ||
    name.endsWith(".js") ||
    name.endsWith(".jsx") ||
    name.endsWith(".ts") ||
    name.endsWith(".tsx") ||
    name.endsWith(".css") ||
    name.endsWith(".html") ||
    name.endsWith(".htm") ||
    name.endsWith(".sql") ||
    name.endsWith(".env")
  );
}

export function isRichTextLikeFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  return (
    mime.includes("rtf") ||
    name.endsWith(".rtf")
  );
}

export function isImageLikeFile(file: FileLike) {
  return (file.mimeType?.toLowerCase() ?? "").startsWith("image/");
}

export function isVideoLikeFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  return (
    mime.startsWith("video/") ||
    name.endsWith(".mp4") ||
    name.endsWith(".webm") ||
    name.endsWith(".mov") ||
    name.endsWith(".m4v") ||
    name.endsWith(".mkv") ||
    name.endsWith(".avi") ||
    name.endsWith(".ogv") ||
    name.endsWith(".3gp")
  );
}

export function isAudioLikeFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  return (
    mime.startsWith("audio/") ||
    name.endsWith(".mp3") ||
    name.endsWith(".wav") ||
    name.endsWith(".aac") ||
    name.endsWith(".m4a") ||
    name.endsWith(".flac") ||
    name.endsWith(".ogg") ||
    name.endsWith(".oga") ||
    name.endsWith(".opus") ||
    name.endsWith(".weba")
  );
}

export function isPdfLikeFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  return mime.includes("pdf") || getLowerName(file).endsWith(".pdf");
}

export function isMicrosoftOfficeViewerSupportedFile(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  return (
    mime.includes("msword") ||
    mime.includes("officedocument.wordprocessingml.document") ||
    mime.includes("excel") ||
    mime.includes("officedocument.spreadsheetml.sheet") ||
    mime.includes("presentation") ||
    mime.includes("officedocument.presentationml.presentation") ||
    name.endsWith(".doc") ||
    name.endsWith(".docx") ||
    name.endsWith(".xls") ||
    name.endsWith(".xlsx") ||
    name.endsWith(".ppt") ||
    name.endsWith(".pptx")
  );
}

export function canPreviewFile(file: FileLike) {
  return (
    isImageLikeFile(file) ||
    isVideoLikeFile(file) ||
    isAudioLikeFile(file) ||
    isPdfLikeFile(file) ||
    isTextLikeFile(file) ||
    isRichTextLikeFile(file)
  );
}

export function getFileTypeLabel(file: FileLike) {
  const mime = file.mimeType?.toLowerCase() ?? "";
  const name = getLowerName(file);

  if (isImageLikeFile(file)) {
    return "Bild";
  }

  if (isPdfLikeFile(file)) {
    return "PDF";
  }

  if (isVideoLikeFile(file)) {
    return "Video";
  }

  if (isAudioLikeFile(file)) {
    return "Audio";
  }

  if (isRichTextLikeFile(file)) {
    return "RTF";
  }

  if (mime.includes("spreadsheet") || name.endsWith(".xlsx") || name.endsWith(".ods") || name.endsWith(".csv")) {
    return "Tabelle";
  }

  if (mime.includes("presentation") || name.endsWith(".ppt") || name.endsWith(".pptx") || name.endsWith(".odp")) {
    return "Präsentation";
  }

  if (
    mime.includes("document") ||
    mime.includes("msword") ||
    mime.includes("officedocument") ||
    name.endsWith(".doc") ||
    name.endsWith(".docx") ||
    name.endsWith(".odt") ||
    name.endsWith(".rtf")
  ) {
    return "Dokument";
  }

  if (isTextLikeFile(file)) {
    return "Text";
  }

  return "Datei";
}
