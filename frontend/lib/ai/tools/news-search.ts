// frontend/lib/ai/tools/news-search.ts
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { searchMedicalNewsRealTime } from '@/lib/data/realtime/apis'

export const newsSearchTool = new DynamicStructuredTool({
  name: 'news_search',
  description: 'Search for latest medical news, research updates, and health information',
  schema: z.object({
    query: z.string().describe('Topic or keywords to search for in medical news'),
    category: z.string().optional().describe('Category of news (e.g., disease, treatment, vaccine)'),
    timeframe: z.enum(['today', 'week', 'month', 'year']).optional().default('week').describe('Timeframe for news'),
    limit: z.number().optional().default(5).describe('Maximum number of news articles to return')
  }),
  func: async ({ query, category, timeframe = 'week', limit = 5 }) => {
    try {
      // Build search query
      let searchQuery = query
      if (category) {
        searchQuery = `${query} ${category}`
      }
      
      const results = await searchMedicalNewsRealTime(searchQuery, limit)
      
      // Filter by timeframe if needed
      let filteredResults = results
      const now = new Date()
      const timeframes = {
        today: 1,
        week: 7,
        month: 30,
        year: 365
      }
      
      const days = timeframes[timeframe] || 7
      const cutoffDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000)
      
      filteredResults = results.filter(news => {
        const publishDate = new Date(news.publishDate)
        return publishDate >= cutoffDate
      })
      
      // Sort by date (newest first)
      filteredResults.sort((a, b) => 
        new Date(b.publishDate).getTime() - new Date(a.publishDate).getTime()
      )
      
      return JSON.stringify(filteredResults.slice(0, limit), null, 2)
    } catch (error) {
      console.error('News search error:', error)
      return JSON.stringify({ error: 'Failed to search for medical news' })
    }
  }
})