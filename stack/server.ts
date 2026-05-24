import { StackServerApp } from "@stackframe/stack";
import "@/lib/env";

export const stackServerApp = new StackServerApp({
  tokenStore: "nextjs-cookie",
  urls: {
    home: "/",
    signIn: "/handler/sign-in",
    signUp: "/handler/sign-up",
    signOut: "/handler/sign-out",
    accountSettings: "/account",
    afterSignIn: "/auth/finish",
    afterSignOut: "/",
  },
});
