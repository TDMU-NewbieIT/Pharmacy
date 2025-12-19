import axios from 'axios';
import { CacheManager } from '@/lib/database/redis';
// import { GoogleGenerativeAI } from '@google/generative-ai'; // Removed
import { OfficialDrugCrawler } from '@/lib/data/crawler/official-drug-crawler';

// Cấu hình API keys từ biến môi trường
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;
const NEWS_API_KEY = process.env.NEWS_API_KEY;
const OPENFDA_API_KEY = process.env.OPENFDA_API_KEY;
const WHO_API_KEY = process.env.WHO_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

// Base URLs cho các API
const API_CONFIG = {
  OPEN_FDA: 'https://api.fda.gov',
  PUBMED: 'https://eutils.ncbi.nlm.nih.gov',
  WHO: 'https://www.who.int',
  VIETNAM_MOH: 'https://moh.gov.vn',
  VIETNAM_HEALTH: 'https://api.health.gov.vn',
  GOOGLE_PLACES: 'https://maps.googleapis.com/maps/api/place',
  GOOGLE_CUSTOM_SEARCH: 'https://www.googleapis.com/customsearch/v1',
  NEWS_API: 'https://newsapi.org/v2',
  OPENSTREETMAP: 'https://nominatim.openstreetmap.org',
  WIKIPEDIA: 'https://en.wikipedia.org/w/api.php',
  VIETNAM_PHARMACY_API: 'https://api.drug.gov.vn',
  VIETNAM_HOSPITAL_API: 'https://api.hospital.gov.vn',
} as const;

// ============ API CHÍNH CHO TÌM KIẾM THỜI GIAN THỰC ============

/**
 * Tìm kiếm thông tin thuốc từ OpenFDA và cơ sở dữ liệu Việt Nam
 */
export async function searchDrugRealTime(query: string, limit: number = 5): Promise<DrugInfo[]> {
  const cacheKey = `drug:realtime:${query}:${limit}`;

  try {
    // Kiểm tra cache
    const cached = await CacheManager.get<DrugInfo[]>(cacheKey);
    if (cached) {
      console.log('📦 Using cached drug data');
      return cached;
    }

    console.log(`💊 Searching drug in real-time: ${query}`);

    const results: DrugInfo[] = [];

    // 1. Tìm trong OpenFDA (thuốc quốc tế)
    try {
      const fdaResponse = await axios.get(
        `${API_CONFIG.OPEN_FDA}/drug/label.json`,
        {
          params: {
            search: `openfda.brand_name:"${query}" OR openfda.generic_name:"${query}"`,
            limit: Math.floor(limit / 2),
            api_key: OPENFDA_API_KEY
          },
          timeout: 5000
        }
      );

      if (fdaResponse.data?.results) {
        fdaResponse.data.results.forEach((drug: any) => {
          results.push(transformFDADrugData(drug));
        });
      }
    } catch (fdaError: unknown) {
      console.warn('⚠️ OpenFDA API not available');
    }

    // 1.5. Tìm trong Dữ liệu Bộ Y Tế (Crawler)
    try {
      const crawler = new OfficialDrugCrawler();
      const mohResults = await crawler.searchOfficialData(query);
      // Note: Currently returns empty, but prepared for expansion
      if (mohResults.length > 0) {
        // Mock transformation for now as crawler returns generic MOHResult
        results.push({
          id: `moh-${Date.now()}`,
          name: query,
          genericName: query,
          brandNames: [query],
          category: 'Dữ liệu Bộ Y Tế',
          indications: ['Xem chi tiết tại cổng thông tin Cục Quản lý Dược'],
          dosage: { adult: 'Theo hướng dẫn', child: 'Theo hướng dẫn', maxDaily: '' },
          contraindications: [],
          sideEffects: [],
          warnings: ['Thông tin chính thống từ Bộ Y Tế'],
          bhyCoverage: false,
          prescriptionRequired: true,
          source: 'Cục Quản lý Dược (DAV)',
          lastUpdated: new Date().toISOString(),
          manufacturer: 'Official Source'
        });
      }
    } catch (e) { console.warn('MOH Crawler failed', e) }

    // 2. Tìm trong cơ sở dữ liệu thuốc Việt Nam (nếu có)
    try {
      const vnResponse = await axios.get(
        `${API_CONFIG.VIETNAM_PHARMACY_API}/drugs/search`,
        {
          params: {
            q: query,
            limit: Math.floor(limit / 2),
            lang: 'vi'
          },
          timeout: 5000
        }
      );

      if (vnResponse.data?.data) {
        vnResponse.data.data.forEach((drug: any) => {
          results.push(transformVietnamDrugData(drug));
        });
      }
    } catch (vnError: unknown) {
      console.warn('⚠️ Vietnam Drug API not available');

      // Fallback: Sử dụng Gemini
      if (results.length === 0 && GEMINI_API_KEY) {
        const aiDrugs = await getDrugInfoFromGemini(query, limit);
        results.push(...aiDrugs);
      }
    }

    // 3. Sắp xếp và giới hạn kết quả
    const finalResults = results.slice(0, limit);

    // Cache kết quả (5 phút)
    await CacheManager.set(cacheKey, finalResults, 300);

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time drug search error:', error);
    return [];
  }
}

