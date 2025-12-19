"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    FaBoxOpen,
    FaCalendarAlt,
    FaMapMarkerAlt,
    FaTruck,
    FaCheckCircle,
    FaTimesCircle,
    FaSearch,
    FaFilter,
    FaArrowRight,
    FaUndo
} from "react-icons/fa";
import { useSession } from "next-auth/react";
import useAuth from "@/hooks/useAuth";
import { toast, Toaster } from "react-hot-toast";

// --- Types ---
interface OrderItem {
    _id: string;
    name: string;
    price: number;
    qty: number;
    image: string;
}

interface Order {
    _id: string;
    items: OrderItem[];
    finalAmount: number;
    status: string;
    paymentMethod: string;
    createdAt: string;
    shippingAddress: string;
}

// --- Order Status Details ---
const getStatusDetails = (status: string) => {
    switch (status) {
        case 'Đã giao hàng':
            return { color: 'bg-green-100 text-green-700 border-green-200', icon: <FaCheckCircle />, label: 'Thành công' };
        case 'Hủy':
            return { color: 'bg-red-100 text-red-700 border-red-200', icon: <FaTimesCircle />, label: 'Đã hủy' };
        case 'Đang xử lý':
            return { color: 'bg-blue-100 text-blue-700 border-blue-200', icon: <FaBoxOpen />, label: 'Đang xử lý' };
        case 'Đang giao hàng':
            return { color: 'bg-orange-100 text-orange-700 border-orange-200', icon: <FaTruck />, label: 'Đang vận chuyển' };
        default:
            return { color: 'bg-gray-100 text-gray-700 border-gray-200', icon: <FaBoxOpen />, label: status };
    }
};

