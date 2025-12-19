"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { FaTag, FaFire, FaPercentage } from "react-icons/fa";
import useProducts from "@/hooks/useProducts";
import useCartActions from "@/hooks/useCartActions";
import MiniCart from "@/components/carts/MiniCart";

const SmartImage = ({ src, alt, className = "" }: any) => {
    const [currentSrc, setCurrentSrc] = useState(src);

    const handleError = () => {
        const fallbacks = [
            `/images/${src?.split('/').pop()}`,
            src?.replace('localhost:5000/images/', 'localhost:3000/images/'),
            "/images/default-product.png",
        ];

        for (const fallback of fallbacks) {
            if (fallback !== currentSrc) {
                const testImg = new Image();
                testImg.onload = () => setCurrentSrc(fallback);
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

const PromotionContent = () => {
    const { products, loading } = useProducts();
    const { handleAddToCart, showMiniCart, addedProduct, closeMiniCart } = useCartActions();

    const [discountedProducts, setDiscountedProducts] = useState<any[]>([]);

    useEffect(() => {
        if (!products) return;
        const filtered = products.filter((p: any) => p.discount > 0);
        setDiscountedProducts(filtered);
    }, [products]);

    return (
        <div className="bg-white min-h-screen">
            {/* Promo Banner */}
            <div className="bg-gradient-to-r from-red-600 to-orange-500 text-white py-12">
                <div className="container mx-auto px-4 text-center">
                    <div className="inline-flex items-center gap-2 bg-white/20 px-4 py-1 rounded-full text-sm font-bold mb-4 backdrop-blur-sm">
                        <FaFire /> ƯU ĐÃI THÁNG 12
                    </div>
                    <h1 className="text-4xl md:text-5xl font-extrabold mb-4">Đại Tiệc Khuyến Mãi</h1>
                    <p className="text-xl opacity-90 max-w-2xl mx-auto mb-8 text-orange-50">
                        Giảm giá lên đến 50% cho hàng ngàn sản phẩm chăm sóc sức khỏe và làm đẹp.
                    </p>
                    <div className="flex justify-center gap-4">
                        <div className="bg-white text-red-600 px-6 py-3 rounded-2xl font-bold shadow-lg">Mã: BENZEN50K</div>
                        <div className="bg-white text-red-600 px-6 py-3 rounded-2xl font-bold shadow-lg">Mã: FREESHIP</div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12">
                <div className="flex items-center gap-3 mb-8 border-b pb-4">
                    <div className="p-3 bg-red-100 text-red-600 rounded-xl">
                        <FaPercentage size={24} />
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">Sản phẩm đang giảm giá</h2>
                        <p className="text-gray-500">Chớp ngay deal hời, bảo vệ sức khỏe cả gia đình.</p>
                    </div>
                </div>

                <MiniCart show={showMiniCart} onClose={closeMiniCart} product={addedProduct} />

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {[...Array(10)].map((_, i) => (
                            <div key={i} className="bg-white rounded-xl h-[350px] animate-pulse"></div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                        {discountedProducts.length > 0 ? (
                            discountedProducts.map((p: any) => {
                                const discountedPrice = p.price * (1 - p.discount / 100);
                                return (
                                    <div key={p._id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col group">

                                        <Link href={`/product/${p._id}`} className="relative pt-4 px-4 flex justify-center bg-gray-50/30 group-hover:bg-gray-100/50 transition-colors h-[200px]">
                                            <SmartImage
                                                src={p.image}
                                                alt={p.name}
                                                className="w-full h-full object-contain mix-blend-multiply group-hover:scale-110 transition-transform duration-300"
                                            />
                                            <span className="absolute top-2 left-2 bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full shadow-lg animate-pulse">
                                                -{p.discount}%
                                            </span>
                                        </Link>

                                        <div className="p-4 flex flex-col flex-grow">
                                            <Link href={`/product/${p._id}`} title={p.name}>
                                                <h3 className="text-sm font-semibold text-gray-800 hover:text-red-600 line-clamp-2 mb-1 min-h-[40px]">
                                                    {p.name}
                                                </h3>
                                            </Link>

                                            <div className="mt-auto">
                                                <div className="text-xs text-gray-400 line-through mb-1">
                                                    {p.price?.toLocaleString()}đ
                                                </div>
                                                <div className="flex items-end gap-2 mb-3">
                                                    <p className="text-red-600 font-bold text-lg">
                                                        {discountedPrice?.toLocaleString()}đ
                                                    </p>
                                                    <p className="text-xs text-gray-500 mb-1">/ {p.unit}</p>
                                                </div>

                                                <button
                                                    onClick={() => handleAddToCart(p, true)}
                                                    className="w-full py-2 rounded-lg bg-red-600 text-white text-sm font-bold hover:bg-red-700 transition-all shadow-sm active:scale-95"
                                                >
                                                    Mua ngay
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        ) : (
                            <div className="col-span-full py-20 text-center text-gray-500">
                                Hiện tại chưa có sản phẩm khuyến mãi nào. Vui lòng quay lại sau!
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default function PromotionsPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}>
            <PromotionContent />
        </Suspense>
    );
}
