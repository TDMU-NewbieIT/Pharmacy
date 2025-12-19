"use client";

import React, { useState } from "react";
import { FaHeartbeat, FaStethoscope, FaBriefcaseMedical, FaAngleRight, FaSearch, FaStar } from "react-icons/fa";
import Link from "next/link";
import useArticles from "@/hooks/useArticles";

export default function HealthGuidePage() {
    const { articles, loading, reload } = useArticles();
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");

    const handleCategoryClick = (category: string | null) => {
        setSelectedCategory(category === "Tất cả" ? null : category);
        reload({ category: category === "Tất cả" ? undefined : (category || undefined) });
    };

    const filteredArticles = articles.filter(a =>
        a.title.toLowerCase().includes(searchQuery.toLowerCase())
    );


    const categories = [
        "Tất cả",
        "Kiến thức thuốc",
        "Tra cứu bệnh",
        "Dinh dưỡng & Làm đẹp",
        "Sức khỏe mẹ và bé",
        "Cung cấp ý kiến chuyên gia"
    ];

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header section */}
            <div className="bg-white border-b">
                <div className="container mx-auto px-4 py-12">
                    <h1 className="text-4xl font-bold text-gray-900 mb-2">Bệnh & Góc sức khỏe</h1>
                    <p className="text-gray-500 text-lg">Cung cấp kiến thức y tế tin cậy và lời khuyên hữu ích cho cuộc sống khỏe mạnh.</p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-12">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Main Feed */}
                    <div className="lg:w-2/3 space-y-8">
                        {/* Search Bar */}
                        <div className="relative mb-8">
                            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Tìm kiếm bài viết..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-12 pr-4 py-4 bg-white rounded-2xl border border-gray-100 shadow-sm focus:ring-2 focus:ring-green-500 outline-none transition-all"
                            />
                        </div>

                        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
                            <FaHeartbeat className="text-red-500" /> Bài viết mới nhất
                        </h2>


                        {loading ? (
                            <div className="space-y-6">
                                {[...Array(3)].map((_, i) => (
                                    <div key={i} className="bg-white rounded-2xl h-48 animate-pulse shadow-sm"></div>
                                ))}
                            </div>
                        ) : filteredArticles.length > 0 ? (
                            filteredArticles.map((a, i) => (

                                <Link
                                    href={`/health-guide/${a._id}`}
                                    key={a._id}
                                    className="bg-white rounded-2xl shadow-sm overflow-hidden flex flex-col md:flex-row hover:shadow-md transition-shadow group cursor-pointer"
                                >
                                    <div className="md:w-1/3 relative overflow-hidden bg-gray-100 flex items-center justify-center min-h-[150px]">
                                        <img
                                            src={a.image || "/images/pharmacy1.jpg"}
                                            alt={a.title}
                                            className="aspect-video md:aspect-square w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                            onError={(e: any) => {
                                                e.target.src = "/images/pharmacy3.jpg";
                                                e.target.onerror = null;
                                            }}
                                        />
                                    </div>
                                    <div className="p-6 md:w-2/3 flex flex-col">
                                        <div className="flex items-center justify-between mb-2">
                                            <span className="text-green-600 text-sm font-bold px-2 py-1 bg-green-50 rounded inline-block w-fit">{a.category}</span>
                                            <div className="flex items-center gap-1 text-yellow-500 text-xs font-bold">
                                                <FaStar />
                                                <span>{a.comments?.length > 0 ? (a.comments.reduce((acc: any, c: any) => acc + c.rating, 0) / a.comments.length).toFixed(1) : "5.0"}</span>
                                            </div>
                                        </div>
                                        <h3 className="text-xl font-bold mb-3 group-hover:text-green-600 transition-colors line-clamp-2">{a.title}</h3>
                                        <p className="text-gray-600 mb-4 line-clamp-3 text-sm">{a.desc}</p>
                                        <div className="mt-auto flex items-center justify-between">
                                            <span className="text-xs text-gray-500">Tác giả: {a.author}</span>
                                            <span className="flex items-center gap-1 text-green-700 font-bold group-hover:gap-2 transition-all">
                                                Đọc tiếp <FaAngleRight />
                                            </span>
                                        </div>
                                    </div>
                                </Link>
                            ))
                        ) : (
                            <div className="bg-white rounded-2xl p-12 text-center text-gray-500">
                                Không tìm thấy bài viết nào trong danh mục này.
                            </div>
                        )}
                    </div>

                    {/* Sidebar */}
                    <div className="lg:w-1/3 space-y-8">
                        <div className="bg-white rounded-2xl p-6 shadow-sm">
                            <h3 className="text-xl font-bold mb-4 border-b pb-2">Danh mục kiến thức</h3>
                            <ul className="space-y-3">
                                {categories.map((cat, i) => (
                                    <li
                                        key={i}
                                        onClick={() => handleCategoryClick(cat)}
                                        className={`flex items-center justify-between group cursor-pointer p-2 rounded-lg transition-colors ${selectedCategory === cat || (cat === "Tất cả" && !selectedCategory) ? "bg-green-50 text-green-700" : "hover:bg-gray-50"}`}
                                    >
                                        <span className={`text-gray-700 group-hover:text-green-600 ${selectedCategory === cat || (cat === "Tất cả" && !selectedCategory) ? "font-bold text-green-700" : ""}`}>{cat}</span>
                                        <FaAngleRight className={`text-gray-300 group-hover:text-green-600 ${selectedCategory === cat || (cat === "Tất cả" && !selectedCategory) ? "text-green-600" : ""}`} />
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <div className="bg-green-700 text-white rounded-2xl p-6 shadow-lg">
                            <FaStethoscope size={32} className="mb-4 text-green-300" />
                            <h3 className="text-xl font-bold mb-2">Cần tư vấn y tế?</h3>
                            <p className="text-green-100 mb-4">Kết nối ngay với dược sĩ của chúng tôi qua Chat hoặc Hotline để được hỗ trợ chuyên môn.</p>
                            <Link href="/support" className="block text-center bg-white text-green-700 font-bold py-3 rounded-xl hover:bg-green-50 transition-colors">
                                Chat với dược sĩ
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

