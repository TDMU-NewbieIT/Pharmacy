// frontend/lib/ai/tools/drug-search.ts
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { searchDrugRealTime, searchDrugPricesRealTime } from '@/lib/data/realtime/apis'

export const drugSearchTool = new DynamicStructuredTool({
  name: 'drug_search',
  description: 'Search for drug information, dosage, side effects, and usage guidelines',
  schema: z.object({
    drugName: z.string().describe('Name of the drug to search for'),
    limit: z.number().optional().default(5).describe('Maximum number of results to return')
  }),
  func: async ({ drugName, limit = 5 }) => {
    try {
      const results = await searchDrugRealTime(drugName, limit)
      return JSON.stringify(results, null, 2)
    } catch (error) {
      console.error('Drug search error:', error)
      return JSON.stringify({ error: 'Failed to search for drug information' })
    }
  }
})