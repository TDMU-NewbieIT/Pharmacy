"use client";
import { usePathname } from "next/navigation";
import Chatbot from "@/components/chatbot/chatbot";

export default function LayoutWithChatbot({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  return (
    <>
      {children}
      {!isAdmin && <Chatbot />}
    </>
  );
}