import { useState, useEffect, useCallback } from 'react';

type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED" | "UNKNOWN";
type OrderStatus =
  | "PENDING_PAYMENT"
  | "PAID"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "FAILED"
  | "UNKNOWN";

interface Order {
  orderMongoId: string;
  displayId: string;
  customerCode: string;
  customer: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  total: string;
  date: string;
}

interface OrderStats {
  totalOrders?: number;
  statusCounts?: Partial<Record<OrderStatus, number>>;
  paymentCounts?: Partial<Record<PaymentStatus, number>>;
  totalRevenue?: number;
  deletedOrders?: number;
  deletedRevenue?: number;
}

type UpdatableStatus = {
  paymentStatus?: PaymentStatus;
  orderStatus?: OrderStatus;
};

type UpdateResult = { success: boolean; message: string; };
type DeleteResult = { success: boolean; message: string; data?: any; };

const API_BASE_URL = "/api/orders/admin";

const formatOrderData = (data: any[]): Order[] =>
  data.map((order: any) => {
    const id = order._id || order.orderId;
    const customerCode = order.user?.code || 'N/A';
    return {
      orderMongoId: id,
      displayId: order.orderId || customerCode || id,
      customerCode,
      customer: order.recipientName || order.user?.name || 'Khách hàng ẩn danh',
      orderStatus: (order.status || 'UNKNOWN') as OrderStatus,
      paymentStatus: (order.payment?.status || 'UNKNOWN') as PaymentStatus,
      total: new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(order.finalAmount || 0),
      date: order.createdAt ? new Date(order.createdAt).toLocaleDateString('vi-VN') : ''
    };
  });

export const useOrderManagement = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<PaymentStatus | 'All'>('All');
  const [page, setPage] = useState(1);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [stats, setStats] = useState<OrderStats | null>(null);

  const updateUrlAndState = useCallback((newSearch: string, newPaymentStatus: PaymentStatus | 'All', newPage: number) => {
    const params = new URLSearchParams();
    if (newSearch) params.set('search', newSearch);
    if (newPaymentStatus !== 'All') params.set('paymentStatus', newPaymentStatus);
    params.set('page', String(newPage));
    if (typeof window !== 'undefined') window.history.pushState({}, '', `?${params.toString()}`);
    setSearchTerm(newSearch); setFilterPaymentStatus(newPaymentStatus); setPage(newPage);
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/stats`, { credentials: 'include' });
      const result = await res.json().catch(() => ({}));

      setStats({
        totalOrders: result.data?.totalOrders ?? 0,
        statusCounts: result.data?.statusCounts ?? {},
        paymentCounts: result.data?.paymentCounts ?? {},
        totalRevenue: result.data?.totalRevenue ?? 0,
        deletedOrders: result.data?.deletedOrders ?? 0,
        deletedRevenue: result.data?.deletedRevenue ?? 0
      });
    } catch {
      setStats({
        totalOrders: 0,
        statusCounts: {},
        paymentCounts: {},
        totalRevenue: 0,
        deletedOrders: 0,
        deletedRevenue: 0
      });
    }
  }, []);


  const fetchOrders = useCallback(async () => {
    setIsLoading(true); setError(null);
    const q = new URLSearchParams({ page: String(page) });
    if (searchTerm) q.append('search', searchTerm);
    if (filterPaymentStatus !== 'All') q.append('paymentStatus', filterPaymentStatus);
    try {
      const res = await fetch(`${API_BASE_URL}?${q.toString()}`, { credentials: 'include' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({ message: 'Lỗi' }));
        throw new Error(data.message || 'Lỗi tải danh sách');
      }
      const result = await res.json();
      setOrders(formatOrderData(result.data || []));
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (err: any) {
      setError(err?.message ?? String(err));
    } finally {
      setIsLoading(false);
    }
  }, [page, searchTerm, filterPaymentStatus]);

  const handleUpdateStatus = useCallback(async (orderId: string, updates: UpdatableStatus): Promise<UpdateResult> => {
    if (!updates.paymentStatus && !updates.orderStatus) return { success: false, message: 'Không có thay đổi' };
    const body: any = {};
    if (updates.paymentStatus) body.payment = { status: updates.paymentStatus };
    if (updates.orderStatus) body.status = updates.orderStatus;
    try {
      const res = await fetch(`${API_BASE_URL}/${orderId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(body) });
      if (!res.ok) {
        const d = await res.json().catch(() => ({ message: 'Lỗi' }));
        throw new Error(d.message || 'Cập nhật thất bại');
      }
      await fetchOrders(); await fetchStats();
      return { success: true, message: 'Cập nhật thành công' };
    } catch (err: any) {
      return { success: false, message: err?.message ?? 'Lỗi' };
    }
  }, [fetchOrders, fetchStats]);

  const batchUpdateOrders = useCallback(async (orderIds: string[], updates: UpdatableStatus): Promise<UpdateResult> => {
    try {
      const body: any = {};
      if (updates.paymentStatus) body.payment = { status: updates.paymentStatus };
      if (updates.orderStatus) body.status = updates.orderStatus;

      const res = await fetch(`${API_BASE_URL}/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderIds, updates: body })
      });

      if (!res.ok) {
        const d = await res.json().catch(() => ({ message: 'Lỗi' }));
        throw new Error(d.message || 'Cập nhật hàng loạt thất bại');
      }

      await fetchOrders(); await fetchStats();
      return { success: true, message: 'Cập nhật hàng loạt thành công' };
    } catch (err: any) {
      return { success: false, message: err?.message ?? 'Lỗi' };
    }
  }, [fetchOrders, fetchStats]);

  const deleteOrder = useCallback(async (orderId: string): Promise<DeleteResult> => {
    try {
      const res = await fetch(`${API_BASE_URL}/${orderId}`, { method: 'DELETE', credentials: 'include' });
      if (res.status === 404) return { success: false, message: 'Chức năng xóa chưa được triển khai' };
      if (!res.ok) {
        const d = await res.json().catch(() => ({ message: 'Lỗi' }));
        throw new Error(d.message);
      }
      const result = await res.json();
      await fetchOrders(); await fetchStats();
      return { success: true, message: result.message || 'Đã xóa', data: result.data };
    } catch (err: any) {
      return { success: false, message: err?.message ?? 'Lỗi' };
    }
  }, [fetchOrders, fetchStats]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const p = new URLSearchParams(window.location.search);
    setSearchTerm(p.get('search') || '');
    const payment = p.get('paymentStatus') as PaymentStatus | null;
    setFilterPaymentStatus(payment ?? 'All');
    const pageParam = parseInt(p.get('page') || '1', 10);
    setPage(Number.isNaN(pageParam) ? 1 : pageParam);
  }, []);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);
  useEffect(() => { fetchStats(); }, [fetchStats]);

  const statusCounts = stats?.statusCounts ?? {};
  const paymentCounts = stats?.paymentCounts ?? {};

  const deliveredCount = (statusCounts as Record<string, number>)['DELIVERED'] ?? 0;
  const shippedCount = (statusCounts as Record<string, number>)['SHIPPED'] ?? 0;
  const processingCount = (statusCounts as Record<string, number>)['PROCESSING'] ?? 0;
  const totalShippingAndProcessing = deliveredCount + shippedCount + processingCount;

  const paidCount = (paymentCounts as Record<string, number>)['SUCCESS'] ?? 0;
  const pendingPaymentCount = (paymentCounts as Record<string, number>)['PENDING'] ?? 0;

  const handleFormSubmit = (newSearch: string, newPaymentStatus: PaymentStatus | 'All') => updateUrlAndState(newSearch, newPaymentStatus, 1);
  const handlePageChange = (newPage: number) => { if (newPage >= 1 && newPage <= totalPages) updateUrlAndState(searchTerm, filterPaymentStatus, newPage); };
  const handleSuccessAction = () => { fetchOrders(); fetchStats(); };

  return {
    orders, isLoading, error, totalPages, page, stats,
    searchTerm, filterPaymentStatus,
    deliveredCount, shippedCount, processingCount, totalShippingAndProcessing,
    paidCount, pendingPaymentCount,
    setSearchTerm, setFilterPaymentStatus,
    handleFormSubmit, handlePageChange, handleUpdateStatus, batchUpdateOrders, deleteOrder, handleSuccessAction
  };
};

export type { Order, PaymentStatus, OrderStatus, UpdatableStatus, OrderStats, UpdateResult, DeleteResult };
export const ALL_PAYMENT_STATUS_VALUES: PaymentStatus[] = ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'UNKNOWN'];
export const ALL_ORDER_STATUS_VALUES: OrderStatus[] = ['PENDING_PAYMENT', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED', 'UNKNOWN'];
