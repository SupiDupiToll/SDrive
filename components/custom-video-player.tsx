"use client";

import { type ChangeEvent, useEffect, useRef, useState } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";

function formatTime(value: number) {
  if (!Number.isFinite(value) || value < 0) {
    return "0:00";
  }

  const totalSeconds = Math.floor(value);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M7 4.75v10.5c0 .8.89 1.27 1.56.83l7.62-5.25c.6-.42.6-1.32 0-1.74L8.56 3.92c-.67-.44-1.56.03-1.56.83Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M5.25 4.5c.41 0 .75.34.75.75v9.5a.75.75 0 0 1-1.5 0v-9.5c0-.41.34-.75.75-.75Zm9.5 0c.41 0 .75.34.75.75v9.5a.75.75 0 0 1-1.5 0v-9.5c0-.41.34-.75.75-.75Z" />
    </svg>
  );
}

function VolumeIcon({ muted }: { muted: boolean }) {
  if (muted) {
    return (
      <svg aria-hidden="true" viewBox="0 0 20 20">
        <path d="M7.25 6.46 10.67 3a.75.75 0 0 1 1.28.53v12.94a.75.75 0 0 1-1.28.53l-3.42-3.46H4.5a1.5 1.5 0 0 1-1.5-1.5v-4.08a1.5 1.5 0 0 1 1.5-1.5h2.75Zm7.87.48a.75.75 0 0 1 1.06 0l.69.69.69-.69a.75.75 0 1 1 1.06 1.06L17.93 9l.69.69a.75.75 0 1 1-1.06 1.06l-.69-.69-.69.69a.75.75 0 1 1-1.06-1.06l.69-.69-.69-.69a.75.75 0 0 1 0-1.06Z" />
      </svg>
    );
  }

  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M7.25 6.46 10.67 3a.75.75 0 0 1 1.28.53v12.94a.75.75 0 0 1-1.28.53l-3.42-3.46H4.5a1.5 1.5 0 0 1-1.5-1.5v-4.08a1.5 1.5 0 0 1 1.5-1.5h2.75Zm6.75.13a.75.75 0 0 1 1.06 0 5.5 5.5 0 0 1 0 7.78.75.75 0 0 1-1.06-1.06 4 4 0 0 0 0-5.66.75.75 0 0 1 0-1.06Zm2.09-2.1a.75.75 0 0 1 1.06 0 8.5 8.5 0 0 1 0 12.02.75.75 0 0 1-1.06-1.06 7 7 0 0 0 0-9.9.75.75 0 0 1 0-1.06Z" />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20">
      <path d="M5 3.75A1.25 1.25 0 0 0 3.75 5v2a.75.75 0 0 0 1.5 0V5.25H7a.75.75 0 0 0 0-1.5H5Zm8 0a.75.75 0 0 0 0 1.5h1.75V7a.75.75 0 0 0 1.5 0V5A1.25 1.25 0 0 0 15 3.75h-2Zm-8 12.5h2a.75.75 0 0 0 0-1.5H5.25V13a.75.75 0 0 0-1.5 0v2A1.25 1.25 0 0 0 5 16.25Zm10 0a1.25 1.25 0 0 0 1.25-1.25v-2a.75.75 0 0 0-1.5 0v1.75H13a.75.75 0 0 0 0 1.5h2Z" />
    </svg>
  );
}

export function CustomVideoPlayer({
  src,
  title,
  className,
}: {
  src: string;
  title: string;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setReady(false);
      setLoading(true);
      setPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      setHasInteracted(false);
    });

    return () => window.cancelAnimationFrame(frame);
  }, [src]);

  useEffect(() => {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    video.volume = muted ? 0 : volume;
    video.muted = muted;
  }, [muted, volume]);

  function togglePlay() {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (video.paused) {
      void video.play().catch(() => {});
      setHasInteracted(true);
      return;
    }

    video.pause();
  }

  function handleVolumeChange(event: ChangeEvent<HTMLInputElement>) {
    const nextVolume = Number(event.target.value);
    setVolume(nextVolume);
    setHasInteracted(true);

    if (nextVolume > 0 && muted) {
      setMuted(false);
    }

    if (nextVolume === 0) {
      setMuted(true);
    }
  }

  async function toggleFullscreen() {
    const video = videoRef.current;

    if (!video) {
      return;
    }

    if (document.fullscreenElement) {
      await document.exitFullscreen();
      return;
    }

    await video.parentElement?.requestFullscreen();
  }

  return (
    <div className={`custom-video-player${className ? ` ${className}` : ""}`} data-loading={!ready || loading}>
      <video
        ref={videoRef}
        aria-label={title}
        className="custom-video-player-media"
        controls={false}
        playsInline
        preload="metadata"
        src={src}
        onClick={togglePlay}
        onLoadedMetadata={(event) => {
          setDuration(event.currentTarget.duration || 0);
          setReady(true);
          setLoading(false);
        }}
        onCanPlay={() => setLoading(false)}
        onPlay={() => {
          setPlaying(true);
          setLoading(false);
          setHasInteracted(true);
        }}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(event) => {
          if (!Number.isNaN(event.currentTarget.currentTime)) {
            setCurrentTime(event.currentTarget.currentTime);
          }
        }}
        onWaiting={() => setLoading(true)}
        onSeeking={() => setLoading(true)}
        onSeeked={() => setLoading(false)}
        onEnded={() => {
          setPlaying(false);
          setLoading(false);
        }}
      />

      <div className="custom-video-player-sheen" aria-hidden="true" />

      {!ready || loading ? (
        <div className="custom-video-player-loading">
          <LoadingSpinner label="Video wird geladen" />
        </div>
      ) : null}

      {!loading && ready && !playing ? (
        <button className="custom-video-player-play" onClick={togglePlay} type="button">
          <PlayIcon />
          <span>{hasInteracted ? "Weiter" : "Abspielen"}</span>
        </button>
      ) : null}

      <div className="custom-video-player-controls">
        <div className="custom-video-player-controls-row">
          <button
            className="custom-video-player-button"
            onClick={togglePlay}
            type="button"
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>

          <div className="custom-video-player-timeline">
            <input
              aria-label="Abspielposition"
              className="custom-video-player-range"
              max={Number.isFinite(duration) && duration > 0 ? duration : 0}
              min={0}
              step={0.1}
              type="range"
              value={Number.isFinite(currentTime) ? currentTime : 0}
              onChange={(event) => {
                const nextTime = Number(event.target.value);
                const video = videoRef.current;
                setCurrentTime(nextTime);
                setHasInteracted(true);

                if (video) {
                  video.currentTime = nextTime;
                }
              }}
            />
            <div className="custom-video-player-time">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className="custom-video-player-audio">
            <button
              className="custom-video-player-button"
              onClick={() => {
                setMuted((current) => !current);
                setHasInteracted(true);
              }}
              type="button"
            >
              <VolumeIcon muted={muted || volume === 0} />
            </button>

            <input
              aria-label="Lautstärke"
              className="custom-video-player-range custom-video-player-range-volume"
              max={1}
              min={0}
              step={0.01}
              type="range"
              value={muted ? 0 : volume}
              onChange={handleVolumeChange}
            />
          </div>

          <button
            className="custom-video-player-button"
            onClick={() => void toggleFullscreen()}
            type="button"
          >
            <FullscreenIcon />
          </button>
        </div>
      </div>
    </div>
  );
}
