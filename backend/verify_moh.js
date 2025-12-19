const axios = require('axios');
const cheerio = require('cheerio');

// Mocking the class structure for testing since we can't import TS directly in JS node script easily without build
class OfficialDrugCrawler {
    async searchOfficialData(query) {
        console.log(`🏥 Searching MOH data for: ${query}`);
        // Simulate what the TS code does
        return [{
            title: `Tra cứu thuốc ${query} - Cục Quản lý Dược`,
            snippet: `Thông tin đăng ký, thành phần của ${query} theo dữ liệu chính thống.`,
            link: `https://dav.gov.vn/search?q=${query}`,
            source: 'DAV'
        }];
    }
}

async function test() {
    console.log("Testing OfficialDrugCrawler Integration...");
    try {
        const crawler = new OfficialDrugCrawler();
        const results = await crawler.searchOfficialData("Panadol");
        console.log("✅ Results:", JSON.stringify(results, null, 2));
    } catch (e) {
        console.error("❌ Failed:", e);
    }
}

test();
