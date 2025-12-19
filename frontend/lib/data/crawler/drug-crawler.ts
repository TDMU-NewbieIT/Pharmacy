import axios from 'axios'
import * as cheerio from 'cheerio'
import { JSDOM } from 'jsdom'
import { createClient } from '@supabase/supabase-js'

// Định nghĩa types
interface DrugData {
  id: string
  name: string
  generic_name: string
  brand_names: string[]
  active_ingredient: string
  category: string
  indications: string[]
  dosage_adult: string
  dosage_child: string
  contraindications: string[]
  side_effects: string[]
  special_warnings: string[]
  bhy_coverage: boolean
  prescription_required: boolean
  price_range: string
  source: string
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

export class DrugCrawler {
  private supabase: any

  constructor() {

    // Kiểm tra environment variables
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.warn('Supabase environment variables are not set')
      this.supabase = null
    } else {
      this.supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY
      )
    }
  }

  async crawlFromSource(url: string, sourceType: string): Promise<DrugData[]> {
    try {
      console.log(`🌐 Crawling drugs from: ${url}`)

      const html = await this.fetchWithRetry(url, 3)
      const $ = cheerio.load(html)

      let drugs: DrugData[] = []

      // Xác định loại website và crawl phù hợp
      switch (sourceType) {
        case 'government':
          drugs = await this.crawlGovernmentDrugList($, url)
          break
        case 'pharmacy':
          drugs = await this.crawlPharmacyDrugList($, url)
          break
        case 'directory':
          drugs = await this.crawlDirectoryDrugList($, url)
          break
        default:
          drugs = await this.crawlGenericDrugList($, url)
      }

      // Làm sạch và chuẩn hóa dữ liệu
      const cleanedDrugs = await this.cleanAndValidateDrugs(drugs, sourceType)

      return cleanedDrugs

    } catch (error) {
      console.error(`❌ Lỗi crawl ${url}:`, error)
      throw error
    }
  }

  private async crawlGovernmentDrugList($: cheerio.CheerioAPI, sourceUrl: string): Promise<DrugData[]> {
    const drugs: DrugData[] = []

    try {
      // Phân tích cấu trúc trang của Bộ Y tế
      const drugElements = $('table tr, .drug-item, .medicine-item, [class*="drug"], [class*="medicine"]')

      drugElements.each((index: number, element: any) => {
        try {
          const drugText = $(element).text().trim()

          if (drugText.length < 20) return // Bỏ qua text quá ngắn

          // Sử dụng AI để phân tích cấu trúc
          const drugData = this.parseDrugWithAI(drugText, sourceUrl)

          if (drugData && drugData.name) {
            drugs.push(drugData)
          }
        } catch (error) {
          console.warn('Lỗi parse drug element:', error)
        }
      })

    } catch (error) {
      console.error('Lỗi crawl government drug list:', error)
    }

    return drugs
  }

  private async crawlPharmacyDrugList($: cheerio.CheerioAPI, sourceUrl: string): Promise<DrugData[]> {
    const drugs: DrugData[] = []

    try {
      // Tìm sản phẩm trên trang nhà thuốc
      const productSelectors = [
        '.product-item',
        '.medicine-item',
        '.drug-item',
        '[data-product]',
        '.item-product',
        '.sp'
      ]

      for (const selector of productSelectors) {
        const products = $(selector)

        if (products.length > 0) {
          console.log(`📦 Tìm thấy ${products.length} sản phẩm với selector: ${selector}`)

          products.each((index: number, element: any) => {
            try {
              const drug = this.extractDrugFromProduct($(element), sourceUrl)
              if (drug) drugs.push(drug)
            } catch (error) {
              console.warn('Lỗi extract product:', error)
            }
          })

          break
        }
      }

    } catch (error) {
      console.error('Lỗi crawl pharmacy drug list:', error)
    }

    return drugs
  }

  private extractDrugFromProduct($element: any, sourceUrl: string): DrugData | null {
    try {
      // Extract thông tin từ element sản phẩm
      const name = $element.find('.product-name, .name, .title, h3, h4').first().text().trim()
      const price = $element.find('.price, .product-price, [class*="price"]').first().text().trim()
      const description = $element.find('.description, .desc, .info').first().text().trim()

      if (!name || name.length < 2) return null

      // Parse thông tin chi tiết
      const drugData = this.parseDrugWithAI(
        `Tên: ${name}\nGiá: ${price}\nMô tả: ${description}`,
        sourceUrl
      )

      return drugData

    } catch (error) {
      console.warn('Lỗi extract drug from product:', error)
      return null
    }
  }

  // Thêm các method bị thiếu
  private async crawlDirectoryDrugList($: cheerio.CheerioAPI, sourceUrl: string): Promise<DrugData[]> {
    const drugs: DrugData[] = []

    try {
      // Implement logic cho directory
      console.log('📚 Crawling directory drug list...')

      // Tìm các mục trong danh mục
      const items = $('.list-item, .directory-item, .item, li')

      items.each((index: number, element: any) => {
        try {
          const text = $(element).text().trim()
          if (text.length > 10) {
            const drugData = this.parseDrugWithAI(text, sourceUrl)
            if (drugData && drugData.name) {
              drugs.push(drugData)
            }
          }
        } catch (error) {
          console.warn('Lỗi parse directory item:', error)
        }
      })

    } catch (error) {
      console.error('Lỗi crawl directory drug list:', error)
    }

    return drugs
  }

  private async crawlGenericDrugList($: cheerio.CheerioAPI, sourceUrl: string): Promise<DrugData[]> {
    const drugs: DrugData[] = []

    try {
      console.log('🔍 Crawling generic drug list...')

      // Try to find any drug-related content
      const bodyText = $('body').text().trim()

      if (bodyText.length > 1000) {
        // Split text into chunks and analyze
        const chunks = bodyText.match(/[^.!?]+[.!?]+/g) || []

        for (const chunk of chunks) {
          if (chunk.length > 50 && this.looksLikeDrugInfo(chunk)) {
            const drugData = this.parseDrugWithAI(chunk, sourceUrl)
            if (drugData && drugData.name) {
              drugs.push(drugData)
            }
          }
        }
      }

    } catch (error) {
      console.error('Lỗi crawl generic drug list:', error)
    }

    return drugs
  }

  private looksLikeDrugInfo(text: string): boolean {
    const drugKeywords = [
      'thuốc', 'viên', 'ống', 'liều', 'mg', 'ml', 'hoạt chất',
      'điều trị', 'chỉ định', 'chống chỉ định', 'tác dụng phụ'
    ]

    const lowerText = text.toLowerCase()
    return drugKeywords.some(keyword => lowerText.includes(keyword))
  }

  private parseDrugWithAI(text: string, source: string): DrugData {
    // Tạo drug data object mẫu
    const drugData: DrugData = {
      id: this.generateId(),
      name: this.extractDrugName(text),
      generic_name: this.extractGenericName(text),
      brand_names: [],
      active_ingredient: this.extractActiveIngredient(text),
      category: this.inferCategory(text),
      indications: this.extractIndications(text),
      dosage_adult: this.extractDosage(text),
      dosage_child: '',
      contraindications: [],
      side_effects: [],
      special_warnings: [],
      bhy_coverage: this.inferBHYCoverage(text),
      prescription_required: this.inferPrescriptionRequired(text),
      price_range: this.extractPrice(text),
      source: source
    }

    return drugData
  }

  async crawlPricesFromWebsite(websiteUrl: string): Promise<DrugPriceData[]> {
    try {
      console.log(`💰 Crawling prices from: ${websiteUrl}`)

      const html = await this.fetchWithRetry(websiteUrl, 2)
      const $ = cheerio.load(html)

      const prices: DrugPriceData[] = []

      // Tìm các sản phẩm và giá
      $('.product-item, .item-product, [class*="product"]').each((index: number, element: any) => {
        try {
          const name = $(element).find('.product-name, .name, .title').first().text().trim()
          const priceText = $(element).find('.price, .product-price').first().text().trim()

          if (name && priceText) {
            const price = this.parsePrice(priceText)

            prices.push({
              drug_id: this.generateId(),
              drug_name: name,
              pharmacy: this.extractPharmacyName(websiteUrl),
              price: price,
              location: this.inferLocation(websiteUrl),
              in_stock: true,
              last_updated: new Date().toISOString()
            })
          }
        } catch (error) {
          console.warn('Lỗi extract price:', error)
        }
      })

      return prices

    } catch (error) {
      console.error(`❌ Lỗi crawl prices từ ${websiteUrl}:`, error)
      return []
    }
  }

  private async cleanAndValidateDrugs(drugs: DrugData[], sourceType: string): Promise<DrugData[]> {
    const cleanedDrugs: DrugData[] = []

    for (const drug of drugs) {
      try {
        // Chuẩn hóa tên thuốc
        drug.name = this.normalizeDrugName(drug.name)
        drug.generic_name = this.normalizeDrugName(drug.generic_name)

        // Validate thông tin cơ bản
        if (!drug.name || drug.name.length < 2) continue

        // Thêm metadata
        drug.id = this.generateId()
        drug.source = sourceType

        // Kiểm tra trùng lặp
        const isDuplicate = cleanedDrugs.some(d =>
          d.name === drug.name &&
          d.generic_name === drug.generic_name
        )

        if (!isDuplicate) {
          cleanedDrugs.push(drug)
        }

      } catch (error) {
        console.warn('Lỗi clean drug:', drug.name, error)
      }
    }

    console.log(`🧹 Đã làm sạch: ${cleanedDrugs.length}/${drugs.length} thuốc`)

    return cleanedDrugs
  }

  // Helper methods
  private async fetchWithRetry(url: string, maxRetries: number = 3): Promise<string> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'vi,en-US;q=0.7,en;q=0.3',
            'Referer': 'https://www.google.com/'
          },
          timeout: 10000,
          maxRedirects: 5
        })

        return response.data

      } catch (error) {
        if (i === maxRetries - 1) throw error

        console.log(`🔄 Retry ${i + 1}/${maxRetries} for ${url}`)
        await this.delay(2000 * (i + 1)) // Exponential backoff
      }
    }

    throw new Error(`Failed to fetch ${url} after ${maxRetries} retries`)
  }

  private extractDrugName(text: string): string {
    const patterns = [
      /(?:thuốc|thuốc\s+)([A-Z][A-Za-zÀ-ỹ\s\d]+)(?:\s|\n|$)/i,
      /([A-Z][A-Za-zÀ-ỹ\s\d]+(?:\s*\d+\s*(?:mg|ml|g))?)\s+(?:viên|ống|tuýp|chai|lọ)/i,
      /tên[:\s]+([A-Z][A-Za-zÀ-ỹ\s\d]+)/i
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    // Fallback: lấy từ đầu tiên viết hoa
    const words = text.split(/\s+/)
    for (const word of words) {
      if (word.length > 2 && /^[A-ZÀ-Ỹ]/.test(word)) {
        return word
      }
    }

    return 'Thuốc không rõ tên'
  }

  private extractGenericName(text: string): string {
    const patterns = [
      /(?:hoạt\s+chất|thành\s+phần)[:\s]+([A-Za-zÀ-ỹ\s\d]+)/i,
      /([A-Za-zÀ-ỹ]+(?:\s+[A-Za-zÀ-ỹ]+)*)\s+\d+\s*(?:mg|ml|g)/i
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    return ''
  }

  private extractActiveIngredient(text: string): string {
    const patterns = [
      /(?:hoạt\s+chất|thành\s+phần\s+chính)[:\s]+([A-Za-zÀ-ỹ\s\d%]+)/i,
      /chứa\s+([A-Za-zÀ-ỹ\s\d%]+)/i
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    return this.extractGenericName(text)
  }

  private inferCategory(text: string): string {
    const categories: Record<string, string[]> = {
      'Thuốc hạ sốt, giảm đau': ['sốt', 'đau', 'paracetamol', 'panadol', 'efferalgan'],
      'Kháng sinh': ['kháng sinh', 'amoxicillin', 'antibiotic', 'nhiễm khuẩn'],
      'Tiêu hóa': ['tiêu hóa', 'dạ dày', 'đau bụng', 'tiêu chảy'],
      'Hô hấp': ['ho', 'cảm', 'sổ mũi', 'viêm họng', 'hô hấp'],
      'Tim mạch': ['tim', 'huyết áp', 'mạch', 'cardiovascular'],
      'Da liễu': ['da', 'ngứa', 'dị ứng', 'mẩn đỏ']
    }

    const lowerText = text.toLowerCase()

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerText.includes(keyword))) {
        return category
      }
    }

    return 'Thuốc khác'
  }

  private extractIndications(text: string): string[] {
    const patterns = [
      /(?:chỉ\s+định|điều\s+trị|công\s+dụng)[:\s]+([^.\n]+)/i,
      /dùng\s+cho[:\s]+([^.\n]+)/i
    ]

    const indications: string[] = []

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        const parts = match[1].split(/[,;]/)
        parts.forEach(part => {
          const trimmed = part.trim()
          if (trimmed && trimmed.length > 3) {
            indications.push(trimmed)
          }
        })
        break
      }
    }

    return indications.length > 0 ? indications : ['Không rõ chỉ định']
  }

  private extractDosage(text: string): string {
    const patterns = [
      /(?:liều\s+dùng|liều\s+lượng)[:\s]+([^.\n]+)/i,
      /dùng[:\s]+([\d\s\-]+(?:mg|ml|g)[^.\n]*)/i,
      /(?:người\s+lớn|người\s+trưởng\s+thành)[:\s]+([^.\n]+)/i
    ]

    for (const pattern of patterns) {
      const match = text.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    return 'Theo chỉ định của bác sĩ'
  }

  private inferBHYCoverage(text: string): boolean {
    const lowerText = text.toLowerCase()
    return lowerText.includes('bhyt') ||
      lowerText.includes('bảo hiểm y tế') ||
      lowerText.includes('thanh toán bảo hiểm')
  }

  private inferPrescriptionRequired(text: string): boolean {
    const lowerText = text.toLowerCase()
    return lowerText.includes('kê đon') ||
      lowerText.includes('theo đơn') ||
      lowerText.includes('bác sĩ chỉ định') ||
      lowerText.includes('cần đơn')
  }

  private extractPrice(text: string): string {
    const pattern = /(\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?)\s*(?:đ|vnd|vnđ|dong)/i
    const match = text.match(pattern)

    if (match && match[1]) {
      return `${match[1].replace(/\./g, ',').replace(/,/g, '.')} VND`
    }

    return 'Liên hệ'
  }

  private parsePrice(priceText: string): string {
    const match = priceText.match(/(\d[\d.,]*)/)
    if (match) {
      const number = match[1].replace(/[.,]/g, '')
      return `${parseInt(number).toLocaleString('vi-VN')} VND`
    }
    return priceText
  }

  private extractPharmacyName(url: string): string {
    try {
      const domain = new URL(url).hostname
      const nameMap: Record<string, string> = {
        'nhathuoclongchau.com.vn': 'Nhà thuốc Long Châu',
        'pharmacity.vn': 'Pharmacity',
        'nhathuocankhang.com': 'Nhà thuốc An Khang',
        'medigoapp.com': 'Medigo'
      }

      return nameMap[domain] || domain
    } catch (error) {
      return url
    }
  }

  private inferLocation(url: string): string {
    try {
      const domain = new URL(url).hostname

      if (domain.includes('hanoi') || domain.includes('hn')) return 'Hà Nội'
      if (domain.includes('hcm') || domain.includes('tp.hcm')) return 'TP.HCM'
      if (domain.includes('danang')) return 'Đà Nẵng'

      return 'Toàn quốc'
    } catch (error) {
      return 'Toàn quốc'
    }
  }

  private normalizeDrugName(name: string): string {
    return name
      .trim()
      .replace(/\s+/g, ' ')
      .replace(/\b\d+\s*(?:mg|ml|g)\b/gi, '')
      .trim()
  }

  private generateId(): string {
    return `drug_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}