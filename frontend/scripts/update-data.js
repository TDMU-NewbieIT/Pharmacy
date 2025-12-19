#!/usr/bin/env node

require('dotenv').config({ path: '.env.local' })

console.log('🔄 Pharmacy AI - Data Update Script')
console.log('='.repeat(50))

async function updateData() {
  const args = process.argv.slice(2)
  const updateType = args[0] || 'all'
  
  console.log(`\n📋 Update type: ${updateType}`)
  
  try {
    const { getScheduler } = require('../app/lib/utils/scheduler')
    const scheduler = getScheduler()
    
    switch (updateType) {
      case 'drugs':
        await scheduler.triggerManualUpdate('drugs')
        break
      
      case 'hospitals':
        await scheduler.triggerManualUpdate('hospitals')
        break
      
      case 'news':
        await scheduler.triggerManualUpdate('news')
        break
      
      case 'prices':
        await scheduler.triggerManualUpdate('prices')
        break
      
      case 'all':
        await scheduler.triggerManualUpdate('all')
        break
      
      default:
        console.error('❌ Invalid update type. Use: drugs, hospitals, news, prices, all')
        process.exit(1)
    }
    
    console.log(`\n✅ ${updateType} update completed successfully`)
    
  } catch (error) {
    console.error(`❌ ${updateType} update failed:`, error.message)
    process.exit(1)
  }
}

updateData().catch(error => {
  console.error('❌ Update failed:', error)
  process.exit(1)
})