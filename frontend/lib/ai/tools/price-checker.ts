// frontend/lib/ai/tools/price-checker.ts
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { searchDrugPricesRealTime } from '@/lib/data/realtime/apis'

export const priceCheckTool = new DynamicStructuredTool({
  name: 'price_check',
  description: 'Check drug prices from different pharmacies and compare them',
  schema: z.object({
    drugName: z.string().describe('Name of the drug to check prices for'),
    location: z.string().optional().describe('Location to check prices in'),
    comparePrices: z.boolean().optional().default(true).describe('Whether to compare prices across pharmacies'),
    limit: z.number().optional().default(5).describe('Maximum number of price results to return')
  }),
  func: async ({ drugName, location = '', comparePrices = true, limit = 5 }) => {
    try {
      const prices = await searchDrugPricesRealTime(drugName, location, limit)
      
      if (comparePrices && prices.length > 1) {
        // Sort by price
        const sortedPrices = [...prices].sort((a, b) => {
          const priceA = parseFloat(a.price.replace(/[^\d]/g, '')) || Infinity
          const priceB = parseFloat(b.price.replace(/[^\d]/g, '')) || Infinity
          return priceA - priceB
        })
        
        const cheapest = sortedPrices[0]
        const mostExpensive = sortedPrices[sortedPrices.length - 1]
        
        const comparison = {
          cheapest: {
            pharmacy: cheapest.pharmacy,
            price: cheapest.price,
            location: cheapest.location
          },
          mostExpensive: {
            pharmacy: mostExpensive.pharmacy,
            price: mostExpensive.price,
            location: mostExpensive.location
          },
          priceDifference: `Chênh lệch: ${cheapest.price} - ${mostExpensive.price}`,
          allPrices: sortedPrices
        }
        
        return JSON.stringify(comparison, null, 2)
      }
      
      return JSON.stringify(prices, null, 2)
    } catch (error) {
      console.error('Price check error:', error)
      return JSON.stringify({ error: 'Failed to check drug prices' })
    }
  }
})