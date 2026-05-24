"use client";

export function LoadingSpinner({ label }: { label: string }) {
  return (
    <div className="loading-spinner-wrap" role="status" aria-live="polite" aria-label={label}>
      <span className="loading-spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
