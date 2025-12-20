import { createClient } from '@supabase/supabase-js'
import { GoogleGenerativeAI } from '@google/generative-ai'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

// Initialize Supabase conditionally to prevent build errors
export const supabase = (supabaseUrl && supabaseKey)
  ? createClient(supabaseUrl, supabaseKey)
  : createClient('https://mock.supabase.co', 'mock-key') // Mock for build time

// Custom Gemini Embeddings implementation
class GeminiEmbeddings {
  private genAI: GoogleGenerativeAI | null = null
  private model: any = null

  constructor(config: { apiKey?: string }) {
    if (config.apiKey && config.apiKey !== 'mock-key') {
      this.genAI = new GoogleGenerativeAI(config.apiKey)
      this.model = this.genAI.getGenerativeModel({ model: "embedding-001" })
    }
  }

  async embedQuery(text: string): Promise<number[]> {
    if (!this.model) {
      console.warn('Gemini Embeddings: using mock embeddings due to missing API key')
      return new Array(768).fill(0) // Return mock 768-dim vector
    }

    try {
      const result = await this.model.embedContent(text)
      return result.embedding.values
    } catch (error) {
      console.error('Gemini embedding error:', error)
      throw error
    }
  }
}

export const embeddings = new GeminiEmbeddings({
  apiKey: process.env.GEMINI_API_KEY
})

export class VectorDB {
  static async search(query: string, category?: string, limit: number = 5): Promise<any[]> {
    try {
      // Tạo embedding cho query
      const queryEmbedding = await embeddings.embedQuery(query)

      // Tìm kiếm trong Supabase
      const { data, error } = await supabase.rpc('match_documents', {
        query_embedding: queryEmbedding,
        match_threshold: 0.7,
        match_count: limit,
        filter: category ? { category } : null
      })

      if (error) throw error
      return data || []
    } catch (error) {
      console.error('Vector search error:', error)
      return []
    }
  }

  static async addDocument(content: string, metadata: Record<string, any>): Promise<boolean> {
    try {
      const embedding = await embeddings.embedQuery(content)

      const { error } = await supabase
        .from('medical_knowledge')
        .insert({
          content,
          metadata,
          embedding
        })

      if (error) throw error
      return true
    } catch (error) {
      console.error('Add document error:', error)
      return false
    }
  }
}