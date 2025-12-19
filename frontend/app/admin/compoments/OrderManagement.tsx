"use client";
import React, { useState, FormEvent, useCallback } from 'react';
import {
    Search, Plus, List, Truck, CheckCircle, Clock, Loader2,
    BarChart3, ChevronLeft, ChevronRight, Edit, Eye, XCircle,
    AlertTriangle, Send, Trash2, ShoppingCart
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

import {
    useOrderManagement,
    ALL_PAYMENT_STATUS_VALUES,
    ALL_ORDER_STATUS_VALUES
} from '../../admin/hooks/useOrderManagement';
import type { Order, PaymentStatus, OrderStatus, UpdatableStatus, UpdateResult, DeleteResult } from '../../admin/hooks/useOrderManagement';

const formatOrderStatus = (status: OrderStatus): string => {
    switch (status) {
        case 'PENDING_PAYMENT': return 'Chờ thanh toán';
        case 'PAID': return 'Đã thanh toán';
        case 'PROCESSING': return 'Đang xử lý';
        case 'SHIPPED': return 'Đang vận chuyển';
        case 'DELIVERED': return 'Đã giao hàng';
        case 'CANCELLED': return 'Đã hủy';
        case 'FAILED': return 'Thất bại';
        case 'UNKNOWN': return 'Không xác định';
        default: return status;
    }
};

const formatPaymentStatus = (status: PaymentStatus): string => {
    switch (status) {
        case 'PENDING': return 'Chờ thanh toán';
        case 'SUCCESS': return 'Thành công';
        case 'FAILED': return 'Thất bại';
        case 'REFUNDED': return 'Đã hoàn tiền';
        case 'UNKNOWN': return 'Không xác định';
        default: return status;
    }
};

const ToastNotification: React.FC<{ message: string; type: 'success' | 'error' }> = ({ message, type }) => {
    if (!message) return null;
    const baseClass = "fixed top-5 right-5 p-4 rounded-lg shadow-xl z-[100] flex items-center transition-opacity duration-300";
    const colorClass = type === 'success' ? 'bg-green-500 text-white' : 'bg-red-500 text-white';

    return (
        <div className={`${baseClass} ${colorClass}`}>
            {type === 'success' ? <CheckCircle size={20} className="mr-2" /> : <XCircle size={20} className="mr-2" />}
            <span>{message}</span>
        </div>
    );
};

interface StatCardProps {
    icon: React.ElementType;
    title: string;
    value: string;
    color: string;
}

const StatCard: React.FC<StatCardProps> = React.memo(({ icon: Icon, title, value, color }) => (
    <div className={`relative overflow-hidden group flex items-center p-6 rounded-2xl shadow-xl transition-all duration-500 hover:scale-[1.03] hover:-translate-y-1 ${color}`}>
        <div className="absolute top-0 right-0 -m-4 w-24 h-24 bg-white/10 rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700" />
        <div className="mr-5 p-4 bg-white/20 backdrop-blur-md rounded-2xl shadow-inner group-hover:rotate-12 transition-transform duration-500">
            <Icon size={28} className="text-white" />
        </div>
        <div className="relative z-10">
            <p className="text-sm font-bold text-white/70 uppercase tracking-widest">{title}</p>
            <p className="text-3xl font-black text-white mt-1 drop-shadow-md">{value}</p>
        </div>
    </div>
));
StatCard.displayName = 'StatCard';

interface CreateOrderModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
    onShowToast: (message: string, type: 'success' | 'error') => void;
}

