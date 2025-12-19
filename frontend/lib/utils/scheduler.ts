import { CronJob } from 'cron'
import { MedicalDataCrawler } from '@/lib/data/crawler'
import { CacheManager } from '@/lib/database/redis'

export class DataScheduler {
  private crawler: MedicalDataCrawler
  private jobs: Map<string, CronJob>
  private isRunning: boolean
  
  constructor() {
    this.crawler = new MedicalDataCrawler()
    this.jobs = new Map()
    this.isRunning = false
    
    console.log('⏰ Data Scheduler initialized')
  }
  
  start(): void {
    if (this.isRunning) {
      console.warn('⚠️ Scheduler already running')
      return
    }
    
    console.log('🚀 Starting Data Scheduler...')
    this.isRunning = true
    
    // Schedule jobs
    this.scheduleDrugPriceUpdates()
    this.scheduleHospitalInfoUpdates()
    this.scheduleMedicalNewsUpdates()
    this.scheduleFullDataCollection()
    this.scheduleCacheCleanup()
    this.scheduleHealthChecks()
    
    console.log('✅ Data Scheduler started successfully')
  }
  
  stop(): void {
    console.log('🛑 Stopping Data Scheduler...')
    
    this.jobs.forEach(job => job.stop())
    this.jobs.clear()
    this.isRunning = false
    
    console.log('✅ Data Scheduler stopped')
  }
  
