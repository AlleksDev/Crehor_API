const express = require('express');
const router = express.Router();
const group = require('../controllers/Group');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.get('/groups', verifyToken, asincrono(group.getAllGroups));
router.get('/groups/:id', verifyToken, asincrono(group.getGroupById));
router.post('/groups', verifyToken, soloCoordinacion, asincrono(group.createGroup));
router.put('/groups/:id', verifyToken, soloCoordinacion, asincrono(group.updateGroup));
router.delete('/groups/:id', verifyToken, soloCoordinacion, asincrono(group.deleteGroup));

module.exports = router;