const CreateOrderModal: React.FC<CreateOrderModalProps> = ({ isOpen, onClose, onSuccess, onShowToast }) => {
    const API_BASE_URL = 'http://localhost:5000/api/orders/admin';
    const [loading, setLoading] = useState(false);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [address, setAddress] = useState('');
    const [total, setTotal] = useState('');

    if (!isOpen) return null;

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setLoading(true);

        const finalAmount = parseFloat(total.replace(/,/g, ''));
        if (isNaN(finalAmount) || finalAmount <= 0) {
            onShowToast('Vui lòng nhập tổng tiền hợp lệ.', 'error');
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({
                    recipientName: name,
                    recipientEmail: email,
                    shippingAddress: address,
                    finalAmount: finalAmount,
                    status: 'PENDING_PAYMENT',
                    payment: { status: 'PENDING' }
                }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ message: `Lỗi HTTP ${response.status}.` }));
                throw new Error(errorData.message || 'Tạo đơn hàng thất bại.');
            }

            onShowToast('Tạo đơn hàng thành công!', 'success');
            setName('');
            setEmail('');
            setAddress('');
            setTotal('');
            onSuccess();
            onClose();
        } catch (err: any) {
            onShowToast(`Lỗi: ${err.message}`, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 bg-gray-900 bg-opacity-70 backdrop-blur-sm flex justify-center items-center z-50 transition-opacity duration-300 ease-out"
            onClick={onClose}
        >
            <div
                className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-lg transform scale-100 transition-transform duration-300 ease-out"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex justify-between items-center mb-6 border-b pb-2">
                    <h3 className="text-2xl font-bold text-indigo-700 flex items-center">
                        <Plus size={24} className="mr-3" /> Tạo Đơn hàng Mới
                    </h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-700 transition">
                        <XCircle size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="mb-4">
                        <label htmlFor="customerName" className="block text-sm font-medium text-gray-700">Tên Khách hàng *</label>
                        <input
                            id="customerName"
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Ví dụ: Nguyễn Văn A"
                            required
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                    </div>

                    <div className="mb-4">
                        <label htmlFor="customerEmail" className="block text-sm font-medium text-gray-700">Email Khách hàng</label>
                        <input
                            id="customerEmail"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="a.nguyen@example.com"
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                    </div>

                    <div className="mb-4">
                        <label htmlFor="shippingAddress" className="block text-sm font-medium text-gray-700">Địa chỉ Giao hàng</label>
                        <input
                            id="shippingAddress"
                            type="text"
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="123 Đường XYZ, Quận 1, TP.HCM"
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-indigo-500 focus:border-indigo-500 transition"
                        />
                    </div>

                    <div className="mb-6">
                        <label htmlFor="totalAmount" className="block text-sm font-medium text-gray-700">Tổng tiền (VND) *</label>
                        <input
                            id="totalAmount"
                            type="text"
                            value={total}
                            onChange={(e) => setTotal(e.target.value.replace(/\D/g, '').replace(/\B(?=(\d{3})+(?!\d))/g, ","))}
                            placeholder="500,000"
                            required
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-3 focus:ring-indigo-500 focus:border-indigo-500 transition text-lg font-semibold"
                        />
                        <p className="mt-1 text-xs text-gray-500">Chỉ cần nhập số, hệ thống sẽ tự định dạng.</p>
                    </div>

                    <div className="flex justify-end space-x-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition shadow-sm"
                            disabled={loading}
                        >
                            Hủy bỏ
                        </button>
                        <button
                            type="submit"
                            className="px-5 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition flex items-center shadow-md disabled:opacity-70"
                            disabled={loading}
                        >
                            {loading && <Loader2 size={18} className="animate-spin mr-2" />}
                            {!loading ? 'Xác nhận Tạo đơn' : 'Đang xử lý...'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

interface UpdateStatusModalProps {
    isOpen: boolean;
    onClose: () => void;
    order: Order | null;
    updates: UpdatableStatus;
    setUpdates: React.Dispatch<React.SetStateAction<UpdatableStatus>>;
    onConfirm: () => void;
    isUpdating: boolean;
}

const UpdateStatusModal: React.FC<UpdateStatusModalProps> = ({ isOpen, onClose, order, updates, setUpdates, onConfirm, isUpdating }) => {
    if (!isOpen || !order) return null;

    const hasChanges = !!updates.orderStatus || !!updates.paymentStatus;

    const generateConfirmMessage = () => {
        const paymentText = updates.paymentStatus
            ? `trạng thái THANH TOÁN thành "${formatPaymentStatus(updates.paymentStatus)}"`
            : "";
        const orderText = updates.orderStatus
            ? `trạng thái XỬ LÝ thành "${formatOrderStatus(updates.orderStatus)}"`
            : "";

        let msg = `Bạn có chắc chắn muốn cập nhật đơn hàng ${order.orderMongoId}`;
        if (paymentText && orderText) msg += ` ${paymentText} và ${orderText}?`;
        else if (paymentText) msg += ` ${paymentText}?`;
        else if (orderText) msg += ` ${orderText}?`;
        else msg += ` với các thay đổi?`;

        return msg;
    };

    return (
        <div
            className="fixed inset-0 bg-gray-900 bg-opacity-70 backdrop-blur-sm flex justify-center items-center z-50"
            onClick={onClose}
        >
            <div
                className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md transform scale-100"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-xl font-bold text-red-600 flex items-center mb-4 border-b pb-2">
                    <AlertTriangle size={20} className="mr-2" /> Xác nhận Cập nhật Trạng thái
                </h3>

                <p className="text-gray-700 mb-4" dangerouslySetInnerHTML={{ __html: generateConfirmMessage() }} />

                <div className="space-y-4 mb-6">
                    {/* Select Trạng thái Xử lý */}
                    <div>
                        <label htmlFor="newOrderStatus" className="block text-sm font-medium text-gray-700 mb-1">
                            Cập nhật Trạng thái Xử lý ({formatOrderStatus(order.orderStatus)} hiện tại)
                        </label>
                        <select
                            id="newOrderStatus"
                            value={updates.orderStatus || order.orderStatus}
                            onChange={(e) => setUpdates(prev => ({ ...prev, orderStatus: e.target.value as OrderStatus }))}
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                        >
                            <option value={order.orderStatus} disabled>--- Giữ nguyên ({formatOrderStatus(order.orderStatus)}) ---</option>
                            {ALL_ORDER_STATUS_VALUES.map(status => (
                                <option key={status} value={status}>
                                    {formatOrderStatus(status)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Select Trạng thái Thanh toán */}
                    <div>
                        <label htmlFor="newPaymentStatus" className="block text-sm font-medium text-gray-700 mb-1">
                            Cập nhật Trạng thái Thanh toán ({formatPaymentStatus(order.paymentStatus)} hiện tại)
                        </label>
                        <select
                            id="newPaymentStatus"
                            value={updates.paymentStatus || order.paymentStatus}
                            onChange={(e) => setUpdates(prev => ({ ...prev, paymentStatus: e.target.value as PaymentStatus }))}
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md"
                        >
                            <option value={order.paymentStatus} disabled>--- Giữ nguyên ({formatPaymentStatus(order.paymentStatus)}) ---</option>
                            {ALL_PAYMENT_STATUS_VALUES.map(status => (
                                <option key={status} value={status}>
                                    {formatPaymentStatus(status)}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="flex justify-end space-x-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition shadow-sm"
                        disabled={isUpdating}
                    >
                        Hủy bỏ
                    </button>
                    <button
                        onClick={onConfirm}
                        className="px-5 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition flex items-center shadow-md disabled:opacity-50"
                        disabled={isUpdating || !hasChanges}
                    >
                        {isUpdating && <Loader2 size={18} className="animate-spin mr-2" />}
                        {!isUpdating ? 'Xác nhận Cập nhật' : 'Đang cập nhật...'}
                    </button>
                </div>
            </div>
        </div>
    );
};

interface DeleteConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    order: Order | null;
    onConfirm: () => void;
    isDeleting: boolean;
}

const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
    isOpen,
    onClose,
    order,
    onConfirm,
    isDeleting
}) => {
    if (!isOpen || !order) return null;

    const getDeletionConditions = () => {
        const conditions = [];

        if (order.paymentStatus === 'SUCCESS') {
            conditions.push('Đơn hàng đã được thanh toán');
        }
        if (order.orderStatus === 'SHIPPED' || order.orderStatus === 'DELIVERED') {
            conditions.push('Đơn hàng đã được vận chuyển/giao hàng');
        }
        if (order.orderStatus === 'PROCESSING') {
            conditions.push('Đơn hàng đang được xử lý');
        }

        return conditions;
    };

    const deletionConditions = getDeletionConditions();
    const hasRestrictions = deletionConditions.length > 0;

    return (
        <div
            className="fixed inset-0 bg-gray-900 bg-opacity-70 backdrop-blur-sm flex justify-center items-center z-50"
            onClick={onClose}
        >
            <div
                className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-md transform scale-100"
                onClick={(e) => e.stopPropagation()}
            >
                <h3 className="text-xl font-bold text-red-600 flex items-center mb-4 border-b pb-2">
                    <AlertTriangle size={20} className="mr-2" /> Xác nhận Xóa Đơn hàng
                </h3>

                <div className="mb-6">
                    <p className="text-gray-700 mb-3">
                        Bạn có chắc chắn muốn xóa đơn hàng <strong className="font-bold">{order.displayId}</strong>?
                    </p>

                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                        <p className="text-yellow-800 font-medium mb-2 flex items-center">
                            <AlertTriangle size={16} className="mr-2" /> Thông tin đơn hàng:
                        </p>
                        <ul className="text-sm text-gray-700 space-y-1">
                            <li>• Khách hàng: <strong>{order.customer}</strong></li>
                            <li>• Mã KH: <strong>{order.customerCode}</strong></li>
                            <li>• Trạng thái xử lý: <span className="font-semibold">{formatOrderStatus(order.orderStatus)}</span></li>
                            <li>• Trạng thái thanh toán: <span className="font-semibold">{formatPaymentStatus(order.paymentStatus)}</span></li>
                            <li>• Tổng tiền: <strong>{order.total}</strong></li>
                            <li>• Ngày tạo: <strong>{order.date}</strong></li>
                        </ul>
                    </div>

                    {hasRestrictions && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                            <p className="text-red-800 font-medium mb-2 flex items-center">
                                <XCircle size={16} className="mr-2" /> Cảnh báo:
                            </p>
                            <ul className="text-sm text-red-700 space-y-1">
                                {deletionConditions.map((condition, index) => (
                                    <li key={index}>• {condition}</li>
                                ))}
                            </ul>
                            <p className="text-red-800 text-sm mt-2 font-medium">
                                Xóa đơn hàng trong trường hợp này có thể ảnh hưởng đến thống kê và báo cáo.
                            </p>
                        </div>
                    )}

                    {/* Thêm cảnh báo về endpoint */}
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                        <p className="text-blue-800 font-medium mb-2 flex items-center">
                            <AlertTriangle size={16} className="mr-2" /> Lưu ý:
                        </p>
                        <p className="text-sm text-blue-700">
                            Chức năng xóa đơn hàng có thể chưa được triển khai trên server.
                            Nếu gặp lỗi, vui lòng liên hệ quản trị viên hệ thống.
                        </p>
                    </div>

                    <p className="text-gray-700 text-sm">
                        Hành động này <strong className="text-red-600">không thể hoàn tác</strong>.
                        Đơn hàng sẽ bị xóa vĩnh viễn khỏi hệ thống.
                    </p>
                </div>

                <div className="flex justify-end space-x-3">
                    <button
                        onClick={onClose}
                        className="px-5 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition shadow-sm"
                        disabled={isDeleting}
                    >
                        Hủy bỏ
                    </button>
                    <button
                        onClick={onConfirm}
                        className={`px-5 py-2 rounded-lg transition flex items-center shadow-md ${hasRestrictions
                            ? 'bg-red-600 hover:bg-red-700 text-white'
                            : 'bg-red-500 hover:bg-red-600 text-white'
                            } disabled:opacity-50`}
                        disabled={isDeleting}
                    >
                        {isDeleting && <Loader2 size={18} className="animate-spin mr-2" />}
                        {!isDeleting ? (
                            <>
                                <Trash2 size={18} className="mr-2" />
                                {hasRestrictions ? 'Vẫn xóa' : 'Xác nhận Xóa'}
                            </>
                        ) : (
                            'Đang xóa...'
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

const OrderTable: React.FC<{
    orders: Order[],
    isLoading: boolean,
    onOpenUpdateModal: (order: Order, suggestedUpdates: UpdatableStatus) => void,
    onOpenDeleteModal: (order: Order) => void,
    handleViewDetails: (orderId: string) => void,
    selectedOrderIds: string[],
    setSelectedOrderIds: (ids: string[]) => void
}> =
    React.memo(({ orders, isLoading, onOpenUpdateModal, onOpenDeleteModal, handleViewDetails, selectedOrderIds, setSelectedOrderIds }) => {

        const getPaymentStatusClass = (status: PaymentStatus) => {
            if (status === 'SUCCESS') return 'bg-green-100 text-green-800 border-green-200';
            if (status === 'PENDING') return 'bg-yellow-100 text-yellow-800 border-yellow-200';
            if (status === 'REFUNDED') return 'bg-indigo-100 text-indigo-800 border-indigo-200';
            if (status === 'FAILED') return 'bg-red-100 text-red-800 border-red-200';
            return 'bg-gray-100 text-gray-800 border-gray-200';
        };

        const getOrderStatusClass = (status: OrderStatus) => {
            if (status === 'DELIVERED') return 'bg-blue-50 text-blue-700 border-blue-100';
            if (status === 'SHIPPED') return 'bg-purple-50 text-purple-700 border-purple-100';
            if (status === 'PROCESSING') return 'bg-orange-50 text-orange-700 border-orange-100';
            if (status === 'PAID' || status === 'PENDING_PAYMENT') return 'bg-slate-100 text-slate-700 border-slate-200';
            if (status === 'CANCELLED') return 'bg-red-50 text-red-700 border-red-100';
            return 'bg-slate-50 text-slate-500 border-slate-100';
        };

        if (isLoading && orders.length === 0) {
            return (
                <div className="flex justify-center items-center h-48 bg-white/50 backdrop-blur-md rounded-3xl border border-white/50">
                    <Loader2 className="animate-spin text-indigo-500 mr-3" size={24} />
                    <span className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Đang tải dữ liệu...</span>
                </div>
            );
        }

        return (
            <div className="bg-white/70 backdrop-blur-md p-8 rounded-3xl shadow-xl border border-white/50 mt-8">
                <div className="flex items-center justify-between mb-8">
                    <h3 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                        <div className="p-2 bg-indigo-500 rounded-lg text-white shadow-lg shadow-indigo-100">
                            <List size={20} />
                        </div>
                        Danh sách Đơn hàng
                    </h3>
                    <div className="px-4 py-1.5 bg-slate-100 rounded-full text-xs font-bold text-slate-500 uppercase tracking-widest">
                        {orders.length} Đơn hàng hiện tại
                    </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-slate-100">
                    <table className="min-w-full divide-y divide-slate-100">
                        <thead className="bg-slate-50/50">
                            <tr>
                                <th className="px-6 py-5 text-left">
                                    <div className="flex items-center gap-4">
                                        <input
                                            type="checkbox"
                                            checked={orders.length > 0 && selectedOrderIds.length === orders.length}
                                            onChange={() => {
                                                if (selectedOrderIds.length === orders.length) {
                                                    setSelectedOrderIds([]);
                                                } else {
                                                    setSelectedOrderIds(orders.map(o => o.orderMongoId));
                                                }
                                            }}
                                            className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 transition-all cursor-pointer"
                                        />
                                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Mã ĐH</span>
                                    </div>
                                </th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Khách hàng</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Trạng thái</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Thanh toán</th>
                                <th className="px-6 py-5 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">Tổng tiền</th>
                                <th className="px-6 py-5 text-right text-[10px] font-black text-slate-400 uppercase tracking-widest">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-slate-50">
                            {orders.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">
                                        Không tìm thấy đơn hàng nào
                                    </td>
                                </tr>
                            ) : (
                                orders.map((order) => (
                                    <tr
                                        key={order.orderMongoId}
                                        className={`hover:bg-slate-50/50 transition-all duration-300 group ${selectedOrderIds.includes(order.orderMongoId) ? 'bg-indigo-50/30' : ''}`}
                                    >
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <div className="flex items-center gap-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedOrderIds.includes(order.orderMongoId)}
                                                    onChange={() => {
                                                        const newSelected = selectedOrderIds.includes(order.orderMongoId)
                                                            ? selectedOrderIds.filter(id => id !== order.orderMongoId)
                                                            : [...selectedOrderIds, order.orderMongoId];
                                                        setSelectedOrderIds(newSelected);
                                                    }}
                                                    className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500 transition-all cursor-pointer"
                                                />
                                                <div>
                                                    <div
                                                        className="text-sm font-black text-indigo-600 cursor-pointer hover:text-indigo-800 transition-colors"
                                                        onClick={() => handleViewDetails(order.orderMongoId)}
                                                    >
                                                        #{order.displayId}
                                                    </div>
                                                    <div className="text-[10px] font-bold text-slate-400 mt-0.5">{order.date}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <div className="text-sm font-bold text-slate-700">{order.customer}</div>
                                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{order.customerCode}</div>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-widest shadow-sm ${getOrderStatusClass(order.orderStatus)}`}>
                                                {formatOrderStatus(order.orderStatus)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <span className={`px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-widest shadow-sm ${getPaymentStatusClass(order.paymentStatus)}`}>
                                                {formatPaymentStatus(order.paymentStatus)}
                                            </span>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap">
                                            <div className="text-sm font-black text-slate-900">{order.total}</div>
                                        </td>
                                        <td className="px-6 py-5 whitespace-nowrap text-right">
                                            <div className="flex items-center justify-end gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                                                <button
                                                    onClick={() => handleViewDetails(order.orderMongoId)}
                                                    className="p-2 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-800 hover:text-white transition-all shadow-sm"
                                                    title="Xem Chi tiết"
                                                >
                                                    <Eye size={16} />
                                                </button>

                                                <button
                                                    onClick={() => onOpenUpdateModal(order, {})}
                                                    className="p-2 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-600 hover:text-white transition-all shadow-sm"
                                                    title="Cập nhật trạng thái"
                                                >
                                                    <Edit size={16} />
                                                </button>

                                                <button
                                                    onClick={() => onOpenDeleteModal(order)}
                                                    className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all shadow-sm"
                                                    title="Xóa đơn hàng"
                                                >
                                                    <Trash2 size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        );
    });
OrderTable.displayName = 'OrderTable';

// --- MAIN COMPONENT ---
export default function OrderManagement() {
    const {
        orders, isLoading, error, totalPages, page, stats,
        searchTerm, filterPaymentStatus,
        totalShippingAndProcessing, paidCount, pendingPaymentCount,
        setSearchTerm, setFilterPaymentStatus,
        handleFormSubmit: submitFormLogic,
        handlePageChange,
        handleUpdateStatus,
        batchUpdateOrders,
        deleteOrder,
        handleSuccessAction,
    } = useOrderManagement();

    const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
    const [pendingUpdates, setPendingUpdates] = useState<UpdatableStatus>({});
    const [isUpdating, setIsUpdating] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    const handleShowToast = useCallback((message: string, type: 'success' | 'error') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    }, []);

    const handleOpenUpdateModal = useCallback((order: Order | null, suggestedUpdates: UpdatableStatus) => {
        setSelectedOrder(order);
        setPendingUpdates(suggestedUpdates);
        setIsUpdateModalOpen(true);
    }, []);

    const handleOpenDeleteModal = useCallback((order: Order) => {
        setSelectedOrder(order);
        setIsDeleteModalOpen(true);
    }, []);

    const handleConfirmUpdate = async () => {
        if (isUpdating) return;
        setIsUpdating(true);

        let result: UpdateResult;
        if (selectedOrder) {
            result = await handleUpdateStatus(selectedOrder.orderMongoId, pendingUpdates);
        } else {
            // Batch update
            result = await batchUpdateOrders(selectedOrderIds, pendingUpdates);
            if (result.success) setSelectedOrderIds([]);
        }

        setIsUpdating(false);
        setIsUpdateModalOpen(false);
        setSelectedOrder(null);
        setPendingUpdates({});
        handleShowToast(result.message, result.success ? 'success' : 'error');
    };

    const handleBatchApprove = async () => {
        if (isUpdating || selectedOrderIds.length === 0) return;
        setIsUpdating(true);
        const result = await batchUpdateOrders(selectedOrderIds, { orderStatus: 'PROCESSING', paymentStatus: 'SUCCESS' });
        setIsUpdating(false);
        if (result.success) {
            setSelectedOrderIds([]);
            handleShowToast("Đã duyệt tất cả đơn hàng đã chọn!", "success");
        } else {
            handleShowToast(result.message, "error");
        }
    };

    const handleConfirmDelete = async () => {
        if (!selectedOrder || isDeleting) return;
        setIsDeleting(true);
        const result: DeleteResult = await deleteOrder(selectedOrder.orderMongoId);
        setIsDeleting(false);
        setIsDeleteModalOpen(false);
        setSelectedOrder(null);
        handleShowToast(result.message, result.success ? 'success' : 'error');
    };

    const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        submitFormLogic(searchTerm, filterPaymentStatus);
    };

    const handleExportOrders = async () => {
        try {
            handleShowToast("Đang xuất file Excel...", "success");
            const response = await fetch(`http://localhost:5000/api/orders/admin/export?format=xlsx`, {
                method: 'GET',
                credentials: 'include',
            });
            if (!response.ok) throw new Error("Export failed");
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `orders-export-${new Date().toISOString().split('T')[0]}.xlsx`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
            handleShowToast("Xuất file thành công!", "success");
        } catch (error) {
            console.error("Export error:", error);
            handleShowToast("Lỗi khi xuất file", "error");
        }
    };

    const handleViewDetails = (id: string) => console.log("View details for", id);

    return (
        <div className="p-8 bg-slate-50/30 min-h-screen space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-200">
                <div>
                    <h1 className="text-4xl font-black text-slate-800 tracking-tight">Quản lý Đơn hàng</h1>
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px] mt-1">Hệ thống xử lý & vận hành cửa hàng</p>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handleExportOrders}
                        className="p-4 bg-white text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-xl shadow-slate-200/50 border border-slate-100 flex items-center gap-2 font-black text-xs uppercase tracking-widest"
                    >
                        <BarChart3 size={18} /> Xuất dữ liệu
                    </button>
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="px-8 py-4 bg-indigo-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200 flex items-center gap-2"
                    >
                        <Plus size={18} /> Tạo đơn hàng
                    </button>
                </div>
            </div>

            {toast && <ToastNotification message={toast.message} type={toast.type} />}

            <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                    hidden: { opacity: 0 },
                    visible: {
                        opacity: 1,
                        transition: {
                            staggerChildren: 0.1
                        }
                    }
                }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
            >
                {[
                    { icon: ShoppingCart, title: "Tổng đơn hàng", value: stats?.totalOrders?.toString() || '0', color: "bg-indigo-600" },
                    { icon: CheckCircle, title: "Đã thanh toán", value: paidCount?.toString() || '0', color: "bg-emerald-600" },
                    { icon: Clock, title: "Chờ xử lý", value: pendingPaymentCount?.toString() || '0', color: "bg-amber-500" },
                    { icon: Truck, title: "Đang giao", value: totalShippingAndProcessing?.toString() || '0', color: "bg-rose-500" }
                ].map((stat, i) => (
                    <motion.div
                        key={i}
                        variants={{
                            hidden: { opacity: 0, y: 20 },
                            visible: { opacity: 1, y: 0 }
                        }}
                    >
                        <StatCard {...stat} />
                    </motion.div>
                ))}
            </motion.div>

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white/70 backdrop-blur-md p-6 rounded-3xl shadow-xl border border-white/50"
            >
                <form onSubmit={handleFormSubmit} className="flex flex-col lg:flex-row items-stretch lg:items-center gap-6">
                    <div className="relative flex-1 group">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
                        <input
                            type="search"
                            placeholder="Tìm kiếm mã đơn, khách hàng..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-12 pr-4 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all text-sm font-bold text-slate-700 placeholder:text-slate-400"
                        />
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-100/50">
                            <span className="pl-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Trạng thái</span>
                            <select
                                value={filterPaymentStatus}
                                onChange={(e) => setFilterPaymentStatus(e.target.value as PaymentStatus | 'All')}
                                className="bg-white border-none rounded-xl py-2 px-4 text-xs font-bold text-slate-600 focus:ring-0 shadow-sm"
                            >
                                <option value="All">Tất cả</option>
                                {ALL_PAYMENT_STATUS_VALUES.map(s => <option key={s} value={s}>{formatPaymentStatus(s)}</option>)}
                            </select>
                        </div>
                        <button type="submit" className="px-8 py-4 bg-slate-800 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition-all shadow-lg">Lọc kết quả</button>
                    </div>
                </form>
            </motion.div>

            {error && <div className="p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100 font-bold text-sm">Lỗi: {error}</div>}

            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
            >
                <OrderTable
                    orders={orders}
                    isLoading={isLoading}
                    onOpenUpdateModal={handleOpenUpdateModal}
                    onOpenDeleteModal={handleOpenDeleteModal}
                    handleViewDetails={handleViewDetails}
                    selectedOrderIds={selectedOrderIds}
                    setSelectedOrderIds={setSelectedOrderIds}
                />
            </motion.div>

            <AnimatePresence>
                {selectedOrderIds.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 100 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 100 }}
                        className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 backdrop-blur-xl border border-white/10 px-8 py-5 rounded-[2.5rem] shadow-2xl flex items-center gap-8 min-w-[500px]"
                    >
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-white/50">Đã chọn</span>
                            <span className="text-xl font-black text-white">{selectedOrderIds.length} <span className="text-xs font-bold text-white/40">đơn hàng</span></span>
                        </div>
                        <div className="h-10 w-[1px] bg-white/10" />
                        <div className="flex items-center gap-3">
                            <button onClick={handleBatchApprove} className="flex items-center gap-2 px-6 py-3 bg-emerald-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all active:scale-95 shadow-lg shadow-emerald-500/20">Duyệt ngay</button>
                            <button onClick={() => handleOpenUpdateModal(null, {})} className="flex items-center gap-2 px-6 py-3 bg-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-white/20 transition-all">Cập nhật nhanh</button>
                            <button onClick={() => setSelectedOrderIds([])} className="px-6 py-3 text-white/40 font-black text-xs uppercase tracking-widest hover:text-white transition-colors">Hủy</button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {totalPages > 1 && (
                <div className="flex justify-center items-center gap-4 mt-8">
                    <button onClick={() => handlePageChange(page - 1)} disabled={page === 1} className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm disabled:opacity-30 hover:bg-slate-50 transition-all"><ChevronLeft size={20} /></button>
                    <span className="text-sm font-black text-slate-800 tracking-widest uppercase">Trang {page} / {totalPages}</span>
                    <button onClick={() => handlePageChange(page + 1)} disabled={page === totalPages} className="p-4 bg-white border border-slate-100 rounded-2xl shadow-sm disabled:opacity-30 hover:bg-slate-50 transition-all"><ChevronRight size={20} /></button>
                </div>
            )}

            <CreateOrderModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} onSuccess={handleSuccessAction} onShowToast={handleShowToast} />
            <UpdateStatusModal isOpen={isUpdateModalOpen} onClose={() => {
                setIsUpdateModalOpen(false);
                setSelectedOrder(null);
                setPendingUpdates({});
            }} order={selectedOrder} updates={pendingUpdates} setUpdates={setPendingUpdates} onConfirm={handleConfirmUpdate} isUpdating={isUpdating} />
            <DeleteConfirmationModal isOpen={isDeleteModalOpen} onClose={() => {
                setIsDeleteModalOpen(false);
                setSelectedOrder(null);
            }} order={selectedOrder} onConfirm={handleConfirmDelete} isDeleting={isDeleting} />
        </div>
    );
}