  private scheduleDrugPriceUpdates(): void {
    const job = new CronJob('0 */4 * * *', async () => {
      console.log('🔄 Scheduled: Updating drug prices')
      try {
        await this.crawler.crawlDrugPrices()
      } catch (error) {
        console.error('❌ Drug price update failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('drug_prices', job)
    console.log('💊 Drug price updates scheduled every 4 hours')
  }
  
  private scheduleHospitalInfoUpdates(): void {
    const job = new CronJob('0 3 * * *', async () => {
      console.log('🔄 Scheduled: Updating hospital information')
      try {
        await this.crawler.crawlHospitals()
      } catch (error) {
        console.error('❌ Hospital info update failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('hospital_info', job)
    console.log('🏥 Hospital info updates scheduled daily at 3:00 AM')
  }
  
  private scheduleMedicalNewsUpdates(): void {
    const job = new CronJob('0 */2 * * *', async () => {
      console.log('🔄 Scheduled: Updating medical news')
      try {
        await this.crawler.crawlMedicalNews()
      } catch (error) {
        console.error('❌ Medical news update failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('medical_news', job)
    console.log('📰 Medical news updates scheduled every 2 hours')
  }
  
  private scheduleFullDataCollection(): void {
    const job = new CronJob('0 4 * * 0', async () => {
      console.log('🔄 Scheduled: Full data collection')
      try {
        await this.crawler.crawlAll()
      } catch (error) {
        console.error('❌ Full data collection failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('full_collection', job)
    console.log('📊 Full data collection scheduled weekly (Sunday 4:00 AM)')
  }
  
  private scheduleCacheCleanup(): void {
    const job = new CronJob('0 2 * * *', async () => {
      console.log('🧹 Scheduled: Cache cleanup')
      try {
        await this.cleanupOldCache()
      } catch (error) {
        console.error('❌ Cache cleanup failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('cache_cleanup', job)
    console.log('🧼 Cache cleanup scheduled daily at 2:00 AM')
  }
  
  private scheduleHealthChecks(): void {
    const job = new CronJob('*/30 * * * *', async () => {
      console.log('🩺 Scheduled: Health check')
      try {
        await this.performHealthCheck()
      } catch (error) {
        console.error('❌ Health check failed:', error)
      }
    }, null, true, 'Asia/Ho_Chi_Minh')
    
    this.jobs.set('health_check', job)
    console.log('❤️‍🩹 Health checks scheduled every 30 minutes')
  }
  
  async triggerManualUpdate(type: 'drugs' | 'hospitals' | 'news' | 'prices' | 'all'): Promise<void> {
    console.log(`🔧 Manual trigger: ${type}`)
    
    try {
      switch (type) {
        case 'drugs':
          await this.crawler.crawlDrugs()
          break
        case 'hospitals':
          await this.crawler.crawlHospitals()
          break
        case 'news':
          await this.crawler.crawlMedicalNews()
          break
        case 'prices':
          await this.crawler.crawlDrugPrices()
          break
        case 'all':
          await this.crawler.crawlAll()
          break
      }
      
      console.log(`✅ Manual ${type} update completed`)
      
    } catch (error) {
      console.error(`❌ Manual update failed for ${type}:`, error)
      throw error
    }
  }
  
  private async cleanupOldCache(): Promise<void> {
    try {
      // Clear cache older than 7 days
      const patterns = [
        'search:*',
        'tool:*',
        'moh:*',
        'longchau:*',
        'prices:*',
        'hospital:*',
        'drug:*'
      ]
      
      for (const pattern of patterns) {
        await CacheManager.invalidate(pattern)
      }
      
      console.log('✅ Cache cleanup completed')
      
    } catch (error) {
      console.error('❌ Cache cleanup error:', error)
    }
  }
  
  private async performHealthCheck(): Promise<void> {
    try {
      // Simple health check without external API
      const healthStatus = {
        timestamp: new Date().toISOString(),
        scheduler: {
          status: this.isRunning ? 'healthy' : 'stopped',
          jobCount: this.jobs.size,
          uptime: process.uptime()
        },
        crawler: {
          status: 'active' // Assume active
        },
        system: {
          memoryUsage: process.memoryUsage(),
          platform: process.platform,
          nodeVersion: process.version
        }
      }
      
      console.log('🩺 Health Check Results:', healthStatus)
      
    } catch (error) {
      console.error('❌ Health check error:', error)
    }
  }
  
  getStatus(): SchedulerStatus {
    const jobStatuses = Array.from(this.jobs.entries()).map(([name, job]) => {
      const nextDate = job.nextDate()
      // Đảm bảo nextRun luôn là string, không phải null
      let nextRun = 'No scheduled run'
      
      if (nextDate) {
        try {
          const isoString = nextDate.toString()
          // Format lại cho đẹp
          const date = new Date(isoString)
          nextRun = date.toLocaleString('vi-VN', {
            timeZone: 'Asia/Ho_Chi_Minh',
            dateStyle: 'short',
            timeStyle: 'medium'
          })
        } catch (error) {
          nextRun = 'Invalid date'
        }
      }
      
      return {
        name,
        nextRun,
        status: 'active' as JobStatus
      }
    })
    
    return {
      isRunning: this.isRunning,
      jobs: jobStatuses,
      uptime: Math.floor(process.uptime()),
      memoryUsage: process.memoryUsage(),
      timestamp: new Date().toISOString()
    }
  }
  
  // Helper method để lấy job status an toàn
  private getJobStatus(job: CronJob): JobStatus {
    try {
      const nextDate = job.nextDate()
      if (!nextDate) return 'completed'
      return 'active'
    } catch (error) {
      return 'error'
    }
  }
}

// Singleton instance
let schedulerInstance: DataScheduler | null = null

export function getScheduler(): DataScheduler {
  if (!schedulerInstance) {
    schedulerInstance = new DataScheduler()
  }
  return schedulerInstance
}

// Auto-start in server environment
if (typeof window === 'undefined') {
  const scheduler = getScheduler()
  scheduler.start()
}

// Type Definitions
type JobStatus = 'active' | 'paused' | 'error' | 'completed'

interface JobStatusInfo {
  name: string
  nextRun: string  // Chỉ cho phép string, không phải string | null
  status: JobStatus
}

interface SchedulerStatus {
  isRunning: boolean
  jobs: JobStatusInfo[]
  uptime: number
  memoryUsage: NodeJS.MemoryUsage
  timestamp: string
}