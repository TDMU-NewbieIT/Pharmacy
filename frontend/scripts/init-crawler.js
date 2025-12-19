#!/usr/bin/env node

require('dotenv').config({ path: '.env.local' })

console.log('🚀 Pharmacy AI - Initialization Script')
console.log('='.repeat(50))

async function initializeSystem() {
  console.log('\n📋 Step 1: Checking environment variables...')

  const requiredVars = [
    'GEMINI_API_KEY',
    'NEXT_PUBLIC_SUPABASE_URL',
    'SUPABASE_SERVICE_ROLE_KEY'
  ]

  const missingVars = requiredVars.filter(varName => !process.env[varName])

  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:')
    missingVars.forEach(varName => console.error(`  - ${varName}`))
    console.log('\n💡 Add them to .env.local file')
    process.exit(1)
  }

  console.log('✅ Environment variables check passed')



  console.log('\n📋 Step 3: Testing Supabase connection...')
  try {
    const { createClient } = require('@supabase/supabase-js')
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    const { error } = await supabase.from('medical_knowledge').select('count')

    if (error && error.code !== '42P01') { // Table doesn't exist is okay
      throw error
    }

    console.log('✅ Supabase connection successful')
  } catch (error) {
    console.error('❌ Supabase connection failed:', error.message)
    console.log('💡 Make sure you have created the vector table')
    process.exit(1)
  }

  console.log('\n📋 Step 4: Starting data crawler...')
  try {
    // Load the crawler module
    const { MedicalDataCrawler } = require('../app/lib/data/crawler')
    const crawler = new MedicalDataCrawler()

    console.log('🔄 Starting initial data collection...')
    await crawler.crawlAll()

    console.log('✅ Initial data collection completed')
  } catch (error) {
    console.error('❌ Data collection failed:', error.message)
    console.log('💡 Continuing with existing data...')
  }

  console.log('\n📋 Step 5: Starting scheduler...')
  try {
    const { getScheduler } = require('../app/lib/utils/scheduler')
    const scheduler = getScheduler()
    scheduler.start()

    console.log('✅ Scheduler started successfully')
  } catch (error) {
    console.error('❌ Scheduler failed:', error.message)
  }

  console.log('\n' + '='.repeat(50))
  console.log('🎉 Pharmacy AI Initialization Complete!')
  console.log('\n📋 Next Steps:')
  console.log('1. Run the development server:')
  console.log('   npm run dev')
  console.log('\n2. Test the chatbot:')
  console.log('   Visit: http://localhost:3000')
  console.log('\n3. Test the API:')
  console.log('   curl http://localhost:3000/api/chatbot')
  console.log('\n4. Monitor crawler:')
  console.log('   curl http://localhost:3000/api/crawler?action=status')
  console.log('\n5. For production:')
  console.log('   npm run build')
  console.log('   npm run start')
}

// Run initialization
initializeSystem().catch(error => {
  console.error('❌ Initialization failed:', error)
  process.exit(1)
})