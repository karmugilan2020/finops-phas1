# ⚡ Quick Start & Restart Guide

## 🚦 Application Suddenly Stopped? Here's How to Restart

### Quick Check: Is It Actually Stopped?

```bash
# Check if Next.js is running on port 3000
curl http://localhost:3000

# If you see HTML/JSON response, it's running! ✅
# If you see "Connection refused", it's stopped ❌
```

---

## 🔄 Restart Methods

### Method 1: Simple Restart (Most Common)

```bash
# Navigate to project directory
cd D:/Saas-Claude-API

# Start development server
npm run dev

# Application will start on http://localhost:3000
# Wait for: "✓ Ready in X seconds"
```

### Method 2: Full Clean Restart

```bash
cd D:/Saas-Claude-API

# Stop any running processes
npx kill-port 3000 3100 5555

# Or manually:
# Windows: taskkill /F /IM node.exe
# Linux/Mac: pkill -f "next dev"

# Start fresh
npm run dev
```

### Method 3: Production Mode Restart

```bash
cd D:/Saas-Claude-API

# Build (if not already built)
npm run build

# Start production server
npm run start
```

### Method 4: Using PM2 (If Installed)

```bash
# Restart PM2 process
pm2 restart cloudoptima

# Or start if not running
pm2 start npm --name "cloudoptima" -- run dev

# View logs
pm2 logs cloudoptima

# Monitor
pm2 monit
```

---

## 🐛 Common Issues & Fixes

### Issue 1: Port Already in Use

```bash
# Error: "Port 3000 is already in use"

# Fix Option A: Kill the process
npx kill-port 3000

# Fix Option B: Use different port
PORT=3001 npm run dev

# Fix Option C: Find and kill manually
# Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti :3000 | xargs kill -9
```

### Issue 2: Database Connection Error

```bash
# Error: "Can't reach database server"

# Fix: Start PostgreSQL
# Windows:
net start postgresql

# Linux:
sudo systemctl start postgresql

# Mac:
brew services start postgresql@15

# Verify connection:
psql -h localhost -U cloudoptima_user -d cloudoptima_db
```

### Issue 3: Module Not Found

```bash
# Error: "Cannot find module..."

# Fix: Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Then restart
npm run dev
```

### Issue 4: Next.js Cache Issues

```bash
# Error: Stale builds or unexpected behavior

# Fix: Clear cache
rm -rf .next
npm run dev
```

---

## 📋 Complete Startup Checklist

### Step 1: Check Prerequisites
```bash
# ✅ PostgreSQL is running
sudo systemctl status postgresql  # Linux
brew services list | grep postgres  # Mac
sc query postgresql-x64-15  # Windows

# ✅ Node.js is installed
node --version  # Should be v18+

# ✅ In correct directory
pwd  # Should show .../Saas-Claude-API
```

### Step 2: Start Services in Order

```bash
# Terminal 1: Database (if not running as service)
sudo systemctl start postgresql

# Terminal 2: MCP Server (optional for data collection)
cd D:/Saas-Claude-API
npm run mcp:start

# Terminal 3: Main Application
cd D:/Saas-Claude-API
npm run dev

# Terminal 4: Prisma Studio (optional for database viewing)
npm run db:studio
```

### Step 3: Verify Everything Started

```bash
# Check main app
curl http://localhost:3000
# Should return HTML

# Check MCP server
curl http://localhost:3100/health
# Should return {"status":"ok"}

# Check Prisma Studio
curl http://localhost:5555
# Should return HTML

# Check database
psql -h localhost -U cloudoptima_user -d cloudoptima_db -c "SELECT COUNT(*) FROM \"CloudResource\";"
# Should return count
```

---

## 🚀 Start Everything at Once

### Create Start Script

Create `start-all.sh`:
```bash
#!/bin/bash
cd D:/Saas-Claude-API

echo "🚀 Starting CloudOptima..."

# Start PostgreSQL if needed
sudo systemctl start postgresql 2>/dev/null

# Start MCP server in background
echo "📡 Starting MCP server..."
npm run mcp:start > logs/mcp.log 2>&1 &
sleep 3

# Start Next.js
echo "🌐 Starting Next.js..."
npm run dev
```

Make executable and run:
```bash
chmod +x start-all.sh
./start-all.sh
```

### Windows Batch Script

Create `start-all.bat`:
```batch
@echo off
cd /d D:\Saas-Claude-API

echo Starting CloudOptima...

:: Start PostgreSQL (if installed as service)
net start postgresql

:: Start MCP server
start "MCP Server" cmd /k npm run mcp:start

:: Wait 3 seconds
timeout /t 3

:: Start Next.js
start "Next.js" cmd /k npm run dev

:: Open browser
timeout /t 5
start http://localhost:3000

echo All services started!
pause
```

---

## 🎯 Production Restart (PM2)

