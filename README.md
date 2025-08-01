# ISP Billing System

A complete Internet Service Provider (ISP) billing and customer management system built for Kenyan startups. This system provides comprehensive features for managing customers, internet plans, subscriptions, M-Pesa payments, and automated billing.

## 🚀 Features

### Backend Features
- **Customer Management**: User registration, authentication, and profile management
- **Plan Management**: Create and manage internet service plans (prepaid/postpaid)
- **Subscription Management**: Handle customer subscriptions and renewals
- **M-Pesa Integration**: Full Daraja API integration with STK Push payments
- **Automated Billing**: Scheduled invoice generation and overdue management
- **Usage Tracking**: Monitor customer data usage and bandwidth
- **Invoice Generation**: Automatic invoice creation and PDF generation
- **Payment Processing**: Handle M-Pesa payments and track payment history
- **Notification System**: Automated alerts for due payments and service issues
- **Admin Dashboard**: Comprehensive admin panel for business management

### Frontend Features
- **Responsive UI**: Material-UI based responsive design
- **Customer Portal**: Self-service customer dashboard
- **Plan Selection**: Browse and subscribe to internet plans
- **Payment Integration**: Seamless M-Pesa payment processing
- **Usage Monitoring**: Real-time usage tracking and statistics
- **Billing History**: View invoices and payment history
- **Profile Management**: Update customer information and preferences
- **Admin Interface**: Complete admin panel for system management

## 🛠️ Technology Stack

### Backend
- **Node.js** with **Express.js** - Server framework
- **PostgreSQL** - Primary database with connection pooling
- **JWT** - Authentication and authorization
- **bcryptjs** - Password hashing
- **M-Pesa Daraja API** - Payment processing
- **node-cron** - Scheduled jobs for billing automation
- **Nodemailer** - Email notifications
- **Express Validator** - Input validation
- **Helmet** - Security middleware
- **CORS** - Cross-origin resource sharing

### Frontend
- **React 18** - Frontend framework
- **Material-UI v5** - UI component library
- **React Router v6** - Client-side routing
- **Axios** - HTTP client
- **React Hook Form** - Form management
- **Yup** - Form validation
- **React Toastify** - Notifications
- **Recharts** - Data visualization

### Development Tools
- **Concurrently** - Run backend and frontend simultaneously
- **Nodemon** - Automatic server restart
- **ESLint** - Code linting
- **Prettier** - Code formatting

## 📋 Prerequisites

- **Node.js** (v16 or higher)
- **npm** (v8 or higher)
- **PostgreSQL** (v12 or higher)
- **M-Pesa Daraja API** credentials (for production)

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ 
- PostgreSQL 15+
- Git

### Installation
```bash
# 1. Install dependencies
npm run install:all

# 2. Configure environment
# Edit backend/.env with your database credentials

# 3. Setup database
cd backend && npm run setup-db

# 4. Start development server
cd .. && npm run dev
```

### Demo Accounts
- **Admin**: `admin@jamiiconnect.co.ke` / `admin123`
- **Customer**: `john.doe@gmail.com` / `customer123`

### Access URLs
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000
- **Health Check**: http://localhost:5000/api/health

---

## 📚 Documentation

- **[Complete Setup Guide](COMPLETE_SETUP_GUIDE.md)** - Step-by-step database setup
- **[Database Schema](DATABASE_SETUP.md)** - Complete database documentation
- **[Performance Guide](PERFORMANCE_GUIDE.md)** - Optimization and scaling
- **[Deployment Guide](DEPLOYMENT_GUIDE.md)** - Production deployment options
- **[Environment Setup](ENVIRONMENT_SETUP.md)** - Configuration details

---

