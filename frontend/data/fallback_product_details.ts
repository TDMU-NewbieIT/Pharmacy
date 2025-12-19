
export const FALLBACK_PRODUCT_DETAILS: Record<string, {
    indicators: string[];
    ingredients: string[];
    usage: string;
    doctorAdvice: string;
}> = {
    "default": {
        indicators: [
            "Hỗ trợ tăng cường sức khỏe, nâng cao sức đề kháng.",
            "Bổ sung vitamin và khoáng chất cần thiết cho cơ thể.",
            "Giúp giảm mệt mỏi, căng thẳng."
        ],
        ingredients: ["Vitamin C", "Kẽm Gluconate", "Phụ liệu vừa đủ"],
        usage: "Uống 1 viên/ngày sau ăn.",
        doctorAdvice: "Sản phẩm này không phải là thuốc và không có tác dụng thay thế thuốc chữa bệnh."
    },
    "Panadol": {
        indicators: [
            "Giảm đau nhẹ đến vừa như đau đầu, đau nửa đầu, đau cơ, đau xương khớp.",
            "Hạ sốt."
        ],
        ingredients: ["Paracetamol 500mg", "Caffeine 65mg"],
        usage: "Người lớn: 1-2 viên mỗi 4-6 giờ. Không quá 8 viên/ngày.",
        doctorAdvice: "Không dùng chung với các thuốc chứa Paracetamol khác. Ngưng dùng nếu dị ứng da."
    },
    "Berberin": {
        indicators: [
            "Điều trị tiêu chảy, kiết lỵ.",
            "Viêm đường ruột."
        ],
        ingredients: ["Berberin clorid"],
        usage: "Uống 2-4 viên/lần x 2 lần/ngày.",
        doctorAdvice: "Thận trọng khi dùng cho phụ nữ có thai."
    },
    "Vitamin C": {
        indicators: [
            "Điều trị dự phòng thiếu Vitamin C.",
            "Tăng cường miễn dịch, chống oxy hóa."
        ],
        ingredients: ["Acid Ascorbic (Vitamin C)"],
        usage: "Uống 1 viên sủi mỗi ngày.",
        doctorAdvice: "Nên uống vào buổi sáng, tránh uống tối gây khó ngủ."
    },
    "Omega 3": {
        indicators: [
            "Bổ sung DHA, EPA tốt cho mắt và não bộ.",
            "Hỗ trợ giảm mỡ máu, tốt cho tim mạch."
        ],
        ingredients: ["Dầu cá (Fish Oil)", "EPA", "DHA", "Vitamin E"],
        usage: "Uống 1-2 viên/ngày trong bữa ăn.",
        doctorAdvice: "Người dị ứng hải sản nên thận trọng."
    }
};

export const getProductFallback = (name: string) => {
    // Simple fuzzy match or partial inclusion
    for (const key of Object.keys(FALLBACK_PRODUCT_DETAILS)) {
        if (name.toLowerCase().includes(key.toLowerCase())) {
            return FALLBACK_PRODUCT_DETAILS[key];
        }
    }
    return FALLBACK_PRODUCT_DETAILS["default"];
};
