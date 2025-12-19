"use client";
import { usePathname } from "next/navigation";
import React from 'react';

import ChatWidget from "@/components/chatbot/ChatWidget";
import Chatbot from "@/components/chatbot/chatbot";
import Header from "@/components/layout/header";
import Footer from "@/components/layout/footer";
import useAuth from "@/hooks/useAuth";
import LoadingLogo from "@/components/shared/LoadingLogo";
import { useEffect, useState } from "react";

export default function ClientLayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user } = useAuth();
  const [isPageLoading, setIsPageLoading] = useState(true);
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    // Simulate initial mount loading
    const timer = setTimeout(() => {
      setIsPageLoading(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <LoadingLogo isLoading={isPageLoading} />
      {!isAdmin && <Header />}
      {children}
      {!isAdmin && <Footer />}
      {!isAdmin && (
        <>
          <ChatWidget
            userId={user?._id || "guest"}
            customerName={user?.name || undefined}
          />
          <Chatbot />
        </>
      )}
    </>
  );
}
