"use client";

import { SessionProvider } from "next-auth/react";
import SessionSync from "./SessionSync";
import { ReactNode } from "react";

export default function AuthProvider({ children }: { children: ReactNode }) {

  return (
    <SessionProvider>
      <SessionSync />
      {children}
    </SessionProvider>
  );
}