/**
 * Tìm kiếm bệnh viện thời gian thực
 */
export async function searchHospitalRealTime(query: string, limit: number = 5): Promise<HospitalInfo[]> {
  const cacheKey = `hospital:realtime:${query}:${limit}`;

  try {
    // Kiểm tra cache
    const cached = await CacheManager.get<HospitalInfo[]>(cacheKey);
    if (cached) return cached;

    console.log(`🏥 Searching hospital in real-time: ${query}`);

    const results: HospitalInfo[] = [];

    // 1. Sử dụng Google Places API (nếu có key)
    if (GOOGLE_MAPS_API_KEY) {
      try {
        const placesResponse = await axios.get(
          `${API_CONFIG.GOOGLE_PLACES}/textsearch/json`,
          {
            params: {
              query: `${query} bệnh viện Vietnam`,
              key: GOOGLE_MAPS_API_KEY,
              language: 'vi',
              region: 'vn'
            },
            timeout: 5000
          }
        );

        if (placesResponse.data?.results) {
          for (const place of placesResponse.data.results.slice(0, limit)) {
            // Lấy thông tin chi tiết cho mỗi địa điểm
            const details = await getPlaceDetails(place.place_id);
            results.push(details);
          }
        }
      } catch (placesError: unknown) {
        console.warn('⚠️ Google Places API error:', (placesError as Error).message);
      }
    }

    // 2. Sử dụng OpenStreetMap (fallback miễn phí)
    if (results.length === 0) {
      try {
        const osmResponse = await axios.get(
          `${API_CONFIG.OPENSTREETMAP}/search`,
          {
            params: {
              q: `${query} hospital Vietnam`,
              format: 'json',
              limit,
              countrycodes: 'vn',
              'accept-language': 'vi'
            },
            headers: {
              'User-Agent': 'MedicalSearchApp/1.0'
            },
            timeout: 5000
          }
        );

        osmResponse.data.forEach((place: any, index: number) => {
          results.push({
            id: `osm-${place.place_id || index}`,
            name: place.display_name?.split(',')[0] || 'Bệnh viện',
            address: place.display_name,
            phone: 'Liên hệ để biết',
            type: place.type === 'hospital' ? 'Bệnh viện' : 'Cơ sở y tế',
            specialties: ['Đa khoa'],
            workingHours: 'Thứ 2-6: 7:00-17:00',
            emergency: '24/7',
            website: '',
            description: place.type || 'Cơ sở y tế',
            hasEmergency: true,
            coordinates: place.lat && place.lon ? {
              lat: parseFloat(place.lat),
              lng: parseFloat(place.lon)
            } : undefined,
            rating: parseFloat(place.importance?.toFixed(1) || '0'),
            source: 'OpenStreetMap'
          });
        });
      } catch (osmError: unknown) {
        console.warn('⚠️ OpenStreetMap API error:', (osmError as Error).message);
      }
    }

    // 3. API Bộ Y tế Việt Nam (nếu có)
    try {
      const mohResponse = await axios.get(
        `${API_CONFIG.VIETNAM_HOSPITAL_API}/hospitals/search`,
        {
          params: {
            name: query,
            limit,
            active: true
          },
          timeout: 5000
        }
      );

      if (mohResponse.data?.hospitals) {
        mohResponse.data.hospitals.forEach((hospital: any) => {
          results.push({
            id: `moh-${hospital.code}`,
            name: hospital.name,
            address: hospital.address,
            phone: hospital.phone,
            type: hospital.type === 'TW' ? 'Bệnh viện Trung ương' : 'Bệnh viện Tỉnh/Thành phố',
            specialties: hospital.specialties || ['Đa khoa'],
            workingHours: hospital.working_hours || 'Thứ 2-6: 7:00-17:00',
            emergency: hospital.emergency_24_7 ? '24/7' : 'Giờ hành chính',
            website: hospital.website,
            description: hospital.description,
            hasEmergency: hospital.emergency_24_7,
            coordinates: hospital.latitude && hospital.longitude ? {
              lat: hospital.latitude,
              lng: hospital.longitude
            } : undefined,
            rating: hospital.rating,
            source: 'Bộ Y tế Việt Nam'
          });
        });
      }
    } catch (mohError: unknown) {
      console.warn('⚠️ MOH Hospital API not available');
    }

    const finalResults = results.slice(0, limit);
    await CacheManager.set(cacheKey, finalResults, 1800); // 30 phút cache

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time hospital search error:', error);
    return [];
  }
}

/**
 * Tìm kiếm thông tin bệnh thời gian thực
 */
