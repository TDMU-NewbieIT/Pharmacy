"use client";
import Image from "next/image";
import useCarousel from "@/hooks/useCarousel";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Carousel() {
  const slides = [
    { src: "/images/pharmacy1.jpg", alt: "Nhà thuốc hiện đại với đầy đủ dịch vụ chăm sóc sức khỏe" },
    { src: "/images/pharmacy2.jpg", alt: "Đội ngũ dược sĩ chuyên nghiệp luôn sẵn sàng tư vấn" },
    { src: "/images/pharmacy3.jpg", alt: "Không gian mua sắm thuận tiện và thân thiện" },
  ];

  const { activeIndex, prev, next, goTo, paused, setPaused } = useCarousel(
    slides.length,
    5000
  );

  return (
    <div
      className="relative mx-auto mt-4 overflow-hidden rounded-2xl w-full max-w-[1400px] h-[500px] shadow-2xl shadow-emerald-900/10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
    >
      {/* Slides Container */}
      <AnimatePresence mode="wait">
        {slides.map((slide, index) => (
          index === activeIndex && (
            <motion.div
              key={index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="relative min-w-full h-full flex-shrink-0"
            >
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                className="object-cover"
                priority={index === 0}
                sizes="100vw"
              />

              {/* Overlay Gradient */}
              <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/30" />

              {/* Slide Content */}
              <div className="absolute inset-0 flex flex-col justify-center items-start px-20 text-white">
                <div className="max-w-xl space-y-6">
                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2, duration: 0.6 }}
                    className="inline-flex items-center gap-2 bg-emerald-600/90 backdrop-blur-md px-5 py-2 rounded-full mb-2 border border-white/20"
                  >
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse shadow-[0_0_10px_white]"></div>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">Welcome to Benzen</span>
                  </motion.div>

                  <motion.h1
                    initial={{ y: 30, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4, duration: 0.8 }}
                    className="text-6xl font-black leading-tight drop-shadow-2xl tracking-tighter"
                  >
                    Nhà Thuốc <br />
                    <span className="bg-gradient-to-r from-emerald-300 to-teal-200 bg-clip-text text-transparent italic">
                      BENZEN PHARMACY
                    </span>
                  </motion.h1>

                  <motion.p
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                    className="text-xl text-gray-200 drop-shadow-md max-w-md font-medium leading-relaxed"
                  >
                    Chăm sóc sức khỏe toàn diện với tiêu chuẩn chất lượng hàng đầu và tận tâm trong từng tư vấn.
                  </motion.p>

                  <motion.div
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.8, duration: 0.6 }}
                    className="flex gap-4 mt-8"
                  >
                    <button className="px-8 py-4 bg-emerald-600 text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-emerald-500 transition-all duration-300 hover:scale-105 active:scale-95 shadow-2xl shadow-emerald-500/20">
                      Khám phá ngay
                    </button>
                    <button className="px-8 py-4 bg-white/10 backdrop-blur-md text-white font-black text-xs uppercase tracking-widest rounded-xl hover:bg-white/20 transition-all duration-300 border border-white/20 hover:scale-105 active:scale-95">
                      Tư vấn miễn phí
                    </button>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )
        ))}
      </AnimatePresence>

      {/* Navigation Buttons */}
      <button
        onClick={prev}
        className="absolute top-1/2 left-6 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/30 border border-white/30 flex items-center justify-center shadow-xl transition-all duration-300 z-10 hover:scale-110 active:scale-95 group"
        aria-label="Previous slide"
      >
        <ChevronLeft size={28} className="group-hover:-translate-x-1 transition-transform" />
      </button>

      <button
        onClick={next}
        className="absolute top-1/2 right-6 -translate-y-1/2 w-12 h-12 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/30 border border-white/30 flex items-center justify-center shadow-xl transition-all duration-300 z-10 hover:scale-110 active:scale-95 group"
        aria-label="Next slide"
      >
        <ChevronRight size={28} className="group-hover:translate-x-1 transition-transform" />
      </button>

      {/* Dots Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center space-x-3">
        {slides.map((_, index) => (
          <button
            key={index}
            onClick={() => goTo(index)}
            className={`group flex flex-col items-center transition-all duration-300 ${index === activeIndex ? 'scale-110' : 'opacity-70 hover:opacity-100'
              }`}
          >
            <div className={`w-3 h-3 rounded-full transition-all duration-300 ${index === activeIndex
              ? 'bg-emerald-400 shadow-lg shadow-emerald-400/50'
              : 'bg-white/60 group-hover:bg-white'
              }`} />
            <div className={`mt-1 w-2 h-0.5 rounded-full transition-all duration-300 ${index === activeIndex
              ? 'bg-emerald-300 w-6'
              : 'bg-transparent group-hover:bg-white/40'
              }`} />
          </button>
        ))}
      </div>

      {/* Slide Counter */}
      <div className="absolute bottom-8 right-8 bg-black/40 backdrop-blur-sm text-white px-4 py-2 rounded-full text-sm font-medium">
        <span className="text-emerald-300 font-bold">{activeIndex + 1}</span>
        <span className="mx-1">/</span>
        <span>{slides.length}</span>
      </div>

      {/* Pause Indicator */}
      {
        paused && (
          <div className="absolute top-6 right-6 bg-black/40 backdrop-blur-sm text-white px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 animate-pulse">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full"></div>
            Đang tạm dừng
          </div>
        )
      }
    </div >
  );
}