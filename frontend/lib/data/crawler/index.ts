import { DrugCrawler } from './drug-crawler'
import  HospitalCrawler  from './hospital-crawler'
import { MedicalNewsCrawler } from './medical-news-crawler'
import { VectorDB } from '@/lib/database/vector-db'
import { CacheManager } from '@/lib/database/redis'
import { createClient } from '@supabase/supabase-js'

export class MedicalDataCrawler {
  private drugCrawler: DrugCrawler
  private hospitalCrawler: HospitalCrawler
  private newsCrawler: MedicalNewsCrawler
  private supabase: any
  
  // Các website y tế thực tế tại Việt Nam
  private readonly SOURCES = {
    drugs: [
      {
        name: 'Danh mục thuốc - Bộ Y tế',
        url: 'https://drugbank.vn/danh-muc-thuoc',
        type: 'government',
        priority: 1
      },
      {
        name: 'Nhà thuốc Long Châu',
        url: 'https://nhathuoclongchau.com.vn',
        type: 'pharmacy',
        priority: 2
      },
      {
        name: 'Tổng hợp thuốc',
        url: 'https://thuocbietduoc.com.vn',
        type: 'directory',
        priority: 3
      },
      {
        name: 'Tra cứu thuốc',
        url: 'https://tracuuthuoc.com',
        type: 'reference',
        priority: 3
      }
    ],
    hospitals: [
      {
        name: 'Danh sách bệnh viện - Bộ Y tế',
        url: 'https://moh.gov.vn/benh-vien',
        type: 'government',
        priority: 1
      },
      {
        name: 'BookingCare - Đặt lịch khám',
        url: 'https://bookingcare.vn/benh-vien',
        type: 'booking',
        priority: 2
      },
      {
        name: 'Doctor Anywhere',
        url: 'https://doctoranywhere.com/vn/clinics',
        type: 'telemedicine',
        priority: 2
      },
      {
        name: 'BV Medlatec',
        url: 'https://medlatec.vn/he-thong-y-te',
        type: 'hospital_chain',
        priority: 3
      }
    ],
    news: [
      {
        name: 'Sức khỏe & Đời sống',
        url: 'https://suckhoedoisong.vn',
        type: 'news',
        priority: 1
      },
      {
        name: 'Báo Y tế',
        url: 'https://baoyte.vn',
        type: 'news',
        priority: 2
      },
      {
        name: 'VNExpress Sức khỏe',
        url: 'https://vnexpress.net/suc-khoe',
        type: 'news',
        priority: 1
      },
      {
        name: 'Tuổi trẻ Sức khỏe',
        url: 'https://tuoitre.vn/suc-khoe',
        type: 'news',
        priority: 2
      }
    ]
  }