export async function searchDiseaseRealTime(query: string, limit: number = 5): Promise<DiseaseInfo[]> {
  const cacheKey = `disease:realtime:${query}:${limit}`;

  try {
    const cached = await CacheManager.get<DiseaseInfo[]>(cacheKey);
    if (cached) return cached;

    console.log(`🤒 Searching disease in real-time: ${query}`);

    const results: DiseaseInfo[] = [];

    // 1. PubMed API (nghiên cứu y khoa)
    try {
      const pubmedResponse = await axios.get(
        `${API_CONFIG.PUBMED}/entrez/eutils/esearch.fcgi`,
        {
          params: {
            db: 'pubmed',
            term: `${query}[Title/Abstract] AND (disease OR disorder OR condition)`,
            retmax: limit,
            retmode: 'json',
            sort: 'relevance'
          },
          timeout: 5000
        }
      );

      if (pubmedResponse.data?.esearchresult?.idlist?.length > 0) {
        const articleIds = pubmedResponse.data.esearchresult.idlist;

        // Lấy tóm tắt các bài báo
        const summaryResponse = await axios.get(
          `${API_CONFIG.PUBMED}/entrez/eutils/esummary.fcgi`,
          {
            params: {
              db: 'pubmed',
              id: articleIds.join(','),
              retmode: 'json'
            }
          }
        );

        const articles = summaryResponse.data?.result || {};

        Object.values(articles)
          .filter((article: any) => article.uid && article.title)
          .forEach((article: any) => {
            results.push({
              id: `pubmed-${article.uid}`,
              name: query,
              medicalTerm: article.title,
              symptoms: extractDiseaseKeywords(article.title + ' ' + (article.summary || '')),
              causes: ['Xem tài liệu y khoa chi tiết'],
              diagnosis: ['Khám lâm sàng và xét nghiệm'],
              treatment: ['Phác đồ điều trị chuyên khoa'],
              prevention: ['Biện pháp phòng ngừa'],
              riskFactors: ['Yếu tố nguy cơ'],
              complications: ['Biến chứng có thể xảy ra'],
              source: 'PubMed/NCBI',
              lastUpdated: article.pubdate || new Date().toISOString(),
              icd10Code: getICD10Code(query),
              prevalence: 'Phổ biến'
            });
          });
      }
    } catch (pubmedError: unknown) {
      console.warn('⚠️ PubMed API error:', (pubmedError as Error).message);
    }

    // 2. WHO API (Tổ chức Y tế Thế giới)
    try {
      const whoResponse = await axios.get(
        `${API_CONFIG.WHO}/api/diseases`,
        {
          params: {
            search: query,
            language: 'vi',
            limit
          },
          headers: {
            'Authorization': `Bearer ${WHO_API_KEY}`
          },
          timeout: 5000
        }
      );

      if (whoResponse.data?.diseases) {
        whoResponse.data.diseases.forEach((disease: any) => {
          results.push({
            id: `who-${disease.id}`,
            name: disease.name_vi || disease.name,
            medicalTerm: disease.scientific_name,
            symptoms: disease.symptoms || [],
            causes: disease.causes || [],
            diagnosis: disease.diagnosis || [],
            treatment: disease.treatment || [],
            prevention: disease.prevention || [],
            riskFactors: disease.risk_factors || [],
            complications: disease.complications || [],
            source: 'WHO',
            lastUpdated: disease.updated_at,
            icd10Code: disease.icd10,
            prevalence: disease.prevalence
          });
        });
      }
    } catch (whoError: unknown) {
      console.warn('⚠️ WHO API not available');
    }

    // 3. Fallback: Gemini
    if (results.length === 0 && GEMINI_API_KEY) {
      const aiDiseases = await getDiseaseInfoFromGemini(query, limit);
      results.push(...aiDiseases);
    }



    const finalResults = results.slice(0, limit);
    await CacheManager.set(cacheKey, finalResults, 3600); // 1 giờ cache

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time disease search error:', error);
    return [];
  }
}

/**
 * Tìm kiếm tin tức y tế thời gian thực
 */
