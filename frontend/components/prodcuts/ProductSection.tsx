"use client";

import React, { useEffect, useRef, useState } from "react";
import { SlArrowLeft, SlArrowRight } from "react-icons/sl";
import {
  Trophy,
  Brain,
  Pill,
  HeartPulse,
  Shield,
  Stethoscope,
  Cross,
  Apple,
  Syringe,
  Smile,
  User,
  Heart,
} from "lucide-react";
import { BsFire } from "react-icons/bs";
import MiniCart from "../carts/MiniCart";
import useProducts from "@/hooks/useProducts";
import useCartActions from "@/hooks/useCartActions";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";

const ITEM_WIDTH = 225;
const ITEM_GAP = 16;
const VISIBLE_COUNT = 5;

// Component ảnh thông minh với fallback
const SmartImage = ({ src, alt, className = "" }: any) => {
  const [currentSrc, setCurrentSrc] = useState(src);

  const handleError = () => {
    // Thử các fallback URLs
    const fallbacks = [
      `/images/${src.split('/').pop()}`,
      src.replace('localhost:5000/images/', 'localhost:3000/images/'),
      src.replace('http://localhost:5000', ''),
      "/images/default-product.png",
    ];

    for (const fallback of fallbacks) {
      if (fallback !== currentSrc) {
        const testImg = new Image();
        testImg.onload = () => {
          setCurrentSrc(fallback);
          return;
        };
        testImg.src = fallback;
      }
    }
  };

  return (
    <img
      src={currentSrc}
      alt={alt}
      className={className}
      onError={handleError}
      loading="lazy"
    />
  );
};

