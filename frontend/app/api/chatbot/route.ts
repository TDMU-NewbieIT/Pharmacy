import { NextRequest, NextResponse } from 'next/server'
import { MedicalAgent } from '@/lib/ai/agents/medical-agent'

// Initialize medical agent
const medicalAgent = new MedicalAgent()

export async function POST(request: NextRequest) {
  try {
    const { message, conversationId, stream = false } = await request.json()

    if (!message?.trim()) {
      return NextResponse.json(
        { error: 'Vui lòng nhập câu hỏi' },
        { status: 400 }
      )
    }

    console.log(`💬 User query: ${message}`)

    if (stream) {
      // Streaming response
      return await handleStreamingResponse(message, conversationId)
    } else {
      // Regular response
      return await handleRegularResponse(message, conversationId)
    }

  } catch (error) {
    console.error('Chatbot API error:', error)
    return NextResponse.json(
      {
        error: 'Hệ thống đang gặp sự cố',
        message: 'Vui lòng thử lại sau hoặc liên hệ 1800-1234'
      },
      { status: 500 }
    )
  }
}

async function handleRegularResponse(message: string, conversationId?: string) {
  const startTime = Date.now()

  // Sử dụng medical agent để xử lý
  const response = await medicalAgent.processQuery(message, conversationId)

  const processingTime = Date.now() - startTime

  return NextResponse.json({
    success: true,
    response: response.text,
    sources: response.sources,
    tools_used: response.toolsUsed,
    processing_time: `${processingTime}ms`,
    conversation_id: response.conversationId,
    timestamp: new Date().toISOString()
  })
}

async function handleStreamingResponse(message: string, conversationId?: string) {
  // Tạo streaming response
  const encoder = new TextEncoder()
  const stream = new TransformStream()
  const writer = stream.writable.getWriter()

  // Xử lý trong background
  medicalAgent.processStreamingQuery(message, writer, encoder, conversationId)

  return new NextResponse(stream.readable, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive'
    }
  })
}

// Health check endpoint
export async function GET() {
  return NextResponse.json({
    status: 'healthy',
    service: 'AI Medical Chatbot',
    version: '2.0.0',
    features: [
      'Automated data crawling',
      'Real-time drug prices',
      'Hospital search',
      'Symptom triage',
      'Vietnamese healthcare focused'
    ],
    last_updated: new Date().toISOString(),
    endpoints: {
      chat: '/api/chatbot',
      crawl: '/api/crawler',
      health: '/api/chatbot'
    }
  })
}