const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Article = require("./src/models/Article");
const Pharmacy = require("./src/models/Pharmacy");

dotenv.config();

const slugify = (text) => {
    return text
        .toString()
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/--+/g, "-")
        .trim();
};

const articles = [
    {
        title: "Bản đồ Y tế: Hướng dẫn Toàn diện về Paracetamol và Các Biến thể Thuốc Giảm Đau Hiện Đại",
        category: "Kiến thức thuốc",
        desc: "Một bài nghiên cứu sâu khổng lồ về loại thuốc phổ biến nhất thế giới. Chúng tôi đi sâu vào mọi ngóc ngách từ cơ chế phân tử đến các ứng dụng lâm sàng mới nhất năm 2024.",
        image: "/images/thuoc1.jpg",
        sections: [
            { type: "heading", content: "1. Lịch sử Hình thành và Sự trỗi dậy của một Huyền thoại" },
            { type: "text", content: "Paracetamol lần đầu tiên được tổng hợp vào cuối thế kỷ 19, nhưng phải mất hàng thập kỷ để nó trở thành tiêu chuẩn vàng trong điều trị giảm đau. Khác với các dẫn xuất từ thuốc phiện hay các axit mạnh, Paracetamol mang lại sự cân bằng hoàn hảo giữa hiệu quả và độ an toàn. Trong giai đoạn từ 1950 đến nay, nó đã trở thành thuốc không kê đơn phổ biến nhất hành tinh..." },
            { type: "image", content: "https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?q=80&w=2070", caption: "Viên thuốc Paracetamol - biểu tượng của ngành dược hiện đại." },
            { type: "heading", content: "2. Cơ chế Tác động Phân tử: Cách não bộ nhận diện tín hiệu đau" },
            { type: "text", content: "Tại sao một viên thuốc nhỏ bé lại có thể dập tắt cơn đau đầu dữ dội? Câu trả lời nằm ở khả năng ức chế enzyme COX-3 trong hệ thần kinh trung ương. Khi tín hiệu đau được truyền đi qua các sợi thần kinh ngoại vi, Paracetamol hoạt động như một 'bộ lọc' thông minh, làm dịu các kích thích điện hóa mà không làm mất đi sự tỉnh táo của bệnh nhân..." },
            { type: "heading", content: "3. Liều lượng Y khoa: Phân tích dựa trên Chỉ số Khối Cơ thể (BMI) và Cơ địa" },
            { type: "text", content: "Chúng ta không thể áp dụng một liều dùng cho tất cả mọi người. Một vận động viên 90kg cần một định lượng khác hoàn toàn với một nhân viên văn phòng 50kg. Bài viết này cung cấp bảng tra cứu liều lượng chi tiết dựa trên cân nặng và tình trạng sức khỏe nền..." },
            { type: "image", content: "https://images.unsplash.com/photo-1628771065518-0d82f1938462?q=80&w=2070", caption: "Sử dụng thuốc đúng liều lượng là yêu cầu tiên quyết." },
            { type: "heading", content: "4. Cảnh báo Gan: Những con số biết nói về độc tính" },
            { type: "text", content: "Hơn 50% các ca suy gan cấp tại Hoa Kỳ liên quan đến việc lạm dụng Paracetamol vô ý. Chúng tôi phân tích quá trình chuyển hóa tại gan, nơi enzyme CYP2E1 tạo ra NAPQI - một hợp chất cực độc nếu không được Glutathione trung hòa kịp thời..." },
            { type: "heading", content: "5. Kết hợp Thuốc: Khi 1 + 1 > 2 - Hiệu ứng Hiệp đồng" },
            { type: "text", content: "Sự kết hợp giữa Paracetamol và Caffeine hoặc Codeine có thể làm tăng hiệu quả giảm đau lên đến 40%. Tuy nhiên, ranh giới giữa tác dụng hiệp đồng và tác dụng phụ là rất mong manh..." }
        ],
        author: "Dược sĩ Nguyễn Minh Tâm",
        comments: [
            { name: "Lê Văn Hải", phone: "090xxxx123", text: "Bài viết chi tiết nhất tôi từng đọc về Paracetamol. Rất bổ ích!", rating: 5, createdAt: new Date(Date.now() - 86400000).toISOString() },
            { name: "Trần Thị Mai", phone: "091xxxx456", text: "Cảm ơn dược sĩ, thông tin rất rõ ràng.", rating: 5, createdAt: new Date(Date.now() - 172800000).toISOString() }
        ]
    },
    {
        title: "Toàn tập về Tiểu đường Type 2: Chinh phục Kẻ thù của Thế kỷ 21",
        category: "Tra cứu bệnh",
        desc: "Một hướng dẫn khổng lồ bao quát từ di truyền học, chế độ ăn Keto, đến các công nghệ theo dõi đường huyết liên tục (CGM) tiên tiến nhất.",
        image: "/images/pharmacy1.jpg",
        sections: [
            { type: "heading", content: "1. Đại dịch thầm lặng: Những con số giật mình" },
            { type: "text", content: "Cứ 11 người lớn trên thế giới thì có 1 người đang sống chung với tiểu đường. Tại Việt Nam, tỷ lệ này đang tăng nhanh ở giới trẻ do lối sống công nghiệp..." },
            { type: "image", content: "https://images.unsplash.com/photo-1505751172107-1fd48fd69a33?q=80&w=2070", caption: "Theo dõi đường huyết là thói quen sống còn của bệnh nhân tiểu đường." },
            { type: "heading", content: "2. Kháng Insulin: Khi tế bào 'đóng cửa' với nguồn năng lượng" },
            { type: "text", content: "Chúng ta hãy hình dung Insulin là chiếc chìa khóa. Trong tiểu đường Type 2, chiếc chìa khóa này vẫn tồn tại nhưng ổ khóa trên tế bào đã bị rỉ sét..." },
            { type: "heading", content: "3. Chế độ ăn Low-Carb vs Mediterranean: Đâu là lựa chọn tối ưu?" },
            { type: "text", content: "Mỗi cơ thể là một thực thể riêng biệt. Một số người phản ứng tốt với Keto, trong khi những người khác cần sự bền vững của chế độ ăn Địa Trung Hải..." },
            { type: "image", content: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?q=80&w=2070", caption: "Chế độ ăn xanh sạch giúp ổn định đường huyết tự nhiên." },
            { type: "heading", content: "4. Công nghệ CGM: Cuộc cách mạng trong quản lý đường huyết" },
            { type: "text", content: "Việc châm ngón tay lấy máu đã lùi vào dĩ vãng. Các cảm biến nhỏ bằng đồng xu dán trên cánh tay có thể gửi dữ liệu trực tiếp đến điện thoại..." }
        ],
        author: "BS. Nguyễn Văn An",
        comments: [
            { name: "Hoàng Duy", phone: "088xxxx789", text: "Rất chi tiết về phần máy đo đường huyết CGM.", rating: 5, createdAt: new Date(Date.now() - 129600000).toISOString() }
        ]
    },
    {
        title: "Kháng kháng sinh: Thảm họa thầm lặng và cách bảo vệ tương lai",
        category: "Kiến thức thuốc",
        desc: "Thế giới đang đứng trước nguy cơ trở lại thời kỳ trước khi có kháng sinh, nơi một vết xước đơn giản cũng có thể gây tử vong.",
        image: "https://images.unsplash.com/photo-1512069772995-ec65ed45afd6?q=80&w=2070",
        sections: [
            { type: "heading", content: "1. Kháng kháng sinh là gì? Hiểu đúng về cơ chế thích nghi của vi khuẩn" },
            { type: "text", content: "Kháng kháng sinh xảy ra khi vi khuẩn không còn nhạy cảm với các loại thuốc vốn được thiết kế để tiêu diệt chúng. Đây không phải là cơ thể chúng ta kháng thuốc, mà là vi khuẩn đã tiến hóa để tồn tại. Thông qua các cơ chế như sản sinh enzyme phân hủy thuốc hoặc thay đổi cấu trúc tế bào, vi khuẩn có thể 'vô hiệu hóa' các loại kháng sinh mạnh nhất hiện nay..." },
            { type: "image", content: "https://images.unsplash.com/photo-1579152276502-5423bc86bcff?q=80&w=2070", caption: "Vi khuẩn quan sát dưới kính hiển vi - kẻ thù vô hình đang tiến hóa." },
            { type: "heading", content: "2. Nguyên nhân bùng phát: Khi thuốc được sử dụng như kẹo" },
            { type: "text", content: "Việc tự ý mua kháng sinh tại nhà thuốc mà không có đơn, hoặc uống không đủ liều, bỏ dở liệu trình là nguyên nhân hàng đầu. Khi bạn dừng thuốc quá sớm, các vi khuẩn yếu sẽ chết, nhưng những con sống sót sẽ 'ghi nhớ' cách thuốc tấn công và trở nên mạnh mẽ hơn. Đây chính là quá trình chọn lọc tự nhiên mà chúng ta đang vô tình hỗ trợ..." },
            { type: "heading", content: "3. Hậu quả kinh hoàng: Những con số không biết nói dối" },
            { type: "text", content: "Theo dự báo, đến năm 2050, kháng kháng sinh có thể gây ra 10 triệu trường hợp tử vong mỗi năm, vượt qua cả ung thư. Các cuộc phẫu thuật thông thường như thay khớp hoặc sinh mổ sẽ trở nên vô cùng nguy hiểm vì nguy cơ nhiễm trùng không thể điều trị được..." },
            { type: "image", content: "https://images.unsplash.com/photo-1583947215259-38e31be8751f?q=80&w=2070", caption: "Phòng nghiên cứu nỗ lực tìm kiếm các dòng kháng sinh thế hệ mới." },
            { type: "heading", content: "4. Quy tắc '5 KHÔNG' để bảo vệ chính mình" },
            { type: "text", content: "1. KHÔNG tự ý mua kháng sinh. 2. KHÔNG dùng kháng sinh để trị virus (cảm lạnh, cúm). 3. KHÔNG bỏ dở liệu trình. 4. KHÔNG dùng chung kháng sinh với người khác. 5. KHÔNG để dành kháng sinh..." },
            { type: "heading", content: "5. Lời kết: Trách nhiệm của cộng đồng" },
            { type: "text", content: "Hãy là một bệnh nhân thông thái. Bảo vệ hiệu lực của kháng sinh hôm nay là bảo vệ tính mạng của con cháu chúng ta mai sau." }
        ],
        author: "BS. Hoàng Lê Thanh",
        comments: [
            { name: "Minh Quân", phone: "096xxxx111", text: "Bài viết rất kịp thời, mình thấy ở quê mọi người vẫn hay mua kháng sinh tùy tiện lắm.", rating: 5, createdAt: new Date().toISOString() }
        ]
    },
    {
        title: "Dinh dưỡng thai kỳ: Cẩm nang ăn uống khoa học cho mẹ bầu và sự phát triển của thai nhi",
        category: "Sức khỏe mẹ và bé",
        desc: "Chế độ dinh dưỡng trong 40 tuần thai kỳ không chỉ quyết định sức khỏe mẹ mà còn đặt nền móng cho trí tuệ và thể chất của bé suốt đời.",
        image: "https://images.unsplash.com/photo-1531983412531-1f49a365ffed?q=80&w=2070",
        sections: [
            { type: "heading", content: "1. Tầm quan trọng của Acid Folic trong tam cá nguyệt đầu tiên" },
            { type: "text", content: "Trong những tuần đầu tiên, khi mẹ thậm chí chưa biết mình mang thai, ống thần kinh của bé đã bắt đầu hình thành. Acid Folic (Vitamin B9) đóng vai trò sống còn trong việc ngăn ngừa dị tật ống thần kinh. Mẹ cần bổ sung ít nhất 400-600mcg mỗi ngày thông qua thực phẩm bổ sung và các loại rau xanh đậm..." },
            { type: "image", content: "https://images.unsplash.com/photo-1515023115689-589c3971bbec?q=80&w=2070", caption: "Rau xanh đậm - nguồn cung cấp Acid Folic tự nhiên dồi dào." },
            { type: "heading", content: "2. Sắt và Canxi: 'Cặp bài trùng' cho xương và máu" },
            { type: "text", content: "Tam cá nguyệt thứ hai là lúc thai nhi phát triển hệ xương và lượng máu của mẹ tăng lên 50%. Nhu cầu sắt tăng vọt để cung cấp oxy cho bé. Tuy nhiên, mẹ cần lưu ý không uống Canxi cùng lúc với Sắt vì chúng sẽ cản trở sự hấp thu của nhau..." },
            { type: "heading", content: "3. DHA - 'Gạch xây' cho trí não thần đồng" },
            { type: "text", content: "Não bộ thai nhi chứa 60% chất béo, và phần lớn là DHA. Bổ sung DHA đầy đủ giúp bé tăng khả năng tập trung, ngôn ngữ và thị giác sau này. Các nguồn DHA an toàn bao gồm cá hồi, các loại hạt và viên uống chuyên dụng..." },
            { type: "image", content: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=2070", caption: "Bữa ăn giàu Omega-3 từ cá hồi cho mẹ bầu." },
            { type: "heading", content: "4. Kiểm soát cân nặng và Tiểu đường thai kỳ" },
            { type: "text", content: "Ăn cho hai người không có nghĩa là ăn gấp đôi lượng calo. Mẹ chỉ cần nạp thêm khoảng 300-450 calo mỗi ngày trong những tháng cuối. Việc kiểm soát lượng đường và tinh bột giúp ngăn ngừa tiểu đường thai kỳ - một nguy cơ đe dọa cả mẹ lẫn con..." },
            { type: "heading", content: "5. Danh sách các thực phẩm tuyệt đối tránh xa" },
            { type: "text", content: "Cà phê liều cao, thịt tái sống, phô mai chưa tiệt trùng và một số loại cá có hàm lượng thủy ngân cao là những thứ mẹ cần gạch tên khỏi thực đơn để đảm bảo an toàn tuyệt đối cho bé..." }
        ],
        author: "Chuyên gia Dinh dưỡng Linh Chi",
        comments: [
            { name: "Mẹ Bé Sữa", phone: "092xxxx555", text: "Mình đang ở tháng thứ 5, đọc bài này thấy yên tâm hơn hẳn về thực đơn hàng ngày.", rating: 5, createdAt: new Date().toISOString() }
        ]
    },
    {
        title: "Tối ưu hóa giấc ngủ: Khoa học để hồi phục sức khỏe toàn diện và tinh thần minh mẫn",
        category: "Cung cấp ý kiến chuyên gia",
        desc: "Dành 1/3 cuộc đời để ngủ, nhưng liệu bạn có thực sự ngủ ngon? Khám phá bí mật của giấc ngủ sâu và cách đánh thức tiềm năng não bộ.",
        image: "https://images.unsplash.com/photo-1541781774459-bb2af2f05b55?q=80&w=2070",
        sections: [
            { type: "heading", content: "1. Nhịp sinh học (Circadian Rhythm) và 'Đồng hồ' của cơ thể" },
            { type: "text", content: "Mỗi tế bào trong cơ thể chúng ta đều có một cơ chế đếm giờ riêng. Ánh sáng xanh từ điện thoại vào ban đêm đánh lừa não bộ rằng trời vẫn còn sáng, ức chế sự sản sinh Melatonin - hormone gây ngủ. Việc duy trì một giờ ngủ cố định giúp đồng nhất nhịp sinh học, khiến việc đi vào giấc ngủ trở nên tự nhiên hơn..." },
            { type: "image", content: "https://images.unsplash.com/photo-1511295742364-917e704b5bb4?q=80&w=2070", caption: "Môi trường ngủ tối ưu giúp Melatonin hoạt động mạnh mẽ nhất." },
            { type: "heading", content: "2. Chu kỳ giấc ngủ: Tại sao ngủ 8 tiếng vẫn thấy mệt?" },
            { type: "text", content: "Giấc ngủ gồm nhiều chu kỳ 90 phút, từ ngủ nông đến ngủ sâu và REM (ngủ mơ). Nếu bạn bị đánh thức đúng lúc đang ở giai đoạn ngủ sâu, bạn sẽ cảm thấy cực kỳ mệt mỏi dù đã ngủ lâu. Bí quyết là căn thời gian thức dậy vào cuối một chu kỳ..." },
            { type: "heading", content: "3. Tác động của Magie và L-Theanine: Các trợ thủ từ tự nhiên" },
            { type: "text", content: "Thiếu Magie là nguyên nhân hàng đầu gây ra hội chứng chân không yên và mất ngủ. Bổ sung Magie trước khi ngủ giúp làm dịu hệ thần kinh cơ bắp. Trong khi đó, L-Theanine từ trà xanh (không caffeine) giúp giảm lo âu mà không gây buồn ngủ lờ đờ vào sáng hôm sau..." },
            { type: "image", content: "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?q=80&w=2070", caption: "Trà thảo mộc và không gian thư giãn trước khi ngủ." },
            { type: "heading", content: "4. Quy trình 'Hạ cánh' 60 phút: Chìa khóa cho giấc ngủ sâu" },
            { type: "text", content: "Đừng hy vọng đặt lưng xuống là ngủ ngay nếu bạn vừa làm việc căng thẳng. Quy trình 60 phút bao gồm: 20 phút vệ sinh cá nhân, 20 phút đọc sách hoặc thiền, và 20 phút chuẩn bị môi trường tối & mát mẻ..." },
            { type: "heading", content: "5. Lời khuyên từ chuyên gia giấc ngủ" },
            { type: "text", content: "Đừng coi giấc ngủ là lãng phí thời gian. Đó là lúc cơ thể dọn dẹp các độc tố trong não và củng cố trí nhớ. Một đêm ngủ ngon giá trị hơn bất kỳ loại mỹ phẩm đắt tiền nào." }
        ],
        author: "Dược sĩ tư vấn Thanh Vân",
        comments: [
            { name: "Anh Minh", phone: "099xxxx222", text: "Mình đã thử quy trình hạ cánh 60 phút và thấy hiệu quả thật sự!", rating: 5, createdAt: new Date().toISOString() }
        ]
    },
    {
        title: "Kỷ nguyên của Làn da: Giải mã Mụn nội tiết và Công nghệ Phục hồi Sinh học",
        category: "Dinh dưỡng & Làm đẹp",
        desc: "Đừng chỉ bôi kem ngoài da. Hãy hiểu về hệ trục Não bộ - Tuyến yên - Buồng trứng để thực sự dứt điểm mụn nội tiết mãi mãi.",
        image: "https://images.unsplash.com/photo-1556228578-8c7c2f23cf0b?q=80&w=2070",
        sections: [
            { type: "heading", content: "1. Hormone và Tuyến bã nhờn: Mối quan hệ mật thiết nhưng phức tạp" },
            { type: "text", content: "Testosterone không chỉ dành cho nam giới. Phụ nữ cũng cần nó ở một lượng nhỏ, nhưng khi nó chuyển hóa thành DHT quá mức tại nang lông, làn da sẽ gánh chịu hậu quả bùng phát dầu thừa..." },
            { type: "image", content: "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?q=80&w=2070", caption: "Làn da khỏe mạnh bắt nguồn từ sự cân bằng hormone bên trong." },
            { type: "heading", content: "2. Chu kỳ Kinh nguyệt và Bản đồ mụn: Khoa học của sự dự báo" },
            { type: "text", content: "Mụn xuất hiện vùng xương hàm trước khi có kinh 7 ngày? Đó là do sự sụt giảm đột ngột của Estrogen và Progesterone..." },
            { type: "heading", content: "3. Dinh dưỡng Kháng viêm: Tác động của chỉ số Insulin" },
            { type: "text", content: "Sữa bò có thực sự là thủ phạm? Đường tinh luyện ảnh hưởng thế nào đến tình trạng viêm nhiễm tế bào? Thảo luận về IGF-1..." }
        ],
        author: "Chuyên gia Da liễu Minh Thư",
        comments: [
            { name: "Nguyễn Hồng", phone: "093xxxx999", text: "Bài viết rất hay!", rating: 5, createdAt: new Date().toISOString() }
        ]
    }
];

const pharmacies = [
    {
        name: "Nhà thuốc Benzen - Cơ sở 1 (Trụ sở)",
        address: "123 Đường Nguyễn Trãi, Quận 1, TP. HCM",
        phone: "028 3822 1234",
        hours: "06:00 - 23:59",
        city: "TP. Hồ Chí Minh",
        district: "Quận 1",
        coordinates: { lat: 10.7714, lng: 106.6934 },
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.4851234!2d106.6934!3d10.7714!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTDCsDQ2JzE3LjEiTiAxMDbCsDQxJzM2LjIiRQ!5e0!3m2!1svi!2svn!4v1625564800000!5m2!1svi!2svn"
    },
    {
        name: "Nhà thuốc Benzen - Cơ sở 2",
        address: "456 Đường Hai Bà Trưng, Quận 3, TP. HCM",
        phone: "028 3822 5678",
        hours: "07:00 - 22:00",
        city: "TP. Hồ Chí Minh",
        district: "Quận 3",
        coordinates: { lat: 10.7876, lng: 106.6925 },
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15677.5851234!2d106.6925!3d10.7876!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTDCsDQ3JzE1LjQiTiAxMDbCsDQxJzMzLjAiRQ!5e0!3m2!1svi!2svn!4v1625564811111!5m2!1svi!2svn"
    },
    {
        name: "Nhà thuốc Benzen - Cơ sở 3 (Hà Nội)",
        address: "15 Đường Lý Thường Kiệt, Quận Hoàn Kiếm, Hà Nội",
        phone: "024 3933 1111",
        hours: "24/7",
        city: "Hà Nội",
        district: "Hoàn Kiếm",
        coordinates: { lat: 21.0253, lng: 105.8523 },
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3724.0851234!2d105.8523!3d21.0253!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMjHCsDAxJzMxLjEiTiAxMDXCsDUxJzA4LjMiRQ!5e0!3m2!1svi!2svn!4v1625564822222!5m2!1svi!2svn"
    },
    {
        name: "Nhà thuốc Benzen - Cơ sở 4 (Đà Nẵng)",
        address: "89 Đường Bạch Đằng, Quận Hải Châu, Đà Nẵng",
        phone: "0236 3888 999",
        hours: "06:00 - 23:00",
        city: "Đà Nẵng",
        district: "Hải Châu",
        coordinates: { lat: 16.0678, lng: 108.2235 },
        mapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3834.0851234!2d108.2235!3d16.0678!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTbCsDA0JzA0LjEiTiAxMDjCsDEzJzI0LjYiRQ!5e0!3m2!1svi!2svn!4v1625564833333!5m2!1svi!2svn"
    }
];

async function seed() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Connected to MongoDB for seeding...");

        await Article.deleteMany({});
        await Pharmacy.deleteMany({});

        const articlesWithSlugs = articles.map(article => ({
            ...article,
            slug: slugify(article.title),
            views: Math.floor(Math.random() * 5000) + 1500
        }));

        await Article.insertMany(articlesWithSlugs);
        console.log("Successfully seeded 6 Extreme-Depth Articles with relevant high-res images.");

        await Pharmacy.insertMany(pharmacies);
        console.log("Successfully seeded Pharmacies");

        mongoose.disconnect();
        console.log("Seeding complete.");
    } catch (err) {
        console.error("Seeding error:", err);
        process.exit(1);
    }
}

seed();