  constructor() {
    this.drugCrawler = new DrugCrawler()
    this.hospitalCrawler = new HospitalCrawler()
    this.newsCrawler = new MedicalNewsCrawler()
    
    this.supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )
  }

  async crawlAll(): Promise<CrawlResult> {
    console.log('🚀 Bắt đầu thu thập dữ liệu y tế từ website thực tế...')
    
    const startTime = Date.now()
    
    try {
      // Crawl song song để tiết kiệm thời gian
      const [drugResult, hospitalResult, newsResult] = await Promise.allSettled([
        this.crawlDrugs(),
        this.crawlHospitals(),
        this.crawlMedicalNews()
      ])
      
      // Helper function để xử lý kết quả từ Promise.allSettled
      const processSettledResult = (result: PromiseSettledResult<CrawlResultDetail>): CrawlResultDetail => {
        if (result.status === 'fulfilled') {
          return result.value
        } else {
          // Trả về CrawlResultDetail với thông tin lỗi
          return {
            success: false,
            itemsCollected: 0,
            itemsProcessed: 0,
            errors: [String(result.reason)],
            duration: 0,
            sources: []
          }
        }
      }
      
      const results = {
        drugs: processSettledResult(drugResult),
        hospitals: processSettledResult(hospitalResult),
        news: processSettledResult(newsResult)
      }
      
      const duration = Date.now() - startTime
      
      // Lưu thống kê
      await this.saveCrawlStats(results, duration)
      
      console.log(`
📊 TỔNG KẾT THU THẬP:
⏱️ Thời gian: ${(duration / 1000).toFixed(2)}s

💊 DỮ LIỆU THUỐC:
${this.formatCrawlResult(results.drugs)}

🏥 DỮ LIỆU BỆNH VIỆN:
${this.formatCrawlResult(results.hospitals)}

📰 TIN TỨC Y TẾ:
${this.formatCrawlResult(results.news)}
      `)
      
      return results
      
    } catch (error) {
      console.error('❌ Lỗi thu thập tổng thể:', error)
      
      // Trả về kết quả với tất cả các phần đều lỗi
      return {
        drugs: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [String(error)],
          duration: 0,
          sources: []
        },
        hospitals: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [String(error)],
          duration: 0,
          sources: []
        },
        news: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [String(error)],
          duration: 0,
          sources: []
        }
      }
    }
  }

  async crawlDrugs(): Promise<CrawlResultDetail> {
    console.log('💊 Bắt đầu crawl thông tin thuốc...')
    
    const startTime = Date.now()
    const results: DrugData[] = []
    const errors: string[] = []
    
    for (const source of this.SOURCES.drugs) {
      try {
        console.log(`📥 Đang crawl từ: ${source.name} (${source.url})`)
        
        const drugs = await this.drugCrawler.crawlFromSource(source.url, source.type)
        results.push(...drugs)
        
        console.log(`✅ Đã crawl ${drugs.length} thuốc từ ${source.name}`)
        
        // Delay để tránh bị block
        await this.delay(2000)
        
      } catch (error: any) {
        const errorMsg = `Lỗi crawl ${source.name}: ${error.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }
    
    // Xử lý và lưu dữ liệu
    if (results.length > 0) {
      await this.processAndStoreDrugs(results)
    }
    
    return {
      success: errors.length < this.SOURCES.drugs.length,
      itemsCollected: results.length,
      itemsProcessed: results.length,
      errors,
      duration: Date.now() - startTime,
      sources: this.SOURCES.drugs.map(s => s.name)
    }
  }

  async crawlHospitals(): Promise<CrawlResultDetail> {
    console.log('🏥 Bắt đầu crawl thông tin bệnh viện...')
    
    const startTime = Date.now()
    const results: HospitalData[] = []
    const errors: string[] = []
    
    for (const source of this.SOURCES.hospitals) {
      try {
        console.log(`📥 Đang crawl từ: ${source.name} (${source.url})`)
        
        const hospitals = await this.hospitalCrawler.crawlFromSource(source.url, source.type)
        results.push(...hospitals)
        
        console.log(`✅ Đã crawl ${hospitals.length} bệnh viện từ ${source.name}`)
        
        await this.delay(2000)
        
      } catch (error: any) {
        const errorMsg = `Lỗi crawl ${source.name}: ${error.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }
    
    if (results.length > 0) {
      await this.processAndStoreHospitals(results)
    }
    
    return {
      success: errors.length < this.SOURCES.hospitals.length,
      itemsCollected: results.length,
      itemsProcessed: results.length,
      errors,
      duration: Date.now() - startTime,
      sources: this.SOURCES.hospitals.map(s => s.name)
    }
  }

  async crawlMedicalNews(): Promise<CrawlResultDetail> {
    console.log('📰 Bắt đầu crawl tin tức y tế...')
    
    const startTime = Date.now()
    const results: MedicalNewsData[] = []
    const errors: string[] = []
    
    for (const source of this.SOURCES.news) {
      try {
        console.log(`📥 Đang crawl từ: ${source.name} (${source.url})`)
        
        const news = await this.newsCrawler.crawlFromSource(source.url, 10) // Lấy 10 bài mới nhất
        results.push(...news)
        
        console.log(`✅ Đã crawl ${news.length} tin từ ${source.name}`)
        
        await this.delay(1000)
        
      } catch (error: any) {
        const errorMsg = `Lỗi crawl ${source.name}: ${error.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }
    
    if (results.length > 0) {
      await this.processAndStoreNews(results)
    }
    
    return {
      success: errors.length < this.SOURCES.news.length,
      itemsCollected: results.length,
      itemsProcessed: results.length,
      errors,
      duration: Date.now() - startTime,
      sources: this.SOURCES.news.map(s => s.name)
    }
  }

  async crawlDrugPrices(): Promise<CrawlResultDetail> {
    console.log('💰 Bắt đầu crawl giá thuốc...')
    
    const startTime = Date.now()
    const results: DrugPriceData[] = []
    const errors: string[] = []
    
    // Crawl từ các nhà thuốc online
    const pharmacyWebsites = [
      'https://nhathuoclongchau.com.vn',
      'https://pharmacity.vn',
      'https://nhathuocankhang.com',
      'https://medigoapp.com'
    ]
    
    for (const website of pharmacyWebsites) {
      try {
        console.log(`💰 Đang crawl giá từ: ${website}`)
        
        const prices = await this.drugCrawler.crawlPricesFromWebsite(website)
        results.push(...prices)
        
        console.log(`✅ Đã crawl ${prices.length} giá từ ${website}`)
        
        await this.delay(3000) // Delay lâu hơn để tránh bị block
        
      } catch (error: any) {
        const errorMsg = `Lỗi crawl giá từ ${website}: ${error.message}`
        console.error(errorMsg)
        errors.push(errorMsg)
      }
    }
    
    if (results.length > 0) {
      await this.processAndStoreDrugPrices(results)
    }
    
    return {
      success: results.length > 0,
      itemsCollected: results.length,
      itemsProcessed: results.length,
      errors,
      duration: Date.now() - startTime,
      sources: pharmacyWebsites
    }
  }

  private async processAndStoreDrugs(drugs: DrugData[]): Promise<void> {
    console.log(`💾 Đang lưu ${drugs.length} thuốc vào database...`)
    
    const batchSize = 50
    let savedCount = 0
    
    for (let i = 0; i < drugs.length; i += batchSize) {
      const batch = drugs.slice(i, i + batchSize)
      
      try {
        // Lưu vào Supabase
        const { error } = await this.supabase
          .from('drugs')
          .upsert(
            batch.map(drug => ({
              ...drug,
              updated_at: new Date().toISOString(),
              crawled_at: new Date().toISOString()
            })),
            { onConflict: 'name,generic_name' }
          )
        
        if (error) throw error
        
        savedCount += batch.length
        console.log(`💾 Đã lưu ${savedCount}/${drugs.length} thuốc`)
        
        // Tạo embeddings cho vector search
        await this.createDrugEmbeddings(batch)
        
      } catch (error) {
        console.error('❌ Lỗi lưu batch thuốc:', error)
      }
    }
    
    console.log(`✅ Đã lưu ${savedCount} thuốc vào database`)
  }

  private async processAndStoreHospitals(hospitals: HospitalData[]): Promise<void> {
    console.log(`💾 Đang lưu ${hospitals.length} bệnh viện vào database...`)
    
    try {
      const { error } = await this.supabase
        .from('hospitals')
        .upsert(
          hospitals.map(hospital => ({
            ...hospital,
            updated_at: new Date().toISOString(),
            crawled_at: new Date().toISOString()
          })),
          { onConflict: 'name,address' }
        )
      
      if (error) throw error
      
      console.log(`✅ Đã lưu ${hospitals.length} bệnh viện`)
      
    } catch (error) {
      console.error('❌ Lỗi lưu bệnh viện:', error)
    }
  }

  private async createDrugEmbeddings(drugs: DrugData[]): Promise<void> {
    for (const drug of drugs) {
      try {
        // Tạo nội dung cho embedding
        const content = `
          THUỐC: ${drug.name}
          Tên gốc: ${drug.generic_name}
          Hoạt chất: ${drug.active_ingredient}
          Công dụng: ${drug.indications?.join(', ')}
          Liều lượng: ${drug.dosage_adult}
          Cảnh báo: ${drug.special_warnings?.join(', ')}
          Nguồn: ${drug.source}
        `.trim()
        
        // Lưu vào vector database
        await VectorDB.addDocument(content, {
          type: 'drug',
          drug_id: drug.id,
          generic_name: drug.generic_name,
          category: drug.category,
          source: drug.source,
          crawled_at: new Date().toISOString()
        })
        
      } catch (error) {
        console.error('❌ Lỗi tạo embedding cho thuốc:', drug.name, error)
      }
    }
  }

  private async saveCrawlStats(results: CrawlResult, duration: number): Promise<void> {
    try {
      const stats = {
        timestamp: new Date().toISOString(),
        duration,
        drug_count: results.drugs.itemsCollected || 0,
        hospital_count: results.hospitals.itemsCollected || 0,
        news_count: results.news.itemsCollected || 0,
        errors: [
          ...(results.drugs.errors || []),
          ...(results.hospitals.errors || []),
          ...(results.news.errors || [])
        ].length,
        success: results.drugs.success && results.hospitals.success && results.news.success
      }
      
      await this.supabase
        .from('crawl_stats')
        .insert([stats])
      
    } catch (error) {
      console.error('❌ Lỗi lưu thống kê crawl:', error)
    }
  }

  private formatCrawlResult(result: CrawlResultDetail): string {
    return `  ✅ Thành công: ${result.success ? 'Có' : 'Không'}
  📦 Số lượng: ${result.itemsCollected}
  ⏱️ Thời gian: ${(result.duration / 1000).toFixed(2)}s
  ❌ Lỗi: ${result.errors?.length || 0}`
  }

  private async processAndStoreNews(news: MedicalNewsData[]): Promise<void> {
    console.log(`💾 Đang lưu ${news.length} tin tức y tế vào database...`)
    
    try {
      const { error } = await this.supabase
        .from('medical_news')
        .upsert(
          news.map(item => ({
            ...item,
            crawled_at: new Date().toISOString()
          })),
          { onConflict: 'title,source' }
        )
      
      if (error) throw error
      
      console.log(`✅ Đã lưu ${news.length} tin tức y tế`)
      
    } catch (error) {
      console.error('❌ Lỗi lưu tin tức y tế:', error)
    }
  }

  private async processAndStoreDrugPrices(prices: DrugPriceData[]): Promise<void> {
    console.log(`💾 Đang lưu ${prices.length} giá thuốc vào database...`)
    
    try {
      const { error } = await this.supabase
        .from('drug_prices')
        .upsert(
          prices.map(price => ({
            ...price,
            crawled_at: new Date().toISOString()
          })),
          { onConflict: 'drug_name,pharmacy,location' }
        )
      
      if (error) throw error
      
      console.log(`✅ Đã lưu ${prices.length} giá thuốc`)
      
    } catch (error) {
      console.error('❌ Lỗi lưu giá thuốc:', error)
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// Type Definitions
interface DrugData {
  id: string
  name: string
  generic_name: string
  brand_names: string[]
  active_ingredient: string
  category: string
  indications: string[]
  dosage_adult?: string
  dosage_child?: string
  contraindications: string[]
  side_effects: string[]
  special_warnings: string[]
  bhy_coverage: boolean
  prescription_required: boolean
  price_range?: string
  source: string
}

interface HospitalData {
  id: string
  name: string
  address: string
  phone: string
  type: string
  specialties: string[]
  working_hours: string
  emergency: string
  website?: string
  description?: string
  source: string
}

interface MedicalNewsData {
  id: string
  title: string
  content: string
  summary: string
  category: string
  source: string
  author?: string
  published_date: string
  url: string
}

interface DrugPriceData {
  drug_id: string
  drug_name: string
  pharmacy: string
  price: string
  location: string
  in_stock: boolean
  last_updated: string
}

interface CrawlResultDetail {
  success: boolean
  itemsCollected: number
  itemsProcessed: number
  errors: string[]
  duration: number
  sources: string[]
}

interface CrawlResult {
  drugs: CrawlResultDetail
  hospitals: CrawlResultDetail
  news: CrawlResultDetail
}