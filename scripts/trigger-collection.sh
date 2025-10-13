#!/bin/bash
echo "🔄 Triggering AWS data collection..."
echo ""

# Get credential ID from database
echo "📊 Fetching AWS credential ID from database..."
CREDENTIAL_ID=$(node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.credential.findFirst({where: {provider: 'aws'}})
  .then(c => { if(c) console.log(c.id); prisma.\$disconnect(); })
  .catch(e => { console.error('Error:', e.message); process.exit(1); });
")

if [ -z "$CREDENTIAL_ID" ]; then
  echo "❌ No AWS credentials found"
  echo "   Please add AWS credentials at: http://localhost:3000/settings"
  exit 1
fi

echo "✅ Found credential ID: $CREDENTIAL_ID"
echo ""

# Trigger data collection
echo "🚀 Triggering data collection API..."
curl -X POST http://localhost:3000/api/collect-data \
  -H "Content-Type: application/json" \
  -d "{\"credentialId\": \"$CREDENTIAL_ID\"}"

echo ""
echo ""
echo "✅ Data collection triggered!"
echo "   Check your dashboard at: http://localhost:3000/clouds/aws"
