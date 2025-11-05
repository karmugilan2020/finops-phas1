/**
 * Script to trigger manual data collection for all credentials
 */

import { db } from '../lib/db'

async function triggerSync() {
  try {
    console.log('🔄 Triggering data collection for all credentials...\n')

    // Get all active credentials
    const credentials = await db.cloudCredential.findMany({
      where: {
        status: 'active',
        deletedAt: null,
      },
    })

    console.log(`Found ${credentials.length} active credential(s):\n`)

    for (const cred of credentials) {
      console.log(`📥 ${cred.name} (${cred.provider})`)

      // Trigger data collection via API
      try {
        const response = await fetch('http://localhost:3001/api/collect-data', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            credentialId: cred.id,
          }),
        })

        const result = await response.json()

        if (response.ok) {
          console.log(`   ✅ Collection started (Job ID: ${result.jobId})`)
        } else {
          console.log(`   ❌ Failed: ${result.error || result.message}`)
        }
      } catch (error: any) {
        console.log(`   ❌ Error: ${error.message}`)
      }
    }

    console.log('\n✅ Sync triggered for all credentials!')
    console.log('Data collection is running in the background...')
    console.log('Check the server logs for progress.')

  } catch (error) {
    console.error('❌ Error triggering sync:', error)
    throw error
  } finally {
    await db.$disconnect()
  }
}

// Run the script
triggerSync()
  .then(() => {
    // Wait a bit for initial collection to start
    setTimeout(() => process.exit(0), 2000)
  })
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