export default function OrdersPage() {
    const { user, isAuthenticated, loading } = useAuth();
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState("all");
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.push("/login?redirect=/orders");
        }
    }, [loading, isAuthenticated, router]);

    useEffect(() => {
        if (isAuthenticated) {
            fetchOrders();
        }
    }, [isAuthenticated]);

    const fetchOrders = async () => {
        setIsLoading(true);
        try {
            const res = await fetch('http://localhost:5000/api/orders', {
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include'
            });
            const data = await res.json();
            if (data.success) {
                setOrders(data.data);
                setFilteredOrders(data.data);
            }
        } catch (error) {
            console.error("Failed to fetch orders:", error);
            toast.error("Không thể tải lịch sử đơn hàng");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        let result = orders;

        // Filter by Status
        if (filterStatus !== "all") {
            result = result.filter(order => {
                if (filterStatus === 'completed') return order.status === 'Đã giao hàng';
                if (filterStatus === 'cancelled') return order.status === 'Hủy';
                if (filterStatus === 'processing') return order.status === 'Đang xử lý' || !order.status;
                return true;
            });
        }

        // Search by ID or Product Name
        if (searchTerm) {
            const lowerTerm = searchTerm.toLowerCase();
            result = result.filter(order =>
                order._id.toLowerCase().includes(lowerTerm) ||
                order.items.some(item => item.name.toLowerCase().includes(lowerTerm))
            );
        }

        setFilteredOrders(result);
    }, [orders, filterStatus, searchTerm]);

    if (loading || (isAuthenticated && isLoading && orders.length === 0)) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mb-4"></div>
                    <p className="text-gray-500 animate-pulse">Đang tải đơn hàng của bạn...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6 lg:px-8 font-sans">
            <Toaster position="top-right" />

            <div className="max-w-5xl mx-auto space-y-8">
                {/* Header Section */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                    <div>
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Lịch sử đơn hàng</h1>
                        <p className="text-gray-500 mt-1">Theo dõi và quản lý các đơn hàng của bạn</p>
                    </div>
                    <Link href="/" className="group flex items-center px-5 py-2.5 bg-green-600 text-white rounded-xl shadow-lg hover:bg-green-700 transition-all active:scale-95">
                        <FaShoppingBag className="mr-2" />
                        Tiếp tục mua sắm
                    </Link>
                </motion.div>

                {/* Controls Section */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 items-center justify-between"
                >
                    {/* Status Tabs */}
                    <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto overflow-x-auto scrollbar-hide">
                        {[
                            { id: 'all', label: 'Tất cả' },
                            { id: 'processing', label: 'Đang xử lý' },
                            { id: 'completed', label: 'Hoàn thành' },
                            { id: 'cancelled', label: 'Đã hủy' }
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setFilterStatus(tab.id)}
                                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${filterStatus === tab.id
                                    ? 'bg-white text-green-700 shadow-sm'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Search */}
                    <div className="relative w-full md:w-80">
                        <input
                            type="text"
                            placeholder="Tìm theo mã đơn hoặc tên sản phẩm..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-100 focus:border-green-300 transition-all"
                        />
                        <FaSearch className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-400" />
                    </div>
                </motion.div>

                {/* Orders Grid */}
                <div className="space-y-6">
                    <AnimatePresence>
                        {filteredOrders.length === 0 ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.9 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.9 }}
                                className="text-center py-20 bg-white rounded-3xl border border-dashed border-gray-300"
                            >
                                <div className="bg-gray-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                                    <FaBoxOpen className="text-gray-300 text-4xl" />
                                </div>
                                <h3 className="text-lg font-medium text-gray-900">Không tìm thấy đơn hàng nào</h3>
                                <p className="text-gray-500 mt-1"> thử thay đổi bộ lọc hoặc tìm kiếm xem sao.</p>
                            </motion.div>
                        ) : (
                            filteredOrders.map((order, index) => {
                                const status = getStatusDetails(order.status || 'Đang xử lý');
                                return (
                                    <motion.div
                                        key={order._id}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0 }}
                                        transition={{ delay: index * 0.05 }}
                                        className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group"
                                    >
                                        {/* Order Header */}
                                        <div className="px-6 py-4 bg-gray-50 border-b border-gray-100 flex flex-wrap md:flex-nowrap justify-between items-center gap-4">
                                            <div className="flex items-center gap-4">
                                                <div className="flex flex-col">
                                                    <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Mã đơn hàng</span>
                                                    <span className="text-sm font-bold text-gray-900">#{order._id.slice(-8).toUpperCase()}</span>
                                                </div>
                                                <div className="h-8 w-px bg-gray-200"></div>
                                                <div className="flex flex-col">
                                                    <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">Ngày đặt</span>
                                                    <span className="text-sm font-medium text-gray-700">
                                                        {new Date(order.createdAt).toLocaleDateString('vi-VN', { year: 'numeric', month: 'long', day: 'numeric' })}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className={`px-3 py-1.5 rounded-full text-xs font-bold border flex items-center gap-2 ${status.color}`}>
                                                {status.icon}
                                                {status.label}
                                            </div>
                                        </div>

                                        {/* Order Body */}
                                        <div className="p-6">
                                            <div className="flex flex-col md:flex-row gap-6">
                                                {/* Product List */}
                                                <div className="flex-1 space-y-4">
                                                    {order.items.map((item, idx) => (
                                                        <div key={idx} className="flex items-start gap-4">
                                                            <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-gray-100 flex-shrink-0 bg-gray-50">
                                                                <Image
                                                                    src={item.image}
                                                                    alt={item.name}
                                                                    fill
                                                                    className="object-cover"
                                                                    unoptimized={item.image?.includes('localhost')} // Safe check
                                                                />
                                                            </div>
                                                            <div className="flex-1">
                                                                <h4 className="text-sm font-medium text-gray-900 line-clamp-2">{item.name}</h4>
                                                                <p className="text-xs text-gray-500 mt-1">Số lượng: {item.qty}</p>
                                                            </div>
                                                            <div className="text-sm font-semibold text-gray-900">
                                                                {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                {/* Order Summary & Actions */}
                                                <div className="w-full md:w-72 bg-gray-50 rounded-xl p-5 border border-gray-100 h-fit">
                                                    <div className="flex justify-between items-center mb-4 pb-4 border-b border-gray-200">
                                                        <span className="text-sm text-gray-600">Tổng tiền</span>
                                                        <span className="text-xl font-bold text-green-600">
                                                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.finalAmount)}
                                                        </span>
                                                    </div>

                                                    <div className="space-y-3">
                                                        <button
                                                            onClick={() => toast("Tính năng theo dõi vận chuyển đang phát triển")}
                                                            className="w-full py-2.5 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all flex items-center justify-center gap-2 shadow-sm"
                                                        >
                                                            <FaTruck className="text-gray-400" />
                                                            Theo dõi đơn
                                                        </button>
                                                        {order.status === 'Đã giao hàng' && (
                                                            <button
                                                                onClick={() => router.push(`/products/health-foods`)} // Should link to reorder logic
                                                                className="w-full py-2.5 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-all flex items-center justify-center gap-2 shadow-sm shadow-green-200"
                                                            >
                                                                <FaUndo />
                                                                Mua lại
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </motion.div>
                                );
                            })
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </div>
    );
}

// Helper icons needed import
import { FaShoppingBag } from "react-icons/fa";
