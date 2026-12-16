const router = require('express').Router();
const reviews = require('../controllers/reviewController');
const { requireLogin } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateId');

router.get('/', reviews.index);
router.get('/:id', validateObjectId('id'), reviews.show);
router.get('/:id/edit', requireLogin, validateObjectId('id'), reviews.editForm);
router.put('/:id', requireLogin, validateObjectId('id'), reviews.update);
router.delete('/:id', requireLogin, validateObjectId('id'), reviews.destroy);

module.exports = router;
