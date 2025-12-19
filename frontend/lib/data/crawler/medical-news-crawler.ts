import axios from 'axios'
import * as cheerio from 'cheerio'
import { JSDOM } from 'jsdom'
import { GoogleGenerativeAI } from '@google/generative-ai'

export class MedicalNewsCrawler {
  [x: string]: any
  private genAI: GoogleGenerativeAI
  private model: any

  constructor() {
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
    this.model = this.genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
  }

  // ... (existing methods until generateSummary)



  async crawlFromSource(url: string, limit: number = 10): Promise<MedicalNewsData[]> {
    try {
      console.log(`📰 Crawling news from: ${url}`)

      const html = await this.fetchWithRetry(url, 2)
      const $ = cheerio.load(html)

      const newsItems: MedicalNewsData[] = []

      // Xác định loại trang tin
      if (url.includes('suckhoedoisong.vn')) {
        newsItems.push(...await this.crawlSucKhoeDoiSong($, limit))
      } else if (url.includes('vnexpress.net')) {
        newsItems.push(...await this.crawlVNExpress($, limit))
      } else if (url.includes('tuoitre.vn')) {
        newsItems.push(...await this.crawlTuoiTre($, limit))
      } else {
        newsItems.push(...await this.crawlGenericNews($, url, limit))
      }

      return this.cleanAndValidateNews(newsItems, url)

    } catch (error) {
      console.error(`❌ Lỗi crawl news từ ${url}:`, error)
      return []
    }
  }

  private async crawlSucKhoeDoiSong($: any, limit: number): Promise<MedicalNewsData[]> {
    const newsItems: MedicalNewsData[] = []

    try {
      // Cấu trúc trang Sức khỏe & Đời sống
      const articleSelectors = [
        '.story',
        '.article',
        '.news-item',
        '.item-news',
        '.post-item'
      ]

      for (const selector of articleSelectors) {
        const articles = $(selector).slice(0, limit)

        if (articles.length > 0) {
          console.log(`📄 Tìm thấy ${articles.length} bài báo với selector: ${selector}`)

          articles.each((index: number, element: any) => {
            try {
              const news = this.extractNewsFromSKDS($(element), 'https://suckhoedoisong.vn')
              if (news) newsItems.push(news)
            } catch (error) {
              console.warn('Lỗi extract news:', error)
            }
          })

          break
        }
      }

    } catch (error) {
      console.error('Lỗi crawl Sức khỏe & Đời sống:', error)
    }

    return newsItems
  }

  private extractNewsFromSKDS($element: any, baseUrl: string): MedicalNewsData | null {
    try {
      const title = $element.find('.title, h2, h3 a').first().text().trim()
      const url = $element.find('a').first().attr('href')
      const summary = $element.find('.description, .summary, .sapo').first().text().trim()
      const date = $element.find('.time, .date').first().text().trim()

      if (!title || title.length < 10) return null

      return {
        id: this.generateId(),
        title,
        content: summary || '',
        summary: summary.substring(0, 200) + '...',
        category: this.inferCategoryFromTitle(title),
        source: 'Sức khỏe & Đời sống',
        author: '',
        published_date: this.parseDate(date) || new Date().toISOString(),
        url: url ? (url.startsWith('http') ? url : `${baseUrl}${url}`) : baseUrl
      }

    } catch (error) {
      console.warn('Lỗi extract news from SKDS:', error)
      return null
    }
  }

  private async crawlVNExpress($: any, limit: number): Promise<MedicalNewsData[]> {
    const newsItems: MedicalNewsData[] = []

    try {
      // Cấu trúc trang VNExpress
      const articles = $('.item-news, .article, .story').slice(0, limit)

      articles.each((index: number, element: any) => {
        try {
          const title = $(element).find('.title-news, h3 a').first().text().trim()
          const url = $(element).find('a').first().attr('href')
          const summary = $(element).find('.description').first().text().trim()

          if (title && title.length > 10) {
            newsItems.push({
              id: this.generateId(),
              title,
              content: summary || '',
              summary: summary.substring(0, 200) + '...',
              category: 'Sức khỏe',
              source: 'VNExpress',
              author: '',
              published_date: new Date().toISOString(),
              url: url || 'https://vnexpress.net'
            })
          }
        } catch (error) {
          console.warn('Lỗi extract VNExpress news:', error)
        }
      })

    } catch (error) {
      console.error('Lỗi crawl VNExpress:', error)
    }

    return newsItems
  }

