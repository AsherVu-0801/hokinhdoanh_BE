import { createClient, RedisClientType } from 'redis';

// Thay đổi client dựa trên cấu hình Redis của bạn
export const redisClient: RedisClientType = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379',
});

redisClient.on('error', (err: any) => console.log('Redis Client Error', err));

// Kết nối đến Redis khi server khởi động (an toàn với trạng thái kết nối hiện tại)
export async function connectRedis(): Promise<void> {
    try {
        if (!redisClient.isOpen) {
            await redisClient.connect();
            console.log('Redis connected successfully.');
        } else {
            console.log('Redis client already connected.');
        }
    } catch (err) {
        console.log('Failed to connect to Redis:', err);
    }
}

/**
 * Lấy dữ liệu từ Cache
 * @param key Khóa cache (reportKey)
 * @returns Chuỗi JSON hoặc null
 */
export async function getCache(key: string): Promise<string | null> {
    try {
        if (!redisClient.isOpen) {
            // best-effort connect
            await connectRedis();
        }
        const data = await redisClient.get(key);
        return data;
    } catch (e) {
        console.error('Error fetching cache:', e);
        return null;
    }
}

/**
 * Lưu dữ liệu vào Cache
 * @param key Khóa cache
 * @param data Dữ liệu cần lưu
 * @param ttl Thời gian hết hạn (Time To Live) tính bằng giây. Mặc định 24 giờ.
 */
export async function setCache(key: string, data: any, ttl: number = 86400): Promise<void> {
    try {
        if (!redisClient.isOpen) {
            await connectRedis();
        }
        const stringData = JSON.stringify(data);
        // Lưu trữ với thời gian sống (EX - seconds)
        // Use set with expiration option or setEx depending on client support
        await redisClient.set(key, stringData, {
            EX: ttl,
        });
    } catch (e) {
        console.error('Error setting cache:', e);
    }
}

export async function delCache(key: string): Promise<void> {
    try {
        if (!redisClient.isOpen) await connectRedis();
        await redisClient.del(key);
    } catch (e) {
        console.error('Error deleting cache key:', e);
    }
}