// app/payment/qr/page.tsx
"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  QrCode,
  CheckCircle,
  Copy,
  Printer,
  Download,
  ArrowLeft,
  Clock,
  Shield,
} from "lucide-react";
import toast from "react-hot-toast";

function QRPaymentContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId");
  const amount = searchParams.get("amount");

  const [qrData, setQrData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(1800); // 30 phút

  useEffect(() => {
    // Lấy dữ liệu QR từ localStorage
    const savedData = localStorage.getItem("paymentQRData");
    if (savedData) {
      setQrData(JSON.parse(savedData));
      setLoading(false);
    } else {
      toast.error("Không tìm thấy thông tin thanh toán");
      router.push("/cart");
    }

    // Countdown timer
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          toast.error("Mã QR đã hết hạn!");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const handleCopyBankInfo = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Đã sao chép vào clipboard");
  };

  const handlePrint = () => {
    window.print();
  };

  const handlePaymentCompleted = async () => {
    try {
      // Gọi API xác nhận thanh toán
      const response = await fetch("http://localhost:5000/api/bank/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          orderId: orderId,
          amount: amount,
          status: "pending",
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(
          "Đã gửi xác nhận thanh toán! Đơn hàng sẽ được xử lý trong vài phút."
        );
        localStorage.removeItem("paymentQRData");
        setTimeout(() => {
          router.push("/orders");
        }, 2000);
      } else {
        toast.error("Có lỗi xảy ra khi xác nhận thanh toán");
      }
    } catch (error) {
      console.error("Error confirming payment:", error);
      toast.error("Không thể kết nối đến server");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
        <p className="text-gray-600">Đang tải thông tin thanh toán...</p>
      </div>
    );
  }

  if (!qrData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
        <h1 className="text-2xl font-bold text-red-600 mb-4">
          Không tìm thấy thông tin thanh toán
        </h1>
        <button
          onClick={() => router.push("/cart")}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
        >
          Quay lại giỏ hàng
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-gray-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={() => router.push("/cart")}
            className="flex items-center text-blue-600 hover:text-blue-800"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Quay lại giỏ hàng
          </button>

          <div className="flex items-center bg-red-50 text-red-700 px-4 py-2 rounded-lg">
            <Clock className="w-5 h-5 mr-2" />
            <span className="font-bold">{formatTime(countdown)}</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
          {/* Progress Bar */}
          <div className="h-2 bg-gray-200">
            <div
              className="h-full bg-green-500 transition-all duration-1000"
              style={{ width: `${((1800 - countdown) / 1800) * 100}%` }}
            ></div>
          </div>

          <div className="p-8">
            {/* Header */}
            <div className="text-center mb-10">
              <div className="flex justify-center mb-4">
                <div className="relative">
                  <QrCode className="w-20 h-20 text-green-600" />
                  <div className="absolute -top-2 -right-2 bg-green-100 rounded-full p-2">
                    <Shield className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>
              <h1 className="text-3xl font-bold text-gray-800">
                Thanh toán qua QR Code
              </h1>
              <p className="text-gray-600 mt-2">
                Quét mã QR bằng ứng dụng ngân hàng để hoàn tất thanh toán
              </p>
            </div>

            <div className="grid lg:grid-cols-2 gap-10">
              {/* QR Code Section */}
              <div className="flex flex-col items-center">
                <div className="bg-white p-8 border-4 border-blue-100 rounded-2xl shadow-lg mb-6">
                  <img
                    src={qrData.qrCodeUrl}
                    alt="QR Code"
                    className="w-72 h-72"
                  />
                </div>

                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-2">
                    <span className="font-medium text-blue-600">
                      Hướng dẫn:
                    </span>{" "}
                    Mở app ngân hàng → Quét mã QR
                  </p>
                  <div className="flex justify-center gap-4">
                    <button
                      onClick={() => {
                        const link = document.createElement("a");
                        link.href = qrData.qrCodeUrl;
                        link.download = `qr-code-${orderId}.png`;
                        link.click();
                      }}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100"
                    >
                      <Download className="w-4 h-4" />
                      Tải QR
                    </button>
                    <button
                      onClick={handlePrint}
                      className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      <Printer className="w-4 h-4" />
                      In
                    </button>
                  </div>
                </div>

                {/* Security Info */}
                <div className="mt-8 p-4 bg-green-50 border border-green-200 rounded-xl w-full">
                  <div className="flex items-start">
                    <Shield className="w-5 h-5 text-green-600 mt-0.5 mr-2" />
                    <div>
                      <h4 className="font-medium text-green-800">
                        Giao dịch an toàn
                      </h4>
                      <p className="text-sm text-green-700 mt-1">
                        Thông tin thanh toán được mã hóa và bảo mật
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bank Information */}
              <div className="space-y-6">
                {/* Order Summary */}
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
                  <h3 className="font-semibold text-gray-800 mb-4 text-lg">
                    Thông tin đơn hàng
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Mã đơn hàng:</span>
                      <span className="font-bold text-gray-800">{orderId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Số tiền:</span>
                      <span className="font-bold text-green-600 text-xl">
                        {parseInt(amount || "0").toLocaleString()} VND
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Trạng thái:</span>
                      <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                        Chờ thanh toán
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Thời hạn:</span>
                      <span className="font-medium text-red-600">
                        {formatTime(countdown)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bank Details */}
                <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
                  <h3 className="font-semibold text-blue-800 mb-4 text-lg">
                    Thông tin chuyển khoản
                  </h3>

                  <div className="space-y-4">
                    {[
                      { label: "Ngân hàng", value: qrData.bankInfo.bankName },
                      {
                        label: "Số tài khoản",
                        value: qrData.bankInfo.accountNumber,
                        highlight: true,
                      },
                      {
                        label: "Chủ tài khoản",
                        value: qrData.bankInfo.accountName,
                      },
                      { label: "Chi nhánh", value: qrData.bankInfo.branch },
                      {
                        label: "Nội dung",
                        value: qrData.bankInfo.content,
                        highlight: true,
                      },
                    ].map((item, index) => (
                      <div
                        key={index}
                        className="pb-3 border-b border-blue-100 last:border-0"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="text-sm text-gray-600">
                              {item.label}
                            </p>
                            <p
                              className={`font-medium ${item.highlight
                                ? "text-blue-800 text-lg"
                                : "text-gray-800"
                                }`}
                            >
                              {item.value}
                            </p>
                          </div>
                          <button
                            onClick={() => handleCopyBankInfo(item.value)}
                            className="text-blue-600 hover:text-blue-800 p-1"
                            title="Sao chép"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Copy All Button */}
                  <button
                    onClick={() => {
                      const allInfo = `
Ngân hàng: ${qrData.bankInfo.bankName}
Số TK: ${qrData.bankInfo.accountNumber}
Chủ TK: ${qrData.bankInfo.accountName}
Chi nhánh: ${qrData.bankInfo.branch}
Nội dung: ${qrData.bankInfo.content}
Số tiền: ${amount} VND
                      `.trim();
                      handleCopyBankInfo(allInfo);
                    }}
                    className="w-full mt-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition"
                  >
                    Sao chép tất cả thông tin
                  </button>
                </div>

                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-6">
                  <h4 className="font-semibold text-yellow-800 mb-3">
                    Hướng dẫn thanh toán
                  </h4>
                  <ol className="list-decimal pl-5 space-y-2 text-yellow-700">
                    <li>Mở ứng dụng ngân hàng trên điện thoại</li>
                    <li>
                      Chọn tính năng <strong>"Quét mã QR"</strong> hoặc{" "}
                      <strong>"Chuyển khoản"</strong>
                    </li>
                    <li>Quét mã QR bên trái hoặc nhập thông tin thủ công</li>
                    <li>Kiểm tra thông tin và xác nhận thanh toán</li>
                    <li>Hệ thống sẽ tự động xác nhận sau 5-10 phút</li>
                  </ol>
                  <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <p className="text-sm text-red-600">
                      <strong>Lưu ý quan trọng:</strong> Vui lòng thanh toán
                      trong vòng 30 phút. Đơn hàng sẽ tự động hủy sau thời gian
                      này.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 pt-2">
                  <button
                    onClick={() => router.push("/cart")}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                  >
                    <ArrowLeft className="w-5 h-5" />
                    Quay lại
                  </button>
                  <button
                    onClick={handlePaymentCompleted}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    <CheckCircle className="w-5 h-5" />
                    Tôi đã thanh toán
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-gray-200">
              <div className="text-center">
                <h4 className="font-medium text-gray-700 mb-2">Cần hỗ trợ?</h4>
                <p className="text-gray-600">
                  Liên hệ hotline:{" "}
                  <span className="font-bold text-blue-600">1900 1234</span>{" "}
                  hoặc email:{" "}
                  <span className="font-bold text-blue-600">
                    support@benzenpharmacy.com
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-500">
            Bằng việc thực hiện thanh toán, bạn đồng ý với
            <a href="#" className="text-blue-600 underline mx-1">
              Điều khoản dịch vụ
            </a>
            và
            <a href="#" className="text-blue-600 underline mx-1">
              Chính sách bảo mật
            </a>
            của Benzen Pharmacy
          </p>
        </div>
      </div>
    </div>
  );
}

export default function QRPaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Đang tải trang thanh toán...</p>
        </div>
      }
    >
      <QRPaymentContent />
    </Suspense>
  );
}
