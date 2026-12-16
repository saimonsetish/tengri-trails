const router = require('express').Router();
const trails = require('../controllers/trailController');
const reviews = require('../controllers/reviewController');
const { requireLogin } = require('../middleware/auth');
const validateObjectId = require('../middleware/validateId');
const handleUpload = require('../middleware/upload');

// Routes only wire URLs to controllers: no database code here.
router.get('/', trails.index);
router.get('/new', requireLogin, trails.newForm); // must be before '/:id'
router.post('/', requireLogin, handleUpload, trails.create);

router.get('/:id', validateObjectId('id'), trails.show);
router.get('/:id/edit', requireLogin, validateObjectId('id'), trails.editForm);
router.put('/:id', requireLogin, validateObjectId('id'), handleUpload, trails.update);
router.delete('/:id', requireLogin, validateObjectId('id'), trails.destroy);

// Reviews nested under a trail
router.get('/:trailId/reviews/new', requireLogin, validateObjectId('trailId'), reviews.newForm);
router.post('/:trailId/reviews', requireLogin, validateObjectId('trailId'), reviews.create);

module.exports = router;