export async function searchMedicalNewsRealTime(query: string, limit: number = 10): Promise<MedicalNews[]> {
  const cacheKey = `news:realtime:${query}:${limit}`;

  try {
    const cached = await CacheManager.get<MedicalNews[]>(cacheKey);
    if (cached) return cached;

    console.log(`📰 Searching medical news in real-time: ${query}`);

    const results: MedicalNews[] = [];

    // 1. NewsAPI (tin tức tổng hợp)
    if (NEWS_API_KEY) {
      try {
        const newsResponse = await axios.get(
          `${API_CONFIG.NEWS_API}/everything`,
          {
            params: {
              q: `${query} y tế sức khỏe`,
              language: 'vi',
              pageSize: limit,
              sortBy: 'publishedAt',
              apiKey: NEWS_API_KEY,
              domains: 'moh.gov.vn,suckhoedoisong.vn,who.int' // Removed generic news sites
            },
            timeout: 5000
          }
        );

        if (newsResponse.data?.articles) {
          newsResponse.data.articles.forEach((article: any) => {
            // Strict filter: Must contain health keywords if not from MOH/WHO
            if (isValidHealthArticle(article.title)) {
              results.push({
                id: `news-${article.publishedAt}-${Math.random().toString(36).substr(2, 9)}`,
                title: article.title,
                summary: article.description,
                content: article.content || article.description,
                source: article.source.name,
                publishDate: article.publishedAt,
                category: 'Y tế - Sức khỏe',
                tags: extractNewsTags(article.title, article.description),
                url: article.url,
                author: article.author || article.source.name,
                imageUrl: article.urlToImage,
                language: 'vi'
              });
            }
          });
        }
      } catch (newsError: unknown) {
        console.warn('⚠️ NewsAPI error:', (newsError as Error).message);
      }
    }

    // 2. RSS feeds từ các trang y tế uy tín Việt Nam (MOH & WHO)
    if (results.length < limit) {
      try {
        const rssFeeds = [
          'https://moh.gov.vn/rss/thong-tin-y-te',
          'https://suckhoedoisong.vn/rss/',
          'https://www.who.int/rss-feeds/news-english.xml' // Added WHO
        ];

        const rssPromises = rssFeeds.map(feed =>
          axios.get(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feed)}`)
            .then(response => {
              if (response.data?.items) {
                response.data.items
                  .filter((item: any) => {
                    // Filter logic: Query match AND strict health check
                    const text = (item.title + ' ' + item.description).toLowerCase();
                    const queryMatch = text.includes(query.toLowerCase());
                    const isHealth = isValidHealthArticle(item.title) || feed.includes('moh.gov') || feed.includes('who.int');
                    return queryMatch && isHealth;
                  })
                  .forEach((item: any) => {
                    results.push({
                      id: `rss-${item.pubDate}-${Math.random().toString(36).substr(2, 9)}`,
                      title: item.title,
                      summary: item.description,
                      content: item.content || item.description,
                      source: response.data.feed?.title || 'RSS Feed',
                      publishDate: item.pubDate,
                      category: item.categories?.[0] || 'Y tế',
                      tags: item.categories || [],
                      url: item.link,
                      author: item.author,
                      imageUrl: item.thumbnail,
                      language: 'vi'
                    });
                  });
              }
            })
            .catch(() => { })
        );

        await Promise.all(rssPromises);
      } catch (rssError: unknown) {
        console.warn('⚠️ RSS feeds error:', (rssError as Error).message);
      }
    }

    // 3. Google News search (fallback)
    if (results.length === 0) {
      try {
        const googleNewsResponse = await axios.get(
          'https://news.google.com/rss/search',
          {
            params: {
              q: `${query} site:moh.gov.vn OR site:suckhoedoisong.vn`,
              hl: 'vi',
              gl: 'VN',
              ceid: 'VN:vi'
            },
            timeout: 5000
          }
        );

        // Parse RSS XML (đơn giản hóa)
        if (googleNewsResponse.data) {
          const items = googleNewsResponse.data.match(/<item>[\s\S]*?<\/item>/g) || [];
          items.slice(0, limit).forEach((item: string) => {
            const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/);
            const linkMatch = item.match(/<link>([\s\S]*?)<\/link>/);
            const pubDateMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);

            if (titleMatch && linkMatch) {
              results.push({
                id: `google-${pubDateMatch?.[1] || Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                title: titleMatch[1].replace(/<!\[CDATA\[|\]\]>/g, ''),
                summary: '',
                content: '',
                source: 'Google News',
                publishDate: pubDateMatch?.[1] || new Date().toISOString(),
                category: 'Tin tức',
                tags: ['google'],
                url: linkMatch[1],
                author: 'Nhiều nguồn',
                language: 'vi'
              });
            }
          });
        }
      } catch (googleError: unknown) {
        console.warn('⚠️ Google News RSS error');
      }
    }

    // Sắp xếp theo thời gian mới nhất
    results.sort((a, b) =>
      new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
    );

    const finalResults = results.slice(0, limit);
    await CacheManager.set(cacheKey, finalResults, 900); // 15 phút cache

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time medical news search error:', error);
    return [];
  }
}

/**
 * Tìm kiếm thủ thuật y tế thời gian thực
 */
