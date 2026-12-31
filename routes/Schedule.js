const express = require('express');
const router = express.Router();
const schedule = require('../controllers/Schedule');
const { asincrono } = require('../middleware/errors');
const { verifyToken, soloCoordinacion } = require('../middleware/auth');

router.get('/schedules/teacher/:teacherId', verifyToken, asincrono(schedule.getSchedulesByTeacher));
router.get('/schedules/:groupId', verifyToken, asincrono(schedule.getSchedulesByGroup));
router.post('/schedules/:groupId', verifyToken, soloCoordinacion, asincrono(schedule.setSchedulesByGroup));

module.exports = router;
