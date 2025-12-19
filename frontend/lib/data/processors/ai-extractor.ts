// import { GoogleGenerativeAI } from '@google/generative-ai' // Removed unused import

export class AIExtractor {
  private apiUrl: string

  constructor() {
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
    this.apiUrl = `${baseUrl}/api/ai`
  }

  async process(rawData: any, category: string): Promise<{
    content: string
    metadata: Record<string, any>
  }> {
    const schema = this.getSchema(category)

    const prompt = `
    Xử lý và làm sạch dữ liệu ${category} từ nguồn thu thập.
    
    DỮ LIỆU THÔ:
    ${JSON.stringify(rawData, null, 2)}
    
    YÊU CẦU:
    1. Chuẩn hóa định dạng theo schema
    2. Làm sạch text (xóa khoảng trắng thừa, ký tự đặc biệt)
    3. Chuẩn hóa đơn vị (mg, ml, VND)
    4. Phát hiện và loại bỏ dữ liệu không hợp lệ
    5. Thêm ngữ cảnh nếu cần
    
    SCHEMA:
    ${JSON.stringify(schema, null, 2)}
    
    Trả về JSON với { content: string, metadata: object }
    `

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: prompt,
          conversationId: 'extractor_process'
        })
      })

      if (!response.ok) throw new Error(`API Error: ${response.status}`)

      const result = await response.json()
      if (result.success && result.data?.response) {
        let text = result.data.response
        // Clean markdown code blocks if present
        text = text.replace(/```json/g, '').replace(/```/g, '').trim()
        return JSON.parse(text)
      }
      return { content: '', metadata: {} }
    } catch (error) {
      console.error('AI extraction error:', error)
      return { content: '', metadata: {} }
    }
  }

  private getSchema(category: string): any {
    const schemas = {
      drug: {
        name: 'string',
        generic_name: 'string',
        brand_names: 'string[]',
        active_ingredient: 'string',
        dosage: 'string',
        indications: 'string[]',
        contraindications: 'string[]',
        side_effects: 'string[]',
        price_range: 'string',
        bhy_coverage: 'boolean',
        source: 'string'
      },
      hospital: {
        name: 'string',
        address: 'string',
        phone: 'string',
        specialties: 'string[]',
        working_hours: 'string',
        emergency: 'string',
        website: 'string',
        type: 'string' // public/private
      },
      news: {
        title: 'string',
        content: 'string',
        category: 'string',
        source: 'string',
        published_date: 'string',
        relevance_score: 'number'
      }
    }

    return schemas[category as keyof typeof schemas] || {}
  }
}