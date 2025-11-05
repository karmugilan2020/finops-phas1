/**
 * Script to clear all cost data, resources, and recommendations
 * This will remove all mock/dummy data from the database
 */

import { db } from '../lib/db'

async function clearAllData() {
  try {
    console.log('🗑️  Starting data cleanup...\n')

    // Delete all cost data
    console.log('Deleting cost data...')
    const costResult = await db.costData.deleteMany({})
    console.log(`   ✅ Deleted ${costResult.count} cost records`)

    // Delete all cloud resources
    console.log('Deleting cloud resources...')
    const resourceResult = await db.cloudResource.deleteMany({})
    console.log(`   ✅ Deleted ${resourceResult.count} cloud resources`)

    // Delete all recommendations
    console.log('Deleting recommendations...')
    const recsResult = await db.recommendation.deleteMany({})
    console.log(`   ✅ Deleted ${recsResult.count} recommendations`)

    // Delete all MCP collection jobs
    console.log('Deleting MCP collection jobs...')
    const jobsResult = await db.mcpCollectionJob.deleteMany({})
    console.log(`   ✅ Deleted ${jobsResult.count} collection jobs`)

    // Delete invalid/test credentials (those with example/test data)
    console.log('Checking for invalid credentials...')
    const credentials = await db.cloudCredential.findMany({})

    let invalidCredsDeleted = 0
    for (const cred of credentials) {
      const credStr = JSON.stringify(cred.credentials)

      // Check for test/example data patterns
      if (
        credStr.includes('tenant-id-example') ||
        credStr.includes('example') ||
        credStr.includes('test-subscription') ||
        credStr.includes('your-subscription-id')
      ) {
        await db.cloudCredential.delete({ where: { id: cred.id } })
        console.log(`   ⚠️  Deleted invalid credential: ${cred.name} (${cred.provider})`)
        invalidCredsDeleted++
      }
    }

    if (invalidCredsDeleted > 0) {
      console.log(`   ✅ Deleted ${invalidCredsDeleted} invalid credentials`)
    } else {
      console.log('   ℹ️  No invalid credentials found')
    }

    console.log('\n✅ Data cleanup completed successfully!')
    console.log('\nYou can now sync fresh data from your cloud providers.')

  } catch (error) {
    console.error('❌ Error clearing data:', error)
    throw error
  } finally {
    await db.$disconnect()
  }
}

// Run the script
clearAllData()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
