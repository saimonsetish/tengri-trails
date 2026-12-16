const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', 'public', 'uploads'),
  filename: (req, file, cb) => {
    // random name: never trust the original file name from the client
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, crypto.randomBytes(12).toString('hex') + ext);
  },
});

const ALLOWED = ['.jpg', '.jpeg', '.png', '.webp'];

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB
  fileFilter: (req, file, cb) => {
    const okType = file.mimetype.startsWith('image/');
    const okExt = ALLOWED.includes(path.extname(file.originalname).toLowerCase());
    if (!okType || !okExt) {
      // do not silently ignore a wrong file: tell the user why nothing was uploaded
      req.uploadError = 'Only JPG, PNG or WebP images are allowed';
      return cb(null, false);
    }
    cb(null, true);
  },
}).single('image');

// Wrapper: multer errors (file too large etc.) do not crash the request.
// They are stored in req.uploadError and shown as a normal form error by the controller.
function handleUpload(req, res, next) {
  upload(req, res, (err) => {
    if (err) {
      req.uploadError =
        err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 2 MB' : 'Image upload failed';
    }
    next();
  });
}

module.exports = handleUpload;
