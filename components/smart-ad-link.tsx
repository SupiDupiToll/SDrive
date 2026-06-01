import type { ReactNode } from "react";

type SmartAdLinkProps = {
  href: string;
  children: ReactNode;
  tooltip?: string;
};

export function SmartAdLink({
  href,
  children,
  tooltip = "Werbung",
}: SmartAdLinkProps) {
  return (
    <span className="smart-ad-link-wrap">
      <a
        className="smart-ad-link"
        href={href}
        rel="sponsored noopener noreferrer"
        target="_blank"
      >
        {children}
      </a>
      <span
        className="smart-ad-link-mark"
        aria-label={tooltip}
        role="img"
        tabIndex={0}
      >
        i
        <span className="smart-ad-link-tooltip" role="tooltip">
          {tooltip}
        </span>
      </span>
    </span>
  );
}
