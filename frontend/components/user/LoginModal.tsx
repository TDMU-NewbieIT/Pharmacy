"use client";
import React, { useEffect, useState } from "react";
import LoginForm from "@/components/user/LoginForm";
import RegisterForm from "@/components/user/RegisterForm";
import ForgotPasswordForm from "@/components/user/ForgotPasswordForm";
import useCartCount from "@/hooks/useCartCount";
import { motion, AnimatePresence } from "framer-motion";
import { X, ShieldCheck, Heart, Sparkles } from "lucide-react";
import Image from "next/image";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function LoginModal({ isOpen, onClose }: Props) {
  const [mode, setMode] = useState<"login" | "register" | "forgot">("login");
  const { fetchCartCount } = useCartCount();

  useEffect(() => {
    if (isOpen) setMode("login");
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />

          {mode === "register" ? (
            <div className="relative w-full max-w-5xl mx-4" onClick={(e) => e.stopPropagation()}>
              <RegisterForm onChangeMode={setMode} onClose={onClose} />
            </div>
          ) : (
            <motion.div
              key="login-container"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative w-full max-w-[900px] bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] overflow-hidden flex flex-col md:flex-row min-h-[600px] mx-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Left Side: Decorative Panel */}
              <div className="hidden md:flex md:w-[400px] bg-emerald-900 relative overflow-hidden flex-col p-12 text-white">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-400 rounded-full blur-[100px] opacity-20 -mr-32 -mt-32" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-400 rounded-full blur-[100px] opacity-20 -ml-32 -mb-32" />

                <div className="relative z-10">
                  <div className="flex items-center gap-3 mb-10">
                    <div className="p-2 bg-emerald-500 rounded-xl shadow-lg">
                      <Image src="/images/logo.jpg" alt="Logo" width={28} height={28} className="rounded-lg brightness-0 invert" />
                    </div>
                    <span className="font-black text-xl tracking-tight">BENZEN</span>
                  </div>

                  <div className="space-y-8">
                    <h2 className="text-4xl font-black leading-tight">Chào mừng bạn trở lại!</h2>
                    <p className="text-emerald-100/60 font-bold text-sm leading-relaxed">
                      Trải nghiệm giải pháp chăm sóc sức khỏe toàn diện với công nghệ 4.0 và dược sĩ tận tâm.
                    </p>

                    <div className="space-y-6 pt-10">
                      {[
                        { icon: ShieldCheck, text: "Sản phẩm chính hãng 100%" },
                        { icon: Heart, text: "Tư vấn sức khỏe miễn phí" },
                        { icon: Sparkles, text: "Ưu đãi độc quyền mỗi ngày" }
                      ].map((item, i) => (
                        <div key={i} className="flex items-center gap-4">
                          <div className="w-10 h-10 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                            <item.icon size={20} className="text-emerald-400" />
                          </div>
                          <span className="text-sm font-bold text-emerald-50/80">{item.text}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-auto relative z-10">
                  <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-emerald-400/60">
                    <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                    Hệ thống bảo mật SSL 256-bit
                  </div>
                </div>
              </div>

              {/* Right Side: Form Area */}
              <div className="flex-1 p-8 md:p-12 relative flex flex-col justify-center">
                <button
                  onClick={onClose}
                  className="absolute top-8 right-8 p-2 text-slate-400 hover:text-slate-900 transition-colors"
                >
                  <X size={24} />
                </button>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={mode}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.3 }}
                  >
                    {mode === "login" && (
                      <LoginForm
                        onChangeMode={setMode}
                        onClose={onClose}
                        onSuccess={async () => {
                          await fetchCartCount();
                        }}
                      />
                    )}

                    {mode === "forgot" && (
                      <ForgotPasswordForm onChangeMode={setMode} onClose={onClose} />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </AnimatePresence>
  );
}
