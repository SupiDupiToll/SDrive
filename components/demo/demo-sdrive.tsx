"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { DriveDashboard } from "@/components/drive-dashboard";
import { getDemoState, installDemoApiMock } from "@/components/demo/demo-data";
import {
  DemoAccountView,
  DemoShareView,
  DemoTransferView,
} from "@/components/demo/demo-views";

type DemoRole = "nutzer" | "transfer" | "admin" | "share" | "konto";

const ROLES: Array<{ id: DemoRole; label: string }> = [
  { id: "nutzer", label: "Nutzer" },
  { id: "transfer", label: "Transfer" },
  { id: "admin", label: "Admin" },
  { id: "share", label: "Share" },
  { id: "konto", label: "Konto" },
];

export function DemoSDrive() {
  const [state] = useState(() => getDemoState());
  const [mockReady, setMockReady] = useState(false);
  const [role, setRole] = useState<DemoRole>("nutzer");

  useEffect(() => {
    const restore = installDemoApiMock(() => state);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMockReady(true);
    return restore;
  }, [state]);

  const dashboardProps = {
    files: state.files,
    folders: state.folders,
    currentUserId: state.userId,
    currentUserEmail: state.userEmail,
    currentUserName: state.userName,
    currentUserLimit: state.userLimit,
    usage: state.usage,
    referenceTime: state.referenceTime,
  };

  return (
    <>
      <header className="demo-topbar">
        <div className="demo-topbar-brand">
          <span className="demo-pill">DEMO</span>
          <div>
            <strong>SDrive Vorschau</strong>
            <span>Nur Demo-Daten · keine echten Dateien</span>
          </div>
        </div>

        <nav
          aria-label="Demo-Ansicht wechseln"
          className="demo-topbar-switch"
        >
          {ROLES.map((entry) => (
            <button
              aria-pressed={role === entry.id}
              className={`demo-topbar-tab${role === entry.id ? " is-active" : ""}`}
              key={entry.id}
              onClick={() => setRole(entry.id)}
              type="button"
            >
              {entry.label}
            </button>
          ))}
        </nav>

        <Link className="demo-topbar-link" href="/">
          Zur echten SDrive &rarr;
        </Link>
      </header>

      {!mockReady ? null : role === "nutzer" ? (
        <DriveDashboard
          {...dashboardProps}
          adminUsers={[]}
          isAdmin={false}
          key="nutzer"
        />
      ) : role === "admin" ? (
        <DriveDashboard
          {...dashboardProps}
          adminUsers={state.adminUsers}
          initialViewMode="admin"
          isAdmin
          key="admin"
        />
      ) : role === "transfer" ? (
        <DemoTransferView />
      ) : role === "share" ? (
        <DemoShareView />
      ) : (
        <DemoAccountView />
      )}
    </>
  );
}
