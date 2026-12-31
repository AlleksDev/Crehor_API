const express = require('express');
const router = express.Router();
const subject = require('../controllers/Subject');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.get('/subjects', verifyToken, asincrono(subject.getAllSubjects));
router.get('/subjects/:id', verifyToken, asincrono(subject.getSubjectById));
router.post('/subjects', verifyToken, soloCoordinacion, asincrono(subject.createSubject));
router.put('/subjects/:id', verifyToken, soloCoordinacion, asincrono(subject.updateSubject));
router.delete('/subjects/:id', verifyToken, soloCoordinacion, asincrono(subject.deleteSubject));

module.exports = router;
