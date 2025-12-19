"use client";

import { create } from "zustand";
import Cookies from "js-cookie";

export interface CartItem {
  _id: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

interface CartStore {
  cartCount: number;
  items: CartItem[];
  showLoginForm: boolean;
  isLoggedIn: boolean;

  setCartCount: (count: number) => void;
  addToCart: (item: CartItem, quantity?: number) => Promise<void>;
  removeFromCart: (_id: string) => Promise<void>;
  clearCart: () => void;

  loadLocalCart: () => void;
  fetchCartCount: () => Promise<void>;

  openLoginForm: () => void;
  closeLoginForm: () => void;
}

// 🔑 Đảm bảo API_BASE_URL (http://localhost:5000/api) là chính xác
const CART_COOKIE_KEY = "123456tdmu";
const API_BASE_URL = "http://localhost:5000/api";

const useCartCount = create<CartStore>((set, get) => ({
  cartCount: 0,
  items: [],
  showLoginForm: false,
  isLoggedIn: false,

  setCartCount: (count) => set({ cartCount: count }),

  loadLocalCart: () => {
    const saved = Cookies.get(CART_COOKIE_KEY);
    if (!saved) return;

    const parsed = JSON.parse(saved) as CartItem[];
    const cartCount = parsed.reduce((s, i) => s + i.quantity, 0);

    set({
      items: parsed,
      cartCount,
      isLoggedIn: false,
    });
  },

  addToCart: async (item, quantity = 1) => {
    const { items, isLoggedIn, fetchCartCount } = get();

    if (isLoggedIn) {
      // --- LOGIC API KHI ĐÃ ĐĂNG NHẬP (POST /api/carts) ---
      try {
        const res = await fetch(`${API_BASE_URL}/carts`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ _id: item._id, quantity }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          // toast.error(data.message || "Thêm vào giỏ hàng thất bại.");
          return;
        }
        await fetchCartCount();
      } catch (err) {
        console.error("API addToCart error:", err);
      }
      return;
    }

    // --- LOGIC COOKIE KHI CHƯA ĐĂNG NHẬP ---
    const exists = items.find((i) => i._id === item._id);
    let newItems: CartItem[];

    if (exists) {
      newItems = items.map((i) =>
        i._id === item._id ? { ...i, quantity: i.quantity + quantity } : i
      );
    } else {
      newItems = [...items, { ...item, quantity: quantity }];
    }

    const cartCount = newItems.reduce((sum, i) => sum + i.quantity, 0);
    set({ items: newItems, cartCount });
    Cookies.set(CART_COOKIE_KEY, JSON.stringify(newItems), { expires: 7 });
  },

  removeFromCart: async (_id) => {
    const { items, isLoggedIn, fetchCartCount } = get();

    if (isLoggedIn) {
      // --- LOGIC API KHI ĐÃ ĐĂNG NHẬP (DELETE /api/carts/:id) ---
      try {
        // Sử dụng DELETE và ID TRONG URL
        const res = await fetch(`${API_BASE_URL}/carts/${_id}`, {
          method: "DELETE",
          credentials: "include",
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          // toast.error(data.message || "Xóa sản phẩm thất bại.");
          return;
        }
        await fetchCartCount();
      } catch (err) {
        console.error("API removeFromCart error:", err);
      }
      return;
    }

    // --- LOGIC COOKIE KHI CHƯA ĐĂNG NHẬP ---
    const newItems = items.filter((i) => i._id !== _id);
    const cartCount = newItems.reduce((sum, i) => sum + i.quantity, 0);

    set({ items: newItems, cartCount });

    if (newItems.length === 0) {
      Cookies.remove(CART_COOKIE_KEY);
    } else {
      Cookies.set(CART_COOKIE_KEY, JSON.stringify(newItems), { expires: 7 });
    }
  },

  clearCart: () => {
    Cookies.remove(CART_COOKIE_KEY);
    set({ items: [], cartCount: 0 });
  },

  openLoginForm: () => set({ showLoginForm: true }),
  closeLoginForm: () => set({ showLoginForm: false }),

  fetchCartCount: async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/carts`, {
        method: "GET",
        credentials: "include",
      });

      const data = await res.json();

      if (res.status === 401) {
        // Nếu nhận 401 (chưa đăng nhập), chuyển về giỏ hàng cục bộ
        get().loadLocalCart();
        set({ isLoggedIn: false });
        return;
      }

      if (!res.ok || !data.success) {
        set({ isLoggedIn: false });
        return;
      }

      // Lấy dữ liệu từ Server
      const items: CartItem[] = data.items.map((item: any) => ({
        _id: item._id,
        name: item.name,
        quantity: Number(item.quantity) || 1,
        price: Number(item.price) || 0,
        image: item.image || "",
      }));

      const cartCount = data.total;

      set({
        items,
        cartCount,
        isLoggedIn: true, // Đã đăng nhập và lấy dữ liệu thành công
      });

      // Xóa giỏ hàng cục bộ sau khi đồng bộ với Server
      Cookies.remove(CART_COOKIE_KEY);
    } catch (err) {
      console.error("fetchCartCount error:", err);
      // Nếu lỗi mạng/server, quay lại sử dụng giỏ hàng cục bộ
      get().loadLocalCart();
    }
  },
}));

export default useCartCount;