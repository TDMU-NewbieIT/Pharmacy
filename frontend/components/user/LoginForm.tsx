"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import { FaGithub } from "react-icons/fa";
import toast, { Toaster } from "react-hot-toast";
import { EyeIcon, EyeSlashIcon, EnvelopeIcon, KeyIcon, UserPlusIcon } from "@heroicons/react/24/outline";
import useAuth from "@/hooks/useAuth";
import useCartCount from "@/hooks/useCartCount";
import { signIn } from "next-auth/react";

interface Props {
  onChangeMode: (mode: "login" | "register" | "forgot") => void;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function LoginForm({ onChangeMode, onClose, onSuccess }: Props) {
  const { login, loading } = useAuth();
  const { fetchCartCount } = useCartCount();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    try {
      const data = await login(email, password);

      if (data.success && data.user) {
        await fetchCartCount();
        if (onSuccess) await onSuccess();
        toast.success("Đăng nhập thành công!");
        onClose();
      } else {
        setError(data.message || "Sai email hoặc mật khẩu");
      }
    } catch (err: any) {
      setError(err.message || "Lỗi khi đăng nhập");
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <Toaster position="top-center" reverseOrder={false} />

      <div className="mb-10 text-center">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">Đăng nhập</h2>
        <p className="text-sm font-bold text-slate-400">Vui lòng nhập thông tin để tiếp tục</p>
      </div>

      <form onSubmit={handleLogin} className="space-y-5">
        <div className="space-y-2">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Địa chỉ Email</label>
          <div className="relative group">
            <input
              type="email"
              placeholder="name@example.com"
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-600 group-hover:border-slate-200"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <EnvelopeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between items-center ml-1">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Mật khẩu</label>
            <button
              type="button"
              onClick={() => onChangeMode("forgot")}
              className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-700 transition-colors"
            >
              Quên mật khẩu?
            </button>
          </div>
          <div className="relative group">
            <input
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 pr-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-600 group-hover:border-slate-200"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <KeyIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              {showPassword ? <EyeSlashIcon className="w-5 h-5" /> : <EyeIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-[10px] font-black uppercase tracking-widest text-center animate-shake">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-emerald-200 hover:bg-emerald-700 hover:shadow-emerald-300 disabled:opacity-60 transition-all active:scale-[0.98]"
        >
          {loading ? "Đang xử lý..." : "Đăng nhập ngay"}
        </button>

        <div className="flex items-center gap-4 py-2">
          <div className="flex-grow border-t border-slate-100"></div>
          <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Hoặc đăng nhập với</span>
          <div className="flex-grow border-t border-slate-100"></div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => signIn("google", { callbackUrl: "/" })}
            className="flex items-center justify-center gap-3 p-3.5 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all group shadow-sm"
          >
            <FcGoogle className="w-5 h-5 group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Google</span>
          </button>

          <button
            type="button"
            onClick={() => signIn("github", { callbackUrl: "/" })}
            className="flex items-center justify-center gap-3 p-3.5 bg-slate-900 border border-slate-800 rounded-2xl hover:bg-black transition-all group shadow-sm shadow-slate-200"
          >
            <FaGithub className="w-5 h-5 text-white group-hover:scale-110 transition-transform" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">GitHub</span>
          </button>
        </div>
      </form>

      <div className="mt-8 text-center pt-8 border-t border-slate-50">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
          Bạn chưa có tài khoản?{" "}
          <button
            onClick={() => onChangeMode("register")}
            className="text-emerald-600 hover:text-emerald-700 hover:underline inline-flex items-center gap-1.5 transition-colors"
          >
            Đăng ký miễn phí
          </button>
        </p>
      </div>
    </div>
  );
}
