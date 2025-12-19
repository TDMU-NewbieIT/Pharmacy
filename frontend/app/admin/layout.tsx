"use client";
import React, { useState, useEffect } from 'react';
import Sidebar from "./compoments/Sidebar";
import Header from "./compoments/Header";
import ProductTable from "./compoments/ProductTable";
import SupportManager from "./compoments/SupportManager";
import OrderManagement from "./compoments/OrderManagement";
import Customers from "./compoments/Customer";
import SettingsProfile from "./Settings/settings";
import AdminManagement from "./admin-management/AdminManagement";
import { motion, AnimatePresence } from "framer-motion";
import LoadingLogo from "@/components/shared/LoadingLogo";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [activeMenu, setActiveMenu] = useState<string>("dashboard");
  const [isSettingOpen, setIsSettingOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  const renderMainContent = () => {
    switch (activeMenu) {
      case "products":
        return <ProductTable />;
      case "support":
        return <SupportManager />;
      case "orders":
        return <OrderManagement />;
      case "customers":
        return <Customers totalPages={0} currentPage={1} totalCount={0} />;
      case "user_profile_settings":
        return <SettingsProfile />;
      case "admin_management":
        return <AdminManagement />;
      default:
        return (
          <div className="space-y-10">
            <div className="flex justify-between items-end">
              <div>
                <h1 className="text-4xl font-black text-slate-800 tracking-tight mb-2">Dashboard</h1>
                <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Hệ thống đang vận hành ổn định</p>
              </div>
              <div className="flex gap-3">
                <button className="px-5 py-2.5 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all shadow-sm">Xuất báo cáo</button>
                <button className="px-5 py-2.5 bg-emerald-600 rounded-2xl text-[10px] font-black uppercase tracking-widest text-white hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100">Cài đặt nhanh</button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { label: "Doanh thu", value: "24.5M", change: "+12%", color: "emerald", icon: "💰" },
                { label: "Đơn hàng", value: "1,234", change: "+5%", color: "blue", icon: "📦" },
                { label: "Sản phẩm", value: "456", change: "+2%", color: "indigo", icon: "💊" },
                { label: "Khách hàng", value: "890", change: "+8%", color: "purple", icon: "👤" },
              ].map((stat, i) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.1, type: "spring", stiffness: 100 }}
                  className="relative overflow-hidden bg-white p-8 rounded-[2.5rem] shadow-xl shadow-slate-200/40 border border-slate-100 group hover:shadow-2xl transition-all"
                >
                  <div className={`absolute top-0 right-0 w-32 h-32 bg-${stat.color}-50 rounded-full -mr-10 -mt-10 blur-3xl opacity-50 group-hover:opacity-100 transition-opacity`} />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-6">
                      <div className={`w-12 h-12 bg-${stat.color}-50 rounded-2xl flex items-center justify-center text-xl`}>
                        {stat.icon}
                      </div>
                      <span className={`text-[10px] font-black text-${stat.color}-600 bg-${stat.color}-50 px-3 py-1.5 rounded-full border border-${stat.color}-100`}>
                        {stat.change}
                      </span>
                    </div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">{stat.label}</p>
                    <h3 className="text-3xl font-black text-slate-800 tabular-nums">{stat.value}</h3>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Activity Feed */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="lg:col-span-2 bg-white rounded-[2.5rem] p-8 border border-slate-100 shadow-xl shadow-slate-200/40"
              >
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Hoạt động gần đây</h3>
                  <button className="text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:underline">Xem tất cả</button>
                </div>

                <div className="space-y-6">
                  {[
                    { user: "Nguyễn Văn A", action: "vừa đặt đơn hàng mới", time: "2 phút trước", status: "success" },
                    { user: "Phạm Minh B", action: "đã cập nhật hồ sơ", time: "15 phút trước", status: "warning" },
                    { user: "Trần Thị C", action: "đã hủy đơn hàng #ORD882", time: "45 phút trước", status: "error" },
                    { user: "Lê Văn D", action: "vừa đăng ký tài khoản", time: "1 giờ trước", status: "info" },
                  ].map((activity, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5 + (i * 0.1) }}
                      className="flex items-center gap-4 group cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-full bg-slate-100 border-2 border-white shadow-sm flex items-center justify-center font-black text-slate-400 text-xs">
                        {activity.user.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-700">
                          <span className="text-slate-900">{activity.user}</span> {activity.action}
                        </p>
                        <p className="text-[10px] text-slate-400">{activity.time}</p>
                      </div>
                      <div className="w-2 h-2 rounded-full bg-slate-200 group-hover:bg-emerald-500 transition-colors" />
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Status Section */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-emerald-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-emerald-800/50 opacity-10 blur-2xl rounded-full translate-x-1/2 -translate-y-1/2" />
                <h3 className="text-lg font-black mb-6 uppercase tracking-tight relative z-10">Tình trạng máy chủ</h3>

                <div className="space-y-8 relative z-10">
                  {[
                    { label: "API Latency", value: "45ms", progress: 85 },
                    { label: "Storage", value: "62%", progress: 62 },
                    { label: "Memory Usage", value: "28%", progress: 28 },
                  ].map((sys, i) => (
                    <div key={i} className="space-y-2">
                      <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-emerald-200">
                        <span>{sys.label}</span>
                        <span>{sys.value}</span>
                      </div>
                      <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${sys.progress}%` }}
                          transition={{ duration: 1, delay: 1 }}
                          className="h-full bg-emerald-400 rounded-full"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-12 p-5 bg-white/5 rounded-3xl border border-white/10">
                  <p className="text-center text-[10px] font-black uppercase tracking-widest text-emerald-200">Mọi hệ thống hoạt động tốt</p>
                </div>
              </motion.div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex min-h-screen bg-gray-50 overflow-hidden">
      <LoadingLogo isLoading={isLoading} />

      <Header
        setActiveMenu={setActiveMenu}
        isSettingOpen={isSettingOpen}
        setIsSettingOpen={setIsSettingOpen}
      />
      <Sidebar
        activeMenu={activeMenu}
        setActiveMenu={setActiveMenu}
        isSettingOpen={isSettingOpen}
        setIsSettingOpen={setIsSettingOpen}
      />

      <main className="ml-64 pt-16 flex-1 w-full h-screen overflow-y-auto bg-slate-50/50">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMenu}
            initial={{ opacity: 0, y: 10, filter: "blur(10px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -10, filter: "blur(10px)" }}
            transition={{ duration: 0.4, ease: "circOut" }}
            className="p-8"
          >
            {renderMainContent()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
