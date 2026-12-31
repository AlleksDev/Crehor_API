const express = require('express');
const router = express.Router();
const user = require('../controllers/User');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.post('/login', asincrono(user.loginUser));
router.post('/users', asincrono(user.signUp));
router.post('/register', verifyToken, soloCoordinacion, asincrono(user.registerUser));

module.exports = router;
