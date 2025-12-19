// hooks/useProductReviews.ts
"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "react-hot-toast";

interface Review {
  _id?: string;
  name: string;
  phone?: string;
  email?: string;
  rating: number;
  title?: string;
  text: string;
  createdAt?: Date | string;
  _local?: boolean;
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
}

export default function useProductReviews(productId: string | undefined) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats>({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const API_ORIGIN = "http://localhost:5000";

  const loadReviews = useCallback(async () => {
    if (!productId) return;

    const reviewKey = `reviews_${productId}`;
    
    try {
      setLoading(true);
      
      // Thử fetch từ API
      const res = await fetch(`${API_ORIGIN}/api/products/${productId}/reviews`, {
        cache: "no-store",
        headers: {
          "Accept": "application/json",
        },
      });

      console.log("Reviews API Response:", {
        status: res.status,
        ok: res.ok,
        url: `${API_ORIGIN}/api/products/${productId}/reviews`
      });

      if (res.ok) {
        const data = await res.json();
        console.log("Reviews data:", data);
        
        // Xử lý dữ liệu trả về (có thể là array hoặc object có reviews property)
        let reviewList: Review[] = [];
        if (Array.isArray(data)) {
          reviewList = data;
        } else if (data.reviews && Array.isArray(data.reviews)) {
          reviewList = data.reviews;
        } else if (data.data && Array.isArray(data.data)) {
          reviewList = data.data;
        }

        // Thêm reviews từ localStorage nếu có
        try {
          const localReviews = JSON.parse(localStorage.getItem(reviewKey) || "[]");
          const validLocalReviews = localReviews.filter((r: any) => r._local === true);
          reviewList = [...validLocalReviews, ...reviewList];
        } catch (e) {
          console.warn("Không thể đọc reviews từ localStorage:", e);
        }

        setReviews(reviewList);
        
        // Tính toán thống kê
        calculateStats(reviewList);
        setLoading(false);
        return;
      } else {
        console.warn(`API trả về status ${res.status}`, await res.text().catch(() => ''));
      }
    } catch (err) {
      console.error("Lỗi fetch reviews từ API:", err);
    }

    // Fallback: lấy từ localStorage nếu API fail
    try {
      const localKey = `reviews_${productId}`;
      const stored = localStorage.getItem(localKey);
      const reviewList = stored ? JSON.parse(stored) : [];
      
      console.log("Đang dùng reviews từ localStorage:", reviewList.length);
      
      if (Array.isArray(reviewList)) {
        setReviews(reviewList);
        calculateStats(reviewList);
        setLoading(false);
        return;
      } else {
        throw new Error("Dữ liệu localStorage không hợp lệ");
      }
    } catch (err) {
      console.error("Lỗi đọc reviews từ localStorage:", err);
      // Không throw error ở đây, chỉ set mảng rỗng
      setReviews([]);
      calculateStats([]);
      setLoading(false);
    }
  }, [productId]);

  const calculateStats = (reviewList: Review[]) => {
    if (!reviewList || reviewList.length === 0) {
      setStats({
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });
      return;
    }

    const total = reviewList.length;
    const sum = reviewList.reduce((acc, r) => acc + (r.rating || 0), 0);
    const average = total > 0 ? sum / total : 0;

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviewList.forEach(r => {
      const rating = Math.min(5, Math.max(1, Math.round(r.rating)));
      distribution[rating as keyof typeof distribution]++;
    });

    setStats({
      averageRating: parseFloat(average.toFixed(1)),
      totalReviews: total,
      ratingDistribution: distribution,
    });
  };

  const submitReview = useCallback(async (
    reviewData: Omit<Review, 'createdAt'>,
    showToast = true
  ) => {
    if (!productId) {
      if (showToast) toast.error("Không có ID sản phẩm");
      return false;
    }

    setSubmitting(true);
    const localKey = `reviews_${productId}`;
    
    try {
      // Thử gửi lên server
      const res = await fetch(`${API_ORIGIN}/api/products/${productId}/reviews`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reviewData),
      });

      let newReview: Review;
      
      if (res.ok) {
        const data = await res.json();
        newReview = {
          ...reviewData,
          _id: data._id || Date.now().toString(),
          createdAt: new Date().toISOString(),
        };
        
        if (showToast) toast.success("Đã gửi đánh giá thành công!");
      } else {
        // Fallback: lưu cục bộ
        console.warn("Server trả về lỗi, lưu cục bộ");
        newReview = {
          ...reviewData,
          _id: `local_${Date.now()}`,
          _local: true,
          createdAt: new Date().toISOString(),
        };
        
        if (showToast) toast.success("Đã lưu đánh giá cục bộ!");
      }

      // Cập nhật state và localStorage
      const existing = JSON.parse(localStorage.getItem(localKey) || "[]");
      const updated = [newReview, ...existing];
      localStorage.setItem(localKey, JSON.stringify(updated));
      
      setReviews(prev => [newReview, ...prev]);
      calculateStats([newReview, ...reviews]);
      
      setSubmitting(false);
      return true;

    } catch (err) {
      console.error("Lỗi gửi đánh giá:", err);
      
      // Lưu cục bộ khi offline
      const newReview: Review = {
        ...reviewData,
        _id: `local_${Date.now()}`,
        _local: true,
        createdAt: new Date().toISOString(),
      };
      
      const existing = JSON.parse(localStorage.getItem(localKey) || "[]");
      const updated = [newReview, ...existing];
      localStorage.setItem(localKey, JSON.stringify(updated));
      
      setReviews(prev => [newReview, ...prev]);
      calculateStats([newReview, ...reviews]);
      
      if (showToast) toast.success("Đã lưu đánh giá cục bộ (offline)!");
      setSubmitting(false);
      return true;
    }
  }, [productId, reviews]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  return {
    reviews,
    stats,
    loading,
    submitting,
    submitReview,
    refreshReviews: loadReviews,
  };
}