const NOTICE_TEXT = "Hinweis: Der Originaltab wird auf eine Werbeseite weitergeleitet.";

type AdRedirectNoticeProps = {
  className?: string;
};

export function AdRedirectNotice({ className }: AdRedirectNoticeProps) {
  return (
    <p className={className ? `ad-redirect-notice ${className}` : "ad-redirect-notice"}>
      {NOTICE_TEXT}
    </p>
  );
}
