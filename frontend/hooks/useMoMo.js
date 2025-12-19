import { useState } from 'react';
import toast from 'react-hot-toast';

const useMoMo = () => {
  const [loading, setLoading] = useState(false);

  const createMoMoPayment = async (paymentData) => {
    setLoading(true);

    try {
      const response = await fetch('http://localhost:5000/api/payment/momo/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 🛑 BỎ: 'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        // 🔑 THÊM DÒNG NÀY ĐỂ GỬI SESSION COOKIE
        credentials: 'include',
        body: JSON.stringify(paymentData)
      });

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message);
      }

      const { payUrl, deeplink } = data.data;

      if (payUrl) {
        // Luôn ưu tiên PayUrl (Web/Desktop)
        window.location.href = payUrl;
      } else if (deeplink) {
        // Dùng Deeplink nếu PayUrl không có (hoặc nếu là môi trường mobile)
        window.location.href = deeplink;
      } else {
        throw new Error("MoMo API không trả về đường dẫn thanh toán hợp lệ.");
      }

      return data.data;

    } catch (error) {
      console.error('MoMo Error:', error);
      toast.error(`Lỗi MoMo: ${error.message}`);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const queryMoMoStatus = async (orderId) => {
    try {
      const response = await fetch(`http://localhost:5000/api/payment/momo/query?orderId=${orderId}`, {
        headers: {
          // 🛑 BỎ: 'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        // 🔑 THÊM DÒNG NÀY ĐỂ GỬI SESSION COOKIE
        credentials: 'include',
      });

      const data = await response.json();
      return data.data;
    } catch (error) {
      console.error('MoMo Query Error:', error);
      throw error;
    }
  };

  return {
    createMoMoPayment,
    queryMoMoStatus,
    loading
  };
};

export default useMoMo;