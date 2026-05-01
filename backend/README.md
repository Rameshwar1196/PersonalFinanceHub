# Personal Finance Hub - Backend Setup Guide

## Prerequisites
- Node.js 14+ (matches Node 14 compatibility per project standards)
- npm

## Installation

1. Navigate to the backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file (copy from `.env.example`):
```bash
cp .env.example .env
```

4. Configure your email service in `.env`:

### Gmail Setup
1. Enable 2-factor authentication on your Gmail account
2. Create an App Password:
   - Go to https://myaccount.google.com/apppasswords
   - Select "Mail" and "Windows Computer" (or your device)
   - Generate an app password
3. Copy the 16-character password to `SMTP_PASSWORD` in `.env`

### Other Email Providers
You can use any SMTP-compatible email service by updating:
- `SMTP_HOST` (e.g., smtp.outlook.com for Outlook)
- `SMTP_PORT` (usually 587 for TLS or 465 for SSL)
- `SMTP_USER` and `SMTP_PASSWORD`

## Running the Backend

### Development Mode (with auto-reload)
```bash
npm run dev
```

The server will start on `http://localhost:4000`

### Production Mode
```bash
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password with token
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get user profile

### Database
The backend uses PostgreSQL for data storage. Set `DATABASE_URL` in `.env`.
Tables are created automatically at startup if they do not exist.

### Security Features
- Bcryptjs for password hashing (10 salt rounds)
- JWT for authentication tokens
- CORS enabled for frontend communication
- Password reset tokens with 1-hour expiration
- Secure token hashing using SHA-256

## API Response Format

Success Response:
```json
{
  "accessToken": "eyJ...",
  "refreshToken": "eyJ...",
  "userId": "uuid",
  "email": "user@example.com",
  "name": "User Name",
  "expiresIn": 900
}
```

Error Response:
```json
{
  "error": "Error message"
}
```

## Running Frontend and Backend Together

From the root directory, run frontend on port 3000:
```bash
npm start
```

From `backend/` directory in another terminal, run backend on port 4000:
```bash
npm run dev
```

## Frontend Configuration

The frontend API service (`src/utils/api.js`) connects to:
- `http://localhost:4000/api` (development)

For production, set `window.PFH_API_BASE` in `index.html` to your deployed backend URL, for example:

```html
<script>
  window.PFH_API_BASE = 'https://your-service.onrender.com/api';
</script>
```

This is configurable via the `API_BASE` variable in the API service.

## Testing Password Reset Flow

1. Register a user
2. Click "Forgot your password?" on the login screen
3. Enter the email
4. Check email for reset link (or console if email service not configured)
5. Click the link or copy the token
6. Enter new password and submit
7. Login with the new password

## Troubleshooting

### Email not sending
- Check `.env` configuration
- Verify Gmail app password is correct
- Check console for error messages
- Ensure 2FA is enabled for Gmail

### Database errors
- Verify `DATABASE_URL` and `DB_SSL` in `.env`
- Confirm your hosted Postgres instance allows inbound connections
- Check backend startup logs for table initialization errors

### CORS errors
- Verify `FRONTEND_URL` matches your frontend address
- Check browser console for specific CORS error

### Port already in use
- Change `PORT` in `.env`
- Or kill the process using port 4000:
  ```bash
  # Windows
  netstat -ano | findstr :4000
  taskkill /PID <PID> /F
  ```

## Security Notes
- Never commit `.env` with real credentials to version control
- Change `JWT_SECRET` in production
- Use environment variables for all sensitive data
- Keep sensitive tokens secure (access token ≠ refresh token)
- Implement rate limiting for production use
