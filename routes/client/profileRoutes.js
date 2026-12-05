const express = require('express');
const multer = require('multer');
const ctrl = require('../../controllers/client/profileController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.get('/', ctrl.me);
router.patch('/', ctrl.update);
router.post('/avatar', upload.single('file'), ctrl.avatar);
router.post('/change-password', ctrl.changePassword);

module.exports = router;