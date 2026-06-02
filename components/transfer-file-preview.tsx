"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { CustomVideoPlayer } from "@/components/custom-video-player";
import { LoadingSpinner } from "@/components/loading-spinner";
import { RichTextPreview } from "@/components/rich-text-preview";
import {
  canPreviewFile,
  isAudioLikeFile,
  isImageLikeFile,
  isRichTextLikeFile,
  isVideoLikeFile,
  isTextLikeFile,
} from "@/lib/file-types";

export function TransferFilePreview({ file }: { file: File }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState("");
  const [loading, setLoading] = useState(false);
  const fileLike = {
    mimeType: file.type || null,
    name: file.name,
  };
  const canPreview = canPreviewFile(fileLike);
  const textLike = isTextLikeFile(fileLike);
  const richTextLike = isRichTextLikeFile(fileLike);
  const imageLike = isImageLikeFile(fileLike);
  const videoLike = isVideoLikeFile(fileLike);
  const audioLike = isAudioLikeFile(fileLike);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function loadPreview() {
      setLoading(true);
      setTextContent("");
      setPreviewUrl(null);

      if (!canPreview) {
        setLoading(false);
        return;
      }

      try {
        if (textLike || richTextLike) {
          const text = await file.text();
          if (!active) {
            return;
          }

          setTextContent(text);
          return;
        }

        objectUrl = URL.createObjectURL(file);
        if (!active) {
          URL.revokeObjectURL(objectUrl);
          return;
        }

        setPreviewUrl(objectUrl);
      } catch {
        if (active) {
          setPreviewUrl(null);
          setTextContent("");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadPreview();

    return () => {
      active = false;
      setPreviewUrl((current) => {
        if (current) {
          URL.revokeObjectURL(current);
        }
        return null;
      });
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [canPreview, file, richTextLike, textLike]);

  if (!canPreview) {
    return (
      <div className="transfer-file-preview-empty">
        <span>Keine Vorschau</span>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="transfer-file-preview-empty transfer-file-preview-loading">
        <LoadingSpinner label="Vorschau wird geladen" />
      </div>
    );
  }

  if (textLike) {
    return <pre className="transfer-file-preview-text">{textContent}</pre>;
  }

  if (richTextLike) {
    return <RichTextPreview className="transfer-file-preview-richtext" content={textContent} />;
  }

  if (!previewUrl) {
    return (
      <div className="transfer-file-preview-empty">
        <span>Keine Vorschau</span>
      </div>
    );
  }

  if (imageLike) {
    return (
      <div className="transfer-file-preview-image-shell">
        <Image
          alt={file.name}
          className="transfer-file-preview-image"
          fill
          sizes="240px"
          src={previewUrl}
          unoptimized
        />
      </div>
    );
  }

  if (videoLike) {
    return <CustomVideoPlayer className="transfer-file-preview-video" src={previewUrl} title={file.name} />;
  }

  if (audioLike) {
    return (
      <div className="transfer-file-preview-media-shell transfer-file-preview-media-shell-audio">
        <audio
          className="transfer-file-preview-media"
          controls
          preload="metadata"
          src={previewUrl}
        />
      </div>
    );
  }

  return (
    <iframe
      className="transfer-file-preview-frame"
      src={previewUrl}
      title={`Vorschau von ${file.name}`}
    />
  );
}
