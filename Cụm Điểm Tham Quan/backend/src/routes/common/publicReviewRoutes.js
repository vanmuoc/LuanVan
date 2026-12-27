const express = require('express');
const ctrl = require('../../controllers/common/reviewController');

const router = express.Router();
router.get('/:type/:slug', ctrl.publicList);

module.exports = router;
