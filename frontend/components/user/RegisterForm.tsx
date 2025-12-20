"use client";
import React, { useState } from "react";
import { X, User, Phone, Mail, Lock, Calendar, MapPin, ArrowRight, CheckCircle, AlertCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface RegisterResult {
  success: boolean;
  message?: string;
  _id?: string;
}

const useAuth = () => {
  const [loading, setLoading] = useState(false);

  const register = async (
    name: string,
    email: string,
    password: string,
    phone: string,
    gender: string,
    birthDate: string,
    address: string
  ): Promise<RegisterResult> => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/users/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name, email, password, phone, gender, birthDate, address }),
      });

      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        return { success: false, message: data.message || "Đăng ký thất bại!" };
      }

      return {
        success: true,
        message: "Đăng ký thành công!",
        _id: data.user?._id,
      };
    } catch (error) {
      setLoading(false);
      return { success: false, message: "Không thể kết nối đến Server!" };
    }
  };

  return { register, loading };
};

interface Props {
  onChangeMode: (mode: "login" | "register" | "forgot") => void;
  onClose: () => void;
}

const Input = ({
  icon,
  placeholder,
  type = "text",
  value,
  set,
  required = false,
  delay = 0,
}: {
  icon: React.ReactNode;
  placeholder: string;
  type?: string;
  value: string;
  set: (v: string) => void;
  required?: boolean;
  delay?: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.3 }}
    className="relative group"
  >
    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 group-focus-within:text-emerald-500 transition-colors duration-200">
      {icon}
    </div>
    <input
      type={type}
      placeholder={placeholder}
      className="w-full border border-gray-200 bg-gray-50/50 rounded-xl py-3 pl-11 pr-4 text-sm focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all duration-300 hover:bg-white placeholder:text-gray-400"
      value={value}
      onChange={(e) => set(e.target.value)}
      required={required}
    />
  </motion.div>
);