  private async crawlGenericNews($: any, baseUrl: string, limit: number): Promise<MedicalNewsData[]> {
    const newsItems: MedicalNewsData[] = []

    try {
      // Tìm tất cả các link bài báo
      const links = $('a')
        .filter((i: number, el: any) => {
          const href = $(el).attr('href') || ''
          const text = $(el).text().trim()
          return (
            href.includes('/suc-khoe/') ||
            href.includes('/health/') ||
            href.includes('/y-te/') ||
            text.toLowerCase().includes('sức khỏe') ||
            text.toLowerCase().includes('y tế')
          ) && text.length > 20
        })
        .slice(0, limit)

      for (const link of links) {
        try {
          const href = $(link).attr('href')
          const title = $(link).text().trim()

          if (href && title) {
            const fullUrl = href.startsWith('http') ? href : `${baseUrl}${href}`

            // Crawl chi tiết bài báo
            const detail = await this.crawlNewsDetail(fullUrl)

            newsItems.push({
              id: this.generateId(),
              title: detail.title || title,
              content: detail.content || '',
              summary: detail.summary || title.substring(0, 200),
              category: detail.category || 'Sức khỏe',
              source: this.extractSourceName(baseUrl),
              author: detail.author || '',
              published_date: detail.date || new Date().toISOString(),
              url: fullUrl
            })

            // Delay giữa các request
            await this.delay(1000)
          }
        } catch (error) {
          console.warn('Lỗi crawl news detail:', error)
        }
      }

    } catch (error) {
      console.error('Lỗi crawl generic news:', error)
    }

    return newsItems
  }

  private async crawlNewsDetail(url: string): Promise<NewsDetail> {
    try {
      const html = await this.fetchWithRetry(url, 1)
      const $ = cheerio.load(html)

      const title = $('h1').first().text().trim() ||
        $('.title').first().text().trim() ||
        $('title').text().trim()

      const content = $('article, .content, .article-content, .post-content')
        .text()
        .trim()
        .substring(0, 2000)

      const date = $('.date, .time, .published').first().text().trim()
      const author = $('.author, .writer, .byline').first().text().trim()

      // Tạo summary bằng AI
      const summary = await this.generateSummary(content.substring(0, 500))

      return {
        title,
        content,
        summary,
        date: this.parseDate(date),
        author,
        category: this.inferCategoryFromContent(content)
      }

    } catch (error) {
      console.warn(`Lỗi crawl detail từ ${url}:`, error)
      return {
        title: '',
        content: '',
        summary: '',
        date: '',
        author: '',
        category: 'Sức khỏe'
      }
    }
  }

  private async generateSummary(text: string): Promise<string> {
    try {
      if (!text || text.length < 50) return ''

      const prompt = `Bạn là trợ lý tóm tắt tin tức y tế. Tóm tắt ngắn gọn trong 1-2 câu bằng tiếng Việt.\n\nTin tức:\n${text.substring(0, 1000)}`

      const result = await this.model.generateContent(prompt)
      return result.response.text() || ''

    } catch (error) {
      console.warn('Lỗi generate summary:', error)
      return text.substring(0, 150) + '...'
    }
  }

  private cleanAndValidateNews(newsItems: MedicalNewsData[], sourceUrl: string): MedicalNewsData[] {
    const cleanedNews: MedicalNewsData[] = []
    const seenTitles = new Set<string>()

    for (const news of newsItems) {
      try {
        // Validate
        if (!news.title || news.title.length < 10) continue

        // Loại bỏ trùng lặp
        const normalizedTitle = this.normalizeTitle(news.title)
        if (seenTitles.has(normalizedTitle)) continue
        seenTitles.add(normalizedTitle)

        // Thêm metadata
        news.id = news.id || this.generateId()
        news.source = news.source || this.extractSourceName(sourceUrl)
        news.published_date = news.published_date || new Date().toISOString()

        // Làm sạch content
        news.content = this.cleanContent(news.content)
        news.summary = news.summary || this.generateAutoSummary(news.content)

        cleanedNews.push(news)

      } catch (error) {
        console.warn('Lỗi clean news:', news.title, error)
      }
    }

    console.log(`🧹 Đã làm sạch: ${cleanedNews.length}/${newsItems.length} tin tức`)

    return cleanedNews
  }

