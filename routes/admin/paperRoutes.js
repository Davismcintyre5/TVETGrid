const express = require('express');
const multer = require('multer');
const ctrl = require('../../controllers/admin/paperController');
const { env } = require('../../config/env');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.upload.maxFileSizeMb * 1024 * 1024 },
});

router.get('/', ctrl.list);
router.get('/:id', ctrl.detail);
router.post('/', upload.single('file'), ctrl.create);
router.patch('/:id', upload.single('file'), ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;