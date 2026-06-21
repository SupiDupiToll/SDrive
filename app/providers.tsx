"use client";

import { StackProvider } from "@stackframe/stack";
import { stackClientApp } from "@/stack/client";
import { TelegramProvider } from "@/components/telegram-provider";

export function Providers({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TelegramProvider>
      <StackProvider app={stackClientApp}>{children}</StackProvider>
    </TelegramProvider>
  );
}