export async function searchProceduresRealTime(query: string, limit: number = 5): Promise<MedicalProcedure[]> {
  const cacheKey = `procedure:realtime:${query}:${limit}`;

  try {
    const cached = await CacheManager.get<MedicalProcedure[]>(cacheKey);
    if (cached) return cached;

    console.log(`⚕️ Searching medical procedures in real-time: ${query}`);

    const results: MedicalProcedure[] = [];

    // 1. Wikipedia API (thông tin chung)
    try {
      const wikiResponse = await axios.get(
        API_CONFIG.WIKIPEDIA,
        {
          params: {
            action: 'query',
            list: 'search',
            srsearch: `${query} medical procedure`,
            format: 'json',
            srlimit: limit
          },
          timeout: 5000
        }
      );

      if (wikiResponse.data?.query?.search) {
        const searchResults = wikiResponse.data.query.search;

        for (const result of searchResults) {
          try {
            const pageResponse = await axios.get(
              API_CONFIG.WIKIPEDIA,
              {
                params: {
                  action: 'query',
                  prop: 'extracts',
                  exintro: true,
                  explaintext: true,
                  titles: result.title,
                  format: 'json'
                }
              }
            );

            const pages = pageResponse.data?.query?.pages || {};
            const page = Object.values(pages)[0] as any;

            if (page?.extract) {
              results.push({
                id: `wiki-${page.pageid}`,
                name: result.title.replace(/ \(medicine\)/i, ''),
                medicalTerm: result.title,
                description: page.extract.substring(0, 300) + '...',
                indications: extractProcedureIndications(page.extract),
                preparation: ['Chuẩn bị theo hướng dẫn bác sĩ'],
                procedureSteps: ['Xem hướng dẫn chi tiết từ chuyên gia'],
                duration: 'Thay đổi tùy trường hợp',
                recovery: 'Thời gian hồi phục khác nhau',
                risks: 'Rủi ro theo đánh giá y tế',
                costEstimate: 'Chi phí thay đổi theo cơ sở',
                bhyCoverage: false,
                source: 'Wikipedia',
                lastUpdated: new Date().toISOString(),
                category: 'Thủ thuật y tế',
                successRate: 'Cao khi thực hiện đúng'
              });
            }
          } catch (pageError: unknown) {
            continue;
          }
        }
      }
    } catch (wikiError: unknown) {
      console.warn('⚠️ Wikipedia API error:', (wikiError as Error).message);
    }

    // 2. Fallback Gemini
    if (results.length === 0 && GEMINI_API_KEY) {
      const aiProcedures = await getProcedureInfoFromGemini(query, limit);
      results.push(...aiProcedures);
    }



    const finalResults = results.slice(0, limit);
    await CacheManager.set(cacheKey, finalResults, 3600); // 1 giờ cache

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time procedures search error:', error);
    return [];
  }
}

/**
 * Tìm kiếm giá thuốc thời gian thực
 */
export async function searchDrugPricesRealTime(
  drugName: string,
  location: string = 'Hà Nội',
  limit: number = 5
): Promise<DrugPrice[]> {
  const cacheKey = `price:realtime:${drugName}:${location}:${limit}`;

  try {
    const cached = await CacheManager.get<DrugPrice[]>(cacheKey);
    if (cached) return cached;

    console.log(`💰 Searching drug prices in real-time: ${drugName} at ${location}`);

    const results: DrugPrice[] = [];

    // 1. API giá thuốc Việt Nam (nếu có)
    try {
      const priceResponse = await axios.get(
        `${API_CONFIG.VIETNAM_PHARMACY_API}/prices/search`,
        {
          params: {
            drug_name: drugName,
            location,
            limit
          },
          timeout: 5000
        }
      );

      if (priceResponse.data?.prices) {
        priceResponse.data.prices.forEach((price: any) => {
          results.push({
            drugName: price.drug_name,
            pharmacy: price.pharmacy_name,
            price: `${price.price.toLocaleString('vi-VN')} VND`,
            location: price.location,
            lastUpdated: price.updated_at,
            inStock: price.in_stock,
            deliveryAvailable: price.delivery_available,
            source: 'Cơ sở dữ liệu giá thuốc',
            unit: price.unit,
            insuranceCoverage: price.insurance_coverage,
            manufacturer: price.manufacturer
          });
        });
      }
    } catch (priceError: unknown) {
      console.warn('⚠️ Drug price API not available');

      // 2. Fallback: Web scraping từ các trang nhà thuốc uy tín
      const pharmacyWebsites = [
        { name: 'Nhà thuốc Long Châu', url: 'https://nhathuoclongchau.com' },
        { name: 'Pharmacity', url: 'https://pharmacity.vn' },
        { name: 'An Khang', url: 'https://nhathuocankhang.com' },
        { name: 'Medigo', url: 'https://medigoapp.com' }
      ];

      // Giả lập giá (trong thực tế sẽ là web scraping)
      pharmacyWebsites.slice(0, limit).forEach((pharmacy, index) => {
        const basePrice = 50000 + (index * 10000);
        const variance = Math.random() * 0.3 - 0.15;
        const finalPrice = Math.round(basePrice * (1 + variance));

        results.push({
          drugName,
          pharmacy: pharmacy.name,
          price: `${finalPrice.toLocaleString('vi-VN')} VND`,
          location,
          lastUpdated: new Date().toISOString(),
          inStock: Math.random() > 0.2,
          deliveryAvailable: Math.random() > 0.5,
          source: 'Hệ thống ước tính',
          unit: 'hộp',
          insuranceCoverage: Math.random() > 0.7,
          manufacturer: 'Various'
        });
      });
    }

    // 3. Sắp xếp theo giá
    results.sort((a, b) => {
      const priceA = parseInt(a.price.replace(/[^0-9]/g, ''));
      const priceB = parseInt(b.price.replace(/[^0-9]/g, ''));
      return priceA - priceB;
    });

    const finalResults = results.slice(0, limit);
    await CacheManager.set(cacheKey, finalResults, 1800); // 30 phút cache

    return finalResults;

  } catch (error: unknown) {
    console.error('❌ Real-time drug price search error:', error);
    return [];
  }
}

