/**
 * Manual script to trigger data collection for all credentials
 * Run with: node scripts/trigger-collection.js
 */

const http = require('http');

const credentials = [
  { id: '1f3e6c43-42d1-4a60-811b-ff49c89b1c75', name: 'Yozy-FINOPS' },
  { id: 'f0e8588e-4b29-4411-9e42-a02ffacd1e40', name: 'aws-mcp' },
  // Note: The first 2 credentials appear to be demo/test credentials
  // { id: '00000000-0000-0000-0000-000000000001', name: 'Production AWS Account' },
  // { id: '00000000-0000-0000-0000-000000000002', name: 'Production Azure Subscription' },
];

async function triggerCollection(credentialId, credentialName) {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({ credentialId });

    const options = {
      hostname: 'localhost',
      port: 3001,
      path: '/api/collect-data',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode === 200) {
          console.log(`✅ Collection started for: ${credentialName}`);
          resolve(data);
        } else {
          console.error(`❌ Failed for ${credentialName}: ${res.statusCode}`);
          console.error(data);
          reject(new Error(`HTTP ${res.statusCode}`));
        }
      });
    });

    req.on('error', (error) => {
      console.error(`❌ Error for ${credentialName}:`, error.message);
      reject(error);
    });

    req.write(postData);
    req.end();
  });
}

async function main() {
  console.log('🚀 Starting data collection for all credentials...\n');

  for (const cred of credentials) {
    console.log(`📥 Triggering collection for: ${cred.name} (${cred.id})`);
    try {
      await triggerCollection(cred.id, cred.name);
      console.log(`   Waiting 5 seconds before next credential...\n`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    } catch (error) {
      console.error(`   Failed: ${error.message}\n`);
    }
  }

  console.log('\n✅ All collection requests sent!');
  console.log('⏰ Wait 30-60 seconds for collection to complete, then refresh your dashboard.');
}

main().catch(console.error);
