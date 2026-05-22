"use client";

import { useState } from "react";
import { stackClientApp } from "@/stack/client";

export function LogoutButton() {
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await stackClientApp.signOut({ redirectUrl: "/" });
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      className="ghost-button"
      disabled={loading}
      onClick={() => void handleLogout()}
      type="button"
    >
      {loading ? "Abmelden..." : "Logout"}
    </button>
  );
}
