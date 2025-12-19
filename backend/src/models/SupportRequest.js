const mongoose = require('mongoose');

const supportRequestSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  customerName: {
    type: String,
    required: true,
    default: 'Khách hàng'
  },
  summary: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['new', 'in_progress', 'completed', 'closed'],
    default: 'new'
  },
  assignedTo: {
    type: String,
    default: null
  },
  history: [{
    type: {
      type: String,
      enum: ['client', 'staff'],
      required: true
    },
    message: {
      type: String,
      required: true
    },
    time: {
      type: Date,
      default: Date.now,
      index: true // Thêm index cho field time
    }
  }],
  // Thêm field để track thời gian tự động xóa
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24h từ lúc tạo
    index: { expires: 0 } // TTL index sẽ dựa vào field này
  }
}, {
  timestamps: true,
  _id: false
});

// Tạo TTL index cho tự động xóa sau 24h
// Tạo index cho các trường thường query
supportRequestSchema.index({ status: 1 });
supportRequestSchema.index({ createdAt: -1 });
supportRequestSchema.index({ 'history.time': -1 });

module.exports = mongoose.model('SupportRequest', supportRequestSchema);