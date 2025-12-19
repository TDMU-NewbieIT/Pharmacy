const multer = require("multer");
const path = require("path");
const fs = require("fs");

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'avatars');
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        if (!fs.existsSync(UPLOAD_DIR)) {
            fs.mkdirSync(UPLOAD_DIR, { recursive: true });
        }
        cb(null, UPLOAD_DIR); 
    },
    filename: (req, file, cb) => {
        const userId = req.params.id || Date.now(); 
        cb(null, `${userId}-${Date.now()}${path.extname(file.originalname)}`);
    },
});

const uploadAvatar = multer({ 
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } 
});

module.exports = uploadAvatar;