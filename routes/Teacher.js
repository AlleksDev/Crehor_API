const express = require('express');
const router = express.Router();
const teacher = require('../controllers/Teacher');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.get('/teachers', verifyToken, asincrono(teacher.getAllTeachers));
router.get('/teachers/:id', verifyToken, asincrono(teacher.getTeacherById));
router.post('/teachers', verifyToken, soloCoordinacion, asincrono(teacher.createTeacher));
router.put('/teachers/:id', verifyToken, soloCoordinacion, asincrono(teacher.updateTeacher));
router.delete('/teachers/:id', verifyToken, soloCoordinacion, asincrono(teacher.deleteTeacher));

module.exports = router;