## 📚 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "securePassword123",
  "phoneNumber": "+254712345678",
  "nationalId": "12345678",
  "location": "Nairobi",
  "role": "customer"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "securePassword123"
}
```

### Plan Management

#### Get All Plans
```http
GET /api/plans
```

#### Create Plan (Admin Only)
```http
POST /api/plans
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "name": "Premium Plan",
  "description": "High-speed internet with unlimited data",
  "price": 2500,
  "speed": 50,
  "dataLimit": null,
  "type": "postpaid",
  "billingCycle": "monthly"
}
```

### Subscription Management

#### Subscribe to Plan
```http
POST /api/subscriptions
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "planId": 1
}
```

#### Get User Subscriptions
```http
GET /api/subscriptions/my-subscriptions
Authorization: Bearer <jwt_token>
```

### Payment Processing

#### Initiate M-Pesa Payment
```http
POST /api/payments/initiate
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "amount": 2500,
  "phoneNumber": "254712345678",
  "type": "subscription_payment",
  "referenceId": "sub_123"
}
```

## 🗃️ Database Schema

### Users Table
- `id` - Primary key
- `name` - Customer full name
- `email` - Unique email address
- `password` - Hashed password
- `phone_number` - Kenyan phone number
- `national_id` - Kenyan national ID
- `location` - Customer location
- `role` - 'customer' or 'admin'
- `status` - 'active', 'suspended', 'inactive'
- `created_at` - Registration timestamp

### Plans Table
- `id` - Primary key
- `name` - Plan name
- `description` - Plan description
- `price` - Monthly price in KES
- `speed` - Internet speed in Mbps
- `data_limit` - Data limit in GB (null for unlimited)
- `type` - 'prepaid' or 'postpaid'
- `billing_cycle` - 'monthly', 'quarterly', 'yearly'
- `status` - 'active' or 'inactive'

### Subscriptions Table
- `id` - Primary key
- `user_id` - Foreign key to users
- `plan_id` - Foreign key to plans
- `start_date` - Subscription start date
- `end_date` - Subscription end date
- `status` - 'active', 'expired', 'suspended'
- `auto_renew` - Boolean for auto-renewal

### Payments Table
- `id` - Primary key
- `user_id` - Foreign key to users
- `amount` - Payment amount
- `mpesa_receipt_number` - M-Pesa receipt
- `phone_number` - Payment phone number
- `status` - 'pending', 'completed', 'failed'
- `type` - Payment type
- `reference_id` - Reference to subscription/invoice

## 🔐 Security Features

- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: bcrypt for secure password storage
- **Input Validation**: Comprehensive validation for all inputs
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS Protection**: Configured cross-origin resource sharing
- **SQL Injection Prevention**: Parameterized queries
- **XSS Protection**: Input sanitization and validation

## 🔄 Automated Jobs

The system includes several automated jobs that run periodically:

### Monthly Billing Job
- Runs on the 1st of every month at 9:00 AM
- Generates invoices for all active postpaid subscriptions
- Sends invoice notifications to customers

### Daily Overdue Check
- Runs daily at 10:00 AM
- Checks for overdue payments
- Sends reminder notifications
- Suspends services for severely overdue accounts

### Weekly Expiry Check
- Runs every Monday at 8:00 AM
- Identifies subscriptions expiring within 7 days
- Sends renewal reminders

### Monthly Cleanup
- Runs on the last day of every month
- Archives old usage logs
- Cleans up expired sessions
- Generates monthly reports

## 📱 M-Pesa Integration

The system integrates with Safaricom's M-Pesa Daraja API for seamless mobile payments:

### Features
- **STK Push**: Customer-initiated payments
- **Payment Callbacks**: Real-time payment notifications
- **Payment Verification**: Query payment status
- **Reconciliation**: Match payments with invoices

### Configuration
1. Register for M-Pesa Daraja API access
2. Obtain Consumer Key and Consumer Secret
3. Configure shortcode and passkey
4. Set up callback URLs for payment notifications

## 🚀 Deployment

### Prerequisites for Production
- VPS or cloud server (minimum 2GB RAM)
- PostgreSQL database
- Domain name with SSL certificate
- M-Pesa Daraja API production credentials

### Environment Setup
1. Set `NODE_ENV=production` in environment variables
2. Configure production database credentials
3. Update M-Pesa environment to 'production'
4. Set up SSL certificates
5. Configure reverse proxy (Nginx recommended)

### Build and Deploy
```bash
# Build frontend for production
cd frontend
npm run build

# Start production server
cd ../backend
npm start
```

### Nginx Configuration Example
```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl;
    server_name yourdomain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    location / {
        root /path/to/frontend/build;
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:5000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

## 🧪 Testing

### Sample Accounts
After running the seed script, you can use these demo accounts:

**Admin Account:**
- Email: admin@isp.co.ke
- Password: admin123

**Customer Account:**
- Email: customer@isp.co.ke  
- Password: customer123

### Testing M-Pesa Payments
Use Safaricom's test phone number for sandbox testing:
- Phone: 254708374149
- Follow the simulation prompts in the sandbox environment

## 📊 Monitoring and Analytics

The system provides comprehensive analytics and reporting:

### Customer Analytics
- Active subscribers count
- Revenue metrics
- Plan popularity
- Usage statistics

### Financial Reports
- Monthly revenue reports
- Payment success rates
- Outstanding balances
- Churn analysis

### System Health
- API response times
- Database performance
- Error tracking
- Uptime monitoring

## 🔧 Customization

### Adding New Payment Methods
1. Create new payment service in `backend/services/`
2. Update payment routes to handle new method
3. Add frontend payment options
4. Update database schema if needed

### Custom Plan Features
1. Extend `plans` table with new columns
2. Update Plan model with new methods
3. Modify frontend plan display
4. Update billing logic for new features

### Branding Customization
1. Update `frontend/src/theme.js` for colors and typography
2. Replace logo files in `frontend/public/`
3. Modify email templates in `backend/templates/`
4. Update company information in configuration

## 🆘 Troubleshooting

### Common Issues

**Database Connection Errors:**
- Verify PostgreSQL is running
- Check database credentials in configuration
- Ensure database exists and user has proper permissions

**M-Pesa Payment Failures:**
- Verify API credentials are correct
- Check if using correct environment (sandbox/production)
- Ensure callback URLs are accessible
- Check phone number format

**Frontend Build Errors:**
- Clear node_modules and reinstall dependencies
- Check for version conflicts
- Verify environment variables are set

**Authentication Issues:**
- Check JWT secret configuration
- Verify token expiration settings
- Clear browser localStorage if tokens are corrupted

### Getting Help
1. Check the logs in `backend/logs/` directory
2. Enable debug mode by setting `DEBUG=true` in environment
3. Review API responses in browser developer tools
4. Check database logs for query errors

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📞 Support

For support and questions:
- Email: support@yourcompany.com
- Documentation: [Project Wiki](link-to-wiki)
- Issues: [GitHub Issues](link-to-issues)

---

Built with ❤️ for Kenyan ISP startups
