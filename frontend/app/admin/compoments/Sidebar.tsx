"use client";
import {
  Package,
  Users,
  ShoppingCart,
  MessageSquare,
  Home,
  Settings,
  ChevronDown,
} from "lucide-react";
import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface SidebarProps {
  activeMenu: string;
  setActiveMenu: (menu: string) => void;
  isSettingOpen: boolean;
  setIsSettingOpen: (isOpen: boolean) => void;
}

export default function Sidebar({
  activeMenu,
  setActiveMenu,
  isSettingOpen,
  setIsSettingOpen,
}: SidebarProps) {
  const menuItems = [
    { id: "support", icon: MessageSquare, label: "Quản lý tư vấn", color: "emerald" },
    { id: "orders", icon: ShoppingCart, label: "Quản lý đơn hàng", color: "emerald" },
    { id: "products", icon: Package, label: "Quản lý sản phẩm", color: "emerald" },
    { id: "customers", icon: Users, label: "Quản lý khách hàng", color: "emerald" },
  ];

  return (
    <div className="flex">
      <aside className="w-64 fixed left-0 top-0 h-screen bg-white/80 backdrop-blur-xl border-r border-slate-200 p-6 flex flex-col z-40">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3 px-2 mb-10 mt-2"
        >
          <div className="p-2.5 bg-emerald-600 rounded-xl shadow-lg shadow-emerald-200">
            <Package className="text-white" size={24} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 leading-tight">Benzen</h2>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Admin Suite</p>
          </div>
        </motion.div>

        <nav className="flex flex-col gap-2 font-medium flex-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2">Main Menu</p>

          {menuItems.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setActiveMenu(item.id);
                setIsSettingOpen(false);
              }}
              className={`p-3 rounded-xl flex items-center gap-3 transition-colors duration-300 relative group ${activeMenu === item.id ? "text-white" : "text-slate-600 hover:text-emerald-600"
                }`}
            >
              {activeMenu === item.id && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute inset-0 bg-emerald-600 rounded-xl shadow-lg shadow-emerald-200"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <item.icon
                size={18}
                className={`z-10 transition-colors duration-300 ${activeMenu === item.id ? "text-white" : "text-slate-400 group-hover:text-emerald-500"
                  }`}
              />
              <span className="z-10">{item.label}</span>
            </button>
          ))}

          <div className="mt-4">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 px-2">System</p>
            <button
              onClick={() => {
                setIsSettingOpen(!isSettingOpen);
                if (!isSettingOpen) setActiveMenu("settings_general");
              }}
              className={`p-3 rounded-xl flex items-center justify-between transition-all duration-300 w-full relative group ${activeMenu?.startsWith("settings") || activeMenu === "user_profile_settings" || activeMenu === "admin_management"
                ? "text-white"
                : "text-slate-600 hover:bg-slate-50"
                }`}
            >
              {(activeMenu?.startsWith("settings") || activeMenu === "user_profile_settings" || activeMenu === "admin_management") && (
                <motion.div
                  layoutId="activeNav"
                  className="absolute inset-0 bg-slate-800 rounded-xl shadow-lg shadow-slate-200"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <div className="flex items-center gap-3 z-10">
                <Settings
                  size={18}
                  className={
                    activeMenu?.startsWith("settings") || activeMenu === "user_profile_settings" || activeMenu === "admin_management"
                      ? "text-white"
                      : "text-slate-400 group-hover:text-slate-600"
                  }
                />
                <span>Cài đặt hệ thống</span>
              </div>
              <motion.div
                animate={{ rotate: isSettingOpen ? 180 : 0 }}
                className="z-10"
              >
                <ChevronDown size={16} />
              </motion.div>
            </button>

            <AnimatePresence>
              {isSettingOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="ml-4 mt-2 flex flex-col gap-1 overflow-hidden"
                >
                  <button
                    onClick={() => setActiveMenu("user_profile_settings")}
                    className={`flex items-center gap-3 px-4 py-2.5 w-full text-sm rounded-lg transition-all ${activeMenu === "user_profile_settings" ? "text-emerald-600 font-bold bg-emerald-50" : "text-slate-500 hover:bg-slate-50"
                      }`}
                  >
                    <motion.div
                      animate={{ scale: activeMenu === "user_profile_settings" ? 1.2 : 1 }}
                      className={`w-1.5 h-1.5 rounded-full ${activeMenu === "user_profile_settings" ? "bg-emerald-500" : "bg-slate-300"}`}
                    />
                    Hồ sơ cá nhân
                  </button>

                  <button
                    onClick={() => setActiveMenu("admin_management")}
                    className={`flex items-center gap-3 px-4 py-2.5 w-full text-sm rounded-lg transition-all ${activeMenu === "admin_management" ? "text-indigo-600 font-bold bg-indigo-50" : "text-slate-500 hover:bg-slate-50"
                      }`}
                  >
                    <motion.div
                      animate={{ scale: activeMenu === "admin_management" ? 1.2 : 1 }}
                      className={`w-1.5 h-1.5 rounded-full ${activeMenu === "admin_management" ? "bg-indigo-500" : "bg-slate-300"}`}
                    />
                    Quản trị viên
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </nav>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-auto pt-6 border-t border-slate-100 flex flex-col gap-2"
        >
          <Link
            href="/"
            className="flex items-center gap-3 px-3 py-3 text-sm font-medium text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all group"
          >
            <div className="p-2 bg-slate-100 group-hover:bg-emerald-100 rounded-lg transition-colors">
              <Home size={16} />
            </div>
            <span>Về trang chủ</span>
          </Link>
        </motion.div>
      </aside>
    </div>
  );
}