  // Helper methods
  private async fetchWithRetry(url: string, maxRetries: number = 2): Promise<string> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        const response = await axios.get(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
          },
          timeout: 10000
        })

        return response.data

      } catch (error) {
        if (i === maxRetries - 1) throw error

        console.log(`🔄 Retry ${i + 1}/${maxRetries} for ${url}`)
        await this.delay(2000 * (i + 1))
      }
    }

    throw new Error(`Failed to fetch ${url} after ${maxRetries} retries`)
  }

  private inferCategoryFromTitle(title: string): string {
    const lowerTitle = title.toLowerCase()

    const categories: Record<string, string[]> = {
      'COVID-19': ['covid', 'corona', 'dịch', 'vaccine'],
      'Bệnh truyền nhiễm': ['cúm', 'sốt xuất huyết', 'tay chân miệng', 'viêm gan'],
      'Ung thư': ['ung thư', 'khối u', 'hóa trị', 'xạ trị'],
      'Tim mạch': ['tim', 'huyết áp', 'đột quỵ', 'nhồi máu'],
      'Tiểu đường': ['tiểu đường', 'đái tháo đường'],
      'Dinh dưỡng': ['dinh dưỡng', 'ăn uống', 'thực phẩm', 'vitamin']
    }

    for (const [category, keywords] of Object.entries(categories)) {
      if (keywords.some(keyword => lowerTitle.includes(keyword))) {
        return category
      }
    }

    return 'Sức khỏe tổng quát'
  }

  private inferCategoryFromContent(content: string): string {
    const lowerContent = content.toLowerCase()

    if (lowerContent.includes('bác sĩ') || lowerContent.includes('bệnh viện')) {
      return 'Chuyên môn y tế'
    }

    if (lowerContent.includes('thuốc') || lowerContent.includes('điều trị')) {
      return 'Thuốc & Điều trị'
    }

    if (lowerContent.includes('phòng bệnh') || lowerContent.includes('phòng ngừa')) {
      return 'Phòng bệnh'
    }

    return 'Tin tức y tế'
  }

  private parseDate(dateText: string): string {
    if (!dateText) return new Date().toISOString()

    try {
      // Parse các định dạng ngày tháng phổ biến
      const patterns = [
        /(\d{1,2})\/(\d{1,2})\/(\d{4})/, // dd/mm/yyyy
        /(\d{4})-(\d{1,2})-(\d{1,2})/, // yyyy-mm-dd
        /(\d{1,2})\.(\d{1,2})\.(\d{4})/ // dd.mm.yyyy
      ]

      for (const pattern of patterns) {
        const match = dateText.match(pattern)
        if (match) {
          const [_, day, month, year] = match
          return new Date(parseInt(year), parseInt(month) - 1, parseInt(day)).toISOString()
        }
      }

    } catch (error) {
      console.warn('Lỗi parse date:', dateText, error)
    }

    return new Date().toISOString()
  }

  private extractSourceName(url: string): string {
    const domain = new URL(url).hostname

    const nameMap: Record<string, string> = {
      'suckhoedoisong.vn': 'Sức khỏe & Đời sống',
      'vnexpress.net': 'VNExpress',
      'tuoitre.vn': 'Tuổi trẻ',
      'baoyte.vn': 'Báo Y tế',
      'moh.gov.vn': 'Bộ Y tế'
    }

    return nameMap[domain] || domain
  }

  private normalizeTitle(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^\w\sÀ-ỹ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
  }

  private cleanContent(content: string): string {
    return content
      .replace(/\s+/g, ' ')
      .replace(/[^\w\sÀ-ỹ.,!?-]/g, '')
      .trim()
  }

  private generateAutoSummary(content: string): string {
    if (!content) return ''

    const sentences = content.split(/[.!?]+/)
    if (sentences.length > 0) {
      return sentences[0].substring(0, 200) + '...'
    }

    return content.substring(0, 150) + '...'
  }

  private generateId(): string {
    return `news_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// Type Definitions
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

interface NewsDetail {
  title: string
  content: string
  summary: string
  date: string
  author: string
  category: string
}