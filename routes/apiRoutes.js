const router = require('express').Router();
const api = require('../controllers/apiController');
const validateObjectId = require('../middleware/validateId');

router.get('/trails', api.listTrails);
router.get('/trails/:id', validateObjectId('id'), api.getTrail);
router.get('/trails/:id/reviews', validateObjectId('id'), api.trailReviews);
router.get('/stats', api.stats);

module.exports = router;
