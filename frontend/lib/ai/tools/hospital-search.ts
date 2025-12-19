// frontend/lib/ai/tools/hospital-search.ts
import { z } from 'zod'
import { DynamicStructuredTool } from '@langchain/core/tools'
import { searchHospitalRealTime } from '@/lib/data/realtime/apis'

export const hospitalSearchTool = new DynamicStructuredTool({
  name: 'hospital_search',
  description: 'Search for hospitals by location, specialty, or name',
  schema: z.object({
    query: z.string().describe('Hospital name, location, or specialty to search for'),
    location: z.string().optional().describe('Specific location to filter results'),
    specialty: z.string().optional().describe('Medical specialty to filter results'),
    includeAvailability: z.boolean().optional().default(false).describe('Include availability information'),
    limit: z.number().optional().default(10).describe('Maximum number of results to return')
  }),
  func: async ({ query, location, specialty, includeAvailability = false, limit = 10 }) => {
    try {
      let searchQuery = query
      if (location && !query.includes(location)) {
        searchQuery = `${query} ${location}`
      }
      
      const results = await searchHospitalRealTime(searchQuery, limit)
      
      // Filter by specialty if provided
      let filteredResults = results
      if (specialty) {
        filteredResults = results.filter(hospital => 
          hospital.specialties?.some(s => 
            s.toLowerCase().includes(specialty.toLowerCase())
          )
        )
      }
      
      // Add availability info if requested
      if (includeAvailability) {
        filteredResults = filteredResults.map(hospital => ({
          ...hospital,
          availability: {
            emergency: hospital.hasEmergency ? '24/7' : 'Limited hours',
            workingHours: hospital.workingHours,
            status: 'Operational' // This would need actual API check
          }
        }))
      }
      
      return JSON.stringify(filteredResults, null, 2)
    } catch (error) {
      console.error('Hospital search error:', error)
      return JSON.stringify({ error: 'Failed to search for hospitals' })
    }
  }
})