import {
  drugSearchTool,
  hospitalSearchTool,
  priceCheckTool,
  symptomTriageTool,
  newsSearchTool
} from '../tools'
import { SYSTEM_PROMPT } from '../prompts/system'
import { CacheManager } from '@/lib/database/redis'

// Type Definitions
interface MedicalAgentResponse {
  text: string
  sources: string[]
  toolsUsed: string[]
  conversationId: string
  confidence: number
  processingTime?: string
  timestamp: string
  cached?: boolean
  fallback?: boolean
}

interface ToolResult {
  tool: string
  success: boolean
  data?: any
  error?: string
  timestamp: string
}

interface StreamEvent {
  type: string
  content: string
  [key: string]: any
}

type GenderType = 'male' | 'female' | 'other' | 'unknown'

import { OfficialDrugCrawler } from '@/lib/data/crawler/official-drug-crawler'

// Main MedicalAgent class
export class MedicalAgent {
  private conversationMemory: Map<string, any[]>
  private apiUrl: string
  private officialCrawler: OfficialDrugCrawler

  constructor() {
    this.conversationMemory = new Map()
    // Use server-side API route instead of direct OpenAI/Gemini calls
    // Fix: Use absolute URL for server-side fetch calls
    const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
    this.apiUrl = `${baseUrl}/api/ai`
    this.officialCrawler = new OfficialDrugCrawler()
  }

  async processQuery(
    query: string,
    conversationId?: string,
    userId?: string
  ): Promise<MedicalAgentResponse> {
    const startTime = Date.now()
    const convId = conversationId || `conv_${Date.now()}_${userId || 'anonymous'}`

    console.log(`💭 Processing query [${convId}]: ${query.substring(0, 50)}...`)

    try {
      // Get conversation history
      const history = this.getConversationHistory(convId)

      // Analyze intent
      let intent = 'GENERAL'
      try {
        intent = await this.analyzeIntent(query)
      } catch (e) {
        console.error("Intent analysis failed, defaulting to GENERAL")
      }

      // Execute tools
      const toolResults = await this.executeRelevantTools(query, intent)

      // Generate response
      const responseText = await this.generateResponse(query, toolResults, intent)

      const processingTime = Date.now() - startTime

      console.log(`✅ Agent processed in ${processingTime}ms`)

      const response: MedicalAgentResponse = {
        text: responseText,
        sources: toolResults.map(r => r.tool),
        toolsUsed: toolResults.map(r => r.tool),
        conversationId: convId,
        confidence: 0.8,
        processingTime: `${processingTime}ms`,
        timestamp: new Date().toISOString(),
        cached: false,
        fallback: false
      }

      // Update conversation history
      this.updateConversationHistory(convId, query, response.text)

      return response

    } catch (error) {
      console.error('❌ Agent execution error:', error)
      return await this.fallbackResponse(query, convId)
    }
  }

  async processStreamingQuery(
    query: string,
    writer: WritableStreamDefaultWriter,
    encoder: TextEncoder,
    conversationId?: string,
    userId?: string
  ): Promise<void> {
    const convId = conversationId || `stream_${Date.now()}_${userId || 'anonymous'}`

    try {
      // Send initial event
      await this.sendStreamEvent(writer, encoder, {
        type: 'thinking',
        model: "gemini-2.0-flash-exp",
        content: 'Đang phân tích câu hỏi...',
        conversationId: convId
      })

      // Analyze query intent
      let intent = 'GENERAL'
      try {
        intent = await this.analyzeIntent(query)
      } catch (e) {
        console.error("Intent analysis failed, defaulting to GENERAL")
      }

      await this.sendStreamEvent(writer, encoder, {
        type: 'analyzing',
        content: `Phát hiện: ${intent}`,
        intent: intent
      })

      // Execute appropriate tools based on intent
      const toolResults = await this.executeRelevantTools(query, intent)

      // Stream the response generation
      await this.generateStreamingResponse(
        query,
        toolResults,
        intent,
        writer,
        encoder,
        convId
      )

      await this.sendStreamEvent(writer, encoder, {
        type: 'complete',
        content: 'Hoàn thành',
        conversationId: convId,
        timestamp: new Date().toISOString()
      })

    } catch (error: any) {
      console.error('❌ Streaming error:', error)

      await this.sendStreamEvent(writer, encoder, {
        type: 'error',
        content: 'Có lỗi xảy ra',
        error: error.message,
        conversationId: convId
      })

    } finally {
      await writer.close()
    }
  }

