import { NextRequest, NextResponse } from 'next/server'
import { getScheduler } from '@/lib/utils/scheduler'
import { MedicalDataCrawler } from '@/lib/data/crawler'
import { CacheManager } from '@/lib/database/redis'
import { verifyApiKey } from '@/lib/utils/auth'

// Các loại crawler job
type CrawlerJobType = 'drugs' | 'hospitals' | 'news' | 'all' | 'prices'

// Status tracking
const crawlerStatus = {
  isRunning: false,
  lastRun: null as Date | null,
  currentJob: null as string | null,
  progress: 0
}

export async function GET(request: NextRequest) {
  try {
    // Check API key for security
    const authError = await verifyApiKey(request)
    if (authError) return authError

    const { searchParams } = new URL(request.url)
    const action = searchParams.get('action')

    if (action === 'status') {
      return NextResponse.json({
        status: 'success',
        data: {
          isRunning: crawlerStatus.isRunning,
          lastRun: crawlerStatus.lastRun,
          currentJob: crawlerStatus.currentJob,
          progress: crawlerStatus.progress,
          memoryUsage: process.memoryUsage(),
          uptime: process.uptime()
        },
        timestamp: new Date().toISOString()
      })
    }

    // Return crawler stats
    const stats = await getCrawlerStats()
    
    return NextResponse.json({
      status: 'success',
      data: {
        ...stats,
        endpoints: {
          trigger: '/api/crawler?action=trigger&type=drugs',
          status: '/api/crawler?action=status',
          clear_cache: '/api/crawler?action=clear_cache',
          list_jobs: '/api/crawler?action=list_jobs'
        },
        settings: {
          crawl_delay: process.env.CRAWL_DELAY || '1000ms',
          max_concurrent: process.env.MAX_CONCURRENT_CRAWLS || '3'
        }
      }
    })

  } catch (error) {
    console.error('Crawler API error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check API key
    const authError = await verifyApiKey(request)
    if (authError) return authError

    const body = await request.json()
    const { action, type, force } = body

    console.log(`🔧 Crawler API request: ${action} ${type || ''}`)

    switch (action) {
      case 'trigger':
        return await handleTriggerCrawl(type as CrawlerJobType, force)
      
      case 'stop':
        return await handleStopCrawl()
      
      case 'clear_cache':
        return await handleClearCache(type)
      
      case 'schedule':
        return await handleScheduleJob(body)
      
      default:
        return NextResponse.json(
          { status: 'error', message: 'Invalid action' },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error('Crawler POST error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleTriggerCrawl(type: CrawlerJobType, force: boolean = false) {
  if (crawlerStatus.isRunning && !force) {
    return NextResponse.json({
      status: 'error',
      message: 'Crawler is already running',
      currentJob: crawlerStatus.currentJob,
      queue: 'Try again later or use force=true'
    }, { status: 409 })
  }

  // Start crawling in background
  startCrawlerJob(type)

  return NextResponse.json({
    status: 'success',
    message: `Started ${type} crawler job`,
    jobId: `crawl_${Date.now()}`,
    estimatedTime: getEstimatedTime(type),
    monitor: '/api/crawler?action=status'
  })
}

async function handleStopCrawl() {
  if (!crawlerStatus.isRunning) {
    return NextResponse.json({
      status: 'error',
      message: 'No crawler job is running'
    }, { status: 400 })
  }

  // In a real app, you'd implement proper job cancellation
  crawlerStatus.isRunning = false
  crawlerStatus.currentJob = null
  crawlerStatus.progress = 0

  return NextResponse.json({
    status: 'success',
    message: 'Crawler stopped',
    timestamp: new Date().toISOString()
  })
}

async function handleClearCache(type?: string) {
  try {
    let pattern = '*'
    if (type) {
      switch (type) {
        case 'drugs':
          pattern = 'drug:*'
          break
        case 'hospitals':
          pattern = 'hospital:*'
          break
        case 'news':
          pattern = 'news:*'
          break
        case 'prices':
          pattern = 'price:*'
          break
      }
    }

    await CacheManager.invalidate(pattern)

    return NextResponse.json({
      status: 'success',
      message: `Cache cleared for ${type || 'all'}`,
      pattern,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('Clear cache error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Failed to clear cache' },
      { status: 500 }
    )
  }
}

async function handleScheduleJob(body: any) {
  const { cron, type, name } = body

  if (!cron || !type) {
    return NextResponse.json(
      { status: 'error', message: 'Missing cron or type' },
      { status: 400 }
    )
  }

  // Validate cron expression
  if (!isValidCron(cron)) {
    return NextResponse.json(
      { status: 'error', message: 'Invalid cron expression' },
      { status: 400 }
    )
  }

  // In a real app, save to database
  const job = {
    id: `job_${Date.now()}`,
    name: name || `${type} crawler`,
    type,
    cron,
    enabled: true,
    createdAt: new Date().toISOString(),
    nextRun: calculateNextRun(cron)
  }

  return NextResponse.json({
    status: 'success',
    message: 'Job scheduled',
    job,
    schedule: `Will run: ${job.nextRun}`
  })
}

// Background job runner
async function startCrawlerJob(type: CrawlerJobType) {
  crawlerStatus.isRunning = true
  crawlerStatus.currentJob = type
  crawlerStatus.progress = 0

  const crawler = new MedicalDataCrawler()
  
  try {
    console.log(`🚀 Starting crawler job: ${type}`)
    
    switch (type) {
      case 'drugs':
        crawlerStatus.progress = 10
        await crawler.crawlDrugs()
        break
      
      case 'hospitals':
        crawlerStatus.progress = 10
        await crawler.crawlHospitals()
        break
      
      case 'news':
        crawlerStatus.progress = 10
        await crawler.crawlMedicalNews()
        break
      
      case 'prices':
        crawlerStatus.progress = 10
        await crawler.crawlDrugPrices()
        break
      
      case 'all':
        crawlerStatus.progress = 5
        await crawler.crawlAll()
        break
    }

    crawlerStatus.progress = 100
    crawlerStatus.lastRun = new Date()
    console.log(`✅ Crawler job completed: ${type}`)

  } catch (error) {
    console.error(`❌ Crawler job failed: ${type}`, error)
  } finally {
    crawlerStatus.isRunning = false
    crawlerStatus.currentJob = null
    crawlerStatus.progress = 0
  }
}

// Helper functions
async function getCrawlerStats() {
  // Get from cache or calculate
  const stats = {
    totalDrugs: await getCountFromCache('drug:count'),
    totalHospitals: await getCountFromCache('hospital:count'),
    totalNews: await getCountFromCache('news:count'),
    lastUpdated: crawlerStatus.lastRun,
    uptime: process.uptime(),
    memory: {
      used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024)
    }
  }

  return stats
}

async function getCountFromCache(key: string): Promise<number> {
  try {
    const count = await CacheManager.get<number>(key)
    return count || 0
  } catch {
    return 0
  }
}

function getEstimatedTime(type: CrawlerJobType): string {
  const times: Record<CrawlerJobType, string> = {
    drugs: '2-3 minutes',
    hospitals: '1-2 minutes',
    news: '1 minute',
    prices: '30 seconds',
    all: '5-7 minutes'
  }
  return times[type] || 'unknown'
}

function isValidCron(cron: string): boolean {
  // Simple cron validation
  const parts = cron.split(' ')
  return parts.length === 5
}

function calculateNextRun(cron: string): string {
  // Simplified next run calculation
  const now = new Date()
  now.setMinutes(now.getMinutes() + 5) // Example: 5 minutes from now
  return now.toISOString()
}

// DELETE method to remove scheduled jobs
export async function DELETE(request: NextRequest) {
  try {
    const authError = await verifyApiKey(request)
    if (authError) return authError

    const { searchParams } = new URL(request.url)
    const jobId = searchParams.get('jobId')

    if (!jobId) {
      return NextResponse.json(
        { status: 'error', message: 'Missing jobId' },
        { status: 400 }
      )
    }

    // In real app, remove from database
    return NextResponse.json({
      status: 'success',
      message: `Job ${jobId} deleted`,
      timestamp: new Date().toISOString()
    })

  } catch (error) {
    console.error('DELETE error:', error)
    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    )
  }
}