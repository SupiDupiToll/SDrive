"use client";

import { StackProvider } from "@stackframe/stack";
import { stackClientApp } from "@/stack/client";
import { TelegramProvider } from "@/components/telegram-provider";
import { MonetagTGProvider } from "@/components/monetag-tg-provider";

export function Providers({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TelegramProvider>
      <MonetagTGProvider>
        <StackProvider app={stackClientApp}>{children}</StackProvider>
      </MonetagTGProvider>
    </TelegramProvider>
  );
}
