// frontend/lib/mongodb.ts

import { MongoClient } from 'mongodb';

// Lấy biến môi trường cho kết nối MongoDB
const uri = process.env.MONGODB_URI;

if (!uri) {
    throw new Error('Please define the MONGODB_URI environment variable inside .env.local');
}

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (process.env.NODE_ENV === 'development') {
    // Trong môi trường phát triển, sử dụng biến global để tránh tạo nhiều kết nối
    // khi hot-reload xảy ra
    let globalWithMongo = global as typeof global & {
        _mongoClientPromise?: Promise<MongoClient>;
    };

    if (!globalWithMongo._mongoClientPromise) {
        client = new MongoClient(uri);
        globalWithMongo._mongoClientPromise = client.connect();
    }
    clientPromise = globalWithMongo._mongoClientPromise;
} else {
    // Trong môi trường sản xuất, tạo kết nối mới
    client = new MongoClient(uri);
    clientPromise = client.connect();
}

// clientPromise là Promise của MongoClient, được yêu cầu bởi Adapter
export default clientPromise;