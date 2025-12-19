import { NextRequest } from 'next/server'

export class HelperUtils {
  
  // String utilities
  static truncateText(text: string, maxLength: number = 100): string {
    if (text.length <= maxLength) return text
    return text.substring(0, maxLength - 3) + '...'
  }
  
  static capitalizeWords(text: string): string {
    return text
      .toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  }
  
  static slugify(text: string): string {
    return text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim()
  }
  
  // Validation utilities
  static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }
  
  static isValidPhone(phone: string): boolean {
    const phoneRegex = /^(0|\+84)(\d{9,10})$/
    return phoneRegex.test(phone.replace(/\s/g, ''))
  }
  
  static isValidVietnameseName(name: string): boolean {
    const nameRegex = /^[a-zA-ZÀ-ỹ\s]+$/
    return nameRegex.test(name) && name.length >= 2
  }
  
  // Date utilities
  static formatDate(date: Date | string, format: 'full' | 'short' | 'time' = 'full'): string {
    const d = typeof date === 'string' ? new Date(date) : date
    
    if (format === 'time') {
      return d.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      })
    }
    
    if (format === 'short') {
      return d.toLocaleDateString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      })
    }
    
    return d.toLocaleDateString('vi-VN', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }
  
  static timeAgo(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date
    const now = new Date()
    const seconds = Math.floor((now.getTime() - d.getTime()) / 1000)
    
    const intervals = {
      năm: 31536000,
      tháng: 2592000,
      tuần: 604800,
      ngày: 86400,
      giờ: 3600,
      phút: 60,
      giây: 1
    }
    
    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
      const interval = Math.floor(seconds / secondsInUnit)
      if (interval >= 1) {
        return `${interval} ${unit} trước`
      }
    }
    
    return 'Vừa xong'
  }
  
  // URL utilities
  static getQueryParam(req: NextRequest, param: string): string | null {
    return req.nextUrl.searchParams.get(param)
  }
  
  static buildQueryString(params: Record<string, any>): string {
    const queryParams = new URLSearchParams()
    
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        queryParams.append(key, String(value))
      }
    })
    
    return queryParams.toString()
  }
  
  static isValidURL(url: string): boolean {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }
  
  // Data utilities
  static deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj))
  }
  
  static mergeObjects<T extends object, U extends object>(obj1: T, obj2: U): T & U {
    return { ...obj1, ...obj2 }
  }
  
  static filterObject<T extends object>(
    obj: T, 
    predicate: (value: any, key: string) => boolean
  ): Partial<T> {
    return Object.fromEntries(
      Object.entries(obj).filter(([key, value]) => predicate(value, key))
    ) as Partial<T>
  }
  
  // Medical-specific utilities
  static normalizeDrugName(name: string): string {
    return name
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\b(mg|ml|g)\b/g, '')
      .trim()
  }
  
  static extractDosage(text: string): { value: number; unit: string } | null {
    const regex = /(\d+(?:[.,]\d+)?)\s*(mg|ml|g|mcg|iu)/i
    const match = text.match(regex)
    
    if (match) {
      return {
        value: parseFloat(match[1].replace(',', '.')),
        unit: match[2].toLowerCase()
      }
    }
    
    return null
  }
  
  static calculateBMI(weight: number, height: number): number {
    // Height in meters, weight in kg
    const heightInMeters = height / 100
    return weight / (heightInMeters * heightInMeters)
  }
  
  static getBMICategory(bmi: number): string {
    if (bmi < 18.5) return 'Thiếu cân'
    if (bmi < 23) return 'Bình thường'
    if (bmi < 25) return 'Thừa cân'
    if (bmi < 30) return 'Tiền béo phì'
    return 'Béo phì'
  }
  
  // Error handling
  static formatError(error: any): string {
    if (typeof error === 'string') return error
    if (error.message) return error.message
    if (error.toString) return error.toString()
    return 'Unknown error'
  }
  
  static isNetworkError(error: any): boolean {
    return error.code === 'ENOTFOUND' || 
           error.code === 'ECONNREFUSED' ||
           error.message?.includes('network') ||
           error.message?.includes('timeout')
  }
  
  // Performance utilities
  static async measurePerformance<T>(
    fn: () => Promise<T>,
    label: string = 'Operation'
  ): Promise<{ result: T; duration: number }> {
    const start = performance.now()
    const result = await fn()
    const duration = performance.now() - start
    
    console.log(`⏱️ ${label} took ${duration.toFixed(2)}ms`)
    return { result, duration }
  }
  
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number
  ): (...args: Parameters<T>) => void {
    let timeout: NodeJS.Timeout | null = null
    
    return (...args: Parameters<T>) => {
      if (timeout) clearTimeout(timeout)
      timeout = setTimeout(() => func(...args), wait)
    }
  }
  
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number
  ): (...args: Parameters<T>) => void {
    let inThrottle: boolean = false
    
    return (...args: Parameters<T>) => {
      if (!inThrottle) {
        func(...args)
        inThrottle = true
        setTimeout(() => inThrottle = false, limit)
      }
    }
  }
  
  // Security utilities
  static sanitizeInput(input: string): string {
    return input
      .replace(/[<>]/g, '') // Remove HTML tags
      .trim()
  }
  
  static generateSessionId(): string {
    return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
  
  static maskSensitiveData(text: string): string {
    // Mask phone numbers
    text = text.replace(/(0|\+84)(\d{3})(\d{3})(\d{3})/g, '$1$2***$4')
    
    // Mask email addresses
    text = text.replace(/([^@\s]+)@([^@\s]+)\.([^@\s]+)/g, (match, user, domain, ext) => {
      const maskedUser = user.length > 2 ? 
        user.charAt(0) + '*'.repeat(user.length - 2) + user.charAt(user.length - 1) : 
        '*'.repeat(user.length)
      return `${maskedUser}@${domain}.${ext}`
    })
    
    return text
  }
}

// Constants
export const CONSTANTS = {
  EMERGENCY_NUMBER: '115',
  HEALTH_ADVICE_NUMBER: '1900-9095',
  PHARMACY_NUMBER: '1800-1234',
  
  // Time constants in milliseconds
  ONE_MINUTE: 60000,
  ONE_HOUR: 3600000,
  ONE_DAY: 86400000,
  ONE_WEEK: 604800000,
  
  // Limits
  MAX_QUERY_LENGTH: 500,
  MAX_RESPONSE_TOKENS: 1500,
  MAX_CACHE_AGE: 3600000, // 1 hour
  MAX_RETRY_ATTEMPTS: 3,
  
  // URLs
  MOH_WEBSITE: 'https://moh.gov.vn',
  DRUG_BANK_URL: 'https://drugbank.vn',
  HEALTH_PORTAL: 'https://suckhoedoisong.vn'
}

// Vietnamese medical terms mapping
export const MEDICAL_TERMS = {
  // Common symptoms
  'sốt': 'fever',
  'ho': 'cough',
  'đau đầu': 'headache',
  'buồn nôn': 'nausea',
  'chóng mặt': 'dizziness',
  
  // Common diseases
  'cảm cúm': 'influenza',
  'viêm họng': 'sore throat',
  'viêm phổi': 'pneumonia',
  'tiểu đường': 'diabetes',
  'cao huyết áp': 'hypertension',
  
  // Medical specialties
  'nội khoa': 'internal medicine',
  'ngoại khoa': 'surgery',
  'nhi khoa': 'pediatrics',
  'sản phụ khoa': 'obstetrics and gynecology',
  'da liễu': 'dermatology'
}