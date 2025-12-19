// components/Header.tsx
"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  SlMagnifier,
  SlArrowDown,
  SlBasket,
  SlArrowLeft
} from "react-icons/sl";
import {
  FaRegUserCircle,
  FaCapsules,
  FaFlask,
  FaAppleAlt,
  FaStore,
  FaPhoneAlt,
  FaShippingFast,
  FaTag,
  FaSearch
} from "react-icons/fa";
import {
  MdLocalPharmacy,
  MdMenu
} from "react-icons/md";
import { useSession, signOut } from "next-auth/react";
import { motion, AnimatePresence } from "framer-motion";

import LoginModal from "@/components/user/LoginModal";
import useCartCount from "@/hooks/useCartCount";
import useAuth from "@/hooks/useAuth";
import useCategories from "@/hooks/useCategories";

export default function Header() {
  const router = useRouter();
  const { cartCount, fetchCartCount } = useCartCount();
  const { user, logout } = useAuth();
  const { data: session } = useSession();

  const { categories, loading: categoriesLoading } = useCategories();

  const [hydrated, setHydrated] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [scrolled, setScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHydrated(true);
    fetchCartCount();

    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [fetchCartCount]);

  useEffect(() => {
    const handleOpenLogin = () => setShowLogin(true);
    window.addEventListener("open-login-modal", handleOpenLogin);
    return () => window.removeEventListener("open-login-modal", handleOpenLogin);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    if (session) {
      await signOut({ redirect: false });
    }
    if (user) {
      await logout();
    }
    setDropdownOpen(false);
    router.push("/");
  };

  const goToSearchPage = () => {
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery("");
    } else {
      router.push("/search");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    goToSearchPage();
  };

  const quickAccessItems = [
    { name: "Tiêm chủng", href: "/vaccination", icon: <FaShippingFast size={14} /> },
    { name: "Bệnh & Góc sức khỏe", href: "/health-guide", icon: <FaPhoneAlt size={14} /> },
    { name: "Hệ thống nhà thuốc", href: "/pharmacies", icon: <FaStore size={14} /> },
    { name: "Khuyến mãi", href: "/promotions", icon: <FaTag size={14} /> },
  ];

  if (!hydrated) return null;

  return (
    <>
      <div className="bg-emerald-800 text-white/90 py-1 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.15em]">
            <div className="flex items-center space-x-6">
              <div className="flex items-center space-x-2">
                <FaPhoneAlt size={10} className="text-emerald-400" />
                <span>HOTLINE: <span className="text-white font-black">1800 1234</span></span>
              </div>
              <div className="hidden sm:flex items-center space-x-2">
                <FaShippingFast size={10} className="text-emerald-400" />
                <span>FREESHIP TOÀN QUỐC CHO ĐƠN HÀNG TỪ 300K</span>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/pharmacies" className="hover:text-white transition-colors">NHÀ THUỐC</Link>
              <div className="w-[1px] h-3 bg-emerald-700"></div>
              <Link href="/health-guide" className="hover:text-white transition-colors">GÓC SỨC KHỎE</Link>
            </div>
          </div>
        </div>
      </div>

      <header
        className={`sticky top-0 z-[100] transition-all duration-500 ${scrolled
          ? "bg-white/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] py-2"
          : "bg-white py-4"
          }`}
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-center justify-between gap-8">
            <Link
              href="/"
              className="flex items-center space-x-3 group"
            >
              <motion.div
                whileHover={{ rotate: 360 }}
                transition={{ duration: 0.8, ease: "anticipate" }}
                className="p-2.5 bg-gradient-to-tr from-emerald-600 to-emerald-400 rounded-2xl shadow-lg shadow-emerald-200"
              >
                <MdLocalPharmacy className="text-white" size={32} />
              </motion.div>
              <div className="hidden lg:block overflow-hidden">
                <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none group-hover:text-emerald-600 transition-colors">
                  BENZEN
                </h1>
                <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.3em] mt-1 italic">PREMIUM PHARMA</p>
              </div>
            </Link>

            <div className="flex-1 max-w-2xl">
              <form onSubmit={handleSearchSubmit} className="relative group">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm kiếm thuốc, vitamin, thực phẩm chức năng..."
                  className="w-full px-6 py-4 pl-14 bg-slate-50 border border-slate-100 rounded-3xl focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:bg-white focus:border-emerald-200 transition-all duration-300 text-sm font-medium"
                />
                <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                  <FaSearch size={18} />
                </div>
                <button
                  type="submit"
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-slate-900 text-white px-6 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-600 transition-all active:scale-95 shadow-lg shadow-slate-200"
                >
                  TÌM KIẾM
                </button>
              </form>
            </div>

            <div className="flex items-center gap-2">
              {!user ? (
                <button
                  type="button"
                  onClick={() => setShowLogin(true)}
                  className="hidden md:flex items-center gap-3 px-6 py-3 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-all text-sm font-black text-slate-700"
                >
                  <FaRegUserCircle size={20} className="text-slate-400" />
                  <span className="uppercase tracking-widest text-[10px]">ĐĂNG NHẬP</span>
                </button>
              ) : (
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-3 px-4 py-2 hover:bg-slate-100 rounded-2xl transition-all"
                  >
                    <div className="w-10 h-10 rounded-full border-2 border-emerald-100 p-0.5 shadow-inner">
                      {/* @ts-ignore */}
                      {user.image ? (
                        <div className="relative w-full h-full rounded-full overflow-hidden">
                          {/* @ts-ignore */}
                          <Image
                            src={user.image}
                            alt={user.name}
                            fill
                            className="object-cover"
                            unoptimized={user.image?.includes("localhost") || user.image?.includes("127.0.0.1")}
                          />
                        </div>
                      ) : (
                        <div className="w-full h-full bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 font-black">
                          {user.name?.[0]?.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="hidden lg:block text-left">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Xin chào</p>
                      <p className="text-sm font-black text-slate-800 leading-none">{user.name}</p>
                    </div>
                    <SlArrowDown size={10} className={`text-slate-400 transition-transform duration-300 ${dropdownOpen ? "rotate-180" : ""}`} />
                  </button>

                  <AnimatePresence>
                    {dropdownOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute right-0 mt-3 w-64 bg-white/95 backdrop-blur-xl border border-slate-100 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.1)] py-4 z-50 overflow-hidden"
                      >
                        <Link
                          href="/profile"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                            <FaRegUserCircle size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 uppercase tracking-tight">Hồ sơ cá nhân</p>
                            <p className="text-[10px] font-bold text-slate-400">Thông tin tài khoản</p>
                          </div>
                        </Link>
                        <Link
                          href="/orders"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <SlBasket size={16} />
                          </div>
                          <div>
                            <p className="text-xs font-black text-slate-800 uppercase tracking-tight">Đơn hàng</p>
                            <p className="text-[10px] font-bold text-slate-400">Lịch sử mua hàng</p>
                          </div>
                        </Link>
                        <div className="mx-6 my-2 h-[1px] bg-slate-100" />
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-4 px-6 py-4 hover:bg-rose-50 text-rose-600 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-xl bg-rose-50 flex items-center justify-center">
                            <SlArrowLeft size={16} />
                          </div>
                          <span className="text-xs font-black uppercase tracking-widest">Đăng xuất</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}

              <Link
                href="/cart"
                className="relative group bg-emerald-600 p-4 rounded-2xl hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 active:scale-95"
              >
                <SlBasket size={24} className="text-white" />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-2 -right-2 bg-slate-900 text-white text-[10px] font-black rounded-full w-6 h-6 flex items-center justify-center ring-4 ring-white"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Link>
            </div>
          </div>

          <nav className="mt-4 pb-2 border-t border-slate-50">
            <div className="flex items-center justify-between">
              <div className="flex-1 overflow-x-auto scrollbar-hide">
                <div className="flex items-center space-x-1 py-3">
                  {quickAccessItems.map((item, index) => (
                    <Link
                      key={index}
                      href={item.href}
                      className="flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-slate-500 hover:text-emerald-600 hover:bg-slate-50 rounded-xl transition-all whitespace-nowrap group"
                    >
                      <span className="text-slate-300 group-hover:text-emerald-400 transition-colors">{item.icon}</span>
                      <span className="uppercase tracking-tight underline-offset-8 group-hover:underline decoration-emerald-600/30">
                        {item.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              <Link
                href="/support"
                className="hidden xl:flex items-center gap-2 px-6 py-2.5 text-xs font-black text-emerald-600 bg-emerald-50/50 rounded-xl hover:bg-emerald-600 hover:text-white transition-all group"
              >
                <div className="relative">
                  <FaPhoneAlt size={14} className="group-hover:animate-bounce" />
                </div>
                <span className="uppercase tracking-widest">Tư vấn ngay</span>
              </Link>
            </div>
          </nav>
        </div>
      </header>

      <LoginModal isOpen={showLogin} onClose={() => setShowLogin(false)} />
    </>
  );
}
