/**
 * API Client Service Layer
 * Tập trung xử lý:
 * - Authentication (JWT headers)
 * - Error handling & retry logic
 * - Request/Response interceptors
 * - Type safety với TypeScript
 */

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000';

// ============== TYPES ==============
export interface ApiResponse<T> {
    data: T;
    source?: 'cache' | 'database';
    message?: string;
    errors?: Record<string, string[]>;
}

export interface DashboardData {
    summary: {
        annualRevenue: number;
        netRevenue: number;
        currentMonthRevenue: number;
        taxThisMonth: number;
        taxRate: number; // in %
    };
    notes: string;
}

export interface ReportData {
    period: string;
    grossRevenue: number;
    netRevenue: number;
}

// ============== API CLIENT ==============
class ApiClient {
    private baseURL: string;
    private token: string | null = null;

    constructor(baseURL: string) {
        this.baseURL = baseURL;
        this.loadToken();
    }

    /**
     * Load JWT token từ localStorage (hoặc sessionStorage)
     */
    private loadToken(): void {
        this.token = localStorage.getItem('authToken') || null;
    }

    /**
     * Set token sau khi login
     */
    public setToken(token: string): void {
        this.token = token;
        localStorage.setItem('authToken', token);
    }

    /**
     * Clear token khi logout
     */
    public clearToken(): void {
        this.token = null;
        localStorage.removeItem('authToken');
    }

    /**
     * Generic GET request với retry logic và error handling
     */
    async get<T>(endpoint: string, options?: { retries?: number; timeout?: number }): Promise<T> {
        const maxRetries = options?.retries ?? 3;
        const timeout = options?.timeout ?? 10000;
        let lastError: Error | null = null;

        for (let attempt = 0; attempt < maxRetries; attempt++) {
            try {
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), timeout);

                const response = await fetch(`${this.baseURL}${endpoint}`, {
                    method: 'GET',
                    headers: this.getHeaders(),
                    signal: controller.signal,
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }

                const data = (await response.json()) as T;
                return data;
            } catch (error) {
                lastError = error instanceof Error ? error : new Error(String(error));
                console.warn(`Attempt ${attempt + 1}/${maxRetries} failed for GET ${endpoint}:`, lastError.message);

                // Retry delay (exponential backoff)
                if (attempt < maxRetries - 1) {
                    await this.delay(Math.pow(2, attempt) * 1000);
                }
            }
        }

        throw lastError || new Error(`Failed to fetch ${endpoint} after ${maxRetries} retries`);
    }

    /**
     * Generic POST request
     */
    async post<T>(endpoint: string, body: Record<string, any>): Promise<T> {
        try {
            const response = await fetch(`${this.baseURL}${endpoint}`, {
                method: 'POST',
                headers: this.getHeaders(),
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return (await response.json()) as T;
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            console.error(`POST ${endpoint} failed:`, message);
            throw error;
        }
    }

    /**
     * Build HTTP headers dengan JWT token
     */
    private getHeaders(): Record<string, string> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };

        if (this.token) {
            headers['Authorization'] = `Bearer ${this.token}`;
        }

        return headers;
    }

    /**
     * Helper: delay cho retry logic
     */
    private delay(ms: number): Promise<void> {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
}

// Export singleton instance
export const apiClient = new ApiClient(API_BASE_URL);

// ============== API METHODS (Specific to this backend) ==============

/**
 * Lấy dữ liệu Dashboard tối ưu (Promise.all trên backend)
 */
export async function fetchDashboard(): Promise<ApiResponse<DashboardData>> {
    return apiClient.get<ApiResponse<DashboardData>>('/reports/dashboard', { retries: 3 });
}

/**
 * Lấy báo cáo doanh thu (có cache support)
 * @param period - 'current' hoặc tháng cụ thể (ví dụ: '2025-10')
 */
export async function fetchRevenueReport(period: string = 'current'): Promise<ApiResponse<ReportData>> {
    return apiClient.get<ApiResponse<ReportData>>(`/reports/revenue?period=${encodeURIComponent(period)}`, {
        retries: 2,
    });
}

/**
 * Lấy báo cáo thuế hàng tháng
 */
export async function fetchMonthlyTax(): Promise<any> {
    return apiClient.get<any>('/reports/tax', { retries: 2 });
}

/**
 * Lấy báo cáo bán hàng chi tiết
 */
export async function fetchSalesReport(): Promise<any> {
    return apiClient.get<any>('/reports/sales', { retries: 2 });
}

/**
 * Tính thuế (POST endpoint)
 */
export async function calculateTax(
    revenue: number,
    businessType: string,
    annualRevenue: number
): Promise<any> {
    return apiClient.post('/calculate-tax', {
        revenue,
        businessType,
        annualRevenue,
    });
}