export default function ProductSection() {
  const router = useRouter();
  const { products, loading } = useProducts();
  const { handleAddToCart, showMiniCart, addedProduct, closeMiniCart, showLoginConfirm, closeLoginConfirm, fetchCart } =
    useCartActions();

  const containerRefs = {
    top: useRef<HTMLDivElement | null>(null),
    bottom: useRef<HTMLDivElement | null>(null),
    bestseller: useRef<HTMLDivElement | null>(null),
  };

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const [scrollState, setScrollState] = useState({
    leftTop: false,
    rightTop: true,
    leftBottom: false,
    rightBottom: true,
    leftBestseller: false,
    rightBestseller: true,
  });

  const handleScroll = (
    ref: React.RefObject<HTMLDivElement | null>,
    direction: "prev" | "next"
  ) => {
    if (!ref.current) return;
    const amount = (ITEM_WIDTH + ITEM_GAP) * VISIBLE_COUNT;
    ref.current.scrollBy({
      left: direction === "next" ? amount : -amount,
      behavior: "smooth",
    });
  };

  const updateScrollButtons = (
    ref: React.RefObject<HTMLDivElement | null>,
    type: "Top" | "Bottom" | "Bestseller"
  ) => {
    if (!ref.current) return;
    const el = ref.current;
    setScrollState((prev) => ({
      ...prev,
      [`left${type}`]: el.scrollLeft > 5,
      [`right${type}`]: el.scrollLeft + el.clientWidth < el.scrollWidth - 5,
    }));
  };

  useEffect(() => {
    const handlers = {
      top: () => updateScrollButtons(containerRefs.top, "Top"),
      bottom: () => updateScrollButtons(containerRefs.bottom, "Bottom"),
      bestseller: () =>
        updateScrollButtons(containerRefs.bestseller, "Bestseller"),
    };

    const topEl = containerRefs.top.current;
    const bottomEl = containerRefs.bottom.current;
    const bestEl = containerRefs.bestseller.current;

    topEl?.addEventListener("scroll", handlers.top);
    bottomEl?.addEventListener("scroll", handlers.bottom);
    bestEl?.addEventListener("scroll", handlers.bestseller);

    return () => {
      topEl?.removeEventListener("scroll", handlers.top);
      bottomEl?.removeEventListener("scroll", handlers.bottom);
      bestEl?.removeEventListener("scroll", handlers.bestseller);
    };
  }, []);

  const categories = [
    { icon: "Brain", title: "Thần kinh não", products: 55 },
    { icon: "Pill", title: "Vitamin & Khoáng chất", products: 110 },
    { icon: "HeartPulse", title: "Sức khỏe tim mạch", products: 23 },
    { icon: "Shield", title: "Tăng sức đề kháng, miễn dịch", products: 40 },
    { icon: "Stethoscope", title: "Hỗ trợ tiêu hóa", products: 64 },
    { icon: "Cross", title: "Sinh lý - Nội tiết tố", products: 39 },
    { icon: "Apple", title: "Dinh dưỡng", products: 37 },
    { icon: "Syringe", title: "Hỗ trợ điều trị", products: 119 },
    { icon: "Smile", title: "Giải pháp làn da", products: 93 },
    { icon: "User", title: "Chăm sóc da mặt", products: 212 },
    { icon: "User", title: "Hỗ trợ làm đẹp", products: 22 },
    { icon: "Heart", title: "Hỗ trợ tình dục", products: 41 },
  ];

  const iconMap: Record<string, React.FC<any>> = {
    Brain,
    Pill,
    HeartPulse,
    Shield,
    Stethoscope,
    Cross,
    Apple,
    Syringe,
    Smile,
    User,
    Heart,
  };

  const mockBrands = [
    {
      id: 1,
      image: "/images/thuoc11.jpg",
      logo: "/images/logo-Brauer.jpg",
      discount: "Giảm giá đến 20%",
    },
    {
      id: 2,
      image: "/images/thuoc.jpg",
      logo: "/images/logo-JpanWell.jpg",
      discount: "Giảm giá đến 15%",
    },
    {
      id: 3,
      image: "/images/thuoc14.jpg",
      logo: "/images/logo-Datino.jpg",
      discount: "Giảm giá đến 30%",
    },
    {
      id: 4,
      image: "/images/thuoc17.jpg",
      logo: "/images/logo-KamiCare.jpg",
      discount: "Giảm giá đến 25%",
    },
    {
      id: 5,
      image: "/images/thuoc10.jpg",
      logo: "/images/logo-Ocavill.jpg",
      discount: "Giảm giá đến 10%",
    },
    {
      id: 6,
      image: "/images/thuoc15.jpg",
      logo: "/images/logo-Okamoto.jpg",
      discount: "Giảm giá đến 18%",
    },
    {
      id: 7,
      image: "/images/thuoc16.jpg",
      logo: "/images/logo-PearlieWhite.jpg",
      discount: "Giảm giá đến 12%",
    },
    {
      id: 8,
      image: "/images/thuoc13.jpg",
      logo: "/images/logo-Vitabiotics.jpg",
      discount: "Giảm giá đến 22%",
    },
    {
      id: 9,
      image: "/images/thuoc12.jpg",
      logo: "/images/logo-VitaminsForLife.jpg",
      discount: "Giảm giá 16%",
    },
  ];

  // Đảm bảo products là mảng
  const safeProducts = Array.isArray(products) ? products : [];
  const flashSaleProducts = safeProducts.filter((p) => (p.discount || 0) > 0);

  const renderProductCard = (p: any) => (
    <motion.div
      key={p._id}
      whileHover={{ y: -8, scale: 1.02 }}
      transition={{ type: "spring", stiffness: 300, damping: 15 }}
      style={{ width: ITEM_WIDTH }}
      className="bg-white p-4 rounded-xl shadow-sm hover:shadow-xl flex-shrink-0 border border-transparent hover:border-emerald-600 group"
    >
      <Link
        href={`/product/${p._id}`}
        className="relative w-full h-[150px] flex items-center justify-center mb-3 overflow-hidden"
      >
        <SmartImage
          src={p.image}
          alt={p.name}
          className="object-contain w-full h-full group-hover:scale-110 transition-transform duration-500"
        />
        {p.discount > 0 && (
          <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-black px-2 py-1 rounded-lg uppercase tracking-widest shadow-lg">
            -{p.discount}%
          </span>
        )}
      </Link>

      <Link href={`/product/${p._id}`}>
        <h3 className="text-sm font-black text-slate-800 line-clamp-2 min-h-[40px] hover:text-emerald-600 cursor-pointer transition-colors uppercase tracking-tight">
          {p.name}
        </h3>
      </Link>

      <p className="text-slate-400 text-[10px] font-bold mt-1 mb-2 line-clamp-2 min-h-[34px] uppercase tracking-widest leading-relaxed">
        {p.desc}
      </p>

      <div className="text-emerald-600 font-black mb-3 text-lg">
        {p.price.toLocaleString("vi-VN")}₫ <span className="text-[10px] font-bold text-slate-400">/ {p.unit || "Hộp"}</span>
      </div>

      <button
        onClick={() => handleAddToCart(p, true)}
        className="mt-auto cursor-pointer w-full py-3 bg-slate-50 border border-slate-100 text-slate-600 rounded-xl hover:bg-emerald-600 hover:text-white transition-all text-[10px] font-black uppercase tracking-[0.2em] italic"
      >
        Thêm vào giỏ
      </button>
    </motion.div>
  );

  const renderFlashSaleProduct = (p: any) => {
    const discountedPrice = Math.round(p.price * (1 - p.discount / 100));
    return (
      <motion.div
        key={p._id}
        whileHover={{ y: -10, scale: 1.03 }}
        transition={{ type: "spring", stiffness: 300, damping: 15 }}
        style={{ width: ITEM_WIDTH }}
        className="relative bg-gradient-to-tr from-rose-50 via-white to-rose-50 p-4 rounded-3xl shadow-xl hover:shadow-2xl flex-shrink-0 flex flex-col group overflow-hidden border border-rose-100"
      >
        <div className="absolute top-2 right-2 bg-amber-400 text-rose-600 font-black text-[8px] px-3 py-1 rounded-full animate-pulse shadow-lg z-10 uppercase tracking-widest">
          Flash Deal
        </div>

        <Link
          href={`/product/${p._id}`}
          className="relative w-full h-[160px] flex items-center justify-center mb-3 overflow-hidden rounded-2xl bg-white shadow-inner"
        >
          <SmartImage
            src={p.image}
            alt={p.name}
            className="object-contain w-[130px] h-[130px] transition-transform duration-500 group-hover:scale-110"
          />
          {p.discount > 0 && (
            <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-black px-2 py-1 rounded-lg animate-pulse shadow-md uppercase tracking-widest">
              -{p.discount}%
            </span>
          )}
        </Link>

        <Link href={`/product/${p._id}`}>
          <h3 className="text-sm font-black text-slate-800 line-clamp-2 hover:text-rose-600 cursor-pointer transition-colors uppercase tracking-tight">
            {p.name}
          </h3>
        </Link>
        <p className="text-slate-400 text-[10px] font-bold mt-1 mb-2 line-clamp-2 uppercase tracking-widest leading-relaxed">{p.desc}</p>

        <div className="flex items-center gap-2 mb-2">
          <span className="text-slate-300 line-through text-xs font-bold">
            {p.price.toLocaleString("vi-VN")}₫
          </span>
          <span className="text-rose-600 font-black text-xl">
            {discountedPrice.toLocaleString("vi-VN")}₫
          </span>
        </div>

        <button
          onClick={() => {
            handleAddToCart(p, true);
          }}
          className="mt-auto py-3 w-full bg-rose-600 text-white font-black rounded-xl shadow-lg shadow-rose-200 hover:bg-rose-700 hover:scale-[1.02] transition-all text-[10px] uppercase tracking-[0.2em] italic"
        >
          Săn ngay
        </button>

        <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity">
          <div
            className="w-2 h-2 bg-amber-300 rounded-full absolute animate-ping"
            style={{ top: "20%", left: "10%" }}
          ></div>
          <div
            className="w-1.5 h-1.5 bg-amber-400 rounded-full absolute animate-ping delay-150"
            style={{ top: "50%", left: "70%" }}
          ></div>
          <div
            className="w-2 h-2 bg-amber-300 rounded-full absolute animate-ping delay-300"
            style={{ top: "80%", left: "40%" }}
          ></div>
        </div>
      </motion.div>
    );
  };

  return (
    <section className="mt-10 space-y-12">
      <div className="max-w-[1200px] mx-auto">
        <div className="w-full mt-10">
          <h2 className="text-2xl font-bold text-red-600 flex items-center gap-2">
            <img src="/images/checklist.png" alt="icon" width={26} /> FLASH SALE
            hôm nay
          </h2>
          <div className="relative">
            {scrollState.leftTop && (
              <button
                onClick={() => handleScroll(containerRefs.top, "prev")}
                className="absolute -left-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10"
              >
                <SlArrowLeft />
              </button>
            )}
            <div
              ref={containerRefs.top}
              className="flex gap-4 overflow-x-auto scrollbar-hide py-2"
            >
              {loading
                ? Array.from({ length: VISIBLE_COUNT }).map((_, i) => (
                  <div
                    key={i}
                    className="w-[215px] h-[360px] bg-gray-200 animate-pulse rounded-3xl flex-shrink-0"
                  />
                ))
                : flashSaleProducts.map(renderFlashSaleProduct)}
            </div>
            {scrollState.rightTop && (
              <button
                onClick={() => handleScroll(containerRefs.top, "next")}
                className="absolute -right-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10"
              >
                <SlArrowRight />
              </button>
            )}
          </div>
        </div>

        <div className="w-full py-10">
          <h2 className="text-xl font-bold text-green-700 mb-4 flex items-center gap-2">
            <Trophy className="text-green-600 w-6 h-6" /> Danh mục nổi bật
          </h2>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-100px" }}
            variants={{
              hidden: { opacity: 0 },
              visible: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.05
                }
              }
            }}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {categories.map((item, idx) => {
              const Icon = iconMap[item.icon];
              return (
                <motion.div
                  key={idx}
                  variants={{
                    hidden: { opacity: 0, y: 20 },
                    visible: { opacity: 1, y: 0 }
                  }}
                  whileHover={{ y: -5, boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1)" }}
                  className="bg-white p-5 rounded-2xl shadow-sm cursor-pointer transition-all border border-transparent hover:border-emerald-600 flex flex-col items-center group"
                >
                  <div className="p-3 bg-slate-50 rounded-xl group-hover:bg-emerald-50 transition-colors mb-2">
                    {Icon && <Icon className="w-8 h-8 text-emerald-600" />}
                  </div>
                  <h3 className="text-xs font-black text-slate-800 text-center uppercase tracking-tight">
                    {item.title}
                  </h3>
                  <p className="text-slate-400 text-[10px] font-bold mt-1 uppercase tracking-widest">
                    {item.products} sản phẩm
                  </p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

        <div>
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-xl font-bold text-green-700 mb-4 flex items-center gap-2"
          >
            <img src="/images/checklist.png" alt="icon" width={26} /> Thương hiệu
            yêu thích
          </motion.h2>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            {scrollState.leftBottom && (
              <button
                onClick={() => handleScroll(containerRefs.bottom, "prev")}
                className="absolute -left-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10 text-blue-600"
              >
                <SlArrowLeft />
              </button>
            )}
            <div
              ref={containerRefs.bottom}
              className="flex gap-4 overflow-x-auto scrollbar-hide py-2"
            >
              {mockBrands.map((brand) => (
                <div
                  key={brand.id}
                  style={{ width: ITEM_WIDTH }}
                  className="bg-white p-2 rounded-xl shadow-sm hover:shadow-md flex-shrink-0 border border-transparent hover:border-blue-600"
                >
                  <div className="h-40 flex items-center justify-center mb-2">
                    <img
                      src={brand.image}
                      alt="Sản phẩm"
                      className="object-contain max-h-full"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "/images/default-product.png";
                      }}
                    />
                  </div>
                  <div className="h-16 flex items-center justify-center rounded-xl border border-gray-200 mb-2">
                    <img
                      src={brand.logo}
                      alt="Logo"
                      className="object-contain max-h-full"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = "/images/default-logo.png";
                      }}
                    />
                  </div>
                  <div className="text-center font-medium text-blue-600">
                    {brand.discount}
                  </div>
                </div>
              ))}
            </div>
            {scrollState.rightBottom && (
              <button
                onClick={() => handleScroll(containerRefs.bottom, "next")}
                className="absolute -right-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10 text-blue-600"
              >
                <SlArrowRight />
              </button>
            )}
          </motion.div>
        </div>

        <div className="mt-10">
          <motion.h2
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="text-xl font-bold text-green-700 flex items-center gap-2"
          >
            <BsFire className="text-green-600 w-6 h-6" /> Sản phẩm bán chạy
          </motion.h2>
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1 }}
            className="relative"
          >
            {scrollState.leftBestseller && (
              <button
                onClick={() => handleScroll(containerRefs.bestseller, "prev")}
                className="absolute -left-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10 text-blue-600"
              >
                <SlArrowLeft />
              </button>
            )}
            <div
              ref={containerRefs.bestseller}
              className="flex gap-4 overflow-x-auto scrollbar-hide py-10"
            >
              {loading
                ? Array.from({ length: VISIBLE_COUNT }).map((_, i) => (
                  <div
                    key={i}
                    className="h-[225px] bg-gray-200 animate-pulse rounded-2xl flex-shrink-0"
                  />
                ))
                : safeProducts.map(renderProductCard)}
            </div>
            {scrollState.rightBestseller && (
              <button
                onClick={() => handleScroll(containerRefs.bestseller, "next")}
                className="absolute -right-4 top-1/2 -translate-y-1/2 bg-white shadow-md rounded-full w-10 h-10 flex items-center justify-center z-10 text-blue-600"
              >
                <SlArrowRight />
              </button>
            )}
          </motion.div>
        </div>

        {showLoginConfirm && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[9999]">
            <div className="bg-white px-5 py-4 rounded-xl shadow-lg animate-fadeIn text-center">
              <p className="text-gray-800 font-medium text-[16px]">
                Bạn cần đăng nhập để thực hiện thao tác này
              </p>
            </div>
          </div>
        )}

        <MiniCart
          show={showMiniCart}
          onClose={closeMiniCart}
          product={addedProduct}
        />
      </div>
    </section>
  );
}