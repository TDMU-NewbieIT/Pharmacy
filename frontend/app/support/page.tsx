"use client";

import React, { useState } from "react";
import { FaPhoneAlt, FaEnvelope, FaClock, FaQuestionCircle, FaComments, FaFileAlt, FaChevronDown, FaChevronUp } from "react-icons/fa";
import ChatWidget from "@/components/chatbot/ChatWidget";
import useAuth from "@/hooks/useAuth";

export default function SupportPage() {
    const { isAuthenticated } = useAuth();
    const [openFaq, setOpenFaq] = useState<number | null>(null);

    const openLogin = () => {
        const event = new CustomEvent("open-login-modal");
        window.dispatchEvent(event);
    };

    const faqs = [
        {
            q: "Làm thế nào để đổi trả sản phẩm?",
            a: "Bạn có thể đổi trả sản phẩm trong vòng 30 ngày kể từ ngày mua nếu sản phẩm còn nguyên tem mác và hóa đơn. Vui lòng mang đến chi nhánh gần nhất hoặc liên hệ hotline để được hướng dẫn."
        },
        {
            q: "Benzen có giao hàng tận nơi không?",
            a: "Chúng tôi có dịch vụ giao hàng siêu tốc trong vòng 2 giờ tại các thành phố lớn và từ 2-4 ngày đối với các tỉnh thành khác. Miễn phí vận chuyển cho đơn hàng từ 300.000đ."
        },
        {
            q: "Làm sao để tích điểm thành viên?",
            a: "Bạn chỉ cần đọc số điện thoại khi mua hàng tại quầy hoặc đăng nhập tài khoản khi mua online. Mỗi 10.000đ sẽ tương ứng với 1 điểm tích lũy."
        },
        {
            q: "Tại sao tôi không nhận được mã xác thực OTP?",
            a: "Vui lòng kiểm tra lại số điện thoại đã nhập. Đôi khi hệ thống mạng bị nghẽn, bạn có thể chờ 1-2 phút và thử lại, hoặc chọn nhận OTP qua Zalo/Email."
        }
    ];

    return (
        <div className="bg-gray-50 min-h-screen">
            {/* Header */}
            <div className="bg-green-700 text-white py-16">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl font-bold mb-4">Chúng tôi có thể giúp gì cho bạn?</h1>
                    <p className="text-green-100 text-lg max-w-2xl mx-auto">
                        Đội ngũ dược sĩ và nhân viên hỗ trợ luôn sẵn sàng giải đáp mọi thắc mắc của bạn 24/7.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 -mt-10">
                {!isAuthenticated && (
                    <div className="bg-white p-4 rounded-xl shadow-md mb-6 border-l-4 border-green-500 flex items-center justify-between animate-fade-in relative z-10">
                        <div className="flex items-center gap-3">
                            <div className="bg-green-100 p-2 rounded-lg">
                                <FaComments className="text-green-600" />
                            </div>
                            <div>
                                <p className="font-bold text-gray-800">Trò chuyện hiệu quả hơn khi đăng nhập!</p>
                                <p className="text-gray-500 text-sm">Đăng nhập giúp bạn lưu lại lịch sử tư vấn với dược sĩ và theo dõi yêu cầu hỗ trợ tốt hơn.</p>
                            </div>
                        </div>
                        <button
                            onClick={openLogin}
                            className="bg-green-600 text-white px-5 py-2 rounded-lg font-bold text-sm hover:bg-green-700 transition-colors"
                        >
                            Đăng nhập
                        </button>
                    </div>
                )}
                {/* Contact Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
                    <div className="bg-white p-8 rounded-2xl shadow-lg text-center hover:scale-105 transition-transform">
                        <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FaPhoneAlt size={24} className="text-blue-600" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">Gọi Hotline</h3>
                        <p className="text-gray-500 mb-4">Tư vấn miễn phí 24/7</p>
                        <a href="tel:18001234" className="text-2xl font-bold text-blue-600">1800 1234</a>
                    </div>

                    <div className="bg-white p-8 rounded-2xl shadow-lg text-center hover:scale-105 transition-transform border-2 border-green-500">
                        <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FaComments size={24} className="text-green-600" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">Chat trực tiếp</h3>
                        <p className="text-gray-500 mb-4">Chat với Dược sĩ Benzen</p>
                        <button
                            onClick={() => {
                                // Trigger chat widget if it was hidden
                                const event = new CustomEvent('open-chat-widget');
                                window.dispatchEvent(event);
                            }}
                            className="bg-green-600 text-white font-bold px-8 py-3 rounded-xl hover:bg-green-700 transition-colors"
                        >
                            Bắt đầu Chat
                        </button>
                    </div>

                    <div className="bg-white p-8 rounded-2xl shadow-lg text-center hover:scale-105 transition-transform">
                        <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-6">
                            <FaEnvelope size={24} className="text-purple-600" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">Gửi Email</h3>
                        <p className="text-gray-500 mb-4">Phản hồi trong 24 giờ</p>
                        <a href="mailto:support@benzen.vn" className="text-lg font-bold text-purple-600">support@benzen.vn</a>
                    </div>
                </div>

                <div className="flex flex-col lg:flex-row gap-8 pb-20">
                    {/* FAQ Section */}
                    <div className="lg:w-2/3">
                        <div className="bg-white rounded-2xl p-8 shadow-sm">
                            <h2 className="text-2xl font-bold mb-8 flex items-center gap-3">
                                <FaQuestionCircle className="text-green-600" /> Câu hỏi thường gặp
                            </h2>
                            <div className="space-y-4">
                                {faqs.map((faq, i) => (
                                    <div key={i} className="border border-gray-100 rounded-xl overflow-hidden">
                                        <button
                                            onClick={() => setOpenFaq(openFaq === i ? null : i)}
                                            className="w-full text-left p-5 flex items-center justify-between hover:bg-gray-50 transition-colors"
                                        >
                                            <span className="font-bold text-gray-800">{faq.q}</span>
                                            {openFaq === i ? <FaChevronUp className="text-gray-400" /> : <FaChevronDown className="text-gray-400" />}
                                        </button>
                                        {openFaq === i && (
                                            <div className="p-5 bg-gray-50 text-gray-600 border-t border-gray-100 animate-in fade-in duration-300">
                                                {faq.a}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="lg:w-1/3 space-y-6">
                        <div className="bg-white rounded-2xl p-6 shadow-sm">
                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <FaClock className="text-orange-500" /> Thời gian hỗ trợ
                            </h3>
                            <div className="space-y-3">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Thứ 2 - Thứ 6:</span>
                                    <span className="font-bold">08:00 - 22:00</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Thứ 7 - CN:</span>
                                    <span className="font-bold">08:00 - 21:00</span>
                                </div>
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-gray-500">Ngày lễ:</span>
                                    <span className="font-bold">09:00 - 18:00</span>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white rounded-2xl p-6 shadow-sm">
                            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                <FaFileAlt className="text-blue-500" /> Chính sách nhà thuốc
                            </h3>
                            <ul className="space-y-3 text-sm">
                                <li><a href="#" className="text-gray-600 hover:text-green-600 flex items-center gap-2">Chính sách bảo mật</a></li>
                                <li><a href="#" className="text-gray-600 hover:text-green-600 flex items-center gap-2">Hướng dẫn mua hàng</a></li>
                                <li><a href="#" className="text-gray-600 hover:text-green-600 flex items-center gap-2">Hình thức thanh toán</a></li>
                                <li><a href="#" className="text-gray-600 hover:text-green-600 flex items-center gap-2">Khiếu nại & Góp ý</a></li>
                            </ul>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
