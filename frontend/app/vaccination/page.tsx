"use client";

import React from "react";
import { FaShippingFast, FaSyringe, FaShieldAlt, FaCalendarCheck } from "react-icons/fa";

export default function VaccinationPage() {
    const services = [
        {
            title: "Gói tiêm cho trẻ em",
            desc: "Bảo vệ trẻ từ những năm tháng đầu đời với đầy đủ các loại vắc xin thiết yếu.",
            icon: <FaSyringe className="text-blue-500" size={32} />
        },
        {
            title: "Tiêm chủng cho người lớn",
            desc: "Củng cố miễn dịch, phòng ngừa các bệnh truyền nhiễm nguy hiểm ở người trưởng thành.",
            icon: <FaShieldAlt className="text-green-500" size={32} />
        },
        {
            title: "Đặt lịch trực tuyến",
            desc: "Tiết kiệm thời gian, chủ động chọn giờ tiêm phù hợp với lịch trình của bạn.",
            icon: <FaCalendarCheck className="text-orange-500" size={32} />
        }
    ];

    return (
        <div className="bg-white min-h-screen">
            {/* Hero section */}
            <div className="bg-green-600 text-white py-16">
                <div className="container mx-auto px-4 text-center">
                    <h1 className="text-4xl font-bold mb-4">Dịch vụ Tiêm chủng BENZEN</h1>
                    <p className="text-xl opacity-90 max-w-2xl mx-auto">
                        An tâm bảo vệ sức khỏe gia đình với quy trình tiêm chủng an toàn, chuyên nghiệp và vắc xin chất lượng cao.
                    </p>
                </div>
            </div>

            <div className="container mx-auto px-4 py-16">
                <div className="grid md:grid-cols-3 gap-8 mb-16">
                    {services.map((s, i) => (
                        <div key={i} className="p-8 border border-gray-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow text-center">
                            <div className="mb-4 flex justify-center">{s.icon}</div>
                            <h3 className="text-xl font-bold mb-2">{s.title}</h3>
                            <p className="text-gray-600">{s.desc}</p>
                        </div>
                    ))}
                </div>

                <div className="bg-gray-50 rounded-3xl p-8 md:p-12 flex flex-col md:flex-row items-center gap-8">
                    <div className="flex-1">
                        <h2 className="text-3xl font-bold mb-4">Tại sao nên chọn BENZEN?</h2>
                        <ul className="space-y-4">
                            <li className="flex items-start space-x-3">
                                <div className="mt-1 bg-green-100 text-green-600 p-1 rounded-full"><FaShieldAlt size={12} /></div>
                                <p><span className="font-bold">Vắc xin chính hãng:</span> Nguồn gốc rõ ràng, bảo quản nghiêm ngặt theo tiêu chuẩn quốc tế.</p>
                            </li>
                            <li className="flex items-start space-x-3">
                                <div className="mt-1 bg-green-100 text-green-600 p-1 rounded-full"><FaShieldAlt size={12} /></div>
                                <p><span className="font-bold">Đội ngũ chuyên nghiệp:</span> Bác sĩ giàu kinh nghiệm khám sàng lọc kỹ lưỡng trước khi tiêm.</p>
                            </li>
                            <li className="flex items-start space-x-3">
                                <div className="mt-1 bg-green-100 text-green-600 p-1 rounded-full"><FaShieldAlt size={12} /></div>
                                <p><span className="font-bold">Theo dõi sau tiêm:</span> Khu vực theo dõi hiện đại, đảm bảo an toàn tuyệt đối cho khách hàng.</p>
                            </li>
                        </ul>
                    </div>
                    <div className="w-full md:w-1/3">
                        <div className="bg-white p-6 rounded-2xl shadow-lg border-2 border-green-500">
                            <h4 className="text-xl font-bold mb-4 text-center">Đăng ký tư vấn</h4>
                            <form className="space-y-4">
                                <input type="text" placeholder="Họ và tên" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-green-500 outline-none" />
                                <input type="tel" placeholder="Số điện thoại" className="w-full px-4 py-2 rounded-lg border focus:ring-2 focus:ring-green-500 outline-none" />
                                <button className="w-full bg-green-600 text-white font-bold py-3 rounded-lg hover:bg-green-700 transition-colors">Gửi thông tin</button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
