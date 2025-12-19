"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  Trash2,
  Minus,
  Plus,
  X,
  Check,
  CreditCard,
  Wallet,
  Smartphone,
  QrCode,
  Building,
  Globe,
  ChevronRight,
} from "lucide-react";
import toast from "react-hot-toast";
import useCartCount from "@/hooks/useCartCount";
import useAuth from "@/hooks/useAuth";
import useAddressData from "@/hooks/useAddressData";
import { SlArrowLeft } from "react-icons/sl";
import useVNPay from "@/hooks/useVNPay";
import useMoMo from "@/hooks/useMoMo";
import { useSession } from "next-auth/react";

interface CartItem {
  _id: string;
  name: string;
  price: number;
  discountedPrice?: number;
  image?: string;
  quantity: number;
}

interface Cart {
  items: CartItem[];
}

interface Voucher {
  code: string;
  text: string;
  value: number;
  type: "discount" | "shipping";
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
}

interface FormErrors {
  [key: string]: string;
}

const API_URL = "http://localhost:5000/api/carts";

export default function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [mounted, setMounted] = useState(false);
  const { setCartCount } = useCartCount();
  const [showCheckout, setShowCheckout] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [deletingProduct, setDeletingProduct] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [invoiceType, setInvoiceType] = useState("company");
  const [showVoucherSelector, setShowVoucherSelector] = useState(false);
  const [selectedVoucherCode, setSelectedVoucherCode] = useState<string | null>(
    null
  );
  const [deliveryMethod, setDeliveryMethod] = useState<"home" | "store">(
    "home"
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("cash");
  const [loading, setLoading] = useState(false);
  const [bankBranch, setBankBranch] = useState("");
  const [formErrors, setFormErrors] = useState<FormErrors>({});
  const [showPaymentConfirm, setShowPaymentConfirm] = useState(false);
  const { data: session, status } = useSession();
  const [sessionError, setSessionError] = useState(false);
  const { isAuthenticated } = useAuth();

  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [specificAddress, setSpecificAddress] = useState("");
  const [note, setNote] = useState("");
  const [invoiceData, setInvoiceData] = useState({
    taxCode: "",
    companyName: "",
    personalName: "",
    personalPhone: "",
    address: "",
    email: "",
  });

  const { createVNPayPayment, loading: vnpayLoading } = useVNPay();
  const { createMoMoPayment, loading: momoLoading } = useMoMo();

  const paymentMethods: PaymentMethod[] = [
    {
      id: "cash",
      name: "Tiền mặt khi nhận hàng",
      icon: <Wallet className="w-8 h-8 text-green-600" />,
      description: "Thanh toán bằng tiền mặt khi nhận được hàng",
    },
    {
      id: "bank_transfer",
      name: "Chuyển khoản (QR Code)",
      icon: <QrCode className="w-8 h-8 text-blue-600" />,
      description: "Quét mã QR để chuyển khoản ngân hàng",
    },
    {
      id: "momo",
      name: "Thanh toán bằng MoMo",
      icon: <img src="/images/momo.webp" className="w-8 h-8" alt="MoMo" />,
      description: "Thanh toán qua ứng dụng MoMo",
    },
    {
      id: "zalopay",
      name: "Thanh toán bằng ZaloPay",
      icon: (
        <img
          src="https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ZaloPay.png"
          className="w-8 h-8"
          alt="ZaloPay"
        />
      ),
      description: "Thanh toán qua ứng dụng ZaloPay",
    },
    {
      id: "credit_card",
      name: "Thẻ quốc tế (Visa, Master...), Apple Pay",
      icon: <CreditCard className="w-8 h-8 text-purple-600" />,
      description: "Thanh toán bằng thẻ Visa, Mastercard hoặc Apple Pay",
    },
    {
      id: "atm",
      name: "Thẻ ATM nội địa và tài khoản ngân hàng",
      icon: <Building className="w-8 h-8 text-orange-600" />,
      description: "Thanh toán qua thẻ ATM hoặc Internet Banking",
    },
    {
      id: "vnpay",
      name: "Thanh toán bằng cổng VNPay",
      icon: <Globe className="w-8 h-8 text-red-600" />,
      description: "Thanh toán qua cổng thanh toán VNPay",
    },
  ];

  const vouchers: Voucher[] = [
    { code: "GIAM10", text: "Giảm 10%", value: 10, type: "discount" },
    { code: "GIAM20", text: "Giảm 20% đơn từ 200k", value: 20, type: "discount" },
    { code: "GIAM50K", text: "Giảm 50K đơn từ 500k", value: 50000, type: "discount" },
    {
      code: "SHIPFREE",
      text: "Miễn phí vận chuyển",
      value: 30000,
      type: "shipping",
    },
    { code: "CHAOBANMOI", text: "Giảm 15% cho bạn mới", value: 15, type: "discount" },
  ];

  const {
    provinces,
    districts,
    wards,
    selectedProvince,
    selectedDistrict,
    selectedWard,
    handleProvinceChange,
    handleDistrictChange,
    handleWardChange,
  } = useAddressData();

  useEffect(() => {
    const savedInfo = localStorage.getItem("userShippingInfo");
    if (savedInfo) {
      try {
        const info = JSON.parse(savedInfo);
        setRecipientName(info.name || "");
        setRecipientPhone(info.phone || "");
        setRecipientEmail(info.email || "");
      } catch (error) {
        console.error("Error loading saved user info:", error);
      }
    }
  }, []);

  const saveUserInfo = useCallback(() => {
    const userInfo = {
      name: recipientName,
      phone: recipientPhone,
      email: recipientEmail,
    };
    localStorage.setItem("userShippingInfo", JSON.stringify(userInfo));
  }, [recipientName, recipientPhone, recipientEmail]);

  const fetchCart = useCallback(async () => {
    try {
      console.log("Fetching cart from:", API_URL);

      const res = await fetch(API_URL, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      console.log("Cart fetch response:", res.status, res.statusText);

      if (res.status === 401) {
        // Attempt session restoration if logged in via NextAuth or Credential Auth
        if (status === 'authenticated' || isAuthenticated) {
          console.log("Session mismatch detected (Frontend Auth / Backend 401).");

          // Try OAuth restoration first
          if (status === 'authenticated' && session?.user) {
            const user = session.user as any;
            const provider = user.googleId ? 'google' : (user.githubId ? 'github' : null);

            if (provider) {
              try {
                const syncEndpoint = provider === 'google' ? 'google-sync' : 'github-sync';
                const syncRes = await fetch(`http://localhost:5000/api/users/${syncEndpoint}`, {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  credentials: 'include',
                  body: JSON.stringify({
                    email: user.email,
                    name: user.name,
                    [provider + 'Id']: user[provider + 'Id']
                  })
                });

                if (syncRes.ok) {
                  console.log("OAuth session restored. Retrying cart fetch...");
                  const retryRes = await fetch(API_URL, {
                    method: "GET",
                    headers: { "Content-Type": "application/json" },
                    credentials: "include",
                  });

                  if (retryRes.ok) {
                    const retryData = await retryRes.json();
                    const retryItems = Array.isArray(retryData.items) ? retryData.items : [];
                    setCart({ items: retryItems });
                    setCartCount(retryItems.reduce((s: number, it: CartItem) => s + (it.quantity || 0), 0));
                    return { items: retryItems };
                  }
                }
              } catch (e) { console.error("OAuth restore failed", e); }
            }
          }

          // For credential users: Try to restore by calling /api/users/me
          // This will use the existing session cookie if it's still valid
          if (isAuthenticated) {
            try {
              console.log("Attempting credential session restore...");
              const meRes = await fetch("http://localhost:5000/api/users/me", {
                method: "GET",
                credentials: "include",
              });

              if (meRes.ok) {
                console.log("Credential session still valid. Retrying cart...");
                const retryRes = await fetch(API_URL, {
                  method: "GET",
                  headers: { "Content-Type": "application/json" },
                  credentials: "include",
                });

                if (retryRes.ok) {
                  const retryData = await retryRes.json();
                  const retryItems = Array.isArray(retryData.items) ? retryData.items : [];
                  setCart({ items: retryItems });
                  setCartCount(retryItems.reduce((s: number, it: CartItem) => s + (it.quantity || 0), 0));
                  return { items: retryItems };
                }
              }
            } catch (e) {
              console.error("Credential restore failed", e);
            }
          }

          // If we reach here, restoration failed for both OAuth and Credentials
          // Show "Session Expired" UI
          console.warn("Could not restore session. Triggering manual re-login UI.");
          setSessionError(true);
          return { items: [] };
        }

        // Low-level guest fallback (only if status !== 'authenticated')
        console.log("User not authenticated - Loading from Cookie");
        try {
          const match = document.cookie.match(new RegExp('(^| )123456tdmu=([^;]+)'));
          if (match) {
            const items = JSON.parse(decodeURIComponent(match[2]));
            console.log("Loaded guest cart from cookie:", items);
            setCart({ items });
            setCartCount(items.reduce((s: any, it: any) => s + (it.quantity || 0), 0));
            return { items };
          }
        } catch (e) {
          console.error("Error parsing guest cookie", e);
        }

        return { items: [] };
      }

      if (!res.ok) {
        console.error("Cart fetch failed");
        setCart({ items: [] });
        setCartCount(0);
        return { items: [] };
      }

      const data = await res.json();
      console.log("Cart data:", data);

      const items = Array.isArray(data.items) ? data.items : [];

      setCart({ items });
      setCartCount(
        items.reduce((s: number, it: CartItem) => s + (it.quantity || 0), 0)
      );

      return { items };
    } catch (error) {
      console.error("Error fetching cart:", error);
      setCart({ items: [] });
      setCartCount(0);
      return { items: [] };
    }
  }, [setCartCount, status, session, isAuthenticated]);

  useEffect(() => {
    setMounted(true);
    const loadCart = async () => {
      await fetchCart();
    };
    loadCart();
  }, [fetchCart]);

  useEffect(() => {
    if (cart) {
      const qty = cart.items.reduce((s, it) => s + it.quantity, 0);
      localStorage.setItem("cartCount", String(qty));
    }
  }, [cart]);

  const handleSelectAll = () => {
    if (!cart) return;
    setSelectedItems(
      selectedItems.length === cart.items.length
        ? []
        : cart.items.map((i) => i._id)
    );
  };

  const handleSelectOne = (productId: string) => {
    setSelectedItems((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  };

  const handleUpdateQuantity = async (productId: string, newQty: number) => {
    try {
      console.log("DEBUG - handleUpdateQuantity called");
      console.log("productId:", productId);
      console.log("newQty:", newQty);

      const fullUrl = `${API_URL}/update-quantity`;
      console.log("FULL URL BEING CALLED:", fullUrl);
      console.log("API_URL base:", API_URL);

      if (!fullUrl.includes("localhost:5000")) {
        console.error(
          "ERROR: URL không chứa localhost:5000! Có thể đang gọi sai server"
        );
        toast.error("Lỗi cấu hình URL");
        return;
      }

      const res = await fetch(fullUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          _id: productId,
          quantity: newQty,
        }),
      });

      console.log("Response Details:");
      console.log("  Status:", res.status, res.statusText);
      console.log("  URL:", res.url);
      console.log("  Redirected:", res.redirected);
      console.log("  Type:", res.type);

      const responseText = await res.text();
      console.log("Response text (first 500 chars):");
      console.log(responseText.substring(0, 500));

      if (
        responseText.includes("<!DOCTYPE") ||
        responseText.includes("<html")
      ) {
        console.error("ERROR: Received HTML instead of JSON!");
        console.error("Có thể frontend đang gọi sai URL hoặc bị redirect");

        if (res.redirected) {
          console.error("Request was redirected to:", res.url);
        }

        toast.error("Lỗi server: Nhận được HTML thay vì JSON");
        return;
      }

      try {
        const data = JSON.parse(responseText);
        console.log("SUCCESS: Parsed JSON response:", data);

        if (data.success) {
          setCart({ items: data.items || [] });
          const qty = data.items.reduce(
            (sum: number, it: CartItem) => sum + it.quantity,
            0
          );
          setCartCount(qty);
          toast.success("Cập nhật số lượng thành công!");
        } else {
          toast.error(data.message || "Cập nhật thất bại");
        }
      } catch (jsonError) {
        console.error("SON Parse Error:", jsonError);
        toast.error("Lỗi định dạng dữ liệu");
      }
    } catch (error: any) {
      console.error("Network Error:", error);
      toast.error("Lỗi kết nối");
    }
  };

  const handleRemove = async (productId: string) => {
    try {
      console.log("Removing product:", productId);

      const res = await fetch(`${API_URL}/remove`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ _id: productId }),
      });

      console.log("Remove response status:", res.status);

      if (!res.ok) {
        console.error("Remove failed");
        return;
      }

      const data = await res.json();
      console.log("Remove successful:", data);

      setCart({ items: data.items || [] });
      setCartCount(
        data.items?.reduce((sum: number, i: CartItem) => sum + i.quantity, 0) ||
        0
      );

      toast.success("Đã xóa sản phẩm khỏi giỏ hàng!");
      setSelectedItems((prev) => prev.filter((id) => id !== productId));
    } catch (error) {
      console.error("Error removing item:", error);
      toast.error("Không thể xóa sản phẩm");
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const currentItem = cart?.items.find((i) => i._id === productId);

    if (!currentItem) return;

    const newQty = currentItem.quantity + delta;

    if (newQty < 1) {
      setDeletingProduct(productId);
      setShowConfirm(true);
      return;
    }

    setCart((prev) =>
      prev
        ? {
          ...prev,
          items: prev.items.map((item) =>
            item._id === productId ? { ...item, quantity: newQty } : item
          ),
        }
        : prev
    );

    handleUpdateQuantity(productId, newQty);
  };

  const total =
    cart?.items
      .filter((i) => selectedItems.includes(i._id))
      .reduce((sum, i) => {
        const priceToUse = (i.discountedPrice !== undefined && i.discountedPrice > 0 && i.discountedPrice < i.price) ? i.discountedPrice : i.price;
        return sum + priceToUse * i.quantity;
      }, 0) || 0;

  const shippingFee = deliveryMethod === "home" ? (total >= 300000 ? 0 : 30000) : 0;

  const [discountAmount, setDiscountAmount] = useState(0);

  useEffect(() => {
    if (!selectedVoucherCode) {
      setDiscountAmount(0);
      return;
    }
    const voucher = vouchers.find((v) => v.code === selectedVoucherCode);
    if (!voucher) return;

    let discount = 0;

    // Logic tính giảm giá
    const isShippingVoucher = voucher.type === 'shipping';
    const isPercentage = voucher.type === 'discount' && voucher.value <= 100 && voucher.value > 0;
    const isFixed = voucher.type === 'discount' && voucher.value > 100;

    if (isShippingVoucher) {
      discount = deliveryMethod === 'home' ? Math.min(shippingFee, voucher.value) : 0;
    } else if (isPercentage) {
      discount = total * (voucher.value / 100);
    } else if (isFixed) {
      discount = voucher.value;
    }

    setDiscountAmount(discount);
  }, [selectedVoucherCode, total, shippingFee, deliveryMethod]);

  const finalTotal = Math.max(0, total + shippingFee - discountAmount);

  const validateForm = (): boolean => {
    const errors: FormErrors = {};

    if (!recipientName.trim())
      errors.recipientName = "Họ và tên không được để trống";
    if (!recipientPhone.trim())
      errors.recipientPhone = "Số điện thoại không được để trống";

    const phoneRegex = /^(0[3|5|7|8|9])+([0-9]{8})$/;
    if (recipientPhone.trim() && !phoneRegex.test(recipientPhone)) {
      errors.recipientPhone = "Số điện thoại không hợp lệ (VD: 0912345678)";
    }

    if (recipientEmail.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(recipientEmail)) {
        errors.recipientEmail = "Email không hợp lệ";
      }
    }

    if (deliveryMethod === "home") {
      if (!selectedProvince) errors.province = "Vui lòng chọn Tỉnh/Thành phố";
      if (!selectedDistrict) errors.district = "Vui lòng chọn Quận/Huyện";
      if (!selectedWard) errors.ward = "Vui lòng chọn Phường/Xã";
      if (!specificAddress.trim())
        errors.specificAddress = "Địa chỉ cụ thể không được để trống";
    }

    if (deliveryMethod === "store" && !bankBranch) {
      errors.bankBranch = "Vui lòng chọn chi nhánh nhà thuốc";
    }
    if (showForm) {
      if (invoiceType === "company") {
        if (!invoiceData.taxCode?.trim())
          errors.taxCode = "Mã số thuế không được để trống";
        if (!invoiceData.companyName?.trim())
          errors.companyName = "Tên công ty không được để trống";
      } else {
        if (!invoiceData.personalName?.trim())
          errors.personalName = "Họ tên cá nhân không được để trống";
        if (!invoiceData.personalPhone?.trim())
          errors.personalPhone = "Số điện thoại cá nhân không được để trống";
      }

      if (invoiceData.email?.trim()) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(invoiceData.email)) {
          errors.invoiceEmail = "Email hóa đơn không hợp lệ";
        }
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const removePaidItems = async () => {
    const deletePromises = selectedItems.map((itemId) =>
      fetch(`${API_URL}/remove`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ _id: itemId }),
      })
    );

    await Promise.all(deletePromises);
  };

  const resetAndRefresh = async () => {
    setSelectedItems([]);
    setShowCheckout(false);
    resetForm();
    setFormErrors({});
    await fetchCart();
  };

  const handleBankTransfer = async (orderId: string, amount: number) => {
    try {
      const qrResponse = await fetch(
        "http://localhost:5000/api/bank/generate-qr",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            orderId: orderId,
            amount: amount,
            accountName: recipientName,
            bankCode: "VCB",
          }),
        }
      );

      const qrResult = await qrResponse.json();

      if (qrResult.success) {
        localStorage.setItem("paymentQRData", JSON.stringify(qrResult.data));
        localStorage.setItem("lastOrderId", orderId);

        await removePaidItems();

        window.location.href = `/payment/qr?orderId=${orderId}&amount=${amount}`;
      } else {
        throw new Error(qrResult.message || "Tạo QR code thất bại");
      }
    } catch (error: any) {
      console.error("QR code error:", error);
      toast.error(
        `Tạo QR code thất bại: ${error.message}. Đơn hàng vẫn được tạo với ID: ${orderId}`
      );
      resetAndRefresh();
    }
  };

  const handleVNPay = async (
    orderId: string,
    amount: number,
    orderData: any
  ) => {
    try {
      console.log("Starting VNPay payment for order:", orderId);

      // Tạo URL return đúng
      const returnUrl = `${window.location.origin}/payment/return?orderId=${orderId}&method=vnpay`;

      console.log("🔗 Return URL:", returnUrl);

      // Tạo payload đầy đủ - THÊM paymentMethod
      const vnpayPayload = {
        // Thông tin đơn hàng cơ bản
        items: orderData.items || [],
        totalAmount: orderData.totalAmount || amount,
        shippingFee: orderData.shippingFee || 0,
        finalAmount: amount,
        paymentMethod: "vnpay", // ← QUAN TRỌNG: THÊM DÒNG NÀY

        // Thông tin giao hàng
        deliveryMethod: orderData.deliveryMethod || "home",
        shippingAddress: orderData.shippingAddress || null,
        storeBranch: orderData.storeBranch || null,

        // Thông tin người nhận
        recipientName: orderData.recipientName || "",
        recipientPhone: orderData.recipientPhone || "",
        recipientEmail: orderData.recipientEmail || null,
        note: orderData.note || null,

        // Thông tin hóa đơn
        invoiceRequested: orderData.invoiceRequested || false,
        invoiceInfo: orderData.invoiceInfo || null,

        orderId: orderId,
        orderInfo: `Thanh toán đơn hàng ${orderId} - Benzen Pharmacy`,
        language: "vn",
        returnUrl: returnUrl,
      };

      console.log(
        "VNPay payload to send:",
        JSON.stringify(vnpayPayload, null, 2)
      );

      await createVNPayPayment(vnpayPayload);

      console.log("VNPay payment initiated successfully");
    } catch (error: any) {
      console.error("VNPay payment error:", error);
      toast.error(`Thanh toán VNPay thất bại: ${error.message}`);
    }
  };
  // Hàm xử lý MoMo
  const handleMoMo = async (
    orderId: string,
    amount: number,
    orderData: any
  ) => {
    try {
      const momoData = {
        amount: amount,
        orderId: orderId,
        orderInfo: `Thanh toán đơn hàng ${orderId}`,
        redirectUrl: `${window.location.origin}/payment/return?orderId=${orderId}&method=momo`,
        // Thêm các thông tin cần thiết khác
        items: orderData.items,
        recipientName: orderData.recipientName,
      };

      await createMoMoPayment(momoData);
    } catch (error: any) {
      toast.error(
        `Thanh toán MoMo thất bại: ${error.message}. Đơn hàng vẫn được tạo với ID: ${orderId}`
      );
      resetAndRefresh();
    }
  };

  // Hàm xử lý thanh toán hoàn chỉnh - SỬA LẠI
  const handlePayment = async () => {
    if (selectedItems.length === 0) {
      toast.error("Vui lòng chọn sản phẩm");
      return;
    }

    // Validate form
    if (!validateForm()) {
      toast.error("Vui lòng kiểm tra lại thông tin");

      // Scroll đến trường đầu tiên bị lỗi
      const firstErrorField = document.querySelector('[data-error="true"]');
      if (firstErrorField) {
        firstErrorField.scrollIntoView({ behavior: "smooth", block: "center" });
        (firstErrorField as HTMLElement).focus();
      }

      return;
    }

    // Lưu thông tin người dùng
    saveUserInfo();

    setLoading(true);

    try {
      // 1. Tạo đơn hàng đúng format cho backend
      const orderData = {
        items:
          cart?.items
            .filter((item) => selectedItems.includes(item._id))
            .map((item) => ({
              _id: item._id,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              image: item.image || "",
            })) || [],
        totalAmount: total,
        shippingFee: shippingFee,
        finalAmount: finalTotal,
        paymentMethod: paymentMethod,
        deliveryMethod: deliveryMethod,
        shippingAddress:
          deliveryMethod === "home"
            ? {
              province: selectedProvince,
              district: selectedDistrict,
              ward: selectedWard,
              address: specificAddress,
            }
            : null,
        storeBranch: deliveryMethod === "store" ? bankBranch : null,
        recipientName: recipientName.trim(),
        recipientPhone: recipientPhone.trim(),
        recipientEmail: recipientEmail.trim() || null,
        note: note.trim() || null,
        invoiceRequested: showForm,
        invoiceInfo: showForm
          ? {
            type: invoiceType,
            ...(invoiceType === "company"
              ? {
                taxCode: invoiceData.taxCode.trim(),
                companyName: invoiceData.companyName.trim(),
              }
              : {
                name: invoiceData.personalName.trim(),
                phone: invoiceData.personalPhone.trim(),
              }),
            address: invoiceData.address.trim() || null,
            email: invoiceData.email.trim() || null,
          }
          : null,
      };

      console.log("Order data to send to /api/orders:", orderData);

      // Gửi request tạo đơn hàng
      const orderResponse = await fetch("http://localhost:5000/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(orderData),
      });

      const orderResult = await orderResponse.json();

      console.log("Order creation response:", orderResult);

      if (!orderResult.success) {
        throw new Error(orderResult.message || "Tạo đơn hàng thất bại");
      }

      const orderId = orderResult.data._id || orderResult.data.orderId;
      const amount = finalTotal;

      console.log("Order created successfully. ID:", orderId);

      // 2. Xử lý theo phương thức thanh toán
      switch (paymentMethod) {
        case "cash":
          // Xóa sản phẩm đã thanh toán
          await removePaidItems();
          toast.success(
            "Đơn hàng đã được tạo thành công! Vui lòng chuẩn bị tiền mặt khi nhận hàng."
          );
          resetAndRefresh();
          break;

        case "bank_transfer":
          await handleBankTransfer(orderId, amount);
          break;

        case "vnpay":
          // GỌI handleVNPay với dữ liệu đúng format
          await handleVNPay(orderId, amount, {
            ...orderData,
            orderId: orderId,
          });
          break;

        case "momo":
          // GỌI handleMoMo với dữ liệu đúng format
          await handleMoMo(orderId, amount, {
            ...orderData,
            orderId: orderId,
          });
          break;

        default:
          await removePaidItems();
          toast.success(
            `Đơn hàng đã được tạo thành công! Phương thức thanh toán: ${paymentMethods.find((m) => m.id === paymentMethod)?.name
            }`
          );
          resetAndRefresh();
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      // Hiển thị chi tiết lỗi từ server nếu có
      if (error.message.includes("Dữ liệu không hợp lệ") && error.details) {
        toast.error(`Lỗi dữ liệu: ${error.details.join(", ")}`);
      } else {
        toast.error(error.message || "Có lỗi xảy ra khi đặt hàng");
      }
    } finally {
      setLoading(false);
    }
  };

  // Hàm xác nhận thanh toán
  const confirmPayment = () => {
    setShowPaymentConfirm(false);
    handlePayment();
  };

  // Hàm reset form
  const resetForm = () => {
    setRecipientName("");
    setRecipientPhone("");
    setRecipientEmail("");
    setSpecificAddress("");
    setNote("");
    setBankBranch("");
    setInvoiceData({
      taxCode: "",
      companyName: "",
      personalName: "",
      personalPhone: "",
      address: "",
      email: "",
    });
  };

  // Hàm clear lỗi cho trường
  const clearFieldError = (fieldName: string) => {
    if (formErrors[fieldName]) {
      setFormErrors((prev) => ({ ...prev, [fieldName]: "" }));
    }
  };

  if (sessionError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white p-8 rounded-lg shadow-md text-center">
          <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <Building className="w-8 h-8 text-yellow-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">Phiên đăng nhập hết hạn</h2>
          <p className="text-gray-600 mb-6">
            Kết nối bảo mật đến máy chủ đã hết hạn. Vui lòng đăng nhập lại để xem giỏ hàng của bạn.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="w-full bg-green-600 text-white font-bold py-3 px-4 rounded-lg hover:bg-green-700 transition mb-3"
          >
            Tải lại trang
          </button>
          <button
            onClick={() => import('next-auth/react').then(({ signOut }) => signOut())}
            className="w-full bg-gray-200 text-gray-800 font-bold py-3 px-4 rounded-lg hover:bg-gray-300 transition"
          >
            Đăng nhập lại
          </button>
        </div>
      </div>
    );
  }

  if (!mounted) return null;

  const isGuest = status !== 'authenticated' && !isAuthenticated;

  const openLogin = () => {
    const event = new CustomEvent("open-login-modal");
    window.dispatchEvent(event);
  };


  const inputStyle =
    "border rounded-lg px-3 py-2 w-full border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const selectStyle =
    "border rounded-lg px-3 py-2 bg-gray-100 border-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent";
  const btnStyle = "rounded-lg px-4 py-2 transition cursor-pointer";
  const iconBtn =
    "w-8 h-8 flex items-center justify-center border rounded-md hover:bg-gray-100 cursor-pointer";

  // Component Loading overlay
  const LoadingOverlay = () => (
    <div className="fixed inset-0 bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center z-[100]">
      <div className="relative flex items-center justify-center mb-6">
        {/* Spinning Ring */}
        <div className="absolute h-24 w-24 animate-spin rounded-full border-4 border-gray-200 border-t-green-600"></div>
        {/* Static Logo */}
        <div className="relative h-16 w-16 overflow-hidden rounded-full bg-white shadow-sm">
          <img
            src="/images/logo.jpg"
            alt="Logo"
            className="object-contain p-1 w-full h-full"
          />
        </div>
      </div>
      <p className="text-green-700 font-medium text-lg">
        {paymentMethod === "vnpay"
          ? "Đang chuyển hướng đến VNPay..."
          : paymentMethod === "momo"
            ? "Đang chuyển hướng đến MoMo..."
            : paymentMethod === "bank_transfer"
              ? "Đang tạo mã QR..."
              : "Đang xử lý đơn hàng..."}
      </p>
      <p className="text-gray-500 text-sm mt-2">Vui lòng không tắt trang</p>
    </div>
  );

  // Component Loading spinner cho nút
  const ButtonSpinner = () => (
    <span className="flex items-center justify-center">
      <svg className="animate-spin h-5 w-5 mr-3 text-white" viewBox="0 0 24 24">
        <circle
          className="opacity-25"
          cx="12"
          cy="12"
          r="10"
          stroke="currentColor"
          strokeWidth="4"
          fill="none"
        />
        <path
          className="opacity-75"
          fill="currentColor"
          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        />
      </svg>
      Đang xử lý...
    </span>
  );

  return (
    <div className="relative min-h-screen bg-gray-100 py-2 flex justify-center">
      {(loading || vnpayLoading || momoLoading) && <LoadingOverlay />}

      <div className="absolute px-6 py-2 w-[1200px] flex flex-col">
        <button
          onClick={() => {
            if (showCheckout) {
              setShowCheckout(false);
            } else {
              window.location.href = "/";
            }
          }}
          className="flex items-center text-blue-600 font-medium hover:underline"
        >
          <span className="mr-1">
            <SlArrowLeft />
          </span>
          {showCheckout ? "Quay lại giỏ hàng" : "Tiếp tục mua sắm"}
        </button>

        {showCheckout && (
          <p className="text-gray-700 font-semibold ml-6">Danh sách sản phẩm</p>
        )}
      </div>

      <div className="mt-16 max-w-6xl w-full grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-4 items-start">
        <div>
          {isGuest && (
            <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white p-4 rounded-xl mb-6 shadow-md flex items-center justify-between animate-fade-in">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-lg">
                  <CreditCard className="w-6 h-6" />
                </div>
                <div>
                  <p className="font-bold">Đăng nhập để lưu giỏ hàng!</p>
                  <p className="text-blue-50 text-xs">Giúp bạn thanh toán nhanh hơn và theo dõi đơn hàng dễ dàng.</p>
                </div>
              </div>
              <button
                onClick={openLogin}
                className="bg-white text-blue-600 px-4 py-2 rounded-lg font-bold text-sm hover:bg-blue-50 transition-colors whitespace-nowrap"
              >
                Đăng nhập ngay
              </button>
            </div>
          )}
          <div className="bg-white rounded-xl shadow">
            <div className="bg-[#f0fbff] p-2 text-center rounded-t-xl text-sm text-gray-600">
              Miễn phí vận chuyển với đơn trên 300.000đ
            </div>

            <div className="p-4 border-b border-gray-200 flex items-center gap-2 text-blue-700 font-semibold">
              <input
                type="checkbox"
                checked={
                  cart?.items.length === selectedItems.length &&
                  cart.items.length > 0
                }
                onChange={handleSelectAll}
                className="accent-blue-600 w-4 h-4 cursor-pointer"
              />
              <span>Chọn tất cả ({cart?.items.length || 0})</span>
            </div>

            {!cart || cart.items.length === 0 ? (
              <p className="text-gray-500 text-center py-12 text-lg">
                Giỏ hàng của bạn đang trống
              </p>
            ) : (
              <div>
                {cart.items.map((item) => (
                  <div
                    key={item._id}
                    className="p-5 flex items-center gap-4 border-t border-gray-100"
                  >
                    <input
                      type="checkbox"
                      checked={selectedItems.includes(item._id)}
                      onChange={() => handleSelectOne(item._id)}
                      className="accent-blue-600 w-4 h-4 cursor-pointer"
                    />
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-24 h-24 object-cover rounded-xl p-1 border border-gray-200"
                    />

                    <div className="flex-1">
                      <p className="font-semibold text-gray-800">{item.name}</p>
                      <p className="text-sm text-gray-500">
                        {item.quantity} x {item.price.toLocaleString()}đ
                      </p>

                      {item.discountedPrice && item.discountedPrice < item.price ? (
                        <div className="mt-1">
                          <div className="flex items-center gap-2">
                            <span className="bg-red-100 text-red-600 text-[10px] sm:text-xs px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                              Flash Sale
                            </span>
                          </div>
                          <span className="text-gray-400 line-through text-xs sm:text-sm mr-2">
                            {item.price.toLocaleString()}đ
                          </span>
                          <span className="text-red-600 font-bold text-base sm:text-lg">
                            {item.discountedPrice.toLocaleString()}đ
                          </span>
                        </div>
                      ) : (
                        <p className="text-blue-600 font-semibold mt-1">
                          {item.price.toLocaleString()}đ
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => updateQuantity(item._id, -1)}
                        className={iconBtn}
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center font-medium">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item._id, 1)}
                        className={iconBtn}
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        setDeletingProduct(item._id);
                        setShowConfirm(true);
                      }}
                      className="text-red-500 hover:text-red-400 transition cursor-pointer"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {showCheckout && (
            <>
              <div className="flex justify-between items-center rounded-xl mt-6">
                <h2 className="font-semibold text-gray-700">
                  Chọn hình thức nhận hàng
                </h2>
                <div className="flex bg-white rounded-lg">
                  <button
                    onClick={() => setDeliveryMethod("home")}
                    className={`${btnStyle} ${deliveryMethod === "home"
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:bg-gray-100"
                      }`}
                  >
                    Giao hàng tận nơi
                  </button>
                  <button
                    onClick={() => setDeliveryMethod("store")}
                    className={`${btnStyle} ${deliveryMethod === "store"
                      ? "bg-blue-600 text-white"
                      : "text-gray-600 hover:bg-gray-100"
                      }`}
                  >
                    Nhận tại nhà thuốc
                  </button>
                </div>
              </div>

              {deliveryMethod === "home" ? (
                <div className="bg-white rounded-xl shadow p-6 mt-4">
                  <section className="space-y-6">
                    <div>
                      <h3 className="font-medium text-gray-700 mb-2">
                        Thông tin người nhận
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <input
                            type="text"
                            placeholder="Họ và tên *"
                            className={`${inputStyle} ${formErrors.recipientName ? "border-red-500" : ""
                              }`}
                            value={recipientName}
                            onChange={(e) => {
                              setRecipientName(e.target.value);
                              clearFieldError("recipientName");
                            }}
                            required
                            data-error={!!formErrors.recipientName}
                          />
                          {formErrors.recipientName && (
                            <p className="text-red-500 text-sm mt-1">
                              {formErrors.recipientName}
                            </p>
                          )}
                        </div>

                        <div>
                          <input
                            type="text"
                            placeholder="Số điện thoại *"
                            className={`${inputStyle} ${formErrors.recipientPhone ? "border-red-500" : ""
                              }`}
                            value={recipientPhone}
                            onChange={(e) => {
                              setRecipientPhone(e.target.value);
                              clearFieldError("recipientPhone");
                            }}
                            required
                            data-error={!!formErrors.recipientPhone}
                          />
                          {formErrors.recipientPhone && (
                            <p className="text-red-500 text-sm mt-1">
                              {formErrors.recipientPhone}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-3">
                        <input
                          type="email"
                          placeholder="Email (không bắt buộc)"
                          className={`${inputStyle} ${formErrors.recipientEmail ? "border-red-500" : ""
                            }`}
                          value={recipientEmail}
                          onChange={(e) => {
                            setRecipientEmail(e.target.value);
                            clearFieldError("recipientEmail");
                          }}
                          data-error={!!formErrors.recipientEmail}
                        />
                        {formErrors.recipientEmail && (
                          <p className="text-red-500 text-sm mt-1">
                            {formErrors.recipientEmail}
                          </p>
                        )}
                      </div>
                    </div>

                    <div>
                      <h3 className="font-medium text-gray-700 mb-2">
                        Địa chỉ nhận hàng
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                        <div>
                          <select
                            className={`${selectStyle} ${formErrors.province ? "border-red-500" : ""
                              }`}
                            onChange={(e) => {
                              handleProvinceChange(e);
                              clearFieldError("province");
                            }}
                            value={selectedProvince}
                            required
                            data-error={!!formErrors.province}
                          >
                            <option value="">Chọn Tỉnh/Thành phố *</option>
                            {provinces.map((p) => (
                              <option key={p.code} value={p.code}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                          {formErrors.province && (
                            <p className="text-red-500 text-sm mt-1">
                              {formErrors.province}
                            </p>
                          )}
                        </div>

                        <div>
                          <select
                            className={`${selectStyle} ${formErrors.district ? "border-red-500" : ""
                              }`}
                            onChange={(e) => {
                              handleDistrictChange(e);
                              clearFieldError("district");
                            }}
                            value={selectedDistrict}
                            disabled={!districts.length}
                            required
                            data-error={!!formErrors.district}
                          >
                            <option value="">Chọn Quận/Huyện *</option>
                            {districts.map((d) => (
                              <option key={d.code} value={d.code}>
                                {d.name}
                              </option>
                            ))}
                          </select>
                          {formErrors.district && (
                            <p className="text-red-500 text-sm mt-1">
                              {formErrors.district}
                            </p>
                          )}
                        </div>

                        <div>
                          <select
                            className={`${selectStyle} ${formErrors.ward ? "border-red-500" : ""
                              }`}
                            onChange={(e) => {
                              handleWardChange(e);
                              clearFieldError("ward");
                            }}
                            value={selectedWard}
                            disabled={!wards.length}
                            required
                            data-error={!!formErrors.ward}
                          >
                            <option value="">Chọn Phường/Xã *</option>
                            {wards.map((w) => (
                              <option key={w.code} value={w.code}>
                                {w.name}
                              </option>
                            ))}
                          </select>
                          {formErrors.ward && (
                            <p className="text-red-500 text-sm mt-1">
                              {formErrors.ward}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <input
                          type="text"
                          placeholder="Nhập địa chỉ cụ thể *"
                          className={`${inputStyle} ${formErrors.specificAddress ? "border-red-500" : ""
                            }`}
                          value={specificAddress}
                          onChange={(e) => {
                            setSpecificAddress(e.target.value);
                            clearFieldError("specificAddress");
                          }}
                          required
                          data-error={!!formErrors.specificAddress}
                        />
                        {formErrors.specificAddress && (
                          <p className="text-red-500 text-sm mt-1">
                            {formErrors.specificAddress}
                          </p>
                        )}
                      </div>

                      <div className="mt-3">
                        <textarea
                          placeholder="Ghi chú (không bắt buộc)"
                          className={`${inputStyle}`}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          rows={3}
                        />
                      </div>
                    </div>
                  </section>
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow p-6 mt-4">
                  <div className="mb-6">
                    <h3 className="font-medium text-gray-700 mb-2">
                      Thông tin người nhận
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <input
                          type="text"
                          placeholder="Họ và tên *"
                          className={`${inputStyle} ${formErrors.recipientName ? "border-red-500" : ""
                            }`}
                          value={recipientName}
                          onChange={(e) => {
                            setRecipientName(e.target.value);
                            clearFieldError("recipientName");
                          }}
                          required
                          data-error={!!formErrors.recipientName}
                        />
                        {formErrors.recipientName && (
                          <p className="text-red-500 text-sm mt-1">
                            {formErrors.recipientName}
                          </p>
                        )}
                      </div>

                      <div>
                        <input
                          type="text"
                          placeholder="Số điện thoại *"
                          className={`${inputStyle} ${formErrors.recipientPhone ? "border-red-500" : ""
                            }`}
                          value={recipientPhone}
                          onChange={(e) => {
                            setRecipientPhone(e.target.value);
                            clearFieldError("recipientPhone");
                          }}
                          required
                          data-error={!!formErrors.recipientPhone}
                        />
                        {formErrors.recipientPhone && (
                          <p className="text-red-500 text-sm mt-1">
                            {formErrors.recipientPhone}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-3">
                      <input
                        type="email"
                        placeholder="Email (không bắt buộc)"
                        className={`${inputStyle} ${formErrors.recipientEmail ? "border-red-500" : ""
                          }`}
                        value={recipientEmail}
                        onChange={(e) => {
                          setRecipientEmail(e.target.value);
                          clearFieldError("recipientEmail");
                        }}
                        data-error={!!formErrors.recipientEmail}
                      />
                      {formErrors.recipientEmail && (
                        <p className="text-red-500 text-sm mt-1">
                          {formErrors.recipientEmail}
                        </p>
                      )}
                    </div>
                  </div>

                  <h3 className="font-medium text-gray-700 mb-2">
                    Nhận tại nhà thuốc
                  </h3>
                  <p className="text-gray-600 text-sm mb-4">
                    Vui lòng chọn chi nhánh nhà thuốc bạn muốn đến nhận hàng.
                  </p>

                  <div>
                    <select
                      className={`${selectStyle} w-full ${formErrors.bankBranch ? "border-red-500" : ""
                        }`}
                      value={bankBranch}
                      onChange={(e) => {
                        setBankBranch(e.target.value);
                        clearFieldError("bankBranch");
                      }}
                      required
                      data-error={!!formErrors.bankBranch}
                    >
                      <option value="">Chọn chi nhánh nhà thuốc *</option>
                      <option value="benzen_quan_1">
                        Nhà thuốc Benzen Quận 1
                      </option>
                      <option value="benzen_quan_3">
                        Nhà thuốc Benzen Quận 3
                      </option>
                      <option value="benzen_binh_thanh">
                        Nhà thuốc Benzen Bình Thạnh
                      </option>
                    </select>
                    {formErrors.bankBranch && (
                      <p className="text-red-500 text-sm mt-1">
                        {formErrors.bankBranch}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow p-6 mt-4">
                <h2 className="font-semibold text-gray-700 mb-4">
                  Chọn phương thức thanh toán
                </h2>
                <div className="space-y-3">
                  {paymentMethods.map((method) => (
                    <div
                      key={method.id}
                      className={`flex items-center p-4 border rounded-lg cursor-pointer transition-all ${paymentMethod === method.id
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:bg-gray-50"
                        }`}
                      onClick={() => setPaymentMethod(method.id)}
                    >
                      <div className="flex items-center justify-center w-12 h-12 mr-4">
                        {method.icon}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-gray-800">
                          {method.name}
                        </h4>
                        <p className="text-sm text-gray-500 mt-1">
                          {method.description}
                        </p>
                      </div>
                      <div className="ml-4">
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${paymentMethod === method.id
                            ? "border-blue-500 bg-blue-500"
                            : "border-gray-300"
                            }`}
                        >
                          {paymentMethod === method.id && (
                            <div className="w-2 h-2 rounded-full bg-white"></div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {paymentMethod === "bank_transfer" && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                    <h4 className="font-medium text-blue-700 mb-2">
                      Hướng dẫn chuyển khoản QR Code
                    </h4>
                    <p className="text-sm text-blue-600">
                      Sau khi xác nhận đơn hàng, hệ thống sẽ hiển thị mã QR để
                      bạn quét và thanh toán. Bạn sẽ được chuyển hướng đến trang
                      thanh toán QR Code.
                    </p>
                  </div>
                )}

                {paymentMethod === "vnpay" && (
                  <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <h4 className="font-medium text-orange-700 mb-2">
                      Thanh toán qua VNPay
                    </h4>
                    <p className="text-sm text-orange-600">
                      Bạn sẽ được chuyển hướng đến cổng thanh toán VNPay để hoàn
                      tất giao dịch.
                    </p>
                    <p className="text-xs text-orange-500 mt-2">
                      Lưu ý: Sau khi thanh toán thành công, hệ thống sẽ tự động
                      chuyển hướng về trang xác nhận.
                    </p>
                  </div>
                )}

                {paymentMethod === "momo" && (
                  <div className="mt-4 p-4 bg-pink-50 border border-pink-200 rounded-lg">
                    <h4 className="font-medium text-pink-700 mb-2">
                      Thanh toán qua MoMo
                    </h4>
                    <p className="text-sm text-pink-600">
                      Bạn sẽ được chuyển hướng đến ứng dụng MoMo để hoàn tất
                      thanh toán.
                    </p>
                    <p className="text-xs text-pink-500 mt-2">
                      Lưu ý: Cần có ứng dụng MoMo trên điện thoại để thanh toán.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between bg-white rounded-xl px-6 py-3 mt-4 shadow-sm">
                <h2 className="font-semibold text-gray-700">
                  Yêu cầu xuất hóa đơn điện tử
                </h2>
                <button
                  onClick={() => setShowForm(!showForm)}
                  className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer duration-300 ${showForm ? "bg-blue-500" : "bg-gray-300"
                    }`}
                >
                  <div
                    className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-300 ${showForm ? "translate-x-6" : ""
                      }`}
                  ></div>
                </button>
              </div>

              {showForm && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                  <div className="bg-white rounded-2xl shadow-2xl w-[90%] max-w-md relative animate-fadeIn">
                    <button
                      onClick={() => setShowForm(false)}
                      className="absolute top-3 right-3 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-5 h-5" />
                    </button>

                    <div className="text-center border-b px-6 pt-6 pb-4 bg-gray-50 rounded-t-2xl">
                      <h2 className="text-xl font-semibold text-gray-800">
                        Yêu cầu xuất hoá đơn điện tử
                      </h2>
                    </div>

                    <div className="p-6">
                      <h3 className="text-text-secondary font-medium">
                        Xuất hoá đơn cho
                      </h3>
                      <div className="flex gap-3 mb-4">
                        <button
                          className={`flex-1 flex flex-col items-center justify-center border rounded-xl py-3 transition ${invoiceType === "company"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200"
                            }`}
                          onClick={() => setInvoiceType("company")}
                        >
                          <img
                            src="https://cdn-icons-png.flaticon.com/512/2620/2620206.png"
                            alt="Company"
                            className="w-8 h-8 mb-1"
                          />
                          <span className="text-sm font-medium">Công ty</span>
                        </button>

                        <button
                          className={`flex-1 flex flex-col items-center justify-center border rounded-xl py-3 transition ${invoiceType === "personal"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-200"
                            }`}
                          onClick={() => setInvoiceType("personal")}
                        >
                          <img
                            src="https://cdn-icons-png.flaticon.com/512/847/847969.png"
                            alt="Personal"
                            className="w-8 h-8 mb-1"
                          />
                          <span className="text-sm font-medium">Cá nhân</span>
                        </button>
                      </div>

                      {invoiceType === "company" && (
                        <>
                          <div className="mb-3">
                            <input
                              type="text"
                              placeholder="Mã số thuế *"
                              className={`w-full border rounded-xl px-4 py-2 focus:outline-blue-500 ${formErrors.taxCode
                                ? "border-red-500"
                                : "border-gray-300"
                                }`}
                              value={invoiceData.taxCode}
                              onChange={(e) => {
                                setInvoiceData({
                                  ...invoiceData,
                                  taxCode: e.target.value,
                                });
                                clearFieldError("taxCode");
                              }}
                              data-error={!!formErrors.taxCode}
                            />
                            {formErrors.taxCode && (
                              <p className="text-red-500 text-sm mt-1">
                                {formErrors.taxCode}
                              </p>
                            )}
                          </div>

                          <div className="mb-3">
                            <input
                              type="text"
                              placeholder="Tên công ty *"
                              className={`w-full border rounded-xl px-4 py-2 focus:outline-blue-500 ${formErrors.companyName
                                ? "border-red-500"
                                : "border-gray-300"
                                }`}
                              value={invoiceData.companyName}
                              onChange={(e) => {
                                setInvoiceData({
                                  ...invoiceData,
                                  companyName: e.target.value,
                                });
                                clearFieldError("companyName");
                              }}
                              data-error={!!formErrors.companyName}
                            />
                            {formErrors.companyName && (
                              <p className="text-red-500 text-sm mt-1">
                                {formErrors.companyName}
                              </p>
                            )}
                          </div>
                        </>
                      )}

                      {invoiceType === "personal" && (
                        <>
                          <div className="mb-3">
                            <input
                              type="text"
                              placeholder="Họ và Tên *"
                              className={`w-full border rounded-xl px-4 py-2 focus:outline-blue-500 ${formErrors.personalName
                                ? "border-red-500"
                                : "border-gray-300"
                                }`}
                              value={invoiceData.personalName}
                              onChange={(e) => {
                                setInvoiceData({
                                  ...invoiceData,
                                  personalName: e.target.value,
                                });
                                clearFieldError("personalName");
                              }}
                              data-error={!!formErrors.personalName}
                            />
                            {formErrors.personalName && (
                              <p className="text-red-500 text-sm mt-1">
                                {formErrors.personalName}
                              </p>
                            )}
                          </div>

                          <div className="mb-3">
                            <input
                              type="text"
                              placeholder="Số điện thoại *"
                              className={`w-full border rounded-xl px-4 py-2 focus:outline-blue-500 ${formErrors.personalPhone
                                ? "border-red-500"
                                : "border-gray-300"
                                }`}
                              value={invoiceData.personalPhone}
                              onChange={(e) => {
                                setInvoiceData({
                                  ...invoiceData,
                                  personalPhone: e.target.value,
                                });
                                clearFieldError("personalPhone");
                              }}
                              data-error={!!formErrors.personalPhone}
                            />
                            {formErrors.personalPhone && (
                              <p className="text-red-500 text-sm mt-1">
                                {formErrors.personalPhone}
                              </p>
                            )}
                          </div>
                        </>
                      )}

                      <div className="mb-3">
                        <input
                          type="text"
                          placeholder="Địa chỉ"
                          className="w-full border rounded-xl px-4 py-2 focus:outline-blue-500 border-gray-300"
                          value={invoiceData.address}
                          onChange={(e) =>
                            setInvoiceData({
                              ...invoiceData,
                              address: e.target.value,
                            })
                          }
                        />
                      </div>

                      <div className="mb-4">
                        <input
                          type="email"
                          placeholder="Email (không bắt buộc)"
                          className={`w-full border rounded-xl px-4 py-2 focus:outline-blue-500 ${formErrors.invoiceEmail
                            ? "border-red-500"
                            : "border-gray-300"
                            }`}
                          value={invoiceData.email}
                          onChange={(e) => {
                            setInvoiceData({
                              ...invoiceData,
                              email: e.target.value,
                            });
                            clearFieldError("invoiceEmail");
                          }}
                          data-error={!!formErrors.invoiceEmail}
                        />
                        {formErrors.invoiceEmail && (
                          <p className="text-red-500 text-sm mt-1">
                            {formErrors.invoiceEmail}
                          </p>
                        )}
                      </div>

                      <p className="text-sm text-gray-500 mb-4 text-center">
                        Lưu ý: Nhà thuốc Benzen chỉ xuất hoá đơn điện tử.
                      </p>

                      <button
                        className="w-full bg-blue-600 text-white font-semibold py-2 rounded-xl hover:bg-blue-700 transition cursor-pointer"
                        onClick={() => setShowForm(false)}
                      >
                        Xác nhận
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="bg-white rounded-xl shadow p-6 h-fit sticky top-6">
          <h3 className="font-semibold text-gray-700 mb-4">
            Áp dụng ưu đãi để được giảm giá
          </h3>

          <div className="space-y-2 pb-4 text-sm">
            <div className="flex justify-between">
              <span>Tổng tiền hàng</span>
              <span className="text-gray-800">{total.toLocaleString()}đ</span>
            </div>

            <div className="flex justify-between">
              <span>Phí vận chuyển</span>
              <span
                className={
                  shippingFee === 0 ? "text-green-600" : "text-gray-800"
                }
              >
                {shippingFee === 0
                  ? "MIỄN PHÍ"
                  : shippingFee.toLocaleString() + "đ"}
              </span>
            </div>

            <div className="flex justify-between text-orange-600">
              <span>Giảm giá trực tiếp</span>
              <span>-0đ</span>
            </div>

            <div className="mt-4 border-t pt-2">
              <div
                onClick={() => setShowVoucherSelector(true)}
                className="flex items-center justify-between cursor-pointer group py-2"
              >
                <div className="flex items-center gap-2 text-orange-600">
                  <div className="w-5 h-5 flex items-center justify-center border border-orange-600 rounded-sm">
                    <span className="text-[10px] font-bold">%</span>
                  </div>
                  <span className="font-semibold text-sm">Shop Voucher</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-sm ${discountAmount > 0 ? "text-orange-600 font-semibold" : "text-gray-400 font-normal"}`}>
                    {discountAmount > 0 ? `-${discountAmount.toLocaleString()}đ` : "Chọn hoặc nhập mã"}
                  </span>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-orange-600 transition" />
                </div>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between items-center mt-2 text-green-600 font-semibold text-sm">
                  <span>Đã giảm:</span>
                  <span>-{discountAmount.toLocaleString()}đ</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-between items-center mt-4 pt-4 border-t">
            <div>
              <span className="text-lg font-semibold">Thành tiền</span>
              <p className="text-xs text-gray-500 mt-1">
                Phương thức:{" "}
                {paymentMethods.find((m) => m.id === paymentMethod)?.name}
              </p>
            </div>
            <div className="text-right">
              <span className="text-2xl font-bold text-blue-700 block">
                {finalTotal.toLocaleString()}đ
              </span>
              {shippingFee === 0 && total >= 300000 && (
                <span className="text-xs text-green-600 block">
                  Đã miễn phí vận chuyển
                </span>
              )}
            </div>
          </div>

          <button
            className={`w-full ${loading || vnpayLoading || momoLoading
              ? "bg-blue-400"
              : "bg-blue-600 hover:bg-blue-700"
              } text-white py-3 mt-4 rounded-full font-semibold text-lg transition cursor-pointer disabled:bg-gray-300 disabled:cursor-not-allowed`}
            onClick={() => {
              if (!showCheckout) {
                if (isGuest) {
                  toast("💡 Đăng nhập để tích điểm và theo dõi đơn hàng dễ dàng hơn!", { duration: 4000 });
                }
                setShowCheckout(true);
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else {
                // Hiển thị xác nhận cho các phương thức thanh toán online
                if (
                  ["bank_transfer", "vnpay", "momo"].includes(paymentMethod)
                ) {
                  setShowPaymentConfirm(true);
                } else {
                  handlePayment();
                }
              }
            }}
            disabled={
              selectedItems.length === 0 ||
              loading ||
              vnpayLoading ||
              momoLoading
            }
          >
            {loading || vnpayLoading || momoLoading ? (
              <ButtonSpinner />
            ) : showCheckout ? (
              `ĐẶT HÀNG (${finalTotal.toLocaleString()}đ)`
            ) : selectedItems.length > 0 ? (
              `MUA HÀNG (${selectedItems.length})`
            ) : (
              "Vui lòng chọn sản phẩm"
            )}
          </button>

          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-medium text-blue-700 mb-1">
              Phương thức thanh toán
            </h4>
            <p className="text-sm text-blue-600">
              {paymentMethods.find((m) => m.id === paymentMethod)?.name}
            </p>
            <p className="text-xs text-blue-500 mt-1">
              {paymentMethod === "cash" && "Thanh toán khi nhận hàng"}
              {paymentMethod === "bank_transfer" &&
                "Chuyển hướng đến trang QR Code"}
              {paymentMethod === "vnpay" && "Chuyển hướng đến VNPay"}
              {paymentMethod === "momo" && "Chuyển hướng đến MoMo"}
            </p>
          </div>

          <p className="text-xs text-gray-500 mt-3 text-center">
            Bằng việc tiến hành đặt mua hàng, bạn đồng ý với <br />
            <a href="#" className="text-blue-600 underline cursor-pointer">
              Điều khoản dịch vụ
            </a>{" "}
            và{" "}
            <a href="#" className="text-blue-600 underline cursor-pointer">
              Chính sách xử lý dữ liệu cá nhân
            </a>
          </p>
        </div>
      </div>

      {showPaymentConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-[100]">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-[90%] max-w-sm text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-blue-100 rounded-full flex items-center justify-center">
              <CreditCard className="w-8 h-8 text-blue-600" />
            </div>

            <h3 className="text-lg font-semibold text-gray-800 mb-2">
              Xác nhận thanh toán
            </h3>

            <p className="text-gray-600 mb-4">
              Bạn sắp được chuyển đến cổng thanh toán{" "}
              {paymentMethod === "vnpay"
                ? "VNPay"
                : paymentMethod === "momo"
                  ? "MoMo"
                  : "QR Code"}
              . Vui lòng chuẩn bị sẵn ứng dụng ngân hàng hoặc ví điện tử.
            </p>

            <div className="bg-blue-50 p-3 rounded-lg mb-4">
              <p className="text-sm text-gray-600">Số tiền thanh toán:</p>
              <p className="text-xl font-bold text-blue-700">
                {finalTotal.toLocaleString()}đ
              </p>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowPaymentConfirm(false)}
                className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg hover:bg-gray-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={confirmPayment}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {showVoucherSelector && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowVoucherSelector(false)}>
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="px-4 py-3 border-b flex items-center justify-between bg-gray-50">
              <h3 className="font-semibold text-gray-800">Chọn Shop Voucher</h3>
              <button onClick={() => setShowVoucherSelector(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Input Code Area (Optional functionality placeholder) */}
            <div className="p-4 bg-gray-50 border-b">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nhập mã Voucher"
                  className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 uppercase"
                />
                <button className="bg-gray-200 text-gray-500 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-300 disabled:opacity-50" disabled>
                  Áp dụng
                </button>
              </div>
            </div>

            {/* Voucher List */}
            <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto bg-gray-100">
              <p className="text-xs text-gray-500 font-semibold mb-2 uppercase">Mã giảm giá có sẵn</p>
              {vouchers.map((v) => {
                let isValid = true;
                let reason = "";
                if (v.code === 'GIAM20' && total < 200000) { isValid = false; reason = "Đơn tối thiểu 200k"; }
                if (v.code === 'GIAM50K' && total < 500000) { isValid = false; reason = "Đơn tối thiểu 500k"; }

                return (
                  <div
                    key={v.code}
                    onClick={() => {
                      if (isValid) {
                        setSelectedVoucherCode(selectedVoucherCode === v.code ? null : v.code);
                      }
                    }}
                    className={`relative flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all duration-200 shadow-sm
                            ${selectedVoucherCode === v.code
                        ? "bg-blue-50 border-blue-500 ring-1 ring-blue-500"
                        : isValid
                          ? "bg-white border-dashed border-gray-300 hover:border-blue-400"
                          : "bg-gray-200 border-gray-200 opacity-60 cursor-not-allowed grayscale"
                      }`}
                  >
                    {/* Decorative 'Punch Holes' for Ticket look */}
                    <div className="absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-gray-100 rounded-full" />
                    <div className="absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 bg-gray-100 rounded-full" />

                    <div className="flex items-center gap-3 pl-2">
                      <div className={`w-12 h-12 rounded flex items-center justify-center shrink-0 ${selectedVoucherCode === v.code ? 'bg-blue-500 text-white' : 'bg-orange-500 text-white'}`}>
                        <span className="font-bold text-xs">VOUCHER</span>
                      </div>
                      <div>
                        <p className="font-bold text-gray-800 text-sm">{v.code}</p>
                        <p className="text-xs text-gray-500 line-clamp-1">{v.text}</p>
                        {!isValid && <p className="text-[10px] text-red-500 font-medium mt-0.5">{reason}</p>}
                        {isValid && <p className="text-[10px] text-blue-600 font-medium mt-0.5">Sắp hết hạn: 31/12</p>}
                      </div>
                    </div>

                    <div className="pr-2">
                      <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center
                                ${selectedVoucherCode === v.code ? 'border-blue-600 bg-blue-600' : 'border-gray-300'}`}>
                        {selectedVoucherCode === v.code && <Check className="w-3 h-3 text-white" />}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Footer */}
            <div className="p-4 border-t bg-white flex justify-end">
              <button
                onClick={() => setShowVoucherSelector(false)}
                className="bg-blue-600 text-white px-8 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition w-full sm:w-auto"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}



      {showConfirm && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
          <div className="bg-white rounded-2xl shadow-xl p-6 w-[90%] max-w-sm text-center relative">
            <button
              onClick={() => setShowConfirm(false)}
              className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <img
              src="https://cdn-icons-png.flaticon.com/512/6861/6861362.png"
              alt="trash"
              className="w-20 h-20 mx-auto mb-4"
            />

            <h3 className="text-lg font-semibold text-gray-800">Thông báo</h3>
            <p className="text-gray-500 mt-1">
              Bạn chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?
            </p>

            <div className="flex justify-between gap-4 mt-10">
              <button
                onClick={() => setShowConfirm(false)}
                className={`${btnStyle} bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-full px-15`}
              >
                Đóng
              </button>
              <button
                onClick={() => {
                  if (deletingProduct) handleRemove(deletingProduct);
                  setShowConfirm(false);
                }}
                className={`${btnStyle} bg-blue-600 text-white hover:bg-blue-700 rounded-full px-15`}
              >
                Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
