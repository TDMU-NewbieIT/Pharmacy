"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
    FaUser,
    FaEnvelope,
    FaPhoneAlt,
    FaMapMarkerAlt,
    FaCalendarAlt,
    FaEdit,
    FaSave,
    FaTimes,
    FaCamera,
    FaCreditCard,
    FaShoppingBag,
    FaShieldAlt,
    FaSignOutAlt,
    FaMedal,
    FaLock,
    FaCheckCircle,
    FaSpinner
} from "react-icons/fa";
import { toast, Toaster } from "react-hot-toast";
import useAuth from "@/hooks/useAuth";
import { signIn } from "next-auth/react";
import GlobalLoader from "@/components/ui/GlobalLoader";

// --- Components ---

const MembershipCard = ({ user }: { user: any }) => {
    return (
        <div className="relative w-full max-w-md h-56 rounded-2xl overflow-hidden shadow-2xl transform transition-transform hover:scale-105 duration-300">
            {/* Background Gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-black"></div>

            {/* Decorative Circles */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-white opacity-5"></div>
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-green-500 opacity-20 blur-xl"></div>

            {/* Content */}
            <div className="relative h-full p-6 flex flex-col justify-between z-10 text-white">
                <div className="flex justify-between items-start">
                    <div>
                        <h3 className="text-xl font-bold tracking-widest uppercase text-green-400">Benzen Pharmacy</h3>
                        <p className="text-xs text-gray-400 tracking-wider">MEMBER CARD</p>
                    </div>
                    <FaMedal className="text-yellow-400 text-3xl" />
                </div>

                <div className="flex items-center space-x-4">
                    <div className="w-12 h-8 bg-gradient-to-r from-yellow-200 to-yellow-500 rounded flex items-center justify-center shadow-md">
                        <div className="w-8 h-5 border border-yellow-700 opacity-50 rounded-sm"></div>
                    </div>
                    <div className="tracking-widest font-mono text-xl shadow-black drop-shadow-md">
                        {user.code || user.customerID || "#### #### ####"}
                    </div>
                </div>

                <div className="flex justify-between items-end">
                    <div>
                        <p className="text-xs text-gray-400 uppercase">Chủ thẻ</p>
                        <p className="font-semibold tracking-wide uppercase">{user.name}</p>
                    </div>
                    <div className="text-right">
                        <p className="text-xs text-gray-400 uppercase">Hạng</p>
                        <p className="font-bold text-green-400 uppercase">{user.role === 'admin' ? 'Diamond' : user.role === 'employee' ? 'Staff' : 'Gold Member'}</p>
                    </div>
                </div>
            </div>

            {/* Shine Effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white to-transparent opacity-10 skew-x-12"></div>
        </div>
    );
};

export default function ProfilePage() {
    const { user, isAuthenticated, loading, logout, updateProfile, changePassword, updateAvatar } = useAuth();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState("dashboard");
    const [isEditing, setIsEditing] = useState(false);

    // Profile Form Data
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        address: "",
        gender: "",
        birthDate: ""
    });

    // Password Form Data
    const [passwordData, setPasswordData] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: ""
    });

    // Orders Data
    const [orders, setOrders] = useState([]);
    const [loadingOrders, setLoadingOrders] = useState(false);

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.push("/login?redirect=/profile");
        }
    }, [loading, isAuthenticated, router]);

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || "",
                phone: user.phone || "",
                // @ts-ignore
                address: user.address || "",
                // @ts-ignore
                gender: user.gender || "",
                // @ts-ignore
                birthDate: user.birthDate ? new Date(user.birthDate).toISOString().split('T')[0] : ""
            });
        }
    }, [user]);

    // Fetch Orders when Authenticated (for Dashboard & Orders tab)
    useEffect(() => {
        if (isAuthenticated) {
            const fetchOrders = async () => {
                setLoadingOrders(true);
                try {
                    const res = await fetch('http://localhost:5000/api/orders', {
                        headers: { 'Content-Type': 'application/json' },
                        credentials: 'include'
                    });
                    const data = await res.json();
                    if (data.success) {
                        setOrders(data.data);
                    }
                } catch (error) {
                    console.error("Failed to fetch orders:", error);
                } finally {
                    setLoadingOrders(false);
                }
            };
            fetchOrders();
        }
    }, [isAuthenticated]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({ ...prev, [name]: value }));
    };

    const handleSaveProfile = async () => {
        // @ts-ignore
        const result = await updateProfile(formData);
        if (result.success) {
            toast.success(result.message);
            setIsEditing(false);
        } else {
            toast.error(result.message);
        }
    };

    const handleSavePassword = async () => {
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error("Mật khẩu xác nhận không khớp!");
            return;
        }
        // @ts-ignore
        const result = await changePassword(passwordData.currentPassword, passwordData.newPassword);
        if (result.success) {
            toast.success(result.message);
            setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        } else {
            toast.error(result.message);
        }
    };

    const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            // @ts-ignore
            const result = await updateAvatar(file);
            if (result.success) {
                toast.success("Cập nhật ảnh đại diện thành công!");
            } else {
                toast.error(result.message);
            }
        }
    };

    const handleLogout = async () => {
        await logout();
        router.push("/");
    };

    if (loading || !user) {
        return <GlobalLoader fullScreen />;
    }

    const menuItems = [
        { id: "dashboard", label: "Tổng quan", icon: <FaCreditCard /> },
        { id: "profile", label: "Thông tin cá nhân", icon: <FaUser /> },
        { id: "orders", label: "Lịch sử đơn hàng", icon: <FaShoppingBag /> },
        { id: "security", label: "Bảo mật", icon: <FaShieldAlt /> },
    ];

    return (
        <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8 font-sans">
            <Toaster position="top-right" />

            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

                    {/* LEFT SIDEBAR */}
                    <div className="lg:col-span-3 space-y-6">
                        {/* User Mini Profile */}
                        <div className="bg-white rounded-2xl shadow-sm p-6 text-center border border-gray-100">
                            <div className="relative w-24 h-24 mx-auto mb-4">
                                <div className="w-full h-full rounded-full overflow-hidden border-4 border-green-50 shadow-inner">
                                    {/* @ts-ignore */}
                                    {user.image ? (
                                        // @ts-ignore
                                        <Image
                                            src={user.image}
                                            alt={user.name}
                                            fill
                                            className="object-cover"
                                            unoptimized={user.image?.includes("localhost") || user.image?.includes("127.0.0.1")}
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gray-200 flex items-center justify-center text-gray-400">
                                            <FaUser size={32} />
                                        </div>
                                    )}
                                </div>
                                <label className="absolute bottom-0 right-0 bg-green-500 p-2 rounded-full text-white shadow-sm hover:bg-green-600 transition-colors cursor-pointer z-10">
                                    <FaCamera size={12} />
                                    <input type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
                                </label>
                            </div>
                            <h2 className="text-xl font-bold text-gray-800">{user.name}</h2>
                            <p className="text-sm text-gray-500 mb-4">{user.email}</p>

                            <div className="flex justify-center space-x-2 mb-4">
                                <span className="px-3 py-1 bg-green-100 text-green-700 text-xs rounded-full font-semibold">Active</span>
                                <span className="px-3 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-semibold">
                                    {user.role === 'admin' ? 'Admin' : 'Member'}
                                </span>
                            </div>
                        </div>

                        {/* Navigation Menu */}
                        <nav className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                            {menuItems.map((item) => (
                                <button
                                    key={item.id}
                                    onClick={() => setActiveTab(item.id)}
                                    className={`w-full flex items-center space-x-4 px-6 py-4 text-left transition-all duration-200 ${activeTab === item.id
                                        ? "bg-green-50 text-green-700 border-r-4 border-green-500 font-medium"
                                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                        }`}
                                >
                                    <span className="text-lg opacity-80">{item.icon}</span>
                                    <span>{item.label}</span>
                                </button>
                            ))}
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center space-x-4 px-6 py-4 text-left text-red-600 hover:bg-red-50 transition-all border-t border-gray-100"
                            >
                                <span className="text-lg opacity-80"><FaSignOutAlt /></span>
                                <span>Đăng xuất</span>
                            </button>
                        </nav>
                    </div>

                    {/* MAIN CONTENT AREA */}
                    <div className="lg:col-span-9 space-y-6">

                        {activeTab === "dashboard" && (
                            <div className="space-y-6 animate-fade-in-up">
                                {/* Greeting Banner */}
                                <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 flex flex-col md:flex-row items-center justify-between">
                                    <div>
                                        <h1 className="text-2xl font-bold text-gray-800 mb-2">Xin chào, {user.name}! 👋</h1>
                                        <p className="text-gray-500">Đây là trung tâm quản lý tài khoản thành viên của bạn tại Benzen Pharmacy.</p>
                                    </div>
                                    <div className="mt-6 md:mt-0">
                                        <MembershipCard user={user} />
                                    </div>
                                </div>

                                {/* Quick Stats (NOW USING REAL DATA IF ORDERS LOADED) */}
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                        <div className="text-gray-500 text-sm font-medium uppercase mb-2">Tổng chi tiêu</div>
                                        {/* Mock calculation or if orders loaded, sum them up */}
                                        <div className="text-3xl font-bold text-gray-900">
                                            {orders.length > 0 ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(orders.reduce((sum, order: any) => sum + (Number(order.finalAmount) || 0), 0)) : '0 đ'}
                                        </div>
                                        <div className="text-green-500 text-xs mt-1 flex items-center">
                                            <span className="mr-1">↑</span> Tích lũy
                                        </div>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                        <div className="text-gray-500 text-sm font-medium uppercase mb-2">Đơn hàng đã đặt</div>
                                        <div className="text-3xl font-bold text-gray-900">{orders.length}</div>
                                        <div className="text-gray-400 text-xs mt-1">Đơn hàng thành công</div>
                                    </div>
                                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                        <div className="text-gray-500 text-sm font-medium uppercase mb-2">Điểm thưởng</div>
                                        <div className="text-3xl font-bold text-yellow-500">{Math.floor(orders.reduce((sum, order: any) => sum + (Number(order.finalAmount) || 0), 0) / 10000)}</div>
                                        <div className="text-gray-400 text-xs mt-1">Benzen Point (1.000 = 100 điểm & 10.000 = 1.000 điểm)</div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "profile" && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden animate-fade-in-up">
                                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                                    <h2 className="text-xl font-bold text-gray-800">Thông tin cá nhân</h2>
                                    {!isEditing ? (
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors text-sm font-medium flex items-center"
                                        >
                                            <FaEdit className="mr-2" /> Chỉnh sửa
                                        </button>
                                    ) : (
                                        <div className="flex space-x-2">
                                            <button
                                                onClick={() => setIsEditing(false)}
                                                className="px-4 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                                            >
                                                Hủy
                                            </button>
                                            <button
                                                onClick={handleSaveProfile}
                                                className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium flex items-center"
                                            >
                                                <FaSave className="mr-2" /> Lưu thay đổi
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="p-6 md:p-8">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                                        {/* Name */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Họ và tên</label>
                                            <input
                                                type="text"
                                                name="name"
                                                value={formData.name}
                                                onChange={handleInputChange}
                                                disabled={!isEditing}
                                                className={`w-full px-4 py-3 rounded-xl border ${isEditing ? 'border-green-300 focus:ring-2 focus:ring-green-100' : 'border-gray-200 bg-gray-50 text-gray-500'} transition-all outline-none`}
                                            />
                                        </div>

                                        {/* Email */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Email (Không thể sửa)</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    value={user.email}
                                                    disabled
                                                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-gray-500 pl-11"
                                                />
                                                <FaEnvelope className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            </div>
                                        </div>

                                        {/* Phone */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Số điện thoại</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="phone"
                                                    value={formData.phone}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                    className={`w-full px-4 py-3 rounded-xl border pl-11 ${isEditing ? 'border-green-300 focus:ring-2 focus:ring-green-100' : 'border-gray-200 bg-gray-50 text-gray-500'} transition-all outline-none`}
                                                    placeholder="Chưa cập nhật"
                                                />
                                                <FaPhoneAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            </div>
                                        </div>

                                        {/* Address */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Địa chỉ giao hàng</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    name="address"
                                                    value={formData.address}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                    className={`w-full px-4 py-3 rounded-xl border pl-11 ${isEditing ? 'border-green-300 focus:ring-2 focus:ring-green-100' : 'border-gray-200 bg-gray-50 text-gray-500'} transition-all outline-none`}
                                                    placeholder="Chưa cập nhật"
                                                />
                                                <FaMapMarkerAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            </div>
                                        </div>

                                        {/* Gender */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Giới tính</label>
                                            <select
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleInputChange}
                                                disabled={!isEditing}
                                                className={`w-full px-4 py-3 rounded-xl border ${isEditing ? 'border-green-300 focus:ring-2 focus:ring-green-100' : 'border-gray-200 bg-gray-50 text-gray-500'} transition-all outline-none appearance-none`}
                                            >
                                                <option value="">Chọn giới tính</option>
                                                <option value="male">Nam</option>
                                                <option value="female">Nữ</option>
                                                <option value="other">Khác</option>
                                            </select>
                                        </div>

                                        {/* Birthday */}
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-gray-700">Ngày sinh</label>
                                            <div className="relative">
                                                <input
                                                    type="date"
                                                    name="birthDate"
                                                    value={formData.birthDate}
                                                    onChange={handleInputChange}
                                                    disabled={!isEditing}
                                                    className={`w-full px-4 py-3 rounded-xl border pl-11 ${isEditing ? 'border-green-300 focus:ring-2 focus:ring-green-100' : 'border-gray-200 bg-gray-50 text-gray-500'} transition-all outline-none`}
                                                />
                                                <FaCalendarAlt className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === "orders" && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-fade-in-up">
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-xl font-bold text-gray-800">Lịch sử đơn hàng</h2>
                                    <button
                                        onClick={() => router.push('/orders')}
                                        className="text-sm text-green-600 hover:text-green-700 font-medium hover:underline flex items-center"
                                    >
                                        Xem chi tiết đầy đủ <FaShoppingBag className="ml-2" />
                                    </button>
                                </div>

                                {loadingOrders ? (
                                    <div className="flex justify-center py-10">
                                        <FaSpinner className="animate-spin text-green-600 text-3xl" />
                                    </div>
                                ) : orders.length === 0 ? (
                                    <div className="text-center py-10 bg-gray-50 rounded-xl">
                                        <FaShoppingBag className="text-gray-300 text-5xl mx-auto mb-4" />
                                        <p className="text-gray-500">Bạn chưa có đơn hàng nào.</p>
                                        <button onClick={() => router.push('/')} className="mt-4 px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700">
                                            Mua sắm ngay
                                        </button>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {orders.map((order: any) => (
                                            <div key={order._id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition-shadow">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <p className="font-bold text-gray-800">Đơn hàng #{order._id.slice(-8).toUpperCase()}</p>
                                                        <p className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleDateString('vi-VN')} - {new Date(order.createdAt).toLocaleTimeString('vi-VN')}</p>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-xs font-semibold 
                                            ${order.status === 'Đã giao hàng' ? 'bg-green-100 text-green-700' :
                                                            order.status === 'Hủy' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {order.status || 'Đang xử lý'}
                                                    </div>
                                                </div>
                                                <div className="flex justify-between items-end border-t border-gray-100 pt-4">
                                                    <div>
                                                        <p className="text-sm text-gray-600">{order.items?.length || 0} sản phẩm</p>
                                                        <p className="text-sm text-gray-600">Thanh toán: {order.paymentMethod}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-xs text-gray-500">Tổng cộng</p>
                                                        <p className="text-lg font-bold text-green-600">
                                                            {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.finalAmount)}
                                                        </p>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {activeTab === "security" && (
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 animate-fade-in-up">
                                <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center">
                                    <FaShieldAlt className="mr-2 text-green-600" />
                                    Bảo mật tài khoản
                                </h2>

                                <div className="space-y-8">
                                    {/* Change Password */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-700 mb-4">Đổi mật khẩu</h3>
                                        <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 max-w-lg">
                                            <div className="space-y-4">
                                                <div>
                                                    <label className="text-sm font-medium text-gray-700 block mb-1">Mật khẩu hiện tại</label>
                                                    <div className="relative">
                                                        <input
                                                            type="password"
                                                            name="currentPassword"
                                                            value={passwordData.currentPassword}
                                                            onChange={handlePasswordChange}
                                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
                                                        />
                                                        <FaLock className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-medium text-gray-700 block mb-1">Mật khẩu mới</label>
                                                    <div className="relative">
                                                        <input
                                                            type="password"
                                                            name="newPassword"
                                                            value={passwordData.newPassword}
                                                            onChange={handlePasswordChange}
                                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-sm font-medium text-gray-700 block mb-1">Xác nhận mật khẩu mới</label>
                                                    <div className="relative">
                                                        <input
                                                            type="password"
                                                            name="confirmPassword"
                                                            value={passwordData.confirmPassword}
                                                            onChange={handlePasswordChange}
                                                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
                                                        />
                                                    </div>
                                                </div>
                                                <button
                                                    onClick={handleSavePassword}
                                                    className="w-full py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-sm transition-colors font-medium">
                                                    Cập nhật mật khẩu
                                                </button>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Connected Accounts */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-700 mb-4">Liên kết mạng xã hội</h3>
                                        <div className="space-y-3 max-w-lg">
                                            <div className={`flex items-center justify-between p-4 rounded-xl border ${user.googleId ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'}`}>
                                                <div className="flex items-center space-x-3">
                                                    <Image src="https://www.svgrepo.com/show/475656/google-color.svg" width={24} height={24} alt="Google" />
                                                    <span className="font-medium text-gray-700">Google</span>
                                                </div>
                                                {user.googleId ? (
                                                    <span className="text-sm text-blue-600 font-semibold flex items-center"><FaCheckCircle className="mr-1" /> Đã liên kết</span>
                                                ) : (
                                                    <button
                                                        onClick={() => signIn('google')}
                                                        className="text-sm text-green-600 hover:text-green-800 underline font-medium"
                                                    >
                                                        Liên kết ngay
                                                    </button>
                                                )}
                                            </div>

                                            <div className={`flex items-center justify-between p-4 rounded-xl border ${user.githubId ? 'bg-gray-100 border-gray-300' : 'bg-white border-gray-200'}`}>
                                                <div className="flex items-center space-x-3">
                                                    <Image src="https://www.svgrepo.com/show/512317/github-142.svg" width={24} height={24} alt="GitHub" />
                                                    <span className="font-medium text-gray-700">GitHub</span>
                                                </div>
                                                {user.githubId ? (
                                                    <span className="text-sm text-gray-800 font-semibold flex items-center"><FaCheckCircle className="mr-1" /> Đã liên kết</span>
                                                ) : (
                                                    <button
                                                        onClick={() => signIn('github')}
                                                        className="text-sm text-green-600 hover:text-green-800 underline font-medium"
                                                    >
                                                        Liên kết ngay
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div >
        </div >
    );
}
