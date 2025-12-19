const mongoose = require('mongoose');

const LogSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  field: { type: String },
  from: { type: mongoose.Schema.Types.Mixed },
  to: { type: mongoose.Schema.Types.Mixed },
  note: { type: String },
  createdAt: { type: Date, default: Date.now }
}, { _id: false });

const AddressSchema = new mongoose.Schema({
  address: String,
  province: String,
  district: String,
  ward: String,
  fullText: String
}, { _id: false });

const PaymentSchema = new mongoose.Schema({
  status: { type: String, default: 'PENDING' },
  method: { type: String, default: 'transfer' },
  transactionId: { type: String, default: null },
  paidAt: { type: Date, default: null }
}, { _id: false });

const OrderSchema = new mongoose.Schema({
  orderId: { type: String, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  recipientName: { type: String, default: '' },
  recipientPhone: { type: String, default: '' },
  recipientEmail: { type: String, default: '' },
  shippingAddress: AddressSchema,
  items: { type: Array, default: [] },
  totalAmount: { type: Number, default: 0 },
  finalAmount: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 },
  status: { type: String, default: 'PENDING_PAYMENT' },
  payment: { type: PaymentSchema, default: () => ({}) },
  paymentMethod: { type: String, default: 'transfer' },
  note: { type: String, default: '' },
  adminNotes: { type: String, default: '' },
  isDeleted: { type: Boolean, default: false },
  deleteReason: { type: String, default: '' },
  deletedAt: { type: Date, default: null },
  deletedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  createdByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  lastUpdatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  cancelledAt: { type: Date, default: null },
  cancelReason: { type: String, default: '' },
  logs: { type: [LogSchema], default: [] }
}, { timestamps: true });

OrderSchema.methods.addLog = function (actorId, field, fromVal, toVal, note) {
  this.logs = this.logs || [];
  this.logs.push({
    actor: actorId || null,
    field,
    from: fromVal,
    to: toVal,
    note: note || '',
    createdAt: new Date()
  });
  return this;
};

OrderSchema.methods.softDelete = async function (adminId, reason = '') {
  if (this.isDeleted) throw new Error('Đơn hàng đã bị xóa');
  this.isDeleted = true;
  this.deleteReason = reason;
  this.deletedAt = new Date();
  this.deletedBy = adminId || null;
  this.logs.push({
    actor: adminId || null,
    field: 'isDeleted',
    from: false,
    to: true,
    note: reason || 'soft-delete',
    createdAt: new Date()
  });
  await this.save();
  return this;
};

OrderSchema.methods.restore = async function (adminId, note = '') {
  if (!this.isDeleted) throw new Error('Đơn hàng chưa bị xóa');
  this.isDeleted = false;
  this.deleteReason = '';
  this.deletedAt = null;
  this.deletedBy = null;
  this.logs.push({
    actor: adminId || null,
    field: 'isDeleted',
    from: true,
    to: false,
    note: note || 'restore',
    createdAt: new Date()
  });
  await this.save();
  return this;
};

module.exports = mongoose.model('Order', OrderSchema);