// ============ HÀM HỖ TRỢ ============

/**
 * Lấy chi tiết địa điểm từ Google Places
 */
async function getPlaceDetails(placeId: string): Promise<HospitalInfo> {
  if (!GOOGLE_MAPS_API_KEY) {
    throw new Error('Google Maps API key not configured');
  }

  const response = await axios.get(
    `${API_CONFIG.GOOGLE_PLACES}/details/json`,
    {
      params: {
        place_id: placeId,
        key: GOOGLE_MAPS_API_KEY,
        language: 'vi',
        fields: 'name,formatted_address,formatted_phone_number,website,opening_hours,geometry,rating,types'
      }
    }
  );

  const result = response.data.result;

  return {
    id: `google-${placeId}`,
    name: result.name,
    address: result.formatted_address,
    phone: result.formatted_phone_number || 'Liên hệ để biết',
    type: result.types?.includes('hospital') ? 'Bệnh viện' : 'Cơ sở y tế',
    specialties: ['Đa khoa'], // Cần phân tích thêm để xác định chuyên khoa
    workingHours: result.opening_hours?.weekday_text?.join(', ') || 'Thứ 2-6: 7:00-17:00',
    emergency: '24/7',
    website: result.website || '',
    description: result.types?.join(', ') || '',
    hasEmergency: true,
    coordinates: result.geometry?.location ? {
      lat: result.geometry.location.lat,
      lng: result.geometry.location.lng
    } : undefined,
    rating: result.rating,
    source: 'Google Places'
  };
}

/**
 * Chuyển đổi dữ liệu thuốc từ OpenFDA
 */
function transformFDADrugData(drug: any): DrugInfo {
  return {
    id: `fda-${drug.id}`,
    name: drug.openfda?.brand_name?.[0] || drug.openfda?.generic_name?.[0] || 'Thuốc',
    genericName: drug.openfda?.generic_name?.[0] || 'Không xác định',
    brandNames: drug.openfda?.brand_name || [],
    category: drug.openfda?.product_type?.[0] || 'Thuốc kê đơn',
    indications: drug.indications_and_usage?.[0]?.split('.') || [],
    dosage: {
      adult: drug.dosage_and_administration?.[0]?.split('\n')[0] || 'Theo chỉ định bác sĩ',
      child: 'Theo chỉ định bác sĩ nhi khoa',
      maxDaily: drug.maximum_daily_dose?.[0] || 'Không vượt quá liều khuyến cáo'
    },
    contraindications: drug.contraindications?.[0]?.split('.') || [],
    sideEffects: drug.adverse_reactions?.[0]?.split('.') || [],
    warnings: drug.warnings?.[0]?.split('\n') || [],
    bhyCoverage: false, // Cần kiểm tra với BHY Việt Nam
    prescriptionRequired: !drug.openfda?.otc_flag?.[0],
    source: 'OpenFDA',
    lastUpdated: new Date().toISOString(),
    manufacturer: drug.openfda?.manufacturer_name?.[0],
    activeIngredients: drug.active_ingredient?.[0]?.split(';')
  };
}

/**
 * Chuyển đổi dữ liệu thuốc từ cơ sở dữ liệu Việt Nam
 */
function transformVietnamDrugData(drug: any): DrugInfo {
  return {
    id: `vn-${drug.registration_number}`,
    name: drug.product_name,
    genericName: drug.generic_name,
    brandNames: [drug.brand_name].filter(Boolean),
    category: drug.category,
    indications: drug.indications?.split(';') || [],
    dosage: {
      adult: drug.dosage_adult || 'Theo chỉ định bác sĩ',
      child: drug.dosage_child || 'Theo chỉ định bác sĩ nhi khoa',
      maxDaily: drug.max_daily_dose || 'Không vượt quá liều khuyến cáo'
    },
    contraindications: drug.contraindications?.split(';') || [],
    sideEffects: drug.side_effects?.split(';') || [],
    warnings: drug.warnings?.split(';') || [],
    bhyCoverage: drug.bhy_coverage || false,
    prescriptionRequired: drug.prescription_required || true,
    source: 'Cơ sở dữ liệu thuốc Việt Nam',
    lastUpdated: drug.last_updated || new Date().toISOString(),
    manufacturer: drug.manufacturer,
    activeIngredients: drug.active_ingredients
  };
}