  private async fallbackResponse(
    query: string,
    conversationId: string
  ): Promise<MedicalAgentResponse> {
    console.log('🔄 Using fallback response via API...')

    try {
      // Call server-side API instead of direct AI provider access
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: `[FALLBACK MODE] ${query}`,
          conversationId,
        }),
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()

      if (data.success && data.data) {
        return {
          text: data.data.response,
          sources: [data.data.provider || 'AI API'],
          toolsUsed: [],
          conversationId: data.data.conversationId,
          confidence: 0.5,
          timestamp: data.data.timestamp,
          fallback: true
        }
      }
    } catch (error: any) {
      console.error('API fallback failed:', error)
    }

    // Ultimate fallback if API fails
    return {
      text: 'Xin lỗi, tôi không thể xử lý câu hỏi này lúc này. Vui lòng thử lại hoặc liên hệ 1800-1234.',
      sources: ['Error Fallback'],
      toolsUsed: [],
      conversationId,
      confidence: 0.5,
      timestamp: new Date().toISOString(),
      fallback: true
    }
  }

  private async analyzeIntent(query: string): Promise<string> {
    // Simple keyword-based intent detection (faster than API call)
    const lowerQuery = query.toLowerCase()

    if (lowerQuery.match(/thuốc|paracetamol|vitamin|kháng sinh/)) {
      return 'DRUG_INFO'
    }
    if (lowerQuery.match(/bệnh viện|phòng khám|bs|bác sĩ/)) {
      return 'HOSPITAL_INFO'
    }
    if (lowerQuery.match(/triệu chứng|đau|sốt|ho|khó thở/)) {
      return 'SYMPTOM_QUERY'
    }
    if (lowerQuery.match(/giá|bao nhiêu|chi phí/)) {
      return 'PRICE_CHECK'
    }
    if (lowerQuery.match(/tin tức|tin mới|thông tin/)) {
      return 'NEWS_INFO'
    }

    return 'GENERAL'
  }

  private async executeRelevantTools(
    query: string,
    intent: string
  ): Promise<ToolResult[]> {
    const toolsToExecute: string[] = []

    switch (intent) {
      case 'DRUG_INFO':
        toolsToExecute.push('drug_search', 'price_check')
        break
      case 'HOSPITAL_INFO':
        toolsToExecute.push('hospital_search')
        break
      case 'SYMPTOM_QUERY':
        toolsToExecute.push('symptom_triage')
        break
      case 'PRICE_CHECK':
        toolsToExecute.push('price_check')
        break
      case 'NEWS_INFO':
        toolsToExecute.push('news_search')
        break
    }

    const results: ToolResult[] = []

    for (const toolName of toolsToExecute) {
      try {
        let result: any

        if (toolName === 'price_check') {
          let drugName = this.extractDrugNameFromQuery(query)
          if (!drugName || drugName.trim().length === 0) {
            drugName = query.split(' ')[0] || 'Paracetamol'
          }

          result = await priceCheckTool.invoke({
            drugName,
            location: '',
            comparePrices: true,
            limit: 5
          })
        } else if (toolName === 'drug_search') {
          result = await drugSearchTool.invoke({
            drugName: query,
            limit: 5
          })
        } else if (toolName === 'symptom_triage') {
          const { symptoms, age, gender, hasFever } = this.extractSymptomInfo(query)

          result = await symptomTriageTool.invoke({
            symptoms,
            age: age || 30,
            gender: gender || 'unknown',
            hasFever: hasFever || false
          })
        } else if (toolName === 'hospital_search') {
          const location = this.extractLocationFromQuery(query) || 'Hà Nội'
          result = await hospitalSearchTool.invoke({
            query: location,
            location: location,
            specialty: '',
            limit: 10
          })
        } else if (toolName === 'news_search') {
          result = await newsSearchTool.invoke({
            query: this.extractNewsTopic(query),
            limit: 5
          })
        }

        if (result) {
          results.push({
            tool: toolName,
            success: true,
            data: result,
            timestamp: new Date().toISOString()
          })
        }
      } catch (error: any) {
        console.error(`❌ Tool ${toolName} failed:`, error)
        results.push({
          tool: toolName,
          success: false,
          error: error.message,
          timestamp: new Date().toISOString()
        })
      }
    }

    return results
  }

  private async generateResponse(query: string, toolResults: ToolResult[], intent: string): Promise<string> {
    try {
      const prompt = this.buildResponsePrompt(query, toolResults, intent)

      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: prompt,
          intent,
        }),
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      if (data.success === false) {
        return data.error || 'Hệ thống AI đang tạm thời gián đoạn';
      }
      return data.data?.response || 'Không có phản hồi'
    } catch (error: any) {
      console.error('Generate response error:', error)
      if (error?.message?.includes('429') || error?.message?.includes('quota')) {
        return "Xin lỗi, hiện tại hệ thống AI đang quá tải lượt truy cập. Vui lòng thử lại sau hoặc liên hệ hotline 1800-1234 để được hỗ trợ ngay lập tức.";
      }
      throw error;
    }
  }

  private async generateStreamingResponse(
    query: string,
    toolResults: ToolResult[],
    intent: string,
    writer: WritableStreamDefaultWriter,
    encoder: TextEncoder,
    conversationId: string
  ): Promise<void> {
    let fullResponse = ''

    try {
      const prompt = this.buildStreamPrompt(query, toolResults, intent)

      // For now, use non-streaming API call
      // TODO: Implement streaming endpoint in /api/ai
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          query: prompt,
          intent,
          conversationId,
        }),
      })

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`)
      }

      const data = await response.json()
      if (data.success === false) {
        fullResponse = data.error || "Xin lỗi, hiện tại hạn mức xử lý AI đã đạt giới hạn tạm thời.";
      } else {
        fullResponse = data.data?.response || ''
      }

      // Simulate streaming by sending in chunks
      const words = fullResponse.split(' ')
      let currentText = ''

      for (const word of words) {
        currentText += word + ' '
        await this.sendStreamEvent(writer, encoder, {
          type: 'chunk',
          content: word + ' ',
          chunkIndex: currentText.length
        })
        // Small delay to simulate streaming
        await new Promise(resolve => setTimeout(resolve, 50))
      }
    } catch (error: any) {
      console.error('Streaming error:', error)

      let fallbackMsg = "Xin lỗi, hiện tại hệ thống AI đang quá tải."

      // Check for specific 429/quota errors
      if (error?.message?.includes('429') || error?.message?.includes('quota') || error?.message?.includes('insufficient_quota')) {
        fallbackMsg = "Xin lỗi, hiện tại hạn mức xử lý AI đã đạt giới hạn tạm thời. Tôi đã thử chuyển sang mô hình dự phòng nhưng vẫn gặp khó khăn. Bạn vui lòng thử lại sau ít phút hoặc nhắn tin trực tiếp cho nhân viên hỗ trợ nhé!";
      }

      await this.sendStreamEvent(writer, encoder, {
        type: 'chunk',
        content: fallbackMsg,
        chunkIndex: 0
      })
      fullResponse = fallbackMsg
    }

    await this.sendStreamEvent(writer, encoder, {
      type: 'complete',
      content: fullResponse,
      length: fullResponse.length,
      conversationId: conversationId
    })
  }

  private buildResponsePrompt(query: string, toolResults: ToolResult[], intent: string): string {
    let prompt = `${SYSTEM_PROMPT}\n\n`
    prompt += `CÂU HỎI: ${query}\n\n`
    prompt += `LOẠI CÂU HỎI: ${intent}\n\n`

    if (toolResults.length > 0) {
      prompt += `DỮ LIỆU ĐÃ THU THẬP:\n`
      toolResults.forEach((result, index) => {
        prompt += `\n[${index + 1}] Công cụ: ${result.tool}\n`
        if (result.success) {
          const dataStr = JSON.stringify(result.data)
          prompt += `Kết quả: ${dataStr.substring(0, Math.min(200, dataStr.length))}${dataStr.length > 200 ? '...' : ''}\n`
        }
      })
      prompt += '\n'
    }

    prompt += `YÊU CẦU TRẢ LỜI:
    1. Sử dụng dữ liệu đã thu thập nếu có
    2. Trả lời bằng tiếng Việt tự nhiên
    3. Cấu trúc rõ ràng: Thông tin → Khuyến nghị → Cảnh báo
    4. Thêm emoji phù hợp
    5. Kết thúc bằng thông tin liên hệ`

    return prompt
  }

  private buildStreamPrompt(
    query: string,
    toolResults: ToolResult[],
    intent: string
  ): string {
    return this.buildResponsePrompt(query, toolResults, intent)
  }

  private async sendStreamEvent(
    writer: WritableStreamDefaultWriter,
    encoder: TextEncoder,
    data: StreamEvent
  ): Promise<void> {
    try {
      await writer.write(
        encoder.encode(`data: ${JSON.stringify(data)}\n\n`)
      )
    } catch (error: any) {
      console.error('Error sending stream event:', error)
    }
  }

  // --- Helper Methods ---

  private extractDrugNameFromQuery(query: string): string {
    const drugPatterns = [
      /(?:thuốc|thuốc tên|giá|mua)\s+([^,.\s]{2,})/i,
      /([A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\s+(?:500mg|250mg|100mg)/i,
      /(?:Paracetamol|Amoxicillin|Augmentin|Vitamin C|Metformin|Losartan)/i
    ]

    for (const pattern of drugPatterns) {
      const match = query.match(pattern)
      if (match && match[1]) {
        return match[1].trim()
      }
    }

    const words = query.split(' ')
    const meaningfulWords = words.filter(word =>
      word.length > 3 &&
      !['thuốc', 'giá', 'bao', 'nhiêu', 'tại', 'ở'].includes(word.toLowerCase())
    )

    return meaningfulWords[0] || 'Paracetamol'
  }

  private extractLocationFromQuery(query: string): string {
    const locations = ['Hà Nội', 'TP.HCM', 'Đà Nẵng', 'Hải Phòng', 'Cần Thơ']
    for (const location of locations) {
      if (query.includes(location)) {
        return location
      }
    }
    return ''
  }

  private extractSymptomInfo(query: string): {
    symptoms: string;
    age?: number;
    gender?: GenderType;
    hasFever?: boolean;
  } {
    const info = {
      symptoms: query,
      age: 30,
      gender: 'unknown' as GenderType,
      hasFever: false
    }

    const ageMatch = query.match(/(\d{1,2})\s*(?:tuổi|age)/i)
    if (ageMatch) {
      info.age = parseInt(ageMatch[1], 10)
    }

    if (query.toLowerCase().includes('nam') || query.toLowerCase().includes('male')) {
      info.gender = 'male'
    } else if (query.toLowerCase().includes('nữ') || query.toLowerCase().includes('female')) {
      info.gender = 'female'
    } else if (query.toLowerCase().includes('khác') || query.toLowerCase().includes('other')) {
      info.gender = 'other'
    }

    info.hasFever = query.toLowerCase().includes('sốt') ||
      query.toLowerCase().includes('fever') ||
      query.toLowerCase().includes('nóng')

    return info
  }

  private extractNewsTopic(query: string): string {
    const stopWords = ['tin', 'tức', 'mới', 'nhất', 'về', 'vấn', 'đề']
    const words = query.split(' ')
      .filter(word => !stopWords.includes(word.toLowerCase()) && word.length > 1)
      .join(' ')

    return words || 'sức khỏe y tế'
  }

  private getConversationHistory(conversationId: string): any[] {
    return this.conversationMemory.get(conversationId) || []
  }

  private updateConversationHistory(
    conversationId: string,
    query: string,
    response: string
  ): void {
    const history = this.getConversationHistory(conversationId)
    history.push(
      { role: 'user', content: query },
      { role: 'assistant', content: response }
    )

    if (history.length > 20) {
      history.splice(0, 4)
    }

    this.conversationMemory.set(conversationId, history)
  }

  private hashQuery(query: string): string {
    let hash = 0
    for (let i = 0; i < query.length; i++) {
      const char = query.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash
    }
    return Math.abs(hash).toString(36)
  }

  private shouldBypassCache(query: string): boolean {
    const urgentKeywords = [
      'cấp cứu', 'khẩn cấp', 'nguy hiểm',
      '115', 'sốt cao', 'đau ngực', 'khó thở'
    ]

    const lowerQuery = query.toLowerCase()
    return urgentKeywords.some(keyword => lowerQuery.includes(keyword))
  }
}