# HoKinhDoanh Backend - Express/Node.js API Server

## 🚀 Overview
This is a production-ready backend server for business management (Ho Kinh Doanh) with optimized reporting, tax calculation, and caching.

**Status**: ✅ Fully Functional & Type-Safe (TypeScript)

## 📦 Project Structure

```
hokinhdoanh-backend/
├── controllers/           # Express route handlers
│   ├── authController.ts
│   ├── productController.ts
│   ├── reportController.ts
│   └── transactionController.ts
├── middleware/            # Express middleware
│   └── auth.ts           # JWT authentication
├── models/               # Data models
│   ├── Product.ts
│   └── Transaction.ts
├── routes/               # API route definitions
│   ├── authRoutes.ts
│   ├── productRoutes.ts
│   ├── reportRoutes.ts
│   └── transactionRoutes.ts
├── services/             # Business logic & utilities
│   ├── cacheService.ts   # Redis caching
│   ├── databaseService.ts # DB queries
│   ├── productService.ts
│   ├── reportService.ts
│   ├── transactionService.ts
│   └── userService.ts
├── validations/          # Input validation (Zod)
│   └── productValidation.ts
├── frontend-integration/ # React components (reference only)
│   ├── App.tsx
│   ├── components/
│   ├── hooks/
│   └── services/
├── server.ts             # Express app setup
├── auth.ts               # Authentication logic
├── db.ts                 # Database connection
├── tax.ts                # Tax calculation logic
├── package.json
├── tsconfig.json
└── README.md
```

## 🛠️ Setup & Installation

### Prerequisites
- Node.js 16+ (v20 recommended)
- npm or yarn
- PostgreSQL (for database)
- Redis (optional, for caching)
- Docker (optional, for Redis)

### Installation Steps

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env with your settings

# 3. (Optional) Start Redis with Docker
docker run -d --name redis -p 6379:6379 redis:7

# 4. Run database migrations (if applicable)
npm run migrate

# 5. Start development server
npm run dev
# Server runs on http://localhost:4000
```

## 🚀 Running the Server

### Development
```bash
npm run dev
# Uses nodemon for hot-reload
# Watches for changes in *.ts files
```

### Production Build
```bash
npm run build
# Compiles TypeScript to dist/
node dist/server.js
```

### Type Checking
```bash
npx tsc --noEmit
# Verifies no TypeScript errors
```

## 📡 API Endpoints

### Dashboard (Optimized with Promise.all)
```
GET /reports/dashboard
Authorization: Bearer {JWT_TOKEN}
Response: { summary: { annualRevenue, netRevenue, currentMonthRevenue, taxThisMonth, taxRate }, notes }
```

### Revenue Report (Redis Cached)
```
GET /reports/revenue?period=current
GET /reports/revenue?period=2025-10
Response: { source: "cache" | "database", data: { period, grossRevenue, netRevenue } }
```

### Monthly Tax
```
GET /reports/tax
Response: { month, annualRevenueCheck, monthRevenue, businessType, taxDetails }
```

### Sales Report
```
GET /reports/sales
Response: { totalRecords, details: [...] }
```

### Calculate Tax (Manual)
```
POST /calculate-tax
Body: { revenue, businessType, annualRevenue }
Response: { taxRate, taxAmount, note }
```

## 🔒 Authentication
All protected endpoints require JWT token:
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Token stored in `localStorage` (frontend) with key `authToken`.

## 💾 Database Services

### getUserProfile
```typescript
const profile = await getUserProfile(userId);
// Returns: { businessType: string }
```

### calculateTotalRevenue
```typescript
const total = await calculateTotalRevenue(userId, startDate, endDate);
// Returns: number (sum of transactions)
```

### getNetRevenue
```typescript
const net = await getNetRevenue(userId);
// Returns: number (from start of year)
```

### getDetailedSalesData
```typescript
const sales = await getDetailedSalesData(userId);
// Returns: TransactionRecord[]
```

## ⚡ Performance Features

1. **Promise.all** on Dashboard endpoint
   - Fetches all dashboard data in parallel
   - Single request instead of multiple

2. **Redis Caching** on Revenue Reports
   - Closed periods cached for 24 hours
   - Current year fetched from database (live)

3. **Exponential Backoff Retry Logic**
   - Automatic retries on network errors
   - Delays: 1s, 2s, 4s (max 3 attempts)

4. **Error Handling**
   - Try-catch in all database queries
   - Safe defaults (returns 0 on error)
   - User-friendly error messages

## 🧪 Testing

```bash
# Run tests (if configured)
npm test

# Test specific endpoint
curl -H "Authorization: Bearer TOKEN" http://localhost:4000/reports/dashboard
```

## 📚 Frontend Integration

**React components are in `frontend-integration/` for reference.**

To use in your React app:
1. Create separate React project: `npx create-react-app my-app`
2. Copy files: `cp -r frontend-integration/* my-app/src/`
3. Install deps: `npm install react-router-dom axios`
4. Set `REACT_APP_API_URL=http://localhost:4000`
5. Run: `npm start`

See `FRONTEND_SETUP.md` for detailed instructions.

## 🔧 Configuration

### Environment Variables (.env)
```
PORT=4000
NODE_ENV=development
DATABASE_URL=postgres://user:pass@localhost:5432/hokinhdoanh
JWT_SECRET=your-secret-key
REDIS_URL=redis://localhost:6379
```

### Tax Configuration
In `tax.ts`:
```typescript
const TAX_RATES = {
    'Trade': 0.01,        // 1%
    'Service': 0.05,      // 5%
    'Production': 0.03,   // 3%
};
const REVENUE_THRESHOLD = 200_000_000; // 200 million VND
```

## 📖 Key Files Explained

### `server.ts`
- Express app initialization
- Route registration
- Middleware setup (CORS, JSON parsing)
- Redis connection
- Server startup

### `middleware/auth.ts`
- JWT token verification
- User context injection
- Protected route guard

### `services/cacheService.ts`
- Redis client wrapper
- Cache get/set/delete operations
- TTL management
- Connection pooling

### `services/databaseService.ts`
- TypeORM query builders
- Transaction aggregations
- Date range filtering
- Error handling

### `tax.ts`
- Tax calculation logic
- Revenue threshold checks
- Tax rate lookup by business type
- Return calculation

## 🐛 Debugging

### Enable verbose logging
```typescript
// In server.ts
if (process.env.DEBUG === 'true') {
  console.log('Request:', req.method, req.path);
}
```

### Check Redis connection
```bash
docker exec -it redis redis-cli ping
# Expected: PONG
```

### Monitor API calls
```bash
curl -H "Authorization: Bearer TOKEN" http://localhost:4000/reports/dashboard | jq
```

## 📋 TypeScript Configuration

Backend uses strict TypeScript:
- `strict: true` - All type checks enabled
- `noImplicitAny: true` - Explicit types required
- `esModuleInterop: true` - CJS/ESM interoperability
- Excludes: `node_modules`, `frontend-integration`, `dist`

## 🚢 Deployment

### Heroku
```bash
git push heroku main
heroku logs --tail
```

### AWS Lambda
```bash
npm run build
# Package dist/ folder
```

### Docker
```dockerfile
FROM node:20
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
CMD ["node", "dist/server.js"]
```

## 📝 License
MIT

## 👥 Support
For issues or questions, please refer to `FRONTEND_INTEGRATION_GUIDE.md` for API documentation.

---

**Last Updated**: December 5, 2025  
**Version**: 1.0.0  
**Status**: Production Ready ✅
