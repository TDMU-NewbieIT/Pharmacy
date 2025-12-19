"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Mail,
  Zap,
  Edit,
  Save,
  Shield,
  Lock,
  X,
  Briefcase,
  Upload,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Key,
} from "lucide-react";
import { useRouter } from "next/navigation";

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  is2FAEnabled: boolean;
  avatarUrl?: string;
}

interface SettingsProps {}

export default function Settings({}: /* onUserUpdate */ SettingsProps) {
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>("");

  const [newName, setNewName] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmNewPassword: "",
  });
  const [updateMessage, setUpdateMessage] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");

  const [avatarUrl, setAvatarUrl] = useState("/images/default_avatar.png");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [originalAvatarUrl, setOriginalAvatarUrl] = useState(
    "/images/default_avatar.png"
  );
  const [isAvatarChanged, setIsAvatarChanged] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const syncUserToHeader = (updatedUser: CurrentUser) => {
    if (typeof window !== "undefined" && (window as any).updateGlobalUser) {
      (window as any).updateGlobalUser(updatedUser);
      console.log("-> Đã gọi hàm global: Cập nhật Header thành công!");
    }
  };

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/users/me", {
          method: "GET",
          credentials: "include",
        });

        if (res.status === 401) {
          router.push("/login");
          return;
        }

        if (res.ok) {
          const data = await res.json();
          const initialAvatar =
            data.user.avatarUrl || "/images/default_avatar.png";
          const fetchedUser: CurrentUser = {
            ...data.user,
            id: data.user._id || data.user.id,
            is2FAEnabled: data.user.is2FAEnabled || false,
            avatarUrl: initialAvatar,
          };

          setUser(fetchedUser);
          setNewName(fetchedUser.name);
          setAvatarUrl(initialAvatar);
          setOriginalAvatarUrl(initialAvatar);
        } else {
          setError("Không thể tải thông tin tài khoản.");
        }
      } catch (err) {
        setError("Lỗi kết nối máy chủ.");
      } finally {
        setLoading(false);
      }
    };
    fetchCurrentUser();
  }, [router]);

  const handleNameUpdate = async () => {
    if (!newName || newName === user?.name) {
      setIsEditingName(false);
      return;
    }

    try {
      const res = await fetch(`http://localhost:5000/api/users/${user?.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newName }),
      });

      if (res.ok) {
        const updatedData = await res.json();
        const updatedUser = user
          ? { ...user, name: updatedData.user.name }
          : null;
        setUser(updatedUser);

        if (updatedUser) syncUserToHeader(updatedUser);

        setUpdateMessage("Cập nhật tên thành công!");
      } else {
        const errorData = await res.json();
        setUpdateMessage(errorData.message || "Lỗi khi cập nhật tên.");
      }
    } catch (err) {
      setUpdateMessage("Lỗi kết nối mạng khi cập nhật tên.");
    } finally {
      setIsEditingName(false);
      setTimeout(() => setUpdateMessage(""), 5000);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError("");
    setUpdateMessage("");

    if (passwordForm.newPassword.length < 6) {
      setPasswordError("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmNewPassword) {
      setPasswordError("Mật khẩu mới và xác nhận mật khẩu không khớp.");
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:5000/api/auth/change-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify(passwordForm),
        }
      );

      if (res.ok) {
        setUpdateMessage("Đổi mật khẩu thành công! Vui lòng đăng nhập lại.");
        setPasswordForm({
          currentPassword: "",
          newPassword: "",
          confirmNewPassword: "",
        });
      } else {
        const errorData = await res.json();
        setPasswordError(errorData.message || "Lỗi khi đổi mật khẩu.");
      }
    } catch (err) {
      setPasswordError("Lỗi kết nối mạng khi đổi mật khẩu.");
    } finally {
      setTimeout(() => {
        setUpdateMessage("");
        setPasswordError("");
      }, 7000);
    }
  };

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);

      const newAvatarUrl = URL.createObjectURL(file);
      setAvatarUrl(newAvatarUrl);
      setIsAvatarChanged(true);
    }
  };

  const handleAvatarDelete = () => {
    setSelectedFile(null);
    setAvatarUrl("/images/default_avatar.png");
    setIsAvatarChanged(true);
  };

  const handleAvatarUpdate = async () => {
    if (!user) return;
    setUpdateMessage("");

    const formData = new FormData();
    let isDeleting = false;

    if (
      avatarUrl === "/images/default_avatar.png" &&
      user.avatarUrl !== "/images/default_avatar.png"
    ) {
      formData.append("deleteAvatar", "true");
      isDeleting = true;
    } else if (selectedFile) {
      formData.append("avatar", selectedFile);
    } else {
      setIsAvatarChanged(false);
      return;
    }

    try {
      const res = await fetch(
        `http://localhost:5000/api/users/${user.id}/avatar`,
        {
          method: "PUT",
          credentials: "include",
          body: formData,
        }
      );

      if (res.ok) {
        const updatedData = await res.json();

        const finalAvatarUrl =
          updatedData.user.avatarUrl || "/images/default_avatar.png";

        const updatedUser = { ...user, avatarUrl: finalAvatarUrl };
        setUser(updatedUser);
        setAvatarUrl(finalAvatarUrl);
        setOriginalAvatarUrl(finalAvatarUrl);
        setSelectedFile(null);

        syncUserToHeader(updatedUser);

        setUpdateMessage(
          `Ảnh đại diện đã được ${isDeleting ? "xóa" : "cập nhật"} thành công!`
        );
        setIsAvatarChanged(false);
      } else {
        const errorData = await res.json();
        setUpdateMessage(
          errorData.message || "Lỗi khi cập nhật ảnh đại diện lên server."
        );
      }
    } catch (error) {
      setUpdateMessage("Lỗi kết nối mạng khi tải ảnh đại diện.");
    } finally {
      setTimeout(() => setUpdateMessage(""), 5000);
    }
  };

  const handle2FAToggle = async () => {
    if (!user) return;
    setUpdateMessage("");

    try {
      const new2FAStatus = !user.is2FAEnabled;
      const action = new2FAStatus ? "kích hoạt" : "vô hiệu hóa";

      const res = await fetch(`http://localhost:5000/api/auth/2fa-toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ enable: new2FAStatus }),
      });

      if (res.ok) {
        const updatedUser = { ...user, is2FAEnabled: new2FAStatus };

        setUser(updatedUser);
        syncUserToHeader(updatedUser);

        setUpdateMessage(`Đã ${action} Xác thực 2 lớp thành công!`);
      } else {
        const errorData = await res.json();
        setUpdateMessage(errorData.message || `Lỗi khi ${action} 2FA.`);
      }
    } catch (error) {
      setUpdateMessage(
        `Lỗi kết nối mạng khi ${
          user.is2FAEnabled ? "vô hiệu hóa" : "kích hoạt"
        } 2FA.`
      );
    } finally {
      setTimeout(() => setUpdateMessage(""), 5000);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-500">
        Đang tải cài đặt tài khoản...
      </div>
    );
  }
  if (error || !user) {
    return (
      <div className="p-8 text-center text-red-600">
        Lỗi: {error || "Không có thông tin người dùng."}
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 w-full max-w-6xl mx-auto">
      <h2 className="text-4xl font-extrabold mb-8 text-gray-900 border-b-4 border-amber-500 pb-3 flex items-center">
        <Briefcase size={36} className="mr-3 text-amber-500" />
        Cài đặt Quản trị viên & Bảo mật Hệ thống
      </h2>

      {(updateMessage || passwordError) && (
        <div
          className={`p-4 mb-8 text-sm rounded-xl flex items-center shadow-lg transition duration-300 ${
            updateMessage
              ? "bg-green-50 text-green-700 border border-green-300"
              : "bg-red-50 text-red-700 border border-red-300"
          }`}
        >
          {updateMessage ? (
            <Zap size={20} className="mr-3 text-green-500" />
          ) : (
            <X size={20} className="mr-3 text-red-500" />
          )}
          **{updateMessage || passwordError}**
        </div>
      )}

      <section className="bg-white p-8 rounded-2xl shadow-2xl mb-10 border-t-8 border-green-600/70 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="flex flex-col items-center border-r pr-6 border-gray-100">
          <div className="relative">
            <img
              src={avatarUrl}
              alt="Avatar Chủ Doanh nghiệp"
              className="w-32 h-32 rounded-full object-cover border-4 border-amber-500 shadow-xl p-0.5 bg-white"
            />

            <input
              type="file"
              ref={fileInputRef}
              onChange={handleAvatarSelect}
              accept="image/*"
              hidden
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full text-white shadow-lg hover:bg-blue-700 transition"
              title="Thay đổi ảnh đại diện"
            >
              <Upload size={18} />
            </button>
          </div>

          <div className="flex mt-3 space-x-2">
            {avatarUrl !== "/images/default_avatar.png" && (
              <button
                onClick={handleAvatarDelete}
                className="px-3 py-1 text-xs font-semibold text-red-600 bg-red-100 rounded-full hover:bg-red-200 transition flex items-center"
              >
                <Trash2 size={14} className="mr-1" /> Xóa
              </button>
            )}

            {isAvatarChanged && (
              <button
                onClick={handleAvatarUpdate}
                className="px-3 py-1 text-xs font-semibold text-white bg-green-600 rounded-full hover:bg-green-700 transition flex items-center shadow-md"
              >
                <Save size={14} className="mr-1" /> Lưu ảnh
              </button>
            )}
          </div>

          <span
            className={`mt-4 px-4 py-2 text-sm font-extrabold rounded-full uppercase shadow-md ${
              user.role === "admin"
                ? "bg-amber-500 text-gray-900"
                : "bg-gray-100 text-gray-600"
            }`}
          >
            <Shield size={16} className="inline mr-2" />
            {user.role === "admin" ? "CHỦ TỊCH ADMIN" : "Nhân viên"}
          </span>
        </div>

        <div className="md:col-span-2">
          <p className="text-lg font-bold text-gray-900 flex items-center">
            {user.name}
          </p>
          <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-widest mt-1 mb-4 border-b pb-2">
            Email: {user.email}
          </h3>

          <div className="flex flex-col space-y-4">
            <div
              className={`p-5 rounded-xl border-2 transition duration-300 ${
                user.is2FAEnabled
                  ? "bg-green-50 border-green-400 shadow-lg"
                  : "bg-red-50 border-red-400 shadow-lg"
              }`}
            >
              <div className="flex justify-between items-start">
                <div className="flex items-center">
                  {user.is2FAEnabled ? (
                    <CheckCircle
                      size={24}
                      className="mr-3 text-green-600 flex-shrink-0"
                    />
                  ) : (
                    <AlertTriangle
                      size={24}
                      className="mr-3 text-red-600 flex-shrink-0"
                    />
                  )}
                  <div>
                    <p className="text-base font-bold text-gray-800 flex items-center">
                      Xác thực 2 Lớp (2FA)
                    </p>
                    <p
                      className={`text-sm mt-1 ${
                        user.is2FAEnabled ? "text-green-700" : "text-red-700"
                      }`}
                    >
                      Trạng thái: **
                      {user.is2FAEnabled ? "ĐANG HOẠT ĐỘNG" : "CHƯA KÍCH HOẠT"}
                      **
                    </p>
                  </div>
                </div>

                <button
                  onClick={handle2FAToggle}
                  className={`text-sm font-bold px-4 py-2 rounded-xl transition shadow-md flex items-center ml-4 flex-shrink-0 ${
                    user.is2FAEnabled
                      ? "bg-gray-300 text-gray-800 hover:bg-gray-400"
                      : "bg-green-600 text-white hover:bg-green-700"
                  }`}
                >
                  {user.is2FAEnabled ? (
                    <Lock size={16} className="mr-2" />
                  ) : (
                    <Key size={16} className="mr-2" />
                  )}
                  {user.is2FAEnabled ? "Vô hiệu hóa" : "Kích hoạt ngay"}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-4 pt-3 border-t border-dashed border-gray-200">
                {user.is2FAEnabled
                  ? "2FA giúp tăng cường bảo mật đáng kể cho tài khoản quản trị của bạn."
                  : "KHUYẾN NGHỊ: Hãy kích hoạt 2FA ngay lập tức để bảo vệ tài khoản khỏi truy cập trái phép."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-white p-6 rounded-2xl shadow-xl border-l-8 border-blue-500/80">
          <h3 className="text-2xl font-bold mb-6 flex items-center text-gray-800 pb-3 border-b border-gray-200">
            <User size={24} className="mr-3 text-blue-500" />
            Quản lý Danh tính
          </h3>

          <div className="flex items-center justify-between py-3 border-b border-gray-100">
            <div className="flex-1 mr-4">
              <label className="text-sm text-gray-600 mb-1 block font-medium">
                Tên hiển thị
              </label>
              {!isEditingName ? (
                <p className="font-semibold text-gray-900 text-lg p-2">
                  {user.name}
                </p>
              ) : (
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="border border-gray-300 p-3 rounded-lg w-full text-lg focus:ring-blue-500 focus:border-blue-500 transition shadow-inner"
                  placeholder="Nhập tên mới của bạn"
                />
              )}
            </div>
            <div className="pt-8">
              {!isEditingName ? (
                <button
                  onClick={() => setIsEditingName(true)}
                  className="bg-blue-600 text-white px-5 py-2 rounded-xl hover:bg-blue-700 flex items-center text-base font-semibold transition shadow-md"
                >
                  <Edit size={18} className="mr-2" /> Chỉnh sửa
                </button>
              ) : (
                <button
                  onClick={handleNameUpdate}
                  className="bg-green-600 text-white px-5 py-2 rounded-xl hover:bg-green-700 flex items-center text-base font-semibold transition shadow-md"
                >
                  <Save size={18} className="mr-2" /> Lưu
                </button>
              )}
            </div>
          </div>

          <div className="pt-6">
            <p className="text-sm text-gray-500 flex items-center">
              <Zap size={16} className="mr-2 text-amber-500" />* Lưu ý: Tên hiển
              thị sẽ được cập nhật đồng bộ lên Header ngay lập tức sau khi lưu.
            </p>
          </div>
        </section>

        <section className="bg-white p-6 rounded-2xl shadow-xl border-l-8 border-red-600/80">
          <h3 className="text-2xl font-bold mb-6 flex items-center text-gray-800 pb-3 border-b border-gray-200">
            <Key size={24} className="mr-3 text-red-600" />
            Đổi Mật khẩu
          </h3>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="text-sm text-gray-600 mb-1 block font-medium">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu hiện tại"
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    currentPassword: e.target.value,
                  })
                }
                className="border border-gray-300 p-3 rounded-lg w-full focus:ring-red-500 focus:border-red-500 transition shadow-inner"
                required
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block font-medium">
                Mật khẩu mới (ít nhất 6 ký tự)
              </label>
              <input
                type="password"
                placeholder="Nhập mật khẩu mới"
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    newPassword: e.target.value,
                  })
                }
                className="border border-gray-300 p-3 rounded-lg w-full focus:ring-red-500 focus:border-red-500 transition shadow-inner"
                required
                minLength={6}
              />
            </div>

            <div>
              <label className="text-sm text-gray-600 mb-1 block font-medium">
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password"
                placeholder="Nhập lại mật khẩu mới"
                value={passwordForm.confirmNewPassword}
                onChange={(e) =>
                  setPasswordForm({
                    ...passwordForm,
                    confirmNewPassword: e.target.value,
                  })
                }
                className="border border-gray-300 p-3 rounded-lg w-full focus:ring-red-500 focus:border-red-500 transition shadow-inner"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 text-white font-bold py-3 mt-6 rounded-xl hover:bg-red-700 transition shadow-lg hover:shadow-xl flex items-center justify-center"
            >
              <Lock size={20} className="mr-2" />
              CẬP NHẬT MẬT KHẨU
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
