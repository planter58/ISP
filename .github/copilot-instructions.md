<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# ISP Billing System - Copilot Instructions

This is a full-stack ISP billing system for a Kenyan startup with the following architecture:

## Tech Stack
- **Backend**: Node.js with Express.js, PostgreSQL database
- **Frontend**: React with Material-UI for responsive design
- **Payments**: M-Pesa integration via Daraja API
- **Authentication**: JWT-based auth with bcrypt password hashing

## Project Structure
- `/backend` - Express.js API server
- `/frontend` - React SPA
- `/database` - PostgreSQL schemas and migrations

## Key Features
- Customer management and authentication
- Internet plan subscriptions (prepaid/postpaid)
- Bandwidth usage tracking and billing
- M-Pesa payment integration
- Invoice generation and payment records
- Admin dashboard for ISP management
- Customer portal for account management

## Code Style Guidelines
- Use ES6+ features and async/await
- Follow RESTful API conventions
- Implement proper error handling and validation
- Use environment variables for configuration
- Add comprehensive comments for complex business logic
- Follow React hooks patterns and functional components

## Security Considerations
- Validate all inputs server-side
- Use parameterized queries to prevent SQL injection
- Implement rate limiting on API endpoints
- Secure M-Pesa API credentials
- Hash passwords with bcrypt
- Use HTTPS in production
