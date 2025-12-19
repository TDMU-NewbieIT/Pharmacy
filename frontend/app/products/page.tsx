"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Filter, Search } from "lucide-react";
import useProducts from "@/hooks/useProducts";
import useCartActions from "@/hooks/useCartActions";
import MiniCart from "@/components/carts/MiniCart";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

const SmartImage = ({ src, alt, className = "" }: any) => {
    const [currentSrc, setCurrentSrc] = useState(src);

    const handleError = () => {
        const fallbacks = [
            `/images/${src.split('/').pop()}`,
            src.replace('localhost:5000/images/', 'localhost:3000/images/'),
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

const ProductsContent = () => {
    const { products, loading } = useProducts();
    const { handleAddToCart, showMiniCart, addedProduct, closeMiniCart } = useCartActions();
    const searchParams = useSearchParams();
    const categoryParam = searchParams.get("category");
    const [filteredProducts, setFilteredProducts] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState("");

    // Combined filter for search and category
    useEffect(() => {
        if (!products) return;

        let filtered = [...products];

        // Filter by category if present in URL
        if (categoryParam) {
            filtered = filtered.filter((p: any) =>
                p.category === categoryParam ||
                (p.category && p.category.toLowerCase() === categoryParam.toLowerCase())
            );
        }

        // Filter by search term
        if (searchTerm.trim()) {
            const lower = searchTerm.toLowerCase();
            filtered = filtered.filter((p: any) =>
                p.name.toLowerCase().includes(lower) ||
                (p.desc && p.desc.toLowerCase().includes(lower))
            );
        }

        setFilteredProducts(filtered);
    }, [searchTerm, products, categoryParam]);

    return (
        <div className="bg-gray-50 min-h-screen py-10">
            <div className="max-w-[1240px] mx-auto px-4 md:px-6">
                <MiniCart show={showMiniCart} onClose={closeMiniCart} product={addedProduct} />

                <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
                    <h1 className="text-3xl font-bold text-gray-900">
                        {categoryParam ? categoryParam : "Tất cả sản phẩm"}
                    </h1>

                    {/* Search Bar */}
                    <div className="relative w-full md:w-96">
                        <input
                            type="text"
                            placeholder="Tìm kiếm thuốc, thực phẩm chức năng..."
                            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    </div>
                </div>

                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {[...Array(10)].map((_, i) => (
                            <div key={i} className="bg-white rounded-xl h-[350px] animate-pulse"></div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
                        {filteredProducts.length > 0 ? (
                            filteredProducts.map((p: any) => (
                                <div key={p._id} className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all duration-300 border border-gray-100 overflow-hidden flex flex-col group">

                                    <Link href={`/product/${p._id}`} className="relative pt-4 px-4 flex justify-center bg-gray-50/30 group-hover:bg-gray-100/50 transition-colors h-[200px]">
                                        <SmartImage
                                            src={p.image}
                                            alt={p.name}
                                            className="w-full h-full object-contain mix-blend-multiply group-hover:scale-110 transition-transform duration-300"
                                        />
                                        {p.discount > 0 && (
                                            <span className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow-sm">
                                                -{p.discount}%
                                            </span>
                                        )}
                                    </Link>

                                    <div className="p-4 flex flex-col flex-grow">
                                        <Link href={`/product/${p._id}`} title={p.name}>
                                            <h3 className="text-sm font-semibold text-gray-800 hover:text-green-600 line-clamp-2 mb-1 min-h-[40px]">
                                                {p.name}
                                            </h3>
                                        </Link>

                                        <p className="text-xs text-gray-500 line-clamp-2 mb-3 min-h-[32px]">
                                            {p.desc}
                                        </p>

                                        <div className="mt-auto">
                                            <div className="flex items-end gap-2 mb-3">
                                                <p className="text-green-700 font-bold text-lg">
                                                    {p.price?.toLocaleString()}đ
                                                </p>
                                                <p className="text-xs text-gray-500 mb-1">/ {p.unit}</p>
                                            </div>

                                            <button
                                                onClick={() => handleAddToCart(p, true)}
                                                className="w-full py-2 rounded-lg border border-green-600 text-green-600 text-sm font-semibold hover:bg-green-600 hover:text-white transition-all shadow-sm active:scale-95"
                                            >
                                                Thêm vào giỏ
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="col-span-full py-20 text-center text-gray-500">
                                Không tìm thấy sản phẩm nào phù hợp.
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default function ProductsPage() {
    return (
        <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Đang tải...</div>}>
            <ProductsContent />
        </Suspense>
    );
}