export default function RegisterForm({ onChangeMode, onClose }: Props) {
  const { register, loading } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [gender, setGender] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [address, setAddress] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!agree) return setError("Vui lòng đồng ý với điều khoản sử dụng!");
    if (password.length < 6) return setError("Mật khẩu phải có ít nhất 6 ký tự!");
    if (password !== confirm) return setError("Mật khẩu xác nhận không khớp!");
    if (phone.length < 10) return setError("Số điện thoại không hợp lệ!");

    const res = await register(name, email, password, phone, gender, birthDate, address);
    if (res.success) {
      setSuccess("Đăng ký thành công! Đang chuyển hướng...");
      setTimeout(() => onChangeMode("login"), 2000);
    } else setError(res.message ?? "Lỗi đăng ký!");
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="bg-white rounded-3xl shadow-2xl overflow-hidden relative flex flex-col md:flex-row max-h-[90vh]"
    >
      {/* Messages */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="absolute top-6 left-0 right-0 z-50 flex justify-center pointer-events-none"
          >
            <div className="bg-red-500 text-white px-6 py-3 rounded-full shadow-lg shadow-red-500/30 flex items-center gap-2 pointer-events-auto">
              <AlertCircle size={18} />
              <span className="text-sm font-medium">{error}</span>
              <button onClick={() => setError(null)} className="ml-2 bg-white/20 rounded-full p-1 hover:bg-white/30">
                <X size={12} />
              </button>
            </div>
          </motion.div>
        )}

        {success && (
          <motion.div
            initial={{ opacity: 0, y: -50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -50 }}
            className="absolute top-6 left-0 right-0 z-50 flex justify-center pointer-events-none"
          >
            <div className="bg-emerald-500 text-white px-6 py-3 rounded-full shadow-lg shadow-emerald-500/30 flex items-center gap-2">
              <CheckCircle size={18} />
              <span className="text-sm font-medium">{success}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-20 p-2 rounded-full bg-black/5 hover:bg-black/10 text-gray-500 transition-colors backdrop-blur-sm"
      >
        <X size={20} />
      </button>

      {/* Left Side: Dynamic Visual */}
      <div className="hidden md:block w-5/12 relative overflow-hidden bg-slate-900">
        <motion.img
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 10, repeat: Infinity, repeatType: "reverse" }}
          src="/images/cuahang.jpg"
          alt="Pharmacy"
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-900/90 via-slate-900/50 to-emerald-900/90 p-8 flex flex-col justify-between">
          <div className="text-emerald-400 font-bold tracking-widest text-xs uppercase">Benzen Pharmacy</div>

          <div className="space-y-6">
            <h1 className="text-4xl font-bold text-white leading-tight">
              Chăm sóc <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-200">Sức khỏe</span> <br />
              Toàn diện
            </h1>
            <p className="text-slate-300 text-sm leading-relaxed max-w-xs">
              Đăng ký thành viên ngay hôm nay để nhận ưu đãi đặc biệt và theo dõi sức khỏe của bạn.
            </p>
          </div>

          <div className="flex gap-4">
            <div className="flex -space-x-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-700 flex items-center justify-center text-[10px] text-white font-medium">
                  {i}k+
                </div>
              ))}
            </div>
            <div className="text-xs text-emerald-400 font-medium flex items-center">
              Khách hàng tin dùng
            </div>
          </div>
        </div>
      </div>

      {/* Right Side: Form */}
      <div className="w-full md:w-7/12 p-8 md:p-10 bg-white overflow-y-auto custom-scrollbar">
        <div className="max-w-md mx-auto">
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-slate-800">Tạo tài khoản mới</h2>
            <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
              <span>Đã có tài khoản?</span>
              <button
                onClick={() => onChangeMode("login")}
                className="text-emerald-600 font-semibold hover:underline"
              >
                Đăng nhập
              </button>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                icon={<User size={18} />}
                placeholder="Họ và tên"
                value={name}
                set={setName}
                required
                delay={0.1}
              />
              <Input
                icon={<Phone size={18} />}
                placeholder="Số điện thoại"
                value={phone}
                set={setPhone}
                type="tel"
                required
                delay={0.15}
              />
            </div>

            <Input
              icon={<Mail size={18} />}
              placeholder="Địa chỉ Email"
              value={email}
              set={setEmail}
              type="email"
              required
              delay={0.2}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                icon={<Lock size={18} />}
                placeholder="Mật khẩu"
                value={password}
                set={setPassword}
                type="password"
                required
                delay={0.25}
              />
              <Input
                icon={<Lock size={18} />}
                placeholder="Nhập lại mật khẩu"
                value={confirm}
                set={setConfirm}
                type="password"
                required
                delay={0.3}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
                className="relative"
              >
                <div className="flex bg-gray-50/50 rounded-xl p-1 border border-gray-200">
                  {[
                    { value: "male", label: "Nam" },
                    { value: "female", label: "Nữ" },
                    { value: "other", label: "Khác" }
                  ].map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setGender(option.value)}
                      className={`flex-1 py-2 text-sm rounded-lg transition-all duration-200 font-medium ${gender === option.value
                          ? 'bg-white text-emerald-600 shadow-sm border border-gray-100'
                          : 'text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </motion.div>

              <Input
                icon={<Calendar size={18} />}
                placeholder="Ngày sinh"
                value={birthDate}
                set={setBirthDate}
                type="date"
                delay={0.35}
              />
            </div>

            <Input
              icon={<MapPin size={18} />}
              placeholder="Địa chỉ giao hàng"
              value={address}
              set={setAddress}
              delay={0.4}
            />

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="pt-2"
            >
              <label className="flex items-start gap-3 cursor-pointer group">
                <div className="relative mt-0.5">
                  <input
                    type="checkbox"
                    checked={agree}
                    onChange={(e) => setAgree(e.target.checked)}
                    className="sr-only"
                  />
                  <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-200 ${agree ? 'bg-emerald-500 border-emerald-500' : 'border-gray-300 group-hover:border-emerald-400'}`}>
                    <CheckCircle className={`w-3.5 h-3.5 text-white transition-transform duration-200 ${agree ? 'scale-100' : 'scale-0'}`} />
                  </div>
                </div>
                <div className="text-xs text-gray-500 leading-relaxed">
                  Tôi đồng ý với <a href="#" className="text-emerald-600 font-medium hover:underline">Điều khoản sử dụng</a> và <a href="#" className="text-emerald-600 font-medium hover:underline">Chính sách bảo mật</a> của Benzen Pharmacy
                </div>
              </label>
            </motion.div>

            <motion.button
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 rounded-xl font-bold text-sm text-white shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all duration-300 ${loading
                  ? 'bg-gray-400 cursor-not-allowed transform-none'
                  : 'bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 hover:shadow-emerald-500/30 hover:-translate-y-0.5'
                }`}
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  Đăng ký tài khoản
                  <ArrowRight size={18} />
                </>
              )}
            </motion.button>
          </form>
        </div>
      </div>
    </motion.div>
  );
}