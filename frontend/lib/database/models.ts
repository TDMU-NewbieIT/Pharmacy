import { z } from 'zod'

// Drug Schema
export const DrugSchema = z.object({
  id: z.string().uuid(),
  genericName: z.string(),
  brandNames: z.array(z.string()),
  activeIngredient: z.string(),
  category: z.string(),
  indications: z.array(z.string()),
  dosageAdult: z.string().optional(),
  dosageChild: z.string().optional(),
  contraindications: z.array(z.string()),
  sideEffects: z.array(z.string()),
  specialWarnings: z.array(z.string()),
  bhyCoverage: z.boolean(),
  prescriptionRequired: z.boolean(),
  priceRange: z.string().optional(),
  source: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type Drug = z.infer<typeof DrugSchema>

// Hospital Schema
export const HospitalSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  address: z.string(),
  phone: z.string(),
  type: z.enum(['public', 'private', 'clinic']),
  specialties: z.array(z.string()),
  workingHours: z.string(),
  emergency: z.string(),
  website: z.string().optional(),
  description: z.string().optional(),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number()
  }).optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type Hospital = z.infer<typeof HospitalSchema>

// Disease Schema
export const DiseaseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  symptoms: z.array(z.string()),
  causes: z.array(z.string()),
  diagnosis: z.array(z.string()),
  treatment: z.array(z.string()),
  prevention: z.array(z.string()),
  severity: z.enum(['low', 'moderate', 'high', 'critical']),
  category: z.string(),
  source: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type Disease = z.infer<typeof DiseaseSchema>

// Medical News Schema
export const MedicalNewsSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  summary: z.string(),
  category: z.string(),
  source: z.string(),
  author: z.string().optional(),
  publishedDate: z.string().datetime(),
  relevanceScore: z.number().min(0).max(1),
  tags: z.array(z.string()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type MedicalNews = z.infer<typeof MedicalNewsSchema>

// User Query History
export const QueryHistorySchema = z.object({
  id: z.string().uuid(),
  userId: z.string().optional(),
  sessionId: z.string(),
  query: z.string(),
  intent: z.string(),
  response: z.string(),
  sources: z.array(z.string()),
  toolsUsed: z.array(z.string()),
  processingTime: z.number(),
  confidence: z.number().min(0).max(1),
  createdAt: z.string().datetime()
})

export type QueryHistory = z.infer<typeof QueryHistorySchema>

// Feedback Schema
export const FeedbackSchema = z.object({
  id: z.string().uuid(),
  queryId: z.string().uuid(),
  userId: z.string().optional(),
  helpful: z.boolean(),
  accuracy: z.number().min(1).max(5).optional(),
  comments: z.string().optional(),
  improvements: z.array(z.string()).optional(),
  createdAt: z.string().datetime()
})

export type Feedback = z.infer<typeof FeedbackSchema>

// Crawler Job Schema
export const CrawlerJobSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['drugs', 'hospitals', 'diseases', 'news', 'prices']),
  status: z.enum(['pending', 'running', 'completed', 'failed']),
  source: z.string(),
  itemsCollected: z.number(),
  itemsProcessed: z.number(),
  errors: z.array(z.string()),
  startedAt: z.string().datetime(),
  completedAt: z.string().datetime().optional(),
  duration: z.number().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime()
})

export type CrawlerJob = z.infer<typeof CrawlerJobSchema>

// Cache Statistics
export const CacheStatsSchema = z.object({
  totalKeys: z.number(),
  hits: z.number(),
  misses: z.number(),
  hitRate: z.number(),
  memoryUsage: z.number(),
  lastCleanup: z.string().datetime(),
  createdAt: z.string().datetime()
})

export type CacheStats = z.infer<typeof CacheStatsSchema>

// System Metrics
export const SystemMetricsSchema = z.object({
  timestamp: z.string().datetime(),
  cpuUsage: z.number(),
  memoryUsage: z.number(),
  activeConnections: z.number(),
  queryCount: z.number(),
  averageResponseTime: z.number(),
  errorRate: z.number(),
  cacheHitRate: z.number(),
  uptime: z.number()
})

export type SystemMetrics = z.infer<typeof SystemMetricsSchema>

// Search Index
export interface SearchIndex {
  id: string
  type: 'drug' | 'hospital' | 'disease' | 'news'
  content: string
  metadata: Record<string, any>
  embedding: number[]
  createdAt: Date
  updatedAt: Date
}

// Validation functions
export function validateDrug(data: any): Drug {
  return DrugSchema.parse(data)
}

export function validateHospital(data: any): Hospital {
  return HospitalSchema.parse(data)
}

export function validateDisease(data: any): Disease {
  return DiseaseSchema.parse(data)
}

// Factory functions for mock data
export function createMockDrug(overrides?: Partial<Drug>): Drug {
  const base: Drug = {
    id: crypto.randomUUID(),
    genericName: 'Paracetamol',
    brandNames: ['Panadol', 'Efferalgan'],
    activeIngredient: 'Paracetamol 500mg',
    category: 'Thuốc hạ sốt, giảm đau',
    indications: ['Hạ sốt', 'Giảm đau nhẹ đến vừa'],
    dosageAdult: '500-1000mg mỗi 4-6 giờ',
    dosageChild: '10-15mg/kg mỗi 4-6 giờ',
    contraindications: ['Quá mẫn với paracetamol'],
    sideEffects: ['Hiếm gặp: Phản ứng da'],
    specialWarnings: ['Không dùng quá 5 ngày cho trẻ em'],
    bhyCoverage: true,
    prescriptionRequired: false,
    priceRange: '1.000 - 3.000 VND',
    source: 'Danh mục thuốc thiết yếu',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  
  return { ...base, ...overrides }
}

export function createMockHospital(overrides?: Partial<Hospital>): Hospital {
  const base: Hospital = {
    id: crypto.randomUUID(),
    name: 'Bệnh viện Mock',
    address: '123 Đường Mock, Quận Mock, TP Mock',
    phone: '024 1234 5678',
    type: 'public',
    specialties: ['Đa khoa', 'Cấp cứu'],
    workingHours: 'Thứ 2-6: 7:00-17:00',
    emergency: '24/7',
    website: 'https://mockhospital.vn',
    description: 'Bệnh viện mock cho testing',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
  
  return { ...base, ...overrides }
}