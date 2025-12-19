const crypto = require('crypto');
const qs = require('qs');
const moment = require('moment');
require('moment-timezone');

const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');

const CLIENT_URL = process.env.FRONTEND_URL || 'http://localhost:3000';

const config = {
  tmnCode: process.env.VNPAY_TMN_CODE || 'GK47F4F9',
  secretKey: process.env.VNPAY_SECRET_KEY || 'HGZ9S65JBQAF407H5AA7U76IGLLD64OP',
  vnpUrl: process.env.VNPAY_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html',
  returnUrl: process.env.VNPAY_RETURN_URL || 'http://localhost:5000/api/v1/payment/vnpay-return',
  apiUrl: process.env.VNPAY_API_URL || 'https://sandbox.vnpayment.vn/merchant_webapi/api/transaction',
  hashAlgorithm: process.env.VNPAY_HASH_ALGORITHM || 'SHA512',
  timezone: process.env.TZ || 'Asia/Ho_Chi_Minh',
};

const sortObject = (obj) => {
  return Object.keys(obj)
    .sort()
    .reduce((result, key) => {
      result[key] = obj[key];
      return result;
    }, {});
};

const getCurrentDate = () => {
  return moment().tz(config.timezone).format('YYYYMMDDHHmmss');
};

const formatVNPayAmount = (amount) => {
  return Math.round(amount) * 100;
};

const getClientIp = (req) => {
  try {
    const xForwardedFor = req.headers['x-forwarded-for'];
    if (xForwardedFor) {
      const ips = xForwardedFor.split(',').map(ip => ip.trim());
      return ips[0];
    }

    const ipSources = [
      req.headers['x-real-ip'],
      req.connection?.remoteAddress,
      req.socket?.remoteAddress,
      req.connection?.socket?.remoteAddress
    ];

    for (const ip of ipSources) {
      if (ip && ip !== '::1' && ip !== '127.0.0.1' && ip !== '::ffff:127.0.0.1') {
        return ip;
      }
    }

    return '127.0.0.1';
  } catch (error) {
    return '127.0.0.1';
  }
};

const getVNPayErrorMessage = (code) => {
  const errors = {
    '00': 'Giao dịch thành công',
    '01': 'Giao dịch chưa hoàn tất',
    '02': 'Giao dịch bị lỗi',
    '04': 'Giao dịch đã bị hủy',
    '05': 'Giao dịch đang xử lý',
    '06': 'Giao dịch đang chờ xử lý',
    '07': 'Giao dịch thành công nhưng bị nghi ngờ',
    '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ Internet Banking',
    '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
    '11': 'Đã hết hạn chờ thanh toán. Quý khách vui lòng thực hiện lại giao dịch',
    '12': 'Thẻ/Tài khoản của Quý khách đã bị khóa',
    '13': 'Sai mật khẩu xác thực (OTP). Quý khách vui lòng thực hiện lại giao dịch',
    '24': 'Khách hàng hủy giao dịch',
    '51': 'Tài khoản không đủ số dư',
    '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
    '75': 'Ngân hàng thanh toán đang bảo trì',
    '79': 'Khách hàng nhập sai mật khẩu thanh toán quá số lần quy định',
    '99': 'Lỗi không xác định'
  };
  return errors[code] || `Lỗi không xác định (Mã: ${code})`;
};

const validateOrderRequest = (data) => {
  const errors = [];

  if (!data.items || !Array.isArray(data.items) || data.items.length === 0) {
    errors.push('Danh sách sản phẩm không hợp lệ');
  }

  if (!data.finalAmount || data.finalAmount <= 0) {
    errors.push('Số tiền thanh toán không hợp lệ');
  }

  if (!data.recipientName || data.recipientName.trim().length < 2) {
    errors.push('Tên người nhận không hợp lệ');
  }

  if (!data.recipientPhone || !/^(0|\+84)(3[2-9]|5[689]|7[06-9]|8[1-9]|9[0-9])[0-9]{7}$/.test(data.recipientPhone)) {
    errors.push('Số điện thoại không hợp lệ');
  }

  if (data.deliveryMethod === 'home') {
    if (!data.shippingAddress || !data.shippingAddress.address || data.shippingAddress.address.trim().length < 5) {
      errors.push('Địa chỉ giao hàng không hợp lệ');
    }
  } else if (data.deliveryMethod === 'store') {
    if (!data.storeBranch) {
      errors.push('Vui lòng chọn chi nhánh nhận hàng');
    }
  }

  return errors;
};

