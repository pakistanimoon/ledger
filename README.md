
# Ledger Management System
A complete ledger management system with user authentication and database storage.

## 🚀 Features

### 🔐 Authentication System
- Secure login/logout functionality
- JWT token-based authentication
- Password hashing with bcrypt
- Protected API routes
- Session management
- Multi-user support with role-based access

### 📚 Account Management
- Create, edit, delete accounts
- Search by name or phone
- Balance tracking
- Transaction history

### 💰 Transaction Management
- Add/edit/delete transactions
- Debit and credit entries
- Automatic balance calculation
- Date-wise tracking
- Urdu text support

### 📝 Activity Logs
- Complete audit trail
- All actions logged with timestamps
- User attribution for each action

### 💾 Permanent Storage
- PostgreSQL database
- All data persists permanently
- No data loss on browser close
- Backup and restore capable
- Multi-device access

## 📋 Prerequisites

- Node.js (v14 or higher)
- PostgreSQL (v12 or higher)
- npm or yarn

## 🛠️ Installation

### 1. Install PostgreSQL

**Windows:**
- Download from: https://www.postgresql.org/download/windows/
- Run installer and set password for 'postgres' user

**Mac:**
```bash
brew install postgresql
brew services start postgresql
```

**Linux (Ubuntu/Debian):**
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
```

### 2. Create Database

```bash
# Login to PostgreSQL
psql -U postgres

# Create database
CREATE DATABASE ledger_db;

# Exit
\\q
```

### 3. Setup Backend

```bash
cd backend
npm install

# Create .env file with your settings
cp .env.example .env

# Edit .env file with your database credentials
# Then run migrations
npm run migrate

# Start backend server
npm start
```

Backend will run on: http://localhost:5000

### 4. Setup Frontend

```bash
cd frontend
npm install
npm start
```

Frontend will run on: http://localhost:3000

## 🔑 Default Login Credentials

**Username:** admin  
**Password:** admin123

⚠️ **IMPORTANT:** Change the default password immediately after first login!

## 📁 Project Structure

```
ledger-system/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── database.js
│   │   ├── middleware/
│   │   │   └── auth.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── accounts.js
│   │   │   ├── transactions.js
│   │   │   └── logs.js
│   │   └── server.js
│   ├── migrations/
│   │   └── 001_initial_schema.sql
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.js
│   │   │   └── LedgerApp.js
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   └── package.json
└── README.md
```

## 🔧 Configuration

### Backend Environment Variables (.env)

```
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=ledger_db
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
NODE_ENV=development
```

### API Endpoints

**Authentication:**
- POST /api/auth/login - Login
- POST /api/auth/logout - Logout
- POST /api/auth/register - Register new user (admin only)
- GET /api/auth/me - Get current user

**Accounts:**
- GET /api/accounts - Get all accounts
- POST /api/accounts - Create account
- PUT /api/accounts/:id - Update account
- DELETE /api/accounts/:id - Delete account

**Transactions:**
- GET /api/transactions/:accountId - Get transactions for account
- POST /api/transactions - Create transaction
- PUT /api/transactions/:id - Update transaction
- DELETE /api/transactions/:id - Delete transaction

**Logs:**
- GET /api/logs - Get activity logs

## 🔐 Security Features

- Password hashing with bcrypt
- JWT token authentication
- Protected API routes
- SQL injection prevention
- XSS protection
- CORS configuration
- Environment variables for secrets

## 📊 Database Schema

### Users Table
- id, username, password_hash, full_name, role, created_at

### Accounts Table
- id, name, phone, address, user_id, created_at, updated_at

### Transactions Table
- id, account_id, date, description, debit, credit, user_id, created_at

### Activity Logs Table
- id, user_id, action, details, created_at

## 🚀 Production Deployment

### Option 1: VPS (DigitalOcean, AWS, etc.)
1. Setup PostgreSQL on server
2. Clone repository
3. Configure environment variables
4. Run migrations
5. Use PM2 for process management
6. Setup Nginx as reverse proxy
7. Enable SSL with Let's Encrypt

### Option 2: Heroku
1. Create Heroku app
2. Add PostgreSQL addon
3. Set environment variables
4. Deploy backend and frontend

### Option 3: Docker
Docker configuration files included in project.

## 🔄 Backup & Restore

### Backup Database
```bash
pg_dump -U postgres ledger_db > backup.sql
```

### Restore Database
```bash
psql -U postgres ledger_db < backup.sql
```

## 👥 User Management

To add new users, login as admin and use the user management interface, or use SQL:

```sql
-- Add new user
INSERT INTO users (username, password_hash, full_name, role)
VALUES ('username', '$2b$10$...', 'Full Name', 'user');
```

## 🆘 Troubleshooting

**Cannot connect to database:**
- Check PostgreSQL is running
- Verify credentials in .env
- Check firewall settings

**Port already in use:**
- Change PORT in backend .env
- Change PORT in frontend package.json proxy

**Token expired:**
- Login again to get new token

## 📞 Support

For issues or questions, contact your system administrator.

## 📝 License

Open Source - Personal Use Only