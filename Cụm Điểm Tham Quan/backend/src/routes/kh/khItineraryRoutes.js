const express = require('express');
const ctrl = require('../../controllers/kh/lichTrinhController');
const { validate } = require('../../middlewares/validate');
const {
  validateItinerary,
  validateItem,
  validateItemUpdate,
  validateClone,
} = require('../../validators/kh/khItineraryValidator');

const router = express.Router();

router.get('/', ctrl.list);
router.post('/', validate(validateItinerary), ctrl.create);
router.patch('/:ltToken', validate(validateItinerary), ctrl.update);
router.delete('/:ltToken', ctrl.remove);
router.post('/:ltToken/nhan-ban', validate(validateClone), ctrl.clone);
router.post('/:ltToken/chi-tiet/:loai/:productSlug', validate(validateItem), ctrl.addItem);
router.patch('/:ltToken/chi-tiet/:loai/:itemToken', validate(validateItemUpdate), ctrl.updateItem);
router.delete('/:ltToken/chi-tiet/:loai/:itemToken', ctrl.removeItem);

module.exports = router;
