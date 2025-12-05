# 🚀 Frontend-Backend Integration Guide
## Tối ưu hóa Hiệu suất, Bảo mật, và Tính đúng đắc của Dữ liệu

---

## 📋 Mục lục
1. [Kiến trúc tổng quan](#kiến-trúc-tổng-quan)
2. [API Endpoints](#api-endpoints)
3. [Tích hợp Dashboard](#1-tích-hợp-dashboardtsx)
4. [Tích hợp Revenue Report](#2-tích-hợp-reportpagetsx)
5. [API Client & Hooks](#api-client--hooks)
6. [Best Practices](#best-practices)
7. [Troubleshooting](#troubleshooting)

---

## 🏗️ Kiến trúc tổng quan

```
Frontend (React)
├── Components
│   ├── Dashboard.tsx (KPI display, real-time + cached)
│   ├── ReportPage.tsx (Period-based reports with cache awareness)
│   └── ...
├── Hooks
│   └── useApi.ts (useDashboard, useRevenueReport, useCachedData)
└── Services
    └── apiClient.ts (HTTP client with JWT, retry, error handling)

Backend (Express/Node.ts)
├── Routes
│   ├── /reports/dashboard (GET - Promise.all optimized)
│   ├── /reports/revenue (GET - Redis cached)
│   ├── /reports/tax (GET - Monthly tax calculation)
│   └── /reports/sales (GET - Detailed sales data)
├── Controllers
│   └── reportController.ts
├── Services
│   ├── databaseService.ts (DB queries with error handling)
│   ├── cacheService.ts (Redis client)
│   └── databaseService.ts (Tax calculation)
└── Middleware
    └── auth.ts (JWT validation)
```

---

## 📡 API Endpoints

### 1. **GET /reports/dashboard** ✨ Most Optimized
**Tối ưu hóa**: Promise.all trên backend để lấy ALL dữ liệu dashboard trong 1 request.

**Request**:
```bash
GET http://localhost:4000/reports/dashboard
Authorization: Bearer {JWT_TOKEN}
```

**Response** (200 OK):
```json
{
  "data": {
    "summary": {
      "annualRevenue": 5000000000,
      "netRevenue": 4000000000,
      "currentMonthRevenue": 400000000,
      "taxThisMonth": 4000000,
      "taxRate": 0.01
    },
    "notes": "Dữ liệu được lấy và tính toán song song thành công."
  }
}
```

**Mục đích**: Hiển thị KPIs tổng quan — doanh thu, lợi nhuận, thuế.

---

### 2. **GET /reports/revenue?period={period}** 🔄 Cache-Optimized
**Tối ưu hóa**: Redis cache cho báo cáo của các kỳ đã đóng. Kỳ hiện tại từ DB.

**Request**:
```bash
# Current year
GET http://localhost:4000/reports/revenue?period=current

# Specific month (YYYY-MM format)
GET http://localhost:4000/reports/revenue?period=2025-10
```

**Response** (200 OK):
```json
{
  "source": "cache",
  "data": {
    "period": "10/2025",
    "grossRevenue": 2000000000,
    "netRevenue": 1600000000
  }
}
```

**Cache behavior**:
- `period=current` → Database (live data)
- `period=2025-10` (past month) → Redis Cache (24-hour TTL)

---

### 3. **GET /reports/tax** 📊 Tax Calculation
**Request**:
```bash
GET http://localhost:4000/reports/tax
```

**Response** (200 OK):
```json
{
  "month": 12,
  "annualRevenueCheck": 5000000000,
  "monthRevenue": 400000000,
  "businessType": "Trade",
  "taxDetails": {
    "taxRate": 0.01,
    "taxAmount": 4000000,
    "note": "Thuế suất áp dụng: 1%"
  }
}
```

---

### 4. **GET /reports/sales** 📋 Sales Details
**Request**:
```bash
GET http://localhost:4000/reports/sales
```

**Response** (200 OK):
```json
{
  "totalRecords": 150,
  "details": [
    {
      "id": 1,
      "product_name": "Laptop Dell",
      "amount": 25000000,
      "date": "2025-12-01",
      "type": "sale"
    },
    ...
  ]
}
```

---

## 1️⃣ Tích hợp Dashboard.tsx

### File: `Dashboard.tsx`

**Features**:
- ✅ Hiển thị 4 KPI cards (Annual Revenue, Net Revenue, Monthly Revenue, Tax)
- ✅ Real-time vs cached data indicator (⚡ vs 🔄)
- ✅ Auto-refresh option (every 5 minutes)
- ✅ Error handling & retry button
- ✅ Loading states

### Code Implementation

```typescript
import React, { useState } from 'react';
import { useDashboard } from '../hooks/useApi';

const Dashboard: React.FC = () => {
  const { data, loading, error, source, refetch } = useDashboard();
  const [autoRefresh, setAutoRefresh] = useState(false);

  // Auto-refresh every 5 minutes
  React.useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(refetch, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, [autoRefresh, refetch]);

  // Render KPI cards
  if (data) {
    const { summary } = data;
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <KPICard
          title="Annual Revenue"
          value={summary.annualRevenue}
          unit="VNĐ"
        />
        <KPICard
          title="Net Revenue"
          value={summary.netRevenue}
          unit="VNĐ"
        />
        <KPICard
          title="Current Month Revenue"
          value={summary.currentMonthRevenue}
          unit="VNĐ"
        />
        <KPICard
          title="Tax This Month"
          value={summary.taxThisMonth}
          unit="VNĐ"
        />
      </div>
    );
  }

  return <div>Loading...</div>;
};

export default Dashboard;
```

---

## 2️⃣ Tích hợp ReportPage.tsx

### File: `ReportPage.tsx`

**Features**:
- ✅ Period selector (current year + last 12 months)
- ✅ Cache source display (⚡ Redis vs 🔄 Database)
- ✅ Gross Revenue & Net Revenue cards
- ✅ Profit Margin calculation
- ✅ Export to CSV

### Code Implementation

```typescript
import React, { useState } from 'react';
import { useRevenueReport } from '../hooks/useApi';

const ReportPage: React.FC = () => {
  const [selectedPeriod, setSelectedPeriod] = useState('current');
  const { data, loading, error, source, refetch } = useRevenueReport(selectedPeriod);

  if (data) {
    const profitMargin = data.grossRevenue > 0
      ? ((data.netRevenue / data.grossRevenue) * 100).toFixed(2)
      : '0';

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Gross Revenue */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3>Gross Revenue</h3>
          <p className="text-4xl font-bold">
            {data.grossRevenue.toLocaleString('vi-VN')}
          </p>
          <p className="text-sm text-gray-600 mt-2">Period: {data.period}</p>
        </div>

        {/* Net Revenue */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h3>Net Revenue</h3>
          <p className="text-4xl font-bold">
            {data.netRevenue.toLocaleString('vi-VN')}
          </p>
          <p className="text-sm text-gray-600 mt-2">Period: {data.period}</p>
        </div>

        {/* Profit Margin */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-6 rounded-lg col-span-2">
          <h3>Profit Margin: <strong>{profitMargin}%</strong></h3>
        </div>

        {/* Cache Indicator */}
        {source && (
          <div className={`px-3 py-1 rounded text-xs font-medium ${
            source === 'cache' ? 'bg-green-100 text-green-800' : 'bg-blue-100 text-blue-800'
          }`}>
            {source === 'cache' ? '⚡ From Cache' : '🔄 Live Data'}
          </div>
        )}
      </div>
    );
  }

  return <div>Loading...</div>;
};

export default ReportPage;
```

---

## 🔌 API Client & Hooks

### File: `services/apiClient.ts`

```typescript
class ApiClient {
  private baseURL: string;
  private token: string | null = null;

  // Retry logic (exponential backoff)
  async get<T>(endpoint: string, options?: { retries?: number }) {
    for (let attempt = 0; attempt < (options?.retries ?? 3); attempt++) {
      try {
        const response = await fetch(`${this.baseURL}${endpoint}`, {
          headers: this.getHeaders(),
        });
        return await response.json() as T;
      } catch (error) {
        if (attempt < (options?.retries ?? 3) - 1) {
          await delay(Math.pow(2, attempt) * 1000); // Exponential backoff
        }
      }
    }
  }

  private getHeaders() {
    return {
      'Content-Type': 'application/json',
      ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
    };
  }
}
```

### File: `hooks/useApi.ts`

```typescript
// useDashboard hook
export function useDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    try {
      const response = await fetchDashboard();
      setData(response.data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, []);

  return { data, loading, error, refetch: loadDashboard };
}
```

---

## 🛡️ Best Practices

### 1. **Authentication & Security**
```typescript
// ✅ Always include JWT in Authorization header
headers['Authorization'] = `Bearer ${token}`;

// ✅ Store token in httpOnly cookie if possible
localStorage.setItem('authToken', token); // or use cookie

// ✅ Validate token expiration
if (isTokenExpired(token)) {
  refreshToken();
}
```

### 2. **Error Handling**
```typescript
try {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return await response.json();
} catch (error) {
  // Retry with exponential backoff
  // Or show user-friendly error message
  console.error(error);
}
```

### 3. **Caching Strategy**
```typescript
// ✅ Client-side cache (localStorage) for 5 minutes
// ✅ Redis cache (server) for 24 hours on past periods
// ✅ Always show cache source to user (⚡ vs 🔄)

const isCached = source === 'cache';
const cacheIndicator = isCached ? '⚡ Cached' : '🔄 Live';
```

### 4. **Performance Optimization**
```typescript
// ✅ Use Promise.all on backend to fetch multiple data in parallel
// ✅ Implement debouncing for search/filter inputs
// ✅ Use useCallback & useMemo to prevent unnecessary re-renders
// ✅ Lazy load components/routes
```

### 5. **Data Validation**
```typescript
// ✅ Validate response structure before using
interface DashboardData {
  summary: {
    annualRevenue: number;
    netRevenue: number;
    taxThisMonth: number;
    taxRate: number;
  };
}

// ✅ Handle missing/null values gracefully
const annualRevenue = data?.summary?.annualRevenue ?? 0;
```

---

## 🔧 Troubleshooting

### Issue: "Cannot find module 'react'"
**Solution**: Install React in your project
```bash
npm install react react-dom
npm install --save-dev @types/react @types/react-dom
```

### Issue: CORS errors when calling backend
**Solution**: Ensure backend has CORS enabled
```typescript
// backend: server.ts
app.use(cors());
```

### Issue: Stale data displayed (not reflecting latest changes)
**Solution**: Use `refetch()` button or auto-refresh
```typescript
const { refetch } = useDashboard();
// Call refetch() after data mutations
```

### Issue: Cache not working
**Solution**: Verify Redis is running
```bash
docker exec -it redis redis-cli ping
# Expected: PONG
```

---

## 📌 Summary

| Feature | Backend | Frontend | Optimization |
|---------|---------|----------|--------------|
| Dashboard | `/reports/dashboard` | `useDashboard()` | Promise.all |
| Revenue Report | `/reports/revenue?period=...` | `useRevenueReport()` | Redis Cache (24h) |
| Tax Calculation | `/reports/tax` | Custom hook | Parallel queries |
| Sales Details | `/reports/sales` | Custom hook | Pagination (optional) |

**Key Takeaways**:
1. ✅ Always use JWT for authentication
2. ✅ Implement retry logic with exponential backoff
3. ✅ Show cache source to user (transparency)
4. ✅ Use Promise.all for parallel data fetching
5. ✅ Validate response data before rendering
6. ✅ Handle errors gracefully with user-friendly messages
7. ✅ Implement auto-refresh for real-time data

---

**Created**: December 5, 2025
**Version**: 1.0
**Team**: HKD Backend & Frontend Integration
