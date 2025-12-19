const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const mongoose = require('mongoose');
const Order = require('./src/models/Order');
const Counter = require('./src/models/Counter');

async function initCounter() {
    try {
        console.log("Connecting to MongoDB...");
        const uri = process.env.MONGODB_URI;
        if (!uri) throw new Error("MONGODB_URI is missing from .env");
        console.log(`URI: ${uri.substring(0, 15)}...`);

        await mongoose.connect(uri);
        console.log("Connected to MongoDB.");

        const latestOrder = await Order.findOne({ orderId: { $regex: /^DH\d+$/ } })
            .sort({ orderId: -1 });

        let currentMax = 0;
        if (latestOrder && latestOrder.orderId) {
            const numPart = latestOrder.orderId.replace('DH', '');
            currentMax = parseInt(numPart, 10);
            console.log(`Highest existing Order ID: ${latestOrder.orderId} (seq: ${currentMax})`);
        } else {
            console.log("No existing orders found. Starting from 0.");
        }

        const result = await Counter.findOneAndUpdate(
            { _id: 'orderId' },
            { $set: { seq: currentMax } },
            { upsert: true, new: true }
        );

        console.log(`Counter initialized to: ${result.seq}`);
        process.exit(0);
    } catch (e) {
        console.error("Migration failed:", e);
        process.exit(1);
    }
}

initCounter();
