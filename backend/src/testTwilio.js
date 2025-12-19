const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;

const client = require('twilio')(accountSid, authToken);
client.messages
    .create({
        body: '[Nha thuoc Benzen]: Mã OTP của bạn là 123456. Mã này hết hạn sau 5 phút. KHÔNG CHIA SẺ.',
        from: '+12569887459',
        to: '+840382754238'
    })
    .then(message => console.log(message.sid));