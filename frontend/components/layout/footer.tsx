"use client";

import Image from "next/image";
import React from "react";
import {
  Truck,
  Shield,
  Headphones,
  Package,
  Phone,
  Mail,
  MapPin,
  Clock,
  Facebook,
  Youtube,
  MessageCircle,
  CreditCard,
  ArrowRight
} from "lucide-react";
import { motion } from "framer-motion";

export default function Footer() {
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 },
  };

  return (
    <footer className="bg-white text-slate-800 border-t border-slate-100 overflow-hidden">
      {/* Top Banner - Glassmorphic */}
      <section className="relative py-12 bg-emerald-900">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-400 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2"></div>
          <div className="absolute bottom-0 right-0 w-96 h-96 bg-emerald-400 rounded-full blur-[100px] translate-x-1/2 translate-y-1/2"></div>
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {[
              { icon: Package, title: "THUỐC CHÍNH HÃNG", desc: "100% sản phẩm từ nhà sản xuất" },
              { icon: Shield, title: "CAM KẾT CHẤT LƯỢNG", desc: "Đạt chuẩn GPP & Bộ Y Tế" },
              { icon: Headphones, title: "HỖ TRỢ TƯ VẤN", desc: "Dược sĩ chuyên môn trực 24/7" },
              { icon: Truck, title: "GIAO HÀNG SIÊU TỐC", desc: "Miễn phí đơn từ 300.000đ" },
            ].map((feature, i) => (
              <motion.div
                key={i}
                variants={itemVariants}
                className="flex items-center gap-5 p-6 bg-white/5 backdrop-blur-md rounded-[2rem] border border-white/10 hover:bg-white/10 transition-all group"
              >
                <div className="p-4 bg-emerald-500/20 rounded-2xl group-hover:scale-110 transition-transform">
                  <feature.icon className="w-6 h-6 text-emerald-400" />
                </div>
                <div>
                  <h4 className="font-black text-white text-[10px] uppercase tracking-[0.2em] mb-1">{feature.title}</h4>
                  <p className="text-emerald-100/60 text-[11px] font-bold">{feature.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Main Footer Content */}
      <div className="py-20 bg-slate-50/50">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16">
            {/* Company Info */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-8"
            >
              <div className="flex items-center gap-4">
                <div className="p-2 bg-emerald-600 rounded-2xl shadow-lg shadow-emerald-200">
                  <Image src="/images/logo.jpg" alt="Logo" width={32} height={32} className="rounded-xl brightness-0 invert" />
                </div>
                <div>
                  <h3 className="font-black text-2xl text-slate-800 tracking-tight">BENZEN</h3>
                  <p className="text-[9px] font-black text-emerald-600 uppercase tracking-[0.3em] italic">Premium Pharmacy</p>
                </div>
              </div>

              <div className="space-y-5">
                {[
                  { icon: MapPin, text: "338, ấp Bình Hòa, xã Phú Giáo, TP. Hồ Chí Minh" },
                  { icon: Phone, text: "1800 29YY", link: "tel:180029YY", emphasis: true },
                  { icon: Mail, text: "contact@benzen.vn", link: "mailto:contact@benzen.vn" },
                  { icon: Clock, text: "08:00 - 22:00 Hằng ngày" },
                ].map((info, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100">
                      <info.icon size={14} className="text-emerald-600" />
                    </div>
                    {info.link ? (
                      <a href={info.link} className={`text-sm ${info.emphasis ? "font-black text-slate-800" : "text-slate-500"} hover:text-emerald-600 transition-colors`}>
                        {info.text}
                      </a>
                    ) : (
                      <p className="text-sm text-slate-500 font-medium leading-relaxed">{info.text}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-3">
                {[Facebook, Youtube, MessageCircle, Phone].map((Icon, i) => (
                  <motion.a
                    key={i}
                    whileHover={{ y: -5 }}
                    href="#"
                    className="w-10 h-10 bg-white border border-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-600 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-100 transition-all shadow-sm"
                  >
                    <Icon size={18} />
                  </motion.a>
                ))}
              </div>
            </motion.div>

            {/* Links Sections */}
            {[
              {
                title: "VỀ CHÚNG TÔI",
                links: ["Giới thiệu hệ thống", "Tuyển dựng", "Chính sách bảo mật", "Điều khoản sử dụng", "Liên hệ hợp tác"]
              },
              {
                title: "HỖ TRỢ KHÁCH HÀNG",
                links: ["Hướng dẫn mua hàng", "Chính sách đổi trả", "Chính sách giao hàng", "Tích điểm thành viên", "Câu hỏi thường gặp"]
              }
            ].map((section, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 * i }}
              >
                <h4 className="font-black text-[10px] text-slate-400 uppercase tracking-[0.2em] mb-8">{section.title}</h4>
                <ul className="space-y-4">
                  {section.links.map((link, j) => (
                    <li key={j}>
                      <a href="#" className="group flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-emerald-600 transition-all">
                        <ArrowRight size={12} className="opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all text-emerald-400" />
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}

            {/* Newsletter & Payment */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-10"
            >
              <div>
                <h4 className="font-black text-[10px] text-slate-400 uppercase tracking-[0.2em] mb-6">ĐĂNG KÝ NHẬN TIN</h4>
                <div className="flex gap-2">
                  <input
                    type="email"
                    placeholder="Email của bạn"
                    className="flex-1 px-5 py-3 text-xs bg-white border border-slate-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-200 transition-all font-medium"
                  />
                  <button className="bg-emerald-600 p-3 rounded-2xl text-white hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100">
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>

              <div>
                <h4 className="font-black text-[10px] text-slate-400 uppercase tracking-[0.2em] mb-6">THANH TOÁN AN TOÀN</h4>
                <div className="grid grid-cols-4 gap-3">
                  {["vnpay", "visa", "mastercard", "momo"].map((payment, i) => (
                    <div key={i} className="bg-white p-2 rounded-xl border border-slate-100 shadow-sm flex items-center justify-center grayscale hover:grayscale-0 transition-all cursor-pointer">
                      <Image src={`/images/${payment}.webp`} alt={payment} width={32} height={20} className="object-contain" />
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="py-8 bg-slate-900 text-white/40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-center md:text-left space-y-2">
              <p className="text-[10px] font-black uppercase tracking-widest text-white/60">
                © 2024 BENZEN PREMIUM PHARMACY. ALL RIGHTS RESERVED.
              </p>
              <p className="text-[9px] font-bold">
                Mã số doanh nghiệp: 123456789 | Cấp bởi Sở KH&ĐT TP. HCM
              </p>
            </div>

            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 rounded-full border border-white/5">
                <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">System Online</span>
              </div>
              <p className="text-[9px] font-bold italic">Designed for Excellence.</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
