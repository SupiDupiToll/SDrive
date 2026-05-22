"use client";

import { StackProvider } from "@stackframe/stack";
import { stackClientApp } from "@/stack/client";

export function Providers({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <StackProvider app={stackClientApp}>{children}</StackProvider>;
}