const debugSignData = (sortedParams, signature, config) => {
  if (process.env.NODE_ENV === 'development') {
    console.log('=== VNPAY SIGNATURE DEBUG ===');
    console.log('Timestamp:', new Date().toISOString());
    console.log('Config:', {
      tmnCode: config.tmnCode,
      secretKeyLength: config.secretKey?.length || 0,
      secretKeyPreview: config.secretKey ? `${config.secretKey.substring(0, 6)}...${config.secretKey.substring(config.secretKey.length - 4)}` : 'none'
    });
    console.log('Sorted params:', JSON.stringify(sortedParams, null, 2));
    console.log('Sign data string:', qs.stringify(sortedParams, { encode: false }));
    console.log('Generated signature (first 32 chars):', signature?.substring(0, 32) + '...');
    console.log('Signature length:', signature?.length || 0);
    console.log('=== END DEBUG ===');
  }
};

const createNotification = async (userId, type, title, message, data = {}) => {
  try {
    const notification = new Notification({
      user: userId,
      type,
      title,
      message,
      data,
      read: false
    });
    await notification.save();
    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

const createPayment = async (req, res) => {
  const orderRequestData = req.body;
  const userId = req.user._id;

  console.log('=== CREATE PAYMENT REQUEST ===');
  console.log('User ID:', userId);
  console.log('Order Data:', JSON.stringify(orderRequestData, null, 2));

  try {
    const validationErrors = validateOrderRequest(orderRequestData);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu không hợp lệ',
        errors: validationErrors
      });
    }

    const amount = orderRequestData.finalAmount;
    const vnp_Amount = formatVNPayAmount(amount);

    if (vnp_Amount < 10000) {
      return res.status(400).json({
        success: false,
        message: 'Số tiền thanh toán tối thiểu là 100 VND'
      });
    }

    const newOrder = new Order({
      user: userId,
      orderId: '',
      finalAmount: amount,
      status: 'PENDING_PAYMENT',
      payment: {
        method: 'vnpay',
        status: 'PENDING',
        gateway: 'VNPay',
        createdAt: new Date()
      },
      ...orderRequestData,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    await newOrder.save();

    const vnp_TxnRef = newOrder._id.toString();
    newOrder.orderId = vnp_TxnRef;
    await newOrder.save();

    console.log('Created order:', vnp_TxnRef);

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: config.tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: vnp_TxnRef,
      vnp_OrderInfo: `Thanh toán đơn hàng #${vnp_TxnRef.substring(0, 8)} - Benzen Pharmacy`,
      vnp_OrderType: 'billpayment',
      vnp_Amount: vnp_Amount,
      vnp_ReturnUrl: config.returnUrl,
      vnp_IpAddr: getClientIp(req),
      vnp_CreateDate: getCurrentDate(),
      vnp_ExpireDate: moment().tz(config.timezone).add(15, 'minutes').format('YYYYMMDDHHmmss')
    };

    if (orderRequestData.bankCode && orderRequestData.bankCode.trim() !== '') {
      vnp_Params.vnp_BankCode = orderRequestData.bankCode.trim();
    }

    const sortedParams = sortObject(vnp_Params);
    const signData = qs.stringify(sortedParams, { encode: false });

    const hmac = crypto.createHmac('sha512', config.secretKey);
    const signature = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    debugSignData(sortedParams, signature, config);

    sortedParams.vnp_SecureHash = signature;

    const paymentUrl = `${config.vnpUrl}?${qs.stringify(sortedParams, { encode: true })}`;

    await Cart.deleteOne({ user: userId });

    await createNotification(
      userId,
      'ORDER_CREATED',
      'Đơn hàng đã được tạo',
      `Đơn hàng #${vnp_TxnRef.substring(0, 8)} đã được tạo. Vui lòng thanh toán để hoàn tất.`,
      { orderId: vnp_TxnRef, amount }
    );

    res.json({
      success: true,
      message: 'Tạo thanh toán VNPay thành công',
      data: {
        paymentUrl,
        orderId: vnp_TxnRef,
        amount: amount,
        expiresIn: 15 * 60,
        expiresAt: moment().add(15, 'minutes').toISOString(),
        merchant: 'Benzen Pharmacy',
        currency: 'VND'
      }
    });

    console.log('=== PAYMENT CREATED SUCCESSFULLY ===');
    console.log('Order ID:', vnp_TxnRef);
    console.log('Payment URL generated');

  } catch (error) {
    console.error('ERROR IN createPayment:', error);

    if (req.newOrderId) {
      try {
        await Order.deleteOne({ _id: req.newOrderId });
      } catch (e) {
        console.error('Error deleting failed order:', e);
      }
    }

    res.status(500).json({
      success: false,
      message: 'Lỗi hệ thống khi tạo thanh toán',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

const handleReturn = async (req, res) => {
  console.log('=== VNPAY RETURN ===');
  console.log('Query params:', req.query);

  try {
    const vnp_Params = req.query;
    const secureHash = vnp_Params['vnp_SecureHash'];
    const vnp_TxnRef = vnp_Params['vnp_TxnRef'];
    const responseCode = vnp_Params['vnp_ResponseCode'];
    const vnp_TransactionNo = vnp_Params['vnp_TransactionNo'];
    const vnp_Amount = vnp_Params['vnp_Amount'];

    const paramsForCheck = { ...vnp_Params };
    delete paramsForCheck['vnp_SecureHash'];
    delete paramsForCheck['vnp_SecureHashType'];

    const sortedParams = sortObject(paramsForCheck);
    const signData = qs.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', config.secretKey);
    const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    const order = await Order.findOne({ orderId: vnp_TxnRef }).populate('user', 'email name');

    if (!order) {
      console.error('Order not found:', vnp_TxnRef);
      return res.redirect(`${CLIENT_URL}/payment/failed?error=ORDER_NOT_FOUND&ref=${vnp_TxnRef}`);
    }

    console.log('Order found:', order.orderId);
    console.log('Signature match:', secureHash === checkSum);
    console.log('Response code:', responseCode);

    if (secureHash !== checkSum) {
      console.error('Invalid signature');

      await Order.findOneAndUpdate(
        { orderId: vnp_TxnRef },
        {
          'payment.status': 'FAILED',
          'payment.failReason': 'Invalid signature',
          'payment.vnpayResponseCode': '97',
          updatedAt: new Date()
        }
      );

      await createNotification(
        order.user._id,
        'PAYMENT_FAILED',
        'Thanh toán thất bại',
        `Giao dịch #${vnp_TxnRef.substring(0, 8)} không hợp lệ (chữ ký sai)`,
        { orderId: vnp_TxnRef, reason: 'Invalid signature' }
      );

      return res.redirect(`${CLIENT_URL}/payment/failed?error=INVALID_SIGNATURE&orderId=${vnp_TxnRef}`);
    }

    if (responseCode === '00') {
      const amount = vnp_Amount / 100;

      await Order.findOneAndUpdate(
        { orderId: vnp_TxnRef },
        {
          status: 'PAID',
          'payment.status': 'SUCCESS',
          'payment.transactionId': vnp_TransactionNo,
          'payment.paidAt': new Date(),
          'payment.bankCode': vnp_Params['vnp_BankCode'],
          'payment.cardType': vnp_Params['vnp_CardType'],
          'payment.bankTranNo': vnp_Params['vnp_BankTranNo'],
          'payment.vnpayResponseCode': responseCode,
          updatedAt: new Date()
        }
      );

      await createNotification(
        order.user._id,
        'PAYMENT_SUCCESS',
        'Thanh toán thành công',
        `Đơn hàng #${vnp_TxnRef.substring(0, 8)} đã thanh toán thành công ${amount.toLocaleString('vi-VN')}₫`,
        {
          orderId: vnp_TxnRef,
          amount: amount,
          transactionId: vnp_TransactionNo
        }
      );

      console.log('Payment success for order:', vnp_TxnRef);

      return res.redirect(
        `${CLIENT_URL}/payment/success?` +
        `orderId=${vnp_TxnRef}` +
        `&method=vnpay` +
        `&amount=${amount}` +
        `&transactionId=${vnp_TransactionNo}` +
        `&bank=${vnp_Params['vnp_BankCode'] || ''}`
      );

    } else {
      const errorMessage = getVNPayErrorMessage(responseCode);

      await Order.findOneAndUpdate(
        { orderId: vnp_TxnRef },
        {
          status: 'PENDING_PAYMENT',
          'payment.status': 'FAILED',
          'payment.vnpayResponseCode': responseCode,
          'payment.failReason': errorMessage,
          updatedAt: new Date()
        }
      );

      await createNotification(
        order.user._id,
        'PAYMENT_FAILED',
        'Thanh toán thất bại',
        `Giao dịch #${vnp_TxnRef.substring(0, 8)} thất bại: ${errorMessage}`,
        { orderId: vnp_TxnRef, reason: errorMessage, code: responseCode }
      );

      console.log('Payment failed for order:', vnp_TxnRef, 'Code:', responseCode);

      return res.redirect(
        `${CLIENT_URL}/payment/failed?` +
        `orderId=${vnp_TxnRef}` +
        `&method=vnpay` +
        `&code=${responseCode}` +
        `&reason=${encodeURIComponent(errorMessage)}`
      );
    }

  } catch (error) {
    console.error('ERROR IN handleReturn:', error);

    return res.redirect(
      `${CLIENT_URL}/payment/failed?` +
      `error=SERVER_ERROR` +
      `&message=${encodeURIComponent(error.message)}`
    );
  }
};

const handleIPN = async (req, res) => {
  console.log('=== VNPAY IPN ===');
  console.log('IPN params:', req.query);

  try {
    const vnp_Params = req.query;
    const secureHash = vnp_Params['vnp_SecureHash'];
    const vnp_TxnRef = vnp_Params['vnp_TxnRef'];
    const responseCode = vnp_Params['vnp_ResponseCode'];

    const paramsForCheck = { ...vnp_Params };
    delete paramsForCheck['vnp_SecureHash'];
    delete paramsForCheck['vnp_SecureHashType'];

    const sortedParams = sortObject(paramsForCheck);
    const signData = qs.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', config.secretKey);
    const checkSum = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (secureHash !== checkSum) {
      return res.status(400).json({
        RspCode: '97',
        Message: 'Invalid signature'
      });
    }

    const order = await Order.findOne({ orderId: vnp_TxnRef });

    if (!order) {
      return res.status(404).json({
        RspCode: '01',
        Message: 'Order not found'
      });
    }

    if (order.payment.status === 'SUCCESS' && responseCode === '00') {
      return res.json({
        RspCode: '02',
        Message: 'Order already confirmed'
      });
    }

    if (responseCode === '00') {
      await Order.findOneAndUpdate(
        { orderId: vnp_TxnRef },
        {
          status: 'PAID',
          'payment.status': 'SUCCESS',
          'payment.transactionId': vnp_Params['vnp_TransactionNo'],
          'payment.bankCode': vnp_Params['vnp_BankCode'],
          'payment.cardType': vnp_Params['vnp_CardType'],
          'payment.bankTranNo': vnp_Params['vnp_BankTranNo'],
          'payment.payDate': vnp_Params['vnp_PayDate'],
          'payment.paidAt': new Date(),
          updatedAt: new Date()
        }
      );

      console.log('IPN: Payment confirmed for order:', vnp_TxnRef);

      return res.json({
        RspCode: '00',
        Message: 'Confirm Success'
      });

    } else {
      await Order.findOneAndUpdate(
        { orderId: vnp_TxnRef },
        {
          status: 'PENDING_PAYMENT',
          'payment.status': 'FAILED',
          'payment.vnpayResponseCode': responseCode,
          'payment.failReason': getVNPayErrorMessage(responseCode),
          updatedAt: new Date()
        }
      );

      console.log('IPN: Payment failed for order:', vnp_TxnRef);

      return res.json({
        RspCode: '00',
        Message: 'Confirm Success'
      });
    }

  } catch (error) {
    console.error('ERROR IN handleIPN:', error);

    return res.status(500).json({
      RspCode: '99',
      Message: 'Internal server error'
    });
  }
};

const checkPaymentStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user._id;

    const order = await Order.findOne({
      orderId,
      user: userId
    }).select(
      'orderId status finalAmount items deliveryMethod recipientName recipientPhone ' +
      'payment.method payment.status payment.transactionId payment.paidAt ' +
      'shippingAddress storeBranch note createdAt updatedAt'
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    const orderAge = moment().diff(moment(order.createdAt), 'minutes');
    if (order.status === 'PENDING_PAYMENT' && order.payment.status === 'PENDING' && orderAge > 15) {
      order.status = 'EXPIRED';
      order.payment.status = 'EXPIRED';
      await order.save();
    }

    const responseData = {
      orderId: order.orderId,
      status: order.status,
      paymentStatus: order.payment.status,
      finalAmount: order.finalAmount,
      items: order.items,
      recipient: {
        name: order.recipientName,
        phone: order.recipientPhone
      },
      delivery: {
        method: order.deliveryMethod,
        address: order.shippingAddress,
        branch: order.storeBranch
      },
      payment: {
        method: order.payment.method,
        transactionId: order.payment.transactionId,
        paidAt: order.payment.paidAt
      },
      note: order.note,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      expiresIn: order.status === 'PENDING_PAYMENT' ? Math.max(0, 15 - orderAge) * 60 : 0
    };

    res.json({
      success: true,
      data: responseData
    });

  } catch (error) {
    console.error('ERROR IN checkPaymentStatus:', error);

    res.status(500).json({
      success: false,
      message: 'Lỗi server khi kiểm tra trạng thái'
    });
  }
};

const queryTransaction = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findOne({ orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    const vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'querydr',
      vnp_TmnCode: config.tmnCode,
      vnp_TxnRef: orderId,
      vnp_OrderInfo: `Query transaction ${orderId}`,
      vnp_TransDate: order.createdAt ?
        moment(order.createdAt).tz(config.timezone).format('YYYYMMDDHHmmss') :
        getCurrentDate(),
      vnp_CreateDate: getCurrentDate(),
      vnp_IpAddr: getClientIp(req)
    };

    const sortedParams = sortObject(vnp_Params);
    const signData = qs.stringify(sortedParams, { encode: false });
    const hmac = crypto.createHmac('sha512', config.secretKey);
    const signature = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    sortedParams.vnp_SecureHash = signature;

    res.json({
      success: true,
      message: 'Chức năng đang phát triển',
      data: {
        orderId,
        status: order.status,
        paymentStatus: order.payment.status
      }
    });

  } catch (error) {
    console.error('ERROR IN queryTransaction:', error);

    res.status(500).json({
      success: false,
      message: 'Lỗi server khi tra cứu giao dịch'
    });
  }
};

const getBanks = async (req, res) => {
  try {
    const banks = [
      { code: 'VNBANK', name: 'Ngân hàng Việt Nam (ATM)' },
      { code: 'INTCARD', name: 'Thẻ quốc tế (VISA/MASTER)' },
      { code: 'VISA', name: 'Thẻ VISA' },
      { code: 'MASTERCARD', name: 'Thẻ MASTERCARD' },
      { code: 'JCB', name: 'Thẻ JCB' },
      { code: 'VNPAYQR', name: 'VNPAY QR' },
      { code: 'MBAPP', name: 'Ứng dụng Mobile Banking' },
      { code: 'VCB', name: 'Ngân hàng TMCP Ngoại Thương Việt Nam (Vietcombank)' },
      { code: 'BIDV', name: 'Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)' },
      { code: 'AGRIBANK', name: 'Ngân hàng Nông nghiệp và Phát triển Nông thôn Việt Nam (Agribank)' },
      { code: 'VIETINBANK', name: 'Ngân hàng TMCP Công thương Việt Nam (VietinBank)' },
      { code: 'TECHCOMBANK', name: 'Ngân hàng TMCP Kỹ Thương Việt Nam (Techcombank)' },
      { code: 'ACB', name: 'Ngân hàng TMCP Á Châu (ACB)' },
      { code: 'SACOMBANK', name: 'Ngân hàng TMCP Sài Gòn Thương Tín (Sacombank)' },
      { code: 'EXIMBANK', name: 'Ngân hàng TMCP Xuất Nhập Khẩu Việt Nam (Eximbank)' },
      { code: 'SHB', name: 'Ngân hàng TMCP Sài Gòn - Hà Nội (SHB)' },
      { code: 'OCB', name: 'Ngân hàng TMCP Phương Đông (OCB)' },
      { code: 'HDBANK', name: 'Ngân hàng TMCP Phát triển Thành phố Hồ Chí Minh (HDBank)' },
      { code: 'VPBANK', name: 'Ngân hàng TMCP Việt Nam Thịnh Vượng (VPBank)' },
      { code: 'MSBANK', name: 'Ngân hàng TMCP Hàng Hải Việt Nam (MSB)' },
      { code: 'VIB', name: 'Ngân hàng TMCP Quốc tế Việt Nam (VIB)' },
      { code: 'TPBANK', name: 'Ngân hàng TMCP Tiên Phong (TPBank)' }
    ];

    res.json({
      success: true,
      data: {
        banks,
        defaultCode: 'VNBANK',
        note: 'Chọn "Ngân hàng Việt Nam (ATM)" để hiển thị tất cả ngân hàng trong nước'
      }
    });

  } catch (error) {
    console.error('ERROR IN getBanks:', error);

    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy danh sách ngân hàng'
    });
  }
};

