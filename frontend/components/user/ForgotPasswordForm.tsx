"use client";
import React, { useState, useEffect, useCallback } from "react";
import useAuth, { ResetPasswordData } from "@/hooks/useAuth";
import {
  EnvelopeIcon,
  PaperAirplaneIcon,
  ArrowUturnLeftIcon,
  PhoneIcon,
  KeyIcon,
  LockClosedIcon,
  CheckCircleIcon,
} from "@heroicons/react/24/outline";
import { Timer, Send, ShieldCheck, ArrowLeft } from "lucide-react";

interface Props {
  onChangeMode: (mode: "login" | "register" | "forgot") => void;
  onClose: () => void;
}

type ResetStep = 1 | 2;
type ResetMethod = "email" | "sms";

export default function ForgotPasswordForm({ onChangeMode, onClose }: Props) {
  const { forgot, resetPassword, login, loading } = useAuth();

  const MAX_TIME = 600;
  const [step, setStep] = useState<ResetStep>(1);
  const [inputID, setInputID] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [method, setMethod] = useState<ResetMethod>("email");
  const [message, setMessage] = useState({ type: "", text: "" });

  const [timer, setTimer] = useState(MAX_TIME);
  const [isOtpExpired, setIsOtpExpired] = useState(false);

  const resetForm = useCallback(() => {
    setInputID("");
    setOtp("");
    setNewPassword("");
    setConfirmPassword("");
    setMessage({ type: "", text: "" });
    setMethod("email");
    setTimer(MAX_TIME);
    setIsOtpExpired(false);
  }, []);

  useEffect(() => {
    if (step !== 2 || isOtpExpired) return;

    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsOtpExpired(true);
          setMessage({ type: "error", text: "Mã OTP đã hết hạn. Vui lòng quay lại để gửi yêu cầu mới." });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [step, isOtpExpired]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = time % 60;
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  const handleForgotRequest = async (e: React.FormEvent, methodType: ResetMethod) => {
    e.preventDefault();
    setMessage({ type: "", text: "" });

    if (!inputID) return;

    try {
      const res = await forgot(inputID, methodType);
      if (res.success) {
        setMethod(methodType);
        setStep(2);
        setOtp("");
        setNewPassword("");
        setConfirmPassword("");
        setTimer(MAX_TIME);
        setIsOtpExpired(false);
        setMessage({
          type: "success",
          text: res.message || "OTP đã được gửi!",
        });
      } else {
        setMessage({ type: "error", text: res.message || "Gửi yêu cầu thất bại." });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Lỗi kết nối Server." });
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOtpExpired) return;
    if (newPassword !== confirmPassword) return setMessage({ type: "error", text: "Mật khẩu không khớp!" });
    if (newPassword.length < 6) return setMessage({ type: "error", text: "Mật khẩu quá ngắn!" });

    try {
      const data: ResetPasswordData = method === "email"
        ? { email: inputID, otp, newPassword }
        : { phone: inputID, otp, newPassword };

      const res = await resetPassword(data);
      if (res.success) {
        setMessage({ type: "success", text: "Đặt lại thành công! Đang đăng nhập..." });
        await login(inputID, newPassword);
        setTimeout(() => onClose(), 1500);
      } else {
        setMessage({ type: "error", text: "OTP không hợp lệ hoặc hết hạn." });
      }
    } catch (err) {
      setMessage({ type: "error", text: "Lỗi Server, vui lòng thử lại." });
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-black text-slate-800 tracking-tight mb-2">
          {step === 1 ? "Quên mật khẩu?" : "Đặt lại mật khẩu"}
        </h2>
        <p className="text-sm font-bold text-slate-400">
          {step === 1 ? "Nhập thông tin để nhận mã khôi phục" : "Vui lòng nhập mã OTP và mật khẩu mới"}
        </p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-2xl text-[10px] font-black uppercase tracking-widest text-center ${message.type === "success" ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-600 border border-rose-100"}`}>
          {message.text}
        </div>
      )}

      {step === 1 ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Email hoặc Số điện thoại</label>
            <div className="relative group">
              <input
                type="text"
                placeholder="name@example.com / 0987..."
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-600 group-hover:border-slate-200"
                value={inputID}
                onChange={(e) => setInputID(e.target.value)}
                required
              />
              <EnvelopeIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button
              onClick={(e) => handleForgotRequest(e as any, "email")}
              disabled={loading || !inputID}
              className="flex items-center justify-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all group disabled:opacity-50"
            >
              <Send size={18} className="text-emerald-600 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Gửi qua Email</span>
            </button>

            <button
              onClick={(e) => handleForgotRequest(e as any, "sms")}
              disabled={loading || !inputID}
              className="flex items-center justify-center gap-3 p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all group disabled:opacity-50"
            >
              <PhoneIcon className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">Gửi qua SMS</span>
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-5">
          <div className="flex justify-between items-center px-2 py-3 bg-slate-50 rounded-2xl border border-slate-100 mb-2">
            <div className="flex items-center gap-2">
              <Timer size={14} className={isOtpExpired ? "text-rose-500" : "text-emerald-500"} />
              <span className={`text-[10px] font-black uppercase tracking-widest ${isOtpExpired ? "text-rose-500" : "text-emerald-600"}`}>
                {isOtpExpired ? "Mã hết hạn" : `Còn lại: ${formatTime(timer)}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-[10px] font-black text-slate-400 hover:text-slate-600 uppercase tracking-widest inline-flex items-center gap-1"
            >
              <ArrowLeft size={12} /> Gửi lại
            </button>
          </div>

          <div className="space-y-1.5 group">
            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Mã xác thực (OTP)</label>
            <div className="relative">
              <input
                type="text"
                placeholder="000000"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-black text-slate-600 tracking-[0.5em] text-center"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                required
                maxLength={6}
                disabled={isOtpExpired}
              />
              <KeyIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-1.5 relative group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Mật khẩu mới</label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-600 group-hover:border-slate-200"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                disabled={isOtpExpired}
              />
              <LockClosedIcon className="absolute left-4 bottom-4 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            </div>

            <div className="space-y-1.5 relative group">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Xác nhận mật khẩu</label>
              <input
                type="password"
                placeholder="••••••••"
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-emerald-500 focus:bg-white outline-none transition-all font-medium text-slate-600 group-hover:border-slate-200"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                disabled={isOtpExpired}
              />
              <CheckCircleIcon className="absolute left-4 bottom-4 w-5 h-5 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !otp || isOtpExpired}
            className="w-full bg-emerald-600 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-emerald-200 hover:bg-emerald-700 hover:shadow-emerald-300 disabled:opacity-60 transition-all active:scale-[0.98] flex items-center justify-center gap-3 mt-4"
          >
            {loading ? "Đang xử lý..." : (
              <>
                Đặt lại mật khẩu
                <ShieldCheck size={16} />
              </>
            )}
          </button>
        </form>
      )}

      <div className="mt-8 text-center pt-8 border-t border-slate-50">
        <button
          onClick={() => onChangeMode("login")}
          className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 hover:underline uppercase tracking-widest inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowUturnLeftIcon className="w-3 h-3" /> Quay lại đăng nhập
        </button>
      </div>
    </div>
  );
}
