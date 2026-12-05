const express = require('express');
const multer = require('multer');
const ctrl = require('../../controllers/admin/backupController');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 200 * 1024 * 1024 } });

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/', ctrl.create);
router.get('/:id/download', ctrl.download);
router.post('/:id/email', ctrl.email);
router.delete('/:id', ctrl.remove);
router.post('/upload', upload.single('file'), ctrl.upload);
router.post('/:id/restore', ctrl.restore);

module.exports = router;