const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const userId = req.user._id;

    const order = await Order.findOne({
      orderId,
      user: userId
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    if (order.status !== 'PENDING_PAYMENT') {
      return res.status(400).json({
        success: false,
        message: 'Chỉ có thể hủy đơn hàng chưa thanh toán'
      });
    }

    order.status = 'CANCELLED';
    order.payment.status = 'CANCELLED';
    order.updatedAt = new Date();
    await order.save();

    await createNotification(
      userId,
      'ORDER_CANCELLED',
      'Đơn hàng đã hủy',
      `Đơn hàng #${orderId.substring(0, 8)} đã được hủy`,
      { orderId }
    );

    res.json({
      success: true,
      message: 'Đã hủy đơn hàng thành công',
      data: { orderId }
    });

  } catch (error) {
    console.error('ERROR IN cancelOrder:', error);

    res.status(500).json({
      success: false,
      message: 'Lỗi server khi hủy đơn hàng'
    });
  }
};

const getPaymentHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const query = { user: userId, 'payment.method': 'vnpay' };

    if (status && status !== 'ALL') {
      query['payment.status'] = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .select('orderId status finalAmount payment.status payment.paidAt createdAt');

    const total = await Order.countDocuments(query);

    res.json({
      success: true,
      data: {
        orders,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('ERROR IN getPaymentHistory:', error);

    res.status(500).json({
      success: false,
      message: 'Lỗi server khi lấy lịch sử thanh toán'
    });
  }
};

module.exports = {
  config,
  createPayment,
  handleReturn,
  handleIPN,
  checkPaymentStatus,
  queryTransaction,
  getBanks,
  cancelOrder,
  getPaymentHistory,
  _helpers: {
    sortObject,
    getCurrentDate,
    formatVNPayAmount,
    getClientIp,
    getVNPayErrorMessage,
    validateOrderRequest
  }
};