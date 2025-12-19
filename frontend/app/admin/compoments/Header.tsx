"use client";
import { ChevronDown, Settings, LogOut, Users } from "lucide-react";
import React, { useState, useEffect, useRef } from 'react';
import { useRouter, usePathname } from 'next/navigation';

interface User {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  avatarUrl?: string;
}

interface HeaderProps {
  setActiveMenu: (menu: string) => void;
  isSettingOpen: boolean;
  setIsSettingOpen: (isOpen: boolean) => void;
}

const handleLogout = async (router: ReturnType<typeof useRouter>) => {
  try {
    await fetch("http://localhost:5000/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    router.push("/");
  } catch (error) {
    console.error("Lỗi khi đăng xuất:", error);
    alert("Đăng xuất thất bại!");
  }
};

export default function Header({ setActiveMenu, isSettingOpen, setIsSettingOpen }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/users/me", {
          method: "GET",
          credentials: "include",
        });

        if (res.ok) {
          const data = await res.json();
          const initialAvatar = data.user.avatarUrl || "/images/programmer.png";

          setUser({
            ...data.user,
            id: data.user._id || data.user.id,
            avatarUrl: initialAvatar,
          });
        } else {
          setUser(null);
        }
      } catch (error) {
        console.error("Lỗi khi fetch user:", error);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    if (typeof window !== 'undefined') {
      (window as any).updateGlobalUser = (updatedUser: User) => {
        setUser(updatedUser);
      };
    }

    fetchCurrentUser();
    return () => {
      if (typeof window !== 'undefined') {
        (window as any).updateGlobalUser = undefined;
      }
    };

  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  const handleInternalSwitch = (menuKey: string) => {
    setIsMenuOpen(false); 
    setActiveMenu(menuKey);
    setIsSettingOpen(true);
  };


  if (loading) {
    return (
      <header className="h-16 w-full bg-white shadow fixed top-0 right-0 z-50 flex justify-between items-center px-8">
        <div className="font-medium text-gray-600">
          Xin vui lòng chờ một chút .....
        </div>
        <div className="flex items-center gap-3">
          <span className="text-gray-500">Đang tải...</span>
        </div>
      </header>
    );
  }

  const displayName = user ? (user.name || "Người dùng") : "Khách";
  const displayRole = user?.role === "admin" ? "Admin" : "Khách hàng";

  const isAdmin = user?.role === "admin";
  const adminClass = isAdmin ? "text-green-600 font-bold" : "text-gray-500";
  const avatarSource = user?.avatarUrl || "/images/programmer.png";

  return (
    <header className="h-16 w-full bg-white shadow fixed top-0 right-0 z-50 flex justify-between items-center px-8">
      <div className="font-medium text-gray-600">
        TRANG QUẢN TRỊ VIÊN
      </div>

      <div
        className="relative"
        ref={dropdownRef}
      >
        <div
          onClick={() => user && setIsMenuOpen(!isMenuOpen)}
          className={`flex items-center gap-3 px-3 py-1 rounded-lg ${user ? 'cursor-pointer hover:bg-gray-100' : 'cursor-default'}`}
        >
          <img
            src={avatarSource}
            alt={displayRole}
            className="w-9 h-9 rounded-full object-cover border-2 border-green-500"
          />
          <div className="flex flex-col text-sm leading-none">
            <span className="font-bold text-gray-800">{displayName}</span>
            <span className={`text-xs ${adminClass}`}>{displayRole}</span>
          </div>

          {user && <ChevronDown size={16} className={`transition-transform duration-200 ${isMenuOpen ? 'transform rotate-180' : ''}`} />}
        </div>

        {user && isMenuOpen && (
          <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl py-1 z-50">

            <button
              onClick={() => handleInternalSwitch("user_profile_settings")}
              className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
            >
              <Settings size={18} className="mr-3 text-blue-500" />
              Cài đặt Tài khoản
            </button>

            {isAdmin && (
              <button
                onClick={() => handleInternalSwitch("admin_management")}
                className="flex items-center w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition border-t border-gray-100 mt-1 pt-1"
              >
                <Users size={18} className="mr-3 text-purple-600" />
                Quản lý Tài khoản Admin
              </button>
            )}

            <button
              onClick={() => handleLogout(router)}
              className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-b-lg transition border-t border-gray-100 mt-1 pt-1"
            >
              <LogOut size={18} className="mr-3" />
              Đăng xuất
            </button>

          </div>
        )}
      </div>
    </header>
  );
}