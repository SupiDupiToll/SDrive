"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { CustomVideoPlayer } from "@/components/custom-video-player";
import { LoadingSpinner } from "@/components/loading-spinner";
import { RichTextPreview } from "@/components/rich-text-preview";
import { streamVideoWithDecryption } from "@/lib/stream-decryptor";
import {
  canPreviewFile,
  isAudioLikeFile,
  isImageLikeFile,
  isMicrosoftOfficeViewerSupportedFile,
  isRichTextLikeFile,
  isVideoLikeFile,
  isTextLikeFile,
} from "@/lib/file-types";

type SharePreviewFile = {
  id: string;
  name: string;
  mimeType: string | null;
};

export function SharePreview({
  file,
  token,
  publicUrl,
}: {
  file: SharePreviewFile;
  token: string;
  publicUrl?: string | null;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canPreview = useMemo(() => canPreviewFile(file), [file]);
  const officeLike = useMemo(
    () => isMicrosoftOfficeViewerSupportedFile(file),
    [file],
  );
  const textLike = useMemo(() => isTextLikeFile(file), [file]);
  const richTextLike = useMemo(() => isRichTextLikeFile(file), [file]);
  const imageLike = useMemo(() => isImageLikeFile(file), [file]);
  const videoLike = useMemo(() => isVideoLikeFile(file), [file]);
  const audioLike = useMemo(() => isAudioLikeFile(file), [file]);
  const viewerUrl = useMemo(() => {
    if (!officeLike || !publicUrl) {
      return null;
    }

    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(publicUrl)}`;
  }, [officeLike, publicUrl]);

  useEffect(() => {
    let active = true;

    async function loadPreview() {
      if (!canPreview || officeLike) {
        setPreviewUrl(null);
        setLoading(false);
        setError(null);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        // For videos, use streaming with direct Streamshare download
        if (videoLike) {
          const streamConfigResponse = await fetch(
            `/api/files/${file.id}/stream-config?token=${encodeURIComponent(token)}`,
            { cache: "no-store" },
          );

          if (!streamConfigResponse.ok) {
            throw new Error("Stream-Konfiguration konnte nicht geladen werden.");
          }

          const streamConfig = (await streamConfigResponse.json()) as {
            streamUrl: string;
            encryptionKey: string;
            iv: string;
            mimeType: string;
          };

          const blob = await streamVideoWithDecryption(
            streamConfig.streamUrl,
            streamConfig.encryptionKey,
            streamConfig.iv,
            streamConfig.mimeType,
          );

          if (!active) {
            return;
          }

          const url = URL.createObjectURL(blob);
          setPreviewUrl(url);
          return;
        }

        // For other media types, use the download endpoint
        const response = await fetch(
          `/api/files/${file.id}/download?token=${encodeURIComponent(token)}&disposition=inline`,
          { cache: "no-store" },
        );

        if (!response.ok) {
          throw new Error("Vorschau konnte nicht geladen werden.");
        }

        if (textLike || richTextLike) {
          const text = await response.text();
          if (!active) {
            return;
          }

          setTextContent(text);
          setPreviewUrl(null);
          return;
        }

        const blob = await response.blob();
        if (!active) {
          return;
        }

        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
      } catch (err) {
        if (active) {
          setPreviewUrl(null);
          setTextContent("");
          setError(
            err instanceof Error ? err.message : "Vorschau konnte nicht geladen werden.",
          );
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
    };
  }, [canPreview, file.id, officeLike, richTextLike, textLike, token, videoLike]);

  if (officeLike) {
    if (!viewerUrl) {
      return (
        <div className="viewer-empty viewer-loading-shell">
          <LoadingSpinner label="Vorschau wird geladen" />
        </div>
      );
    }

    return (
      <iframe
        className="share-preview-frame"
        src={viewerUrl}
        title={`Microsoft Office Online Viewer: ${file.name}`}
      />
    );
  }

  if (!canPreview) {
    return (
      <div className="viewer-empty">
        <p>Für dieses Format gibt es keine eingebettete Vorschau.</p>
      </div>
    );
  }

  if (loading || !previewUrl) {
    if (error) {
      return (
        <div className="viewer-empty">
          <p>Fehler beim Laden der Vorschau: {error}</p>
        </div>
      );
    }

    if (textLike) {
      return <pre className="share-preview-text">{textContent}</pre>;
    }

    if (richTextLike) {
      return <RichTextPreview className="share-preview-richtext" content={textContent} />;
    }

    return (
      <div className="viewer-empty viewer-loading-shell">
        <LoadingSpinner label="Vorschau wird geladen" />
      </div>
    );
  }

  if (textLike) {
    return <pre className="share-preview-text">{textContent}</pre>;
  }

  if (richTextLike) {
    return <RichTextPreview className="share-preview-richtext" content={textContent} />;
  }

  if (imageLike) {
    return (
      <div className="share-preview-image-shell">
        <Image
          alt={file.name}
          className="share-preview-image"
          fill
          sizes="100vw"
          src={previewUrl}
          unoptimized
        />
      </div>
    );
  }

  if (videoLike) {
    return <CustomVideoPlayer className="share-preview-video" src={previewUrl} title={file.name} />;
  }

  if (audioLike) {
    return (
      <div className="share-preview-media-shell share-preview-media-shell-audio">
        <audio
          className="share-preview-media"
          controls
          preload="metadata"
          src={previewUrl}
        />
      </div>
    );
  }

  return (
    <iframe
      className="share-preview-frame"
      src={previewUrl}
      title={`Vorschau von ${file.name}`}
    />
  );
}