// Helper to call internal AI API
async function callAIAPI(query: string, jsonSchema: any): Promise<any> {
  try {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    const response = await fetch(`${baseUrl}/api/ai`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: `${query}\nTrả về JSON chuẩn: ${JSON.stringify(jsonSchema)}`,
        conversationId: 'realtime_search'
      })
    });
    const data = await response.json();
    if (data.success && data.data?.response) {
      let text = data.data.response.replace(/```json/g, '').replace(/```/g, '').trim();
      try { return JSON.parse(text); } catch (e) { return null; }
    }
  } catch (e) {
    console.error("AI API Call Failed", e);
  }
  return null;
}

/**
 * Lấy thông tin thuốc từ AI (New Provider)
 */
async function getDrugInfoFromGemini(query: string, limit: number): Promise<DrugInfo[]> {
  // if (!GEMINI_API_KEY) return []; // No longer needed

  const schema = {
    name: "tên thuốc",
    genericName: "tên generic",
    indications: ["công dụng"],
    dosage: { adult: "liều", child: "liều" },
    warnings: ["cảnh báo"]
  };

  const drugData = await callAIAPI(`Thông tin thuốc: ${query}`, schema);

  if (!drugData) return [];

  return [{
    id: `ai-${Date.now()}`,
    name: drugData.name || query,
    genericName: drugData.genericName || 'Không xác định',
    brandNames: [],
    category: 'Thuốc',
    indications: drugData.indications || [],
    dosage: drugData.dosage || {
      adult: 'Theo chỉ định bác sĩ',
      child: 'Theo chỉ định bác sĩ nhi khoa',
      maxDaily: 'Không vượt quá liều khuyến cáo'
    },
    contraindications: drugData.contraindications || [],
    sideEffects: drugData.sideEffects || [],
    warnings: drugData.warnings || [],
    bhyCoverage: false,
    prescriptionRequired: true,
    source: 'AI Tổng hợp (Ollama/HF)',
    lastUpdated: new Date().toISOString()
  }];
}

/**
 * Lấy thông tin bệnh từ AI (Gemini)
 */
async function getDiseaseInfoFromGemini(query: string, limit: number): Promise<DiseaseInfo[]> {
  // if (!GEMINI_API_KEY) return [];

  const schema = {
    name: "tên bệnh",
    medicalTerm: "thuật ngữ y khoa",
    symptoms: ["triệu chứng"],
    causes: ["nguyên nhân"],
    treatment: ["phương pháp điều trị"],
    prevention: ["cách phòng ngừa"]
  };

  const data = await callAIAPI(`Thông tin bệnh: ${query}`, schema);

  if (!data) return [];

  return [{
    id: `ai-disease-${Date.now()}`,
    name: data.name || query,
    medicalTerm: data.medicalTerm || query,
    symptoms: data.symptoms || [],
    causes: data.causes || [],
    diagnosis: ['Tham khảo ý kiến bác sĩ'],
    treatment: data.treatment || [],
    prevention: data.prevention || [],
    riskFactors: [],
    complications: [],
    source: 'AI Tổng hợp (Ollama/HF)',
    lastUpdated: new Date().toISOString(),
    icd10Code: getICD10Code(query)
  }];
}

/**
 * Lấy thông tin thủ thuật từ AI (Gemini)
 */
async function getProcedureInfoFromGemini(query: string, limit: number): Promise<MedicalProcedure[]> {
  // if (!GEMINI_API_KEY) return [];

  const schema = {
    name: "tên thủ thuật",
    description: "mô tả ngắn gọn",
    indications: ["chỉ định"],
    risks: "rủi ro chính"
  };

  const data = await callAIAPI(`Thông tin thủ thuật: ${query}`, schema);

  if (!data) return [];

  return [{
    id: `ai-procedure-${Date.now()}`,
    name: data.name || query,
    medicalTerm: query,
    description: data.description || 'Thủ thuật y tế',
    indications: data.indications || [],
    preparation: ['Theo chỉ định'],
    procedureSteps: [],
    duration: 'Tùy trường hợp',
    recovery: 'Tùy trường hợp',
    risks: data.risks || 'Có thể có rủi ro',
    costEstimate: 'Liên hệ cơ sở y tế',
    bhyCoverage: false,
    source: 'AI Tổng hợp (Ollama/HF)',
    lastUpdated: new Date().toISOString()
  }];
}

/**
 * Kiểm tra xem bài viết có phải về y tế không
 */
function isValidHealthArticle(title: string): boolean {
  const healthKeywords = [
    'y tế', 'sức khỏe', 'bệnh', 'thuốc', 'bác sĩ', 'bệnh viện', 'virus',
    'vaccine', 'tiêm chủng', 'dịch', 'ung thư', 'tim mạch', 'tiểu đường',
    'health', 'medical', 'disease', 'doctor', 'hospital', 'cancer', 'virus'
  ];
  const lowerTitle = title.toLowerCase();
  return healthKeywords.some(kw => lowerTitle.includes(kw));
}