### Setup PM2 (First Time)
```bash
# Install PM2 globally
npm install -g pm2

# Start applications
cd D:/Saas-Claude-API
pm2 start ecosystem.config.js

# Save configuration
pm2 save

# Setup auto-start on boot
pm2 startup
# Follow the instructions shown
```

### Restart with PM2
```bash
# Restart all
pm2 restart all

# Restart specific app
pm2 restart cloudoptima

# Reload (zero-downtime restart)
pm2 reload all

# View status
pm2 status

# View logs
pm2 logs

# Monitor
pm2 monit
```

### PM2 Ecosystem Config

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [
    {
      name: 'cloudoptima',
      script: 'npm',
      args: 'start',
      cwd: '/path/to/Saas-Claude-API',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    },
    {
      name: 'mcp-server',
      script: 'npm',
      args: 'run mcp:start',
      cwd: '/path/to/Saas-Claude-API',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M'
    }
  ]
}
```

---

## 🔍 Debugging Startup Issues

### Enable Debug Mode
```bash
# Run with debug output
DEBUG=* npm run dev

# Or with verbose logging
NODE_OPTIONS='--trace-warnings' npm run dev
```

### Check Logs
```bash
# View Next.js logs
tail -f logs/next.log

# View MCP logs
tail -f logs/mcp.log

# View system logs
# Linux:
sudo journalctl -u cloudoptima -f

# PM2 logs:
pm2 logs --lines 100
```

### Test Database Connection
```bash
# Run test script
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.\$connect()
  .then(() => console.log('✅ Database connected'))
  .catch(e => console.error('❌ Database error:', e))
  .finally(() => prisma.\$disconnect());
"
```

---

## 📞 Emergency Recovery

### Application Won't Start at All

1. **Check system resources**:
```bash
# Check disk space
df -h
# Need at least 1GB free

# Check memory
free -m
# Need at least 2GB available

# Check CPU
top
# Should not be at 100%
```

2. **Nuclear option - Complete reset**:
```bash
cd D:/Saas-Claude-API

# Backup data first!
pg_dump cloudoptima_db > backup.sql

# Kill all processes
pkill -f node
pkill -f npm

# Clean everything
rm -rf node_modules .next package-lock.json

# Reinstall
npm install

# Restart database
sudo systemctl restart postgresql

# Start fresh
npm run dev
```

3. **Restore from backup** (if needed):
```bash
# Drop and recreate database
psql -U postgres -c "DROP DATABASE cloudoptima_db;"
psql -U postgres -c "CREATE DATABASE cloudoptima_db;"

# Restore
psql -U cloudoptima_user cloudoptima_db < backup.sql

# Restart application
npm run dev
```

---

## 🎓 Best Practices

### Development
```bash
# Always start from project directory
cd D:/Saas-Claude-API

# Use consistent commands
npm run dev  # Development
npm run build && npm start  # Production testing

# Keep logs
npm run dev > logs/dev.log 2>&1 &
```

### Production
```bash
# Always use process manager
pm2 start ecosystem.config.js

# Enable auto-restart
pm2 startup
pm2 save

# Monitor health
pm2 monit

# Regular restarts (zero-downtime)
pm2 reload all
```

### Maintenance
```bash
# Weekly: Update dependencies
npm update

# Monthly: Clear logs
pm2 flush

# Monthly: Database vacuum
psql -U cloudoptima_user -d cloudoptima_db -c "VACUUM ANALYZE;"

# Backup before changes
pg_dump cloudoptima_db > backup-$(date +%Y%m%d).sql
```

---

## 🆘 Still Not Working?

### Check This Sequence:

1. **Is Node.js working?**
   ```bash
   node --version
   npm --version
   ```

2. **Is PostgreSQL running?**
   ```bash
   psql --version
   sudo systemctl status postgresql
   ```

3. **Can you connect to database?**
   ```bash
   psql -h localhost -U cloudoptima_user -d cloudoptima_db
   ```

4. **Are dependencies installed?**
   ```bash
   ls node_modules | wc -l  # Should show 1000+
   ```

5. **Is port 3000 free?**
   ```bash
   lsof -i :3000  # Should show nothing or your app
   ```

6. **Are environment variables set?**
   ```bash
   cat .env | grep DATABASE_URL
   # Should show valid connection string
   ```

### Get Help

1. Check logs: `npm run dev` output
2. Review error messages carefully
3. Check `DEPLOYMENT_GUIDE.md` for detailed setup
4. Review `TROUBLESHOOTING.md` if available
5. Check database with `npm run db:studio`

---

## ⚡ TL;DR - Just Make It Work

```bash
# The absolute fastest way to restart:
cd D:/Saas-Claude-API && npx kill-port 3000 && npm run dev

# Done! Open http://localhost:3000
```

---

**Last Updated**: November 5, 2025
**Your application is at**: `D:\Saas-Claude-API`
**Default URL**: http://localhost:3000
**Database**: PostgreSQL on localhost:5432
**MCP Server**: http://localhost:3100 (optional)
