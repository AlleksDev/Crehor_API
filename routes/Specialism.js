const express = require('express');
const router = express.Router();
const specialism = require('../controllers/Specialism');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.get('/specialisms', verifyToken, asincrono(specialism.getAllSpecialisms));
router.post('/specialisms', verifyToken, soloCoordinacion, asincrono(specialism.createSpecialism));
router.put('/specialisms/:id', verifyToken, soloCoordinacion, asincrono(specialism.updateSpecialism));
router.delete('/specialisms/:id', verifyToken, soloCoordinacion, asincrono(specialism.deleteSpecialism));

module.exports = router;
