"use client";

import { useMemo } from "react";
import { rtfToHtml } from "@/lib/rich-text";

export function RichTextPreview({
  content,
  className,
}: {
  content: string;
  className?: string;
}) {
  const html = useMemo(() => rtfToHtml(content), [content]);

  return (
    <div
      className={`rich-text-preview${className ? ` ${className}` : ""}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
