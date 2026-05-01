# Personal Finance Hub

A comprehensive personal finance management application with expense tracking, budget planning, EMI/SIP calculators, tax estimation, and more.

## 🚀 Features

- **Dashboard** - Overview of finances with key metrics
- **Expense Tracking** - Record and categorize expenses
- **Budget Planner** - Set and monitor monthly budgets
- **EMI Calculator** - Calculate loan EMI with various scenarios
- **SIP Calculator** - Plan systematic investment programs
- **Tax Estimator** - Estimate income tax liability
- **Savings Goals** - Track progress toward savings targets
- **Investment Tracking** - Monitor investment portfolio
- **Personal Loans** - Track loan details and payments
- **Bill Reminders** - Set reminders for recurring bills
- **User Authentication** - Secure login/register with password reset

## 🛠 Tech Stack

### Frontend
- **HTML5, CSS3, JavaScript**
- **Vanilla JS (no frameworks)**
- **Chart.js** - Data visualization
- **Tesseract.js** - Text extraction from images
- **XLSX** - Excel file export
- **PDF.js** - PDF handling

### Backend
- **Node.js** with Express
- **SQLite** - Data persistence
- **JWT** - Authentication
- **Bcryptjs** - Password hashing
- **Nodemailer** - Email for password reset

## 📋 Prerequisites

- Node.js 14+ 
- npm
- Email account (Gmail recommended for password reset feature)

## ⚡ Quick Start

### 1. Frontend Setup

```bash
# Navigate to project root
cd PersonalFinanceHub

# Install frontend dependencies
npm install

# Start frontend (port 3000)
npm start
```

Open browser: `http://localhost:3000`

### 2. Backend Setup (in a new terminal)

```bash
# Navigate to backend
cd backend

# Install dependencies
npm install

# Create .env from example
cp .env.example .env

# Configure email in .env (optional for password reset)
# Edit .env with your email settings

# Start backend (port 4000)
npm run dev
```

The API will be available at `http://localhost:4000/api`

## 📝 Environment Variables

### Backend `.env`
```
PORT=4000
NODE_ENV=development
DATABASE_URL=postgresql://username:password@host:5432/database
DB_SSL=true
JWT_SECRET=your_secret_key
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
FRONTEND_URL=http://localhost:3000
```

For Gmail, use [App Password](https://myaccount.google.com/apppasswords) (requires 2FA enabled)

## 🔐 Authentication Flow

### Registration
1. User enters email, name, and password
2. Backend validates and hashes password
3. User data stored in SQLite
4. JWT tokens generated
5. User logged in automatically

### Login
1. User enters email and password
2. Backend verifies credentials
3. Access token (15 min) and refresh token (7 days) generated
4. Tokens stored in browser localStorage

### Password Reset
1. User clicks "Forgot Password?"
2. Enters email address
3. Backend generates reset token
4. Reset email sent with link
5. User clicks link with token
6. Sets new password
7. Reset token invalidated
8. User can login with new password

## 📁 Project Structure

```

## 🌐 Public Deployment (Free Tier)

1. Deploy backend to Render (free) and set backend environment variables.
2. Deploy frontend to Netlify (free).
3. In `index.html`, set `window.PFH_API_BASE` to your Render backend URL:
    - Example: `window.PFH_API_BASE = 'https://your-service.onrender.com/api';`
4. Set backend `FRONTEND_URL` to your Netlify app URL.
5. Verify `GET /api/health`, then test login, registration, data save, and password reset.
PersonalFinanceHub/
├── index.html                 # Main HTML
├── package.json              # Frontend dependencies
├── assets/
│   └── icons/               # App icons
├── src/
│   ├── app.js              # Main app logic & routing
│   ├── modules/            # Feature modules
│   │   ├── dashboard.js
│   │   ├── expenses.js
│   │   ├── budget.js
│   │   ├── emi.js
│   │   ├── forgot-password.js
│   │   └── ...
│   ├── styles/
│   │   ├── main.css        # Global styles
│   │   └── components.css  # Component styles
│   └── utils/
│       ├── api.js          # Backend API client
│       ├── helpers.js      # Utility functions
│       └── storage.js      # LocalStorage wrapper
└── backend/                 # Node.js backend
    ├── src/
    │   ├── server.js       # Express app
    │   ├── config/         # Configuration
    │   ├── routes/
    │   │   └── auth.js    # Auth endpoints
    │   ├── middleware/     # Express middleware
    │   └── utils/          # Utilities
    ├── package.json
    ├── .env               # Environment variables
    └── README.md          # Backend setup guide
```

## 🔌 API Endpoints

### Auth Endpoints
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get user profile (requires auth)

All endpoints except health check return JSON.

## 🧪 Testing Features

### Without Backend
The frontend can work with localStorage-based auth for testing features without setting up the backend.

### With Backend
Full production-ready setup with email password reset, secure tokens, and persistent database.

## 🐛 Troubleshooting

### Frontend Won't Start
```bash
# Check Node version is 14+
node --version

# Clear npm cache
npm cache clean --force

# Reinstall
rm -rf node_modules && npm install
npm start
```

### Backend Port Already in Use
```bash
# Windows
netstat -ano | findstr :4000
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :4000
kill <PID>
```

### Email Not Sending
- Verify SMTP credentials in `.env`
- For Gmail: Use App Password, not regular password
- Check spam/junk folder
- Verify sender email is configured correctly

### Database Issues
```bash
# Reset database
rm backend/data/finance.db

# Restart backend
npm run dev
```

## 🔒 Security Notes

- Passwords are hashed with bcryptjs (10 rounds)
- JWT tokens used for API authentication
- Password reset tokens expire after 1 hour
- Sensitive data stored server-side in SQLite
- CORS enabled only for frontend localhost
- Never commit `.env` file with credentials

## 📚 Documentation

- [Backend README](./backend/README.md) - Detailed backend setup
- [Frontend Architecture](./src/modules/architecture.js) - App structure
- [API Endpoints](./src/modules/api-endpoints.js) - Available APIs

## 📄 License

This project is for educational purposes.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## ✨ Future Enhancements

- [ ] Multi-language support
- [ ] Mobile app version
- [ ] Bank account integration
- [ ] Advanced reporting
- [ ] Recurring transaction automation
- [ ] Budget alerts and notifications
- [ ] Data export/import
- [ ] Collaborative budgeting (families)
- [ ] Multi-currency support
- [ ] Investment recommendations

---

**Happy Financial Planning! 💰**
