import { VectorDB } from '@/lib/database/vector-db'
import { CacheManager } from '@/lib/database/redis'
import { createClient } from '@supabase/supabase-js'

// Định nghĩa các crawler đơn giản inline
class DrugCrawler {
  async crawlFromSource(url: string, type: string): Promise<any[]> {
    console.log(`Crawling drugs from ${url} (type: ${type})`)
    return [] // Trả về mảng rỗng tạm thời
  }

  async crawlPricesFromWebsite(website: string): Promise<any[]> {
    console.log(`Crawling drug prices from ${website}`)
    return []
  }
}

class HospitalCrawler {
  async crawlFromSource(url: string, type: string): Promise<any[]> {
    console.log(`Crawling hospitals from ${url} (type: ${type})`)
    return []
  }
}

class MedicalNewsCrawler {
  async crawlFromSource(url: string, limit: number = 10): Promise<any[]> {
    console.log(`Crawling medical news from ${url} (limit: ${limit})`)
    return []
  }
}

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

    } catch (error: any) {
      console.error('❌ Lỗi thu thập tổng thể:', error)

      // Trả về kết quả với tất cả các phần đều lỗi
      return {
        drugs: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [error.message],
          duration: 0,
          sources: []
        },
        hospitals: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [error.message],
          duration: 0,
          sources: []
        },
        news: {
          success: false,
          itemsCollected: 0,
          itemsProcessed: 0,
          errors: [error.message],
          duration: 0,
          sources: []
        }
      }
    }
  }

  async crawlDrugs(): Promise<CrawlResultDetail> {
    console.log('💊 Bắt đầu crawl thông tin thuốc...')

    const startTime = Date.now()
    const results: any[] = []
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
    const results: any[] = []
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
    const results: any[] = []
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
    const results: any[] = []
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

  private async processAndStoreDrugs(drugs: any[]): Promise<void> {
    console.log(`💾 Đang lưu ${drugs.length} thuốc vào database...`)

    try {
      // Đây là nơi bạn sẽ lưu vào database thực
      console.log('Saving drugs to database...')
    } catch (error) {
      console.error('❌ Lỗi lưu thuốc:', error)
    }
  }

  private async processAndStoreHospitals(hospitals: any[]): Promise<void> {
    console.log(`💾 Đang lưu ${hospitals.length} bệnh viện vào database...`)

    try {
      console.log('Saving hospitals to database...')
    } catch (error) {
      console.error('❌ Lỗi lưu bệnh viện:', error)
    }
  }

  private async createDrugEmbeddings(drugs: any[]): Promise<void> {
    // Tạm thời bỏ qua
  }

  private async saveCrawlStats(results: CrawlResult, duration: number): Promise<void> {
    try {
      console.log('Saving crawl stats...')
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

  private async processAndStoreNews(news: any[]): Promise<void> {
    console.log(`💾 Đang lưu ${news.length} tin tức y tế vào database...`)

    try {
      console.log('Saving medical news to database...')
    } catch (error) {
      console.error('❌ Lỗi lưu tin tức y tế:', error)
    }
  }

  private async processAndStoreDrugPrices(prices: any[]): Promise<void> {
    console.log(`💾 Đang lưu ${prices.length} giá thuốc vào database...`)

    try {
      console.log('Saving drug prices to database...')
    } catch (error) {
      console.error('❌ Lỗi lưu giá thuốc:', error)
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// Type Definitions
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

export async function POST(req: Request) {
  try {
    const crawler = new MedicalDataCrawler()
    const result = await crawler.crawlAll()
    return Response.json({ success: true, data: result })
  } catch (error: any) {
    return Response.json({ success: false, error: error.message }, { status: 500 })
  }
}