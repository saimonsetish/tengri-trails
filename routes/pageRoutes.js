const router = require('express').Router();
const trails = require('../controllers/trailController');

router.get('/', trails.home);
router.get('/about', (req, res) => res.render('pages/about', { title: 'About' }));

module.exports = router;
