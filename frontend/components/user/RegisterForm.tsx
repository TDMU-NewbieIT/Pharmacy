"use client";
import React, { useState } from "react";
import { X, User, Phone, Mail, Lock, Calendar, MapPin, ArrowRight } from "lucide-react";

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
}: {
  icon: React.ReactNode;
  placeholder: string;
  type?: string;
  value: string;
  set: (v: string) => void;
}) => (
  <div className="relative">
    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
      {icon}
    </div>
    <input
      type={type}
      placeholder={placeholder}
      className="w-full border border-gray-200 rounded-xl py-2.5 pl-10 pr-4 text-sm focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none transition-all duration-200 bg-gray-50 hover:bg-white"
      value={value}
      onChange={(e) => set(e.target.value)}
      required
    />
  </div>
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

    if (!agree) return setError("Bạn chưa đồng ý điều khoản!");
    if (password.length < 6) return setError("Mật khẩu tối thiểu 6 ký tự!");
    if (password !== confirm) return setError("Mật khẩu không khớp!");
    if (phone.length < 10) return setError("Số điện thoại không hợp lệ!");

    const res = await register(name, email, password, phone, gender, birthDate, address);
    if (res.success) {
      setSuccess("Đăng ký thành công! Chuyển hướng đến đăng nhập...");
      setTimeout(() => onChangeMode("login"), 1500);
    } else setError(res.message ?? "Lỗi đăng ký!");
  };

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex justify-center items-center p-4 z-50">
      {/* Error/Success Toast */}
      {error && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl bg-red-500 text-white shadow-lg z-50 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
          <span className="text-sm font-medium">{error}</span>
          <button onClick={() => setError(null)} className="ml-2 hover:opacity-80">
            <X size={16} />
          </button>
        </div>
      )}
      
      {success && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl bg-green-500 text-white shadow-lg z-50 flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-white animate-pulse"></div>
          <span className="text-sm font-medium">{success}</span>
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden relative border border-gray-100">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-700 transition-colors"
        >
          <X size={20} />
        </button>

        <div className="flex">
          {/* Left Side - Image */}
          <div className="w-1/2 relative overflow-hidden">
            <img
              src="/images/cuahang.jpg"
              alt="Cửa hàng"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent flex flex-col justify-end p-6">
              <div className="text-white">
                <h1 className="text-2xl font-bold mb-2">Chào mừng bạn!</h1>
                <p className="text-sm opacity-90 mb-4">
                  Tham gia cùng chúng tôi để trải nghiệm dịch vụ tốt nhất
                </p>
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                  <span className="text-xs">Đăng ký nhanh chóng</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                  <span className="text-xs">Bảo mật thông tin tuyệt đối</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
                  <span className="text-xs">Hỗ trợ 24/7</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Side - Form */}
          <div className="w-3/5 p-6">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-green-600 mb-1">ĐĂNG KÝ TÀI KHOẢN</h2>
              <p className="text-gray-500 text-sm italic">Điền thông tin bên dưới để bắt đầu</p>
            </div>

            <form onSubmit={submit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Họ và tên <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <User size={16} />
                    </div>
                    <input
                      type="text"
                      placeholder="Nguyễn Văn A"
                      className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Số điện thoại <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Phone size={16} />
                    </div>
                    <input
                      type="tel"
                      placeholder="0987 654 321"
                      className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Email <span className="text-red-500">*</span></label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    <Mail size={16} />
                  </div>
                  <input
                    type="email"
                    placeholder="example@email.com"
                    className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Mật khẩu <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Lock size={16} />
                    </div>
                    <input
                      type="password"
                      placeholder="Ít nhất 6 ký tự"
                      className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Xác nhận mật khẩu <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Lock size={16} />
                    </div>
                    <input
                      type="password"
                      placeholder="Nhập lại mật khẩu"
                      className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Giới tính</label>
                  <div className="flex gap-1">
                    {[
                      { value: "male", label: "Nam" },
                      { value: "female", label: "Nữ" },
                      { value: "other", label: "Khác" }
                    ].map((option) => (
                      <label
                        key={option.value}
                        className={`flex-1 flex items-center justify-center gap-1 p-2 rounded-lg border cursor-pointer transition-all text-xs ${gender === option.value ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 hover:border-gray-300'}`}
                      >
                        <input
                          type="radio"
                          name="gender"
                          value={option.value}
                          checked={gender === option.value}
                          onChange={(e) => setGender(e.target.value)}
                          className="sr-only"
                        />
                        <span className="font-medium">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Ngày sinh</label>
                  <div className="relative">
                    <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                      <Calendar size={16} />
                    </div>
                    <input
                      type="date"
                      className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                      value={birthDate}
                      onChange={(e) => setBirthDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Địa chỉ</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500">
                    <MapPin size={16} />
                  </div>
                  <input
                    type="text"
                    placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                    className="w-full border border-gray-200 rounded-lg py-2 pl-9 pr-3 text-sm focus:border-green-500 focus:ring-1 focus:ring-green-100 outline-none transition-all bg-gray-50 hover:bg-white"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>
              </div>

              <div className="pt-1">
                <label className="flex items-start gap-2 cursor-pointer">
                  <div className="relative mt-0.5">
                    <input
                      type="checkbox"
                      checked={agree}
                      onChange={(e) => setAgree(e.target.checked)}
                      className="peer sr-only"
                    />
                    <div className={`w-4 h-4 rounded border flex items-center justify-center transition-all ${agree ? 'bg-green-500 border-green-500' : 'border-gray-300 hover:border-green-400'}`}>
                      {agree && (
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-gray-600 flex-1">
                    Tôi đồng ý với{' '}
                    <button type="button" className="text-green-600 hover:text-green-700 font-medium hover:underline">
                      điều khoản sử dụng
                    </button>{' '}
                    và{' '}
                    <button type="button" className="text-green-600 hover:text-green-700 font-medium hover:underline">
                      chính sách bảo mật
                    </button>
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading || !agree}
                className={`w-full py-2.5 rounded-lg font-bold text-sm transition-all duration-300 mt-4 flex items-center justify-center gap-2 ${loading || !agree ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 shadow-md hover:shadow-green-200'}`}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Đang tạo tài khoản...
                  </>
                ) : (
                  <>
                    Hoàn tất đăng ký
                    <ArrowRight size={14} />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-gray-100 text-center">
              <p className="text-gray-600 text-xs">
                Đã có tài khoản?{' '}
                <button
                  onClick={() => onChangeMode("login")}
                  className="font-semibold text-green-600 hover:text-green-700 hover:underline transition-colors"
                >
                  Đăng nhập ngay
                </button>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}