# 🎉 Registration System - User Guide

## ✅ You Can Now Create Your Own Account!

Since you mentioned you're a new user and don't know the username/password, I've created a complete registration system for you.

---

## 🚀 Quick Start - Create Your Account

### Step 1: Go to the Registration Page

Open your browser and navigate to:
```
http://localhost:3001/register
```

**OR** click "Create account" from the login page:
```
http://localhost:3001/login
```

### Step 2: Fill Out the Registration Form

You'll need to provide:

1. **Your Name** (required)
   - Example: `John Doe`

2. **Email** (required)
   - Example: `john@mycompany.com`
   - Must be unique

3. **Password** (required)
   - Minimum 6 characters
   - Example: `mypassword123`

4. **Organization Name** (optional)
   - Example: `My Startup Inc.`
   - If left blank, it will use your name

### Step 3: Create Account

Click the **"Create account"** button.

You'll be:
1. ✅ Automatically logged in
2. ✅ Redirected to your dashboard
3. ✅ Get your own private organization
4. ✅ Become the admin with full access

---

## 🎯 What You Get

When you create a new account, you automatically get:

### Your Own Organization
- ✅ **Private workspace** - Only you can see your data
- ✅ **Free plan** - Start at no cost
- ✅ **Unique URL** - Based on your organization name
- ✅ **Admin role** - Full control

### Full Access To
- ✅ Dashboard with cost analytics
- ✅ Cloud resource management
- ✅ Cost optimization recommendations
- ✅ Multi-cloud support (AWS, Azure, GCP)

### Ready To
- ✅ Connect your cloud accounts
- ✅ Track cloud spending
- ✅ Get optimization insights
- ✅ Invite team members (future feature)

---

## 📝 Example Registration

Here's how to create an account:

```
Your Name: Sarah Chen
Email: sarah@techstartup.com
Password: mySecure123
Organization Name: TechStartup Inc.

Click "Create account" → You're in! 🎉
```

After registration, you'll see:
- **Email**: sarah@techstartup.com
- **Role**: admin
- **Organization**: TechStartup Inc.
- **Plan**: free

---

## 🔐 Security Features

Your account is protected with:

✅ **Password Hashing**
- Passwords are encrypted using bcrypt
- Never stored in plain text

✅ **JWT Authentication**
- Secure token-based auth
- 7-day expiration

✅ **HTTP-Only Cookies**
- Protected from XSS attacks
- Automatically sent with requests

✅ **Tenant Isolation**
- Your data is completely separate
- No one else can see your organization's data

---

## 🧪 Test Registration API

You can also test the API directly:

```bash
curl -X POST http://localhost:3001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Your Name",
    "email": "you@example.com",
    "password": "yourpassword",
    "organizationName": "Your Company"
  }'
```

**Response:**
```json
{
  "user": {
    "id": "...",
    "email": "you@example.com",
    "name": "Your Name",
    "role": "admin",
    "tenant": {
      "id": "...",
      "name": "Your Company",
      "slug": "your-company",
      "plan": "free"
    }
  },
  "token": "eyJhbGci..."
}
```

---

## 🎨 Features of Registration

### Smart Organization Slug Generation
Your organization name is converted to a URL-friendly slug:
- "My Startup Inc." → `my-startup-inc`
- "ACME Corporation" → `acme-corporation`
- "Test & Dev LLC" → `test-dev-llc`

If the slug already exists, a number is added:
- `my-startup-inc-1`
- `my-startup-inc-2`
- etc.

### Automatic Admin Role
You're automatically:
- Set as **admin** of your organization
- Given full access to all features
- Able to manage cloud accounts
- Ready to invite team members (future)

### Default Settings
New organizations get:
- **Timezone**: America/New_York
- **Currency**: USD
- **Notifications**: Enabled
- **Plan**: Free (can upgrade later)

---

## 📊 Verify Your Registration

### Check Database

Your new organization and user are in the database:

```bash
# In your terminal
cd /d/Saas-Claude-API
npx prisma studio
```

Then navigate to:
1. **tenants** table - See your organization
2. **users** table - See your user account

### Login with Your New Account

1. Go to: http://localhost:3001/login
2. Enter your email and password
3. Click "Sign in"
4. See your dashboard!

---

## ❌ Error Handling

### "Email already registered"
**Solution**: This email is already in use. Either:
- Use a different email
- Or login with existing credentials

### "Password must be at least 6 characters"
**Solution**: Choose a longer password (minimum 6 characters)

### "An error occurred during registration"
**Solution**: Check:
1. PostgreSQL is running
2. Database connection is working
3. Check console for error details

---

## 🔄 What Happens Behind the Scenes

When you register:

```
1. Check if email already exists
   ↓
2. Hash your password securely
   ↓
3. Create your organization (tenant)
   ↓
4. Create your user account (as admin)
   ↓
5. Generate JWT authentication token
   ↓
6. Set HTTP-only cookie
   ↓
7. Return user data + redirect to dashboard
```

All in one atomic database transaction - if anything fails, nothing is created!

---

## 🎯 Next Steps After Registration

### 1. Explore Your Dashboard
- View cost analytics
- See resources
- Check recommendations

### 2. Connect Cloud Accounts (Coming Soon)
- Add AWS credentials
- Add Azure subscriptions
- Add GCP projects

### 3. Customize Settings (Future)
- Update organization name
- Change timezone/currency
- Configure notifications

### 4. Invite Team Members (Future)
- Add CFO with financial view
- Add DevOps with operations access
- Add viewers for read-only access

---

## 🆚 Registration vs. Test Accounts

### Test Accounts (Quick Login)
- **Purpose**: Demo and testing
- **Organization**: Acme Corporation (shared)
- **Data**: Pre-populated demo data
- **Users**:
  - admin@acme.com
  - cfo@acme.com
  - devops@acme.com

### Your New Account (Registration)
- **Purpose**: Your real usage
- **Organization**: Your own private workspace
- **Data**: Starts empty (ready for your cloud accounts)
- **User**: Only you (you're the admin)

---

## 📱 UI Pages

### Registration Page
- **URL**: `/register`
- **Features**:
  - Clean, modern form
  - Real-time validation
  - Error messages
  - Success redirect

### Login Page
- **URL**: `/login`
- **Features**:
  - Quick login options (for test accounts)
  - Link to register
  - Remember credentials

### Dashboard
- **URL**: `/dashboard`
- **Protected**: Requires authentication
- **Shows**: Your organization's data only

---

## ✅ Testing Checklist

Try these steps:

- [ ] Go to http://localhost:3001/register
- [ ] Fill in your name, email, password
- [ ] (Optional) Add organization name
- [ ] Click "Create account"
- [ ] Verify redirect to dashboard
- [ ] See your name in top right
- [ ] Click avatar → see your email and org name
- [ ] Logout
- [ ] Go back to /login
- [ ] Login with your new credentials
- [ ] Success! 🎉

---

## 🔑 Important Notes

### Email Requirements
- ✅ Must be valid format
- ✅ Must be unique
- ✅ Case insensitive (test@example.com = TEST@example.com)

### Password Requirements
- ✅ Minimum 6 characters
- ❌ No maximum length
- ❌ No special character requirements (yet)

### Organization Name
- ✅ Optional (defaults to your name)
- ✅ Can include spaces and special characters
- ✅ Automatically converted to URL-friendly slug

---

## 🎉 Success!

**You now have a complete registration system!**

No need for demo credentials - create your own account and get started!

**Ready to register at:**
```
http://localhost:3001/register
```

Or start from the login page:
```
http://localhost:3001/login
→ Click "Create account"
```

Enjoy your CloudOptima account! 🚀
