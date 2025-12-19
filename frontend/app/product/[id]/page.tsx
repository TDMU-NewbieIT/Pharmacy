"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Minus, Plus, ShoppingCart, Star, X, Check, Truck, ShieldCheck, ChevronLeft, ChevronRight } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import useProducts from "@/hooks/useProducts";
import useAuth from "@/hooks/useAuth";
import useCartActions from "@/hooks/useCartActions";
import useProductReviews from "@/hooks/useProductReviews";
import MiniCart from "@/components/carts/MiniCart";
import { getProductFallback } from "@/data/fallback_product_details";
import GlobalLoader from "@/components/ui/GlobalLoader";
import { motion, AnimatePresence, useScroll, useTransform } from "framer-motion";

interface Product {
  _id: string;
  id: number;
  name: string;
  desc: string;
  price: number;
  image: string | string[];
  unit: string;
  discount: number;
  quantity?: number;
  usage?: string;
  doctorAdvice?: string;
  indicators?: string[];
  ingredients?: string[];
  manufacturer?: string;
  country?: string;
}

interface CommentItem {
  id?: string;
  name: string;
  phone?: string;
  text: string;
  createdAt?: string | Date;
  _local?: boolean;
}

// Component cho sản phẩm liên quan
function RelatedProductCard({ product, onAddToCart }: { product: any; onAddToCart: (p: any) => Promise<boolean> }) {
  const imageSrc = Array.isArray(product.image) ? product.image[0] : product.image;

  return (
    <motion.div
      whileHover={{ y: -8 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className="bg-white rounded-[2rem] shadow-xl shadow-slate-200/40 hover:shadow-2xl hover:shadow-emerald-200/40 transition-shadow duration-500 border border-slate-50 overflow-hidden group h-full flex flex-col relative"
    >
      <div className="relative pt-6 px-6 flex justify-center bg-slate-50/50 group-hover:bg-white transition-colors h-48 overflow-hidden">
        <Link href={`/product/${product._id}`} className="w-full flex justify-center">
          <motion.img
            whileHover={{ scale: 1.1 }}
            transition={{ duration: 0.6 }}
            src={imageSrc}
            alt={product.name}
            className="w-full h-36 object-contain mix-blend-multiply cursor-pointer"
          />
        </Link>
        {product.discount > 0 && (
          <span className="absolute top-4 left-4 bg-rose-500 text-white text-[10px] font-black px-3 py-1.5 rounded-full shadow-lg shadow-rose-200 uppercase tracking-widest z-10">
            -{product.discount}%
          </span>
        )}

        {/* Quick Add Button on Hover */}
        <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 z-20">
          <button
            onClick={(e) => {
              e.preventDefault();
              onAddToCart(product);
            }}
            className="w-full bg-emerald-600 text-white h-10 rounded-xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-200 hover:bg-emerald-700 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <ShoppingCart size={14} /> THÊM NHANH
          </button>
        </div>
      </div>

      <div className="p-6 flex-1 flex flex-col">
        <div className="flex-1 mb-4">
          <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{product.unit || "Sản phẩm"}</div>
          <Link href={`/product/${product._id}`}>
            <h4 className="text-sm font-black text-slate-800 line-clamp-2 leading-relaxed hover:text-emerald-600 transition-colors uppercase tracking-tight">
              {product.name}
            </h4>
          </Link>
        </div>

        <div className="flex items-center justify-between mt-auto">
          <div className="flex flex-col">
            <span className="text-lg font-black text-emerald-600">
              {product.price?.toLocaleString()}đ
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Check size={18} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  // Data State
  const [product, setProduct] = useState<Product | null>(null);
  const [activeImage, setActiveImage] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [recentProducts, setRecentProducts] = useState<Product[]>([]); // New state
  const [showStickyBar, setShowStickyBar] = useState(false);
  const scrollRef = React.useRef<HTMLDivElement>(null); // New ref
  const API_ORIGIN = "http://localhost:5000";

  // Hooks
  const { products: relatedProducts } = useProducts();
  const { user } = useAuth();
  const { handleAddToCart, showMiniCart, addedProduct, closeMiniCart } = useCartActions();
  const { reviews, stats, submitting, submitReview } = useProductReviews(id as string);

  // Review State
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reviewName, setReviewName] = useState("");
  const [reviewPhone, setReviewPhone] = useState("");
  const [reviewEmail, setReviewEmail] = useState("");

  // Tab State - Prioritize 'cong-dung' as requested
  const [selectedTab, setSelectedTab] = useState<'tham-phan' | 'cong-dung' | 'cach-dung' | 'tac-dung-phu' | 'luu-y' | 'bao-quan'>('cong-dung');

  useEffect(() => {
    if (!id) return;
    const fetchProduct = async () => {
      setLoading(true);
      try {
        // Try multiple URL patterns to be safe
        const urls = [
          `${API_ORIGIN}/api/products/id/${id}`,
          `${API_ORIGIN}/api/products/${id}`,
          `${API_ORIGIN}/api/product/${id}`
        ];

        let data = null;
        for (const url of urls) {
          try {
            const res = await fetch(url, { cache: "no-store" });
            if (res.ok) {
              data = await res.json();
              break;
            }
          } catch (e) { continue; }
        }

        if (data) {
          // Merge with fallback data if fields are missing
          const fallback = getProductFallback(data.name || "");
          const enrichedData = {
            ...data,
            indicators: (data.indicators && data.indicators.length > 0) ? data.indicators : fallback.indicators,
            ingredients: (data.ingredients && data.ingredients.length > 0) ? data.ingredients : fallback.ingredients,
            usage: data.usage || fallback.usage,
            doctorAdvice: data.doctorAdvice || fallback.doctorAdvice
          };

          setProduct(enrichedData);
          // Initialize active image
          const imgs = Array.isArray(enrichedData.image) ? enrichedData.image : [enrichedData.image];
          setActiveImage(imgs[0] || "");
          setError(null);
        } else {
          setError("Không tìm thấy thông tin sản phẩm.");
        }
      } catch (err) {
        setError("Lỗi kết nối máy chủ.");
      } finally {
        setLoading(false);
      }
    };

    fetchProduct();
  }, [id]);

  useEffect(() => {
    const handleScroll = () => {
      setShowStickyBar(window.scrollY > 600);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Logic for Recently Viewed Products
  useEffect(() => {
    if (!product) return;
    try {
      const history = JSON.parse(localStorage.getItem('recent_products') || '[]');
      const filtered = history.filter((p: Product) => p._id !== product._id);
      const updated = [product, ...filtered].slice(0, 20);
      localStorage.setItem('recent_products', JSON.stringify(updated));
      setRecentProducts(filtered);
    } catch (e) {
      console.error("Local storage error", e);
    }
  }, [product]);

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const container = scrollRef.current;
      const scrollAmount = container.clientWidth;
      const targetScroll = direction === 'left'
        ? container.scrollLeft - scrollAmount
        : container.scrollLeft + scrollAmount;
      container.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (user) {
      setReviewName(user?.name || "");
      setReviewPhone(user?.phone || "");
    }
  }, [user]);

  const addToCart = async (buyNow = false) => {
    if (!product) return;

    for (let i = 0; i < quantity; i++) {
      const isLast = i === quantity - 1;
      await handleAddToCart(product, isLast && !buyNow);
    }

    if (buyNow) {
      router.push('/cart');
    }
  };

  const handleSubmitReview = async () => {
    if (!user) {
      toast.error("Vui lòng đăng nhập để đánh giá sản phẩm");
      return;
    }
    const success = await submitReview({
      name: reviewName || user.name,
      phone: reviewPhone,
      email: reviewEmail,
      rating: reviewRating,
      title: reviewTitle,
      text: reviewText,
    });

    if (success) {
      setShowReviewModal(false);
      toast.success("Đánh giá của bạn đã được gửi!");
      setReviewRating(5);
      setReviewTitle("");
      setReviewText("");
    }
  };

  if (loading) return <GlobalLoader />;

  if (error || !product) return (
    <div className="text-center py-20">
      <div className="text-red-500 mb-4 text-xl">⚠️ {error || "Sản phẩm không tồn tại"}</div>
      <Link href="/" className="text-blue-600 hover:underline">Quay về trang chủ</Link>
    </div>
  );

  const images: string[] = Array.isArray(product.image) ? product.image : (product.image ? [product.image] : []);

  return (
    <div className="bg-gray-50 min-h-screen pb-20">
      <div className="max-w-[1240px] mx-auto px-4 md:px-6 py-6">
        <Toaster position="top-center" />
        <MiniCart show={showMiniCart} product={addedProduct} onClose={closeMiniCart} />

        {/* Breadcrumb */}
        <motion.nav
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-8 flex items-center gap-3"
        >
          <Link href="/" className="hover:text-emerald-600 transition-colors">TRANG CHỦ</Link>
          <ChevronRight size={10} />
          <Link href="/products" className="hover:text-emerald-600 transition-colors">SẢN PHẨM</Link>
          <ChevronRight size={10} />
          <span className="text-slate-900 truncate max-w-[300px]">{product.name}</span>
        </motion.nav>

        {/* --- MAIN PRODUCT SECTION --- */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.06)] border border-slate-50 p-8 md:p-12"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-20">

            {/* LEFT: IMAGE GALLERY */}
            <div className="md:col-span-5 lg:col-span-12 xl:col-span-5">
              <div className="relative bg-slate-50/50 rounded-[2rem] border border-slate-100 p-8 mb-6 flex items-center justify-center h-[400px] md:h-[500px] group overflow-hidden">
                {product.discount > 0 && (
                  <div className="absolute top-6 left-6 bg-rose-500 text-white text-[10px] font-black px-4 py-2 rounded-full shadow-xl shadow-rose-200 z-10 uppercase tracking-widest">
                    -{product.discount}% OFF
                  </div>
                )}
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeImage}
                    initial={{ opacity: 0, scale: 0.9, rotateY: 10 }}
                    animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                    exit={{ opacity: 0, scale: 1.1, rotateY: -10 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    src={activeImage}
                    alt={product.name}
                    className="w-full h-full object-contain mix-blend-multiply"
                  />
                </AnimatePresence>
              </div>

              {/* Thumbnails */}
              {images.length > 1 && (
                <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide px-2">
                  {images.map((src, i) => (
                    <motion.button
                      key={i}
                      whileHover={{ y: -5 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setActiveImage(src)}
                      className={`flex-shrink-0 w-24 h-24 p-3 rounded-2xl border-2 transition-all duration-300 ${activeImage === src
                        ? 'border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-100'
                        : 'border-transparent bg-slate-50 opacity-60 hover:opacity-100 hover:bg-white hover:border-slate-200'
                        }`}
                    >
                      <img src={src} alt="Thumbnail" className="w-full h-full object-contain mix-blend-multiply" />
                    </motion.button>
                  ))}
                </div>
              )}
            </div>

            {/* RIGHT: INFO & ACTIONS */}
            <div className="md:col-span-7 lg:col-span-8">
              <div className="h-full flex flex-col">
                <h1 className="text-2xl md:text-3xl font-bold text-gray-900 leading-tight mb-2">
                  {product.name}
                </h1>

                <div className="flex items-center gap-4 mb-6">
                  <div className="flex text-yellow-400 text-sm">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} className={i < Math.round(stats.averageRating) ? "fill-current" : "text-gray-300"} />
                    ))}
                  </div>
                  <span className="text-sm text-blue-600 hover:underline cursor-pointer">
                    {stats.totalReviews} đánh giá
                  </span>
                  <span className="text-gray-300">|</span>
                  <span className="text-sm text-green-600 font-medium flex items-center gap-1">
                    <ShieldCheck size={16} /> Chính hãng 100%
                  </span>
                </div>

                <div className="bg-gray-50 rounded-xl p-5 mb-6">
                  <div className="flex items-end gap-3 mb-2">
                    <span className="text-4xl font-bold text-green-700">
                      {product.price?.toLocaleString()}đ
                    </span>
                    <span className="text-gray-500 font-medium mb-1.5">
                      / {product.unit}
                    </span>
                  </div>
                  {product.discount > 0 && (
                    <p className="text-sm text-gray-500">
                      Giá gốc: <span className="line-through">{(product.price * (1 + product.discount / 100)).toLocaleString()}đ</span>
                      <span className="text-red-500 ml-2">(Tiết kiệm {product.discount}%)</span>
                    </p>
                  )}
                </div>

                <div className="mt-auto">
                  <div className="flex flex-wrap items-end gap-6 mb-6">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Số lượng</label>
                      <div className="flex items-center border border-gray-300 rounded-lg bg-white w-fit">
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-green-600 rounded-l-lg transition-colors"
                        >
                          <Minus size={18} />
                        </button>
                        <input
                          value={quantity}
                          readOnly
                          className="w-12 text-center font-bold text-gray-800 border-x border-gray-100 focus:outline-none"
                        />
                        <button
                          onClick={() => setQuantity(quantity + 1)}
                          className="w-10 h-10 flex items-center justify-center text-gray-500 hover:bg-gray-100 hover:text-green-600 rounded-r-lg transition-colors"
                        >
                          <Plus size={18} />
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => addToCart(false)}
                      className="flex-1 bg-white border-2 border-green-600 text-green-700 py-3.5 rounded-xl font-bold text-base hover:bg-green-50 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
                    >
                      <ShoppingCart size={20} />
                      Thêm vào giỏ
                    </button>
                    <button
                      onClick={() => addToCart(true)}
                      className="flex-1 bg-green-600 text-white py-3.5 rounded-xl font-bold text-base shadow-lg shadow-green-200 hover:bg-green-700 hover:shadow-green-300 transition-all active:scale-[0.98]"
                    >
                      Mua ngay
                    </button>
                  </div>

                  {/* Policy */}
                  <div className="mt-6 grid grid-cols-2 gap-4 text-xs md:text-sm text-gray-600 border-t pt-4">
                    <div className="flex items-center gap-2">
                      <Truck size={18} className="text-green-600" />
                      <span>Giao hàng toàn quốc</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Check size={18} className="text-green-600" />
                      <span>Cam kết chất lượng</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* --- DETAILED INFO SECTION --- */}
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-4 gap-8">

          {/* Sidebar Nav (Desktop) */}
          <div className="hidden lg:block lg:col-span-1">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden sticky top-24">
              <div className="p-4 bg-gray-50 border-b border-gray-100 font-bold text-gray-800">
                Nội dung chính
              </div>
              <div className="flex flex-col">
                {[
                  { key: 'tham-phan', label: 'Thành phần' },
                  { key: 'cong-dung', label: 'Công dụng' },
                  { key: 'cach-dung', label: 'Cách dùng' },
                  { key: 'tac-dung-phu', label: 'Tác dụng phụ' },
                  { key: 'luu-y', label: 'Lưu ý & Bảo quản' },
                ].map((item: any) => (
                  <button
                    key={item.key}
                    onClick={() => setSelectedTab(item.key)}
                    className={`text-left px-4 py-3 text-sm font-medium border-l-4 transition-all hover:bg-gray-50 ${selectedTab === item.key
                      ? 'border-green-600 text-green-700 bg-green-50/50'
                      : 'border-transparent text-gray-600'
                      }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="lg:col-span-3 space-y-8">
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-4 pb-2 border-b">Thông tin sản phẩm</h3>
              <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                <p className="mb-4">{product.desc || product.name}</p>

                <div className="space-y-8 mt-8">
                  {/* Thanh phan */}
                  <div id="tham-phan" className={`scroll-mt-24 ${selectedTab === 'tham-phan' ? 'block' : 'hidden lg:block'}`}>
                    <h4 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="w-1 h-6 bg-green-600 rounded-full"></span> Thành phần
                    </h4>
                    {product.ingredients && product.ingredients.length > 0 ? (
                      <div className="bg-gray-50 rounded-lg overflow-hidden border">
                        <table className="w-full text-sm">
                          <thead className="bg-gray-100">
                            <tr>
                              <th className="text-left px-4 py-3 font-semibold text-gray-700">Tên thành phần</th>
                              <th className="text-left px-4 py-3 font-semibold text-gray-700">Hàm lượng</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-200">
                            {product.ingredients.map((ing, i) => (
                              <tr key={i} className="bg-white hover:bg-gray-50">
                                <td className="px-4 py-3 font-medium text-gray-800">
                                  {typeof ing === 'string' ? ing : (ing as any).name}
                                </td>
                                <td className="px-4 py-3 text-gray-600">{typeof ing === 'string' ? '' : (ing as any).amount || ''}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p className="text-gray-500 italic">Đang cập nhật...</p>
                    )}
                  </div>

                  {/* Cong dung */}
                  <div id="cong-dung" className={`scroll-mt-24 ${selectedTab === 'cong-dung' ? 'block' : 'hidden lg:block'}`}>
                    <h4 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="w-1 h-6 bg-green-600 rounded-full"></span> Công dụng
                    </h4>
                    <div className="text-gray-700 bg-blue-50/50 p-4 rounded-lg border border-blue-100">
                      {product.indicators && product.indicators.length > 0
                        ? <ul className="list-disc pl-5 space-y-1">{product.indicators.map((ind, i) => <li key={i}>{ind}</li>)}</ul>
                        : "Đang cập nhật..."}
                    </div>
                  </div>

                  {/* Cach dung */}
                  <div id="cach-dung" className={`scroll-mt-24 ${selectedTab === 'cach-dung' ? 'block' : 'hidden lg:block'}`}>
                    <h4 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="w-1 h-6 bg-green-600 rounded-full"></span> Cách dùng
                    </h4>
                    <p className="text-gray-700">{product.usage || "Đọc kỹ hướng dẫn sử dụng trước khi dùng."}</p>
                  </div>

                  {/* Luu y & Bao quan */}
                  <div id="luu-y" className={`scroll-mt-24 ${selectedTab === 'luu-y' ? 'block' : 'hidden lg:block'}`}>
                    <h4 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                      <span className="w-1 h-6 bg-green-600 rounded-full"></span> Lưu ý & Bảo quản
                    </h4>
                    <div className="space-y-4">
                      <div>
                        <strong className="block text-gray-800 text-sm mb-1">Lưu ý:</strong>
                        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                          <li>Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh.</li>
                          <li>Không dùng cho người mẫn cảm với bất kỳ thành phần nào của sản phẩm.</li>
                          {product.doctorAdvice && <li>{product.doctorAdvice}</li>}
                        </ul>
                      </div>
                      <div>
                        <strong className="block text-gray-800 text-sm mb-1">Bảo quản:</strong>
                        <p className="text-sm text-gray-700">Nơi khô ráo, thoáng mát, tránh ánh nắng trực tiếp.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* REVIEWS SECTION */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Đánh giá sản phẩm</h3>
                <button
                  onClick={() => setShowReviewModal(true)}
                  className="bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition"
                >
                  Viết đánh giá
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-8">
                <div className="md:w-1/3 flex flex-col items-center justify-center bg-gray-50 rounded-xl p-6">
                  <div className="text-5xl font-bold text-gray-800 mb-2">{stats.averageRating.toFixed(1)}</div>
                  <div className="flex text-yellow-400 mb-2">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={20} className={i < Math.round(stats.averageRating) ? "fill-current" : "text-gray-300"} />
                    ))}
                  </div>
                  <p className="text-sm text-gray-500">{stats.totalReviews} nhận xét</p>
                </div>

                <div className="md:w-2/3 space-y-4">
                  {reviews.length > 0 ? (
                    reviews.map((rv, idx) => (
                      <div key={idx} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <p className="font-semibold text-gray-800 text-sm">{rv.name}</p>
                            <div className="flex text-yellow-400 text-xs mt-0.5">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} size={12} className={i < rv.rating ? "fill-current" : "text-gray-200"} />
                              ))}
                            </div>
                          </div>
                          <span className="text-xs text-gray-400">
                            {rv.createdAt ? new Date(rv.createdAt).toLocaleDateString('vi-VN') : ''}
                          </span>
                        </div>
                        {rv.title && <p className="text-sm font-medium text-gray-800 mb-1">{rv.title}</p>}
                        <p className="text-sm text-gray-600 leading-snug">{rv.text}</p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-400 text-sm">Chưa có đánh giá nào cho sản phẩm này.</div>
                  )}
                </div>
              </div>
            </div>

            {recentProducts && recentProducts.length > 0 && (
              <div className="relative group mt-12">
                <h3 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-3">
                  <span className="w-1.5 h-8 bg-green-600 rounded-full"></span> Sản phẩm vừa xem
                </h3>

                <div className="relative">
                  {recentProducts.length > 5 && (
                    <>
                      <button
                        onClick={() => scrollCarousel('left')}
                        className="absolute -left-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white shadow-xl rounded-full flex items-center justify-center text-gray-700 hover:text-green-600 hover:scale-110 transition border border-gray-100 group-hover:flex"
                      >
                        <ChevronLeft size={28} />
                      </button>
                      <button
                        onClick={() => scrollCarousel('right')}
                        className="absolute -right-5 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white shadow-xl rounded-full flex items-center justify-center text-gray-700 hover:text-green-600 hover:scale-110 transition border border-gray-100 group-hover:flex"
                      >
                        <ChevronRight size={28} />
                      </button>
                    </>
                  )}

                  <div
                    ref={scrollRef}
                    className="flex gap-4 overflow-x-auto pb-4 px-1 snap-x snap-mandatory scrollbar-hide"
                    style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                  >
                    {recentProducts.map((p: any) => (
                      <div key={p._id} className="flex-none w-[calc(50%-8px)] md:w-[calc(20%-13px)] snap-start">
                        <RelatedProductCard product={p} onAddToCart={handleAddToCart} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL REVIEW */}
      <AnimatePresence>
        {showReviewModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden"
            >
              <div className="bg-gray-50 px-6 py-4 border-b flex justify-between items-center">
                <h3 className="font-bold text-lg text-gray-800">Đánh giá sản phẩm</h3>
                <button onClick={() => setShowReviewModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 max-h-[70vh] overflow-y-auto">
                <div className="flex flex-col items-center mb-6">
                  <p className="text-sm text-gray-500 mb-2">Bạn cảm thấy sản phẩm này thế nào?</p>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        onClick={() => setReviewRating(star)}
                        className="transition-transform hover:scale-110 focus:outline-none"
                      >
                        <Star
                          size={36}
                          className={`${star <= reviewRating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tiêu đề nhận xét</label>
                    <input
                      value={reviewTitle}
                      onChange={(e) => setReviewTitle(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                      placeholder="Ví dụ: Rất hài lòng, thuốc tốt..."
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nội dung chi tiết</label>
                    <textarea
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none min-h-[100px]"
                      placeholder="Chia sẻ thêm về trải nghiệm sử dụng sản phẩm..."
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Tên của bạn</label>
                      <input
                        value={reviewName}
                        onChange={(e) => setReviewName(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                      <input
                        value={reviewPhone}
                        onChange={(e) => setReviewPhone(e.target.value)}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 border-t bg-gray-50 flex justify-end gap-3">
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="px-5 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-200 rounded-lg transition"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={handleSubmitReview}
                  disabled={submitting}
                  className="px-5 py-2 text-sm font-bold text-white bg-green-600 hover:bg-green-700 rounded-lg shadow-sm transition disabled:opacity-70"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi nhận xét'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* STICKY PURCHASE BAR */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-t border-slate-100 p-4 shadow-[0_-20px_40px_rgba(0,0,0,0.05)] md:hidden"
          >
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-slate-50 p-2 overflow-hidden border border-slate-100">
                <img src={activeImage} alt={product.name} className="w-full h-full object-contain mix-blend-multiply" />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-black text-slate-800 truncate uppercase tracking-tight">{product.name}</h4>
                <p className="text-sm font-black text-emerald-600">{product.price?.toLocaleString()}đ</p>
              </div>
              <button
                onClick={() => addToCart(true)}
                className="flex-[1.5] bg-emerald-600 text-white h-12 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-emerald-200"
              >
                MUA NGAY
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: -100 }}
            animate={{ y: 0 }}
            exit={{ y: -100 }}
            className="fixed top-[88px] left-0 right-0 z-[60] bg-white/80 backdrop-blur-xl border-b border-slate-100 py-4 shadow-sm hidden md:block"
          >
            <div className="max-w-7xl mx-auto px-12 flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-14 h-14 rounded-2xl bg-slate-50 p-2 overflow-hidden border border-slate-100">
                  <img src={activeImage} alt={product.name} className="w-full h-full object-contain mix-blend-multiply" />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{product.name}</h4>
                  <div className="flex items-center gap-4 mt-1">
                    <p className="text-lg font-black text-emerald-600">{product.price?.toLocaleString()}đ</p>
                    <span className="text-[10px] font-bold text-slate-400">/ {product.unit}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <button
                  onClick={() => addToCart(false)}
                  className="px-8 py-3.5 bg-emerald-50 text-emerald-700 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-emerald-100 transition-all"
                >
                  THÊM GIỎ HÀNG
                </button>
                <button
                  onClick={() => addToCart(true)}
                  className="px-10 py-3.5 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all active:scale-95"
                >
                  MUA NGAY
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}