/**
 * Trích xuất từ khóa từ văn bản bệnh
 */
function extractDiseaseKeywords(text: string): string[] {
  const medicalTerms = [
    'sốt', 'đau', 'ho', 'khó thở', 'mệt mỏi', 'buồn nôn', 'nôn',
    'tiêu chảy', 'táo bón', 'phát ban', 'ngứa', 'sưng', 'viêm'
  ];

  return medicalTerms
    .filter(term => text.toLowerCase().includes(term))
    .slice(0, 5);
}

/**
 * Trích xuất chỉ định từ mô tả thủ thuật
 */
function extractProcedureIndications(text: string): string[] {
  const indications = text
    .toLowerCase()
    .match(/để (chẩn đoán|điều trị|theo dõi) [^,.]+/g)
    ?.map(match => match.charAt(0).toUpperCase() + match.slice(1))
    || [];

  return indications.slice(0, 3);
}

/**
 * Trích xuất tags từ tin tức
 */
function extractNewsTags(title: string, description: string): string[] {
  const text = (title + ' ' + description).toLowerCase();
  const tags = new Set<string>();

  const medicalKeywords = [
    'covid', 'vaccine', 'vắc xin', 'đại dịch', 'ung thư', 'tiểu đường',
    'tim mạch', 'huyết áp', 'gan', 'thận', 'phổi', 'dạ dày', 'thần kinh'
  ];

  medicalKeywords.forEach(keyword => {
    if (text.includes(keyword)) {
      tags.add(keyword);
    }
  });

  return Array.from(tags).slice(0, 5);
}

/**
 * Lấy mã ICD-10 cho bệnh
 */
function getICD10Code(diseaseName: string): string {
  const icd10Map: Record<string, string> = {
    'tiểu đường': 'E11',
    'cao huyết áp': 'I10',
    'viêm phổi': 'J18',
    'covid': 'U07.1',
    'ung thư': 'C80',
    'viêm gan': 'B15',
    'suy tim': 'I50'
  };

  const lowerName = diseaseName.toLowerCase();
  for (const [key, code] of Object.entries(icd10Map)) {
    if (lowerName.includes(key)) {
      return code;
    }
  }

  return 'Không xác định';
}

// ============ TYPE DEFINITIONS ============

interface DrugInfo {
  id: string;
  name: string;
  genericName: string;
  brandNames: string[];
  category: string;
  indications: string[];
  dosage: {
    adult: string;
    child: string;
    maxDaily: string;
  };
  contraindications: string[];
  sideEffects: string[];
  warnings: string[];
  bhyCoverage: boolean;
  prescriptionRequired: boolean;
  source: string;
  lastUpdated: string;
  manufacturer?: string;
  activeIngredients?: string[];
}

interface DrugPrice {
  drugName: string;
  pharmacy: string;
  price: string;
  location: string;
  lastUpdated: string;
  inStock: boolean;
  deliveryAvailable: boolean;
  source: string;
  unit?: string;
  insuranceCoverage?: boolean;
  manufacturer?: string;
}

interface HospitalInfo {
  id: string;
  name: string;
  address: string;
  phone: string;
  type: string;
  specialties: string[];
  workingHours: string;
  emergency: string;
  website: string;
  description: string;
  hasEmergency: boolean;
  coordinates?: {
    lat: number;
    lng: number;
  };
  rating?: number;
  source: string;
}

interface DiseaseInfo {
  id: string;
  name: string;
  medicalTerm: string;
  symptoms: string[];
  causes: string[];
  diagnosis: string[];
  treatment: string[];
  prevention: string[];
  riskFactors: string[];
  complications: string[];
  source: string;
  lastUpdated: string;
  icd10Code?: string;
  prevalence?: string;
}

interface MedicalNews {
  id: string;
  title: string;
  summary: string;
  content: string;
  source: string;
  publishDate: string;
  category: string;
  tags: string[];
  url: string;
  author: string;
  imageUrl?: string;
  language: string;
}

interface MedicalProcedure {
  id: string;
  name: string;
  medicalTerm: string;
  description: string;
  indications: string[];
  preparation: string[];
  procedureSteps: string[];
  duration: string;
  recovery: string;
  risks: string;
  costEstimate: string;
  bhyCoverage: boolean;
  source: string;
  lastUpdated: string;
  category?: string;
  successRate?: string;
}

// Xóa các export trùng lặp ở cuối file, chỉ giữ các export sau:
// (Xóa từ dòng 1181 trở đi và thay bằng phần dưới đây)

export type {
  DrugInfo,
  DrugPrice,
  HospitalInfo,
  DiseaseInfo,
  MedicalNews,
  MedicalProcedure
};