const crypto = require('crypto');
const qs = require('qs');

class BankController {
  async generateQRCode(req, res) {
    try {
      const { 
        orderId, 
        amount, 
        bankCode, 
        accountName, 
        accountNumber,
        bankName = "Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)"
      } = req.body;

      const bankInfo = {
        bankName: bankName,
        accountName: accountName || "CONG TY TNHH BENZEN PHARMACY",
        accountNumber: accountNumber || "1234567890",
        branch: "Chi nhánh Hà Nội",
        content: `THANH TOAN DON HANG ${orderId}`
      };

      const qrData = {
        bank: bankInfo.bankName,
        acc: bankInfo.accountNumber,
        name: bankInfo.accountName,
        amount: amount,
        memo: bankInfo.content,
        orderId: orderId,
        timestamp: Date.now()
      };

      const qrText = `BANKS|${bankInfo.bankName}|${bankInfo.accountNumber}|${bankInfo.accountName}|${amount}|${bankInfo.content}`;
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrText)}`;

      res.json({
        success: true,
        message: "Tạo QR code thanh toán thành công",
        data: {
          qrCodeUrl: qrCodeUrl,
          bankInfo: bankInfo,
          amount: amount,
          orderId: orderId,
          paymentUrl: `/api/payment/bank/transfer/${orderId}`
        }
      });

    } catch (error) {
      console.error('QR code generation error:', error);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }

  async getSupportedBanks(req, res) {
    try {
      const banks = [
        {
          code: "VCB",
          name: "Ngân hàng TMCP Ngoại thương Việt Nam (Vietcombank)",
          shortName: "Vietcombank",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-Vietcombank-VCB.png",
          bin: "970436"
        },
        {
          code: "BIDV",
          name: "Ngân hàng TMCP Đầu tư và Phát triển Việt Nam (BIDV)",
          shortName: "BIDV",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-BIDV.png",
          bin: "970418"
        },
        {
          code: "VIB",
          name: "Ngân hàng TMCP Quốc tế Việt Nam (VIB)",
          shortName: "VIB",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-VIB.png",
          bin: "970441"
        },
        {
          code: "ACB",
          name: "Ngân hàng TMCP Á Châu (ACB)",
          shortName: "ACB",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-ACB.png",
          bin: "970416"
        },
        {
          code: "TPB",
          name: "Ngân hàng TMCP Tiên Phong (TPBank)",
          shortName: "TPBank",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-TPBank.png",
          bin: "970423"
        },
        {
          code: "MB",
          name: "Ngân hàng TMCP Quân đội (MB Bank)",
          shortName: "MB Bank",
          logo: "https://cdn.haitrieu.com/wp-content/uploads/2022/10/Logo-MB-Bank.png",
          bin: "970422"
        }
      ];

      res.json({
        success: true,
        message: "Lấy danh sách ngân hàng thành công",
        data: banks
      });
    } catch (error) {
      console.error('Get banks error:', error);
      res.status(500).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = new BankController();