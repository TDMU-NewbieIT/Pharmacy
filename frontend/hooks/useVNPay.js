// hooks/useVNPay.js
import { useState } from 'react';
import toast from 'react-hot-toast';

const useVNPay = () => {
  const [loading, setLoading] = useState(false);

  // URL backend
  const API_BASE_URL = 'http://localhost:5000/api';

  // hooks/useVNPay.js - SỬA ĐƠN GIẢN
  const createVNPayPayment = async (orderData) => {
    setLoading(true);
    try {
      console.log('🔄 [VNPay] Creating payment:', JSON.stringify(orderData, null, 2));

      // Đảm bảo có paymentMethod
      if (!orderData.paymentMethod) {
        orderData.paymentMethod = 'vnpay';
      }

      const response = await fetch(`${API_BASE_URL}/payment/vnpay/create`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(orderData)
      });

      console.log('📡 [VNPay] Response status:', response.status);

      // Đọc response text để debug
      const text = await response.text();
      console.log('📄 [VNPay] Response text:', text.substring(0, 500));

      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        console.error('❌ [VNPay] JSON parse error:', e);
        throw new Error('Invalid response from server');
      }

      if (!response.ok) {
        console.error('❌ [VNPay] Server error:', data);
        throw new Error(data.message || `Server error: ${response.status}`);
      }

      if (!data.success) {
        throw new Error(data.message || 'Payment creation failed');
      }

      // Kiểm tra và redirect
      if (data.data?.paymentUrl) {
        console.log('🌐 [VNPay] Redirecting to:', data.data.paymentUrl);
        toast.success('Redirecting to VNPay...');
        window.location.href = data.data.paymentUrl;
        return data.data;
      } else {
        throw new Error('No payment URL received');
      }

    } catch (error) {
      console.error('💥 [VNPay] Error:', error);
      toast.error(error.message || 'VNPay payment failed');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const queryVNPayStatus = async (orderId) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/payment/vnpay/status/${orderId}`, {
        headers: {
          'Accept': 'application/json'
        },
        credentials: 'include',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Lỗi khi kiểm tra trạng thái');
      }

      return data.data;

    } catch (error) {
      console.error('VNPay Query Error:', error);
      throw error;
    } finally {
      setLoading(false);
    }
  };


  return {
    createVNPayPayment,
    queryVNPayStatus,
    loading
  };
};

export default useVNPay;