"use client";

import React, { useState } from "react";
import { FaMapMarkerAlt, FaPhoneAlt, FaClock, FaSearch, FaChevronRight } from "react-icons/fa";
import usePharmacies, { Pharmacy } from "@/hooks/usePharmacies";

export default function PharmaciesPage() {
    const { pharmacies, loading, search } = usePharmacies();
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedCity, setSelectedCity] = useState("Tất cả tỉnh thành");
    const [selectedStore, setSelectedStore] = useState<Pharmacy | null>(null);

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        search({ city: selectedCity === "Tất cả tỉnh thành" ? undefined : selectedCity, q: searchTerm });
    };

    const handleCityChange = (city: string) => {
        setSelectedCity(city);
        search({ city: city === "Tất cả tỉnh thành" ? undefined : city, q: searchTerm });
    };

    const cities = ["Tất cả tỉnh thành", "TP. Hồ Chí Minh", "Hà Nội", "Đà Nẵng", "Cần Thơ", "Bình Dương"];

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Hero Section */}
            <div className="bg-green-700 text-white py-16">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl font-bold mb-4">Hệ thống Nhà thuốc Benzen</h1>
                    <p className="text-green-100 text-lg max-w-2xl mx-auto">
                        Với mạng lưới chi nhánh rộng khắp, chúng tôi luôn sẵn sàng phục vụ bạn mọi lúc, mọi nơi.
                    </p>
                </div>
            </div>

            {/* Search and Filters */}
            <div className="container mx-auto px-4 -mt-8">
                <div className="bg-white rounded-2xl shadow-xl p-6">
                    <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1 relative">
                            <FaSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Nhập tên đường, quận huyện để tìm nhà thuốc..."
                                className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-all"
                            />
                        </div>
                        <div className="md:w-64">
                            <select
                                value={selectedCity}
                                onChange={(e) => handleCityChange(e.target.value)}
                                className="w-full px-4 py-4 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500 appearance-none bg-white font-medium"
                            >
                                {cities.map(city => <option key={city} value={city}>{city}</option>)}
                            </select>
                        </div>
                        <button type="submit" className="bg-green-600 hover:bg-green-700 text-white font-bold px-8 py-4 rounded-xl transition-colors shadow-lg shadow-green-200">
                            Tìm kiếm
                        </button>
                    </form>
                </div>
            </div>

            {/* Content Area */}
            <div className="container mx-auto px-4 py-12">
                <div className="flex flex-col lg:flex-row gap-8">
                    {/* Left: Store List */}
                    <div className="lg:w-1/3 space-y-4">
                        <div className="flex items-center justify-between mb-2">
                            <h2 className="text-xl font-bold text-gray-800">Cửa hàng ({pharmacies.length})</h2>
                        </div>

                        <div className="h-[650px] overflow-y-auto pr-2 space-y-4 scrollbar-thin scrollbar-thumb-gray-200">
                            {loading ? (
                                [...Array(5)].map((_, i) => (
                                    <div key={i} className="bg-white rounded-xl p-4 animate-pulse h-32"></div>
                                ))
                            ) : pharmacies.length > 0 ? (
                                pharmacies.map((store) => (
                                    <div
                                        key={store._id}
                                        onClick={() => setSelectedStore(store)}
                                        className={`bg-white rounded-xl p-5 border-2 transition-all cursor-pointer hover:shadow-md ${selectedStore?._id === store._id ? "border-green-500 ring-2 ring-green-100" : "border-transparent"}`}
                                    >
                                        <h3 className="font-bold text-lg text-green-700 mb-2">{store.name}</h3>
                                        <div className="space-y-2 text-sm text-gray-600">
                                            <div className="flex items-start gap-2">
                                                <FaMapMarkerAlt className="text-red-500 mt-1 flex-shrink-0" />
                                                <span>{store.address}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <FaPhoneAlt className="text-blue-500 flex-shrink-0" />
                                                <span className="font-semibold">{store.phone}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <FaClock className="text-green-500 flex-shrink-0" />
                                                <span>{store.hours}</span>
                                            </div>
                                        </div>
                                        <div className="mt-4 flex items-center justify-between">
                                            <button className="text-green-700 font-bold text-sm flex items-center gap-1 hover:gap-2 transition-all">
                                                Xem trên bản đồ <FaChevronRight size={12} />
                                            </button>
                                            <a
                                                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(store.address)}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="bg-gray-100 hover:bg-gray-200 text-gray-700 p-2 rounded-lg transition-colors"
                                                title="Chỉ đường"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <FaMapMarkerAlt size={14} className="text-blue-600" />
                                            </a>
                                        </div>

                                    </div>
                                ))
                            ) : (
                                <div className="text-center py-12 text-gray-500 bg-white rounded-xl">
                                    Không tìm thấy nhà thuốc nào.
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right: Map Display */}
                    <div className="lg:w-2/3 h-[700px] bg-white rounded-2xl shadow-sm border overflow-hidden sticky top-24">
                        {selectedStore ? (
                            <div className="w-full h-full relative">
                                <div className="absolute top-4 left-4 z-10 bg-white p-4 rounded-xl shadow-lg border border-green-100 max-w-xs animate-in slide-in-from-left duration-300">
                                    <h4 className="font-bold text-green-700 mb-1">{selectedStore.name}</h4>
                                    <p className="text-xs text-gray-600">{selectedStore.address}</p>
                                    <div className="mt-2 text-xs text-gray-400 italic">* Đang hiển thị vị trí trên bản đồ</div>
                                </div>
                                <iframe
                                    src={selectedStore.mapUrl || `https://maps.google.com/maps?q=${encodeURIComponent(selectedStore.address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                                    width="100%"
                                    height="100%"
                                    style={{ border: 0 }}
                                    allowFullScreen
                                    loading="lazy"
                                    title={selectedStore.name}
                                ></iframe>
                            </div>
                        ) : pharmacies.length > 0 ? (
                            <div className="w-full h-full relative">
                                <iframe
                                    src={pharmacies[0].mapUrl || `https://maps.google.com/maps?q=${encodeURIComponent(pharmacies[0].address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
                                    width="100%"
                                    height="100%"
                                    style={{ border: 0 }}
                                    allowFullScreen
                                    loading="lazy"
                                    title="Benzen Map"
                                ></iframe>
                                <div className="absolute inset-0 bg-black/10 pointer-events-none flex items-center justify-center">
                                    <div className="bg-white/90 backdrop-blur-sm p-4 rounded-full shadow-xl font-bold text-green-800 animate-pulse">
                                        Chọn một chi nhánh để xem chi tiết
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center bg-gray-50 text-gray-400">
                                <FaMapMarkerAlt size={64} className="mb-4 text-gray-200" />
                                <p className="font-medium">Tìm chi nhánh gần bạn</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
