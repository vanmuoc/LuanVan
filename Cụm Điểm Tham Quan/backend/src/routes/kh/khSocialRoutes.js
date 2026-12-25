const express = require('express');
const ctrl = require('../../controllers/kh/khSocialController');

const router = express.Router();

router.get('/', ctrl.getInteractions);
router.get('/trang-thai', ctrl.getStatus);
router.post('/:type/:slug', ctrl.add);
router.delete('/:type/:slug', ctrl.remove);

module.exports = router;
