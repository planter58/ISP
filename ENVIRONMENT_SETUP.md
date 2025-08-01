# 🔧 Step-by-Step Environment Configuration

## 1. Update Database Credentials

Edit `backend/.env` with your actual database information:

```env
# Database Configuration - UPDATE THESE VALUES
DB_HOST=localhost
DB_PORT=5432
DB_NAME=isp_billing
DB_USER=isp_user
DB_PASSWORD=your_secure_password_here

# JWT Configuration - GENERATE A SECURE SECRET
JWT_SECRET=your-super-secret-jwt-key-must-be-at-least-32-characters-long-and-random
JWT_EXPIRES_IN=7d

# M-Pesa Configuration (Start with Sandbox)
MPESA_CONSUMER_KEY=your_consumer_key_from_safaricom
MPESA_CONSUMER_SECRET=your_consumer_secret_from_safaricom
MPESA_PASSKEY=your_passkey_from_safaricom
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox

# Email Configuration (For notifications)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

# Server Configuration
PORT=5000
NODE_ENV=development
```

## 2. Generate Secure JWT Secret

Use one of these methods to generate a secure JWT secret:

### Method 1: Node.js
```javascript
// Run this in Node.js console
require('crypto').randomBytes(64).toString('hex')
```

### Method 2: PowerShell
```powershell
# Generate random string
-join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | % {[char]$_})
```

### Method 3: Online Generator
Visit: https://generate-secret.vercel.app/64

Copy the generated secret and update `JWT_SECRET` in your `.env` file.

## 3. M-Pesa API Setup (Safaricom Developer Portal)

### Get Sandbox Credentials (Free Testing)
1. Visit: https://developer.safaricom.co.ke/
2. Create account and login
3. Create a new app
4. Select "Lipa Na M-Pesa Online" API
5. Get your credentials:
   - Consumer Key
   - Consumer Secret
   - Passkey

### Update M-Pesa Configuration
```env
# Sandbox credentials for testing
MPESA_CONSUMER_KEY=YourActualConsumerKey
MPESA_CONSUMER_SECRET=YourActualConsumerSecret
MPESA_PASSKEY=YourActualPasskey
MPESA_SHORTCODE=174379
MPESA_ENVIRONMENT=sandbox
```

### For Production (Later)
```env
# Production credentials
MPESA_CONSUMER_KEY=ProdConsumerKey
MPESA_CONSUMER_SECRET=ProdConsumerSecret
MPESA_PASSKEY=ProdPasskey
MPESA_SHORTCODE=YourActualShortcode
MPESA_ENVIRONMENT=production
```

## 4. Email Configuration (Gmail Example)

### Enable App Passwords in Gmail
1. Go to Google Account settings
2. Security → 2-Step Verification (enable if not already)
3. App passwords → Generate password for "Mail"
4. Copy the 16-character password

### Update Email Configuration
```env
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=your-16-char-app-password
```

## 5. Verify Configuration

Create a test script to verify your environment:

```javascript
// test-config.js
require('dotenv').config();

console.log('🔧 Environment Configuration Check');
console.log('================================');

const requiredVars = [
  'DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME',
  'JWT_SECRET', 'MPESA_CONSUMER_KEY', 'MPESA_CONSUMER_SECRET'
];

requiredVars.forEach(varName => {
  const value = process.env[varName];
  console.log(`${varName}: ${value ? '✅ Set' : '❌ Missing'}`);
});

// Check JWT secret length
if (process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32) {
  console.log('JWT_SECRET: ✅ Secure length');
} else {
  console.log('JWT_SECRET: ❌ Too short (need 32+ characters)');
}
```

Run the test:
```bash
cd backend
node test-config.js
```
