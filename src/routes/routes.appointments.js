

const express = require("express");
const authenticateToken = require("../middleware/auth.middleware");
const authorizeRole = require("../middleware/authorizeRole");

const {
  bookAppointment,
  checkInAppointment,
  startConsultation,
  completeConsultation,
  cancelAppointment,
  markNoShow,
  getMyAppointments,
  getDoctorTodayAppointments,
  getDoctorAppointmentById,
} = require("../controllers/controllers.appointments");

const router = express.Router();

// All appointment routes require login.
router.use(authenticateToken);

// Patient routes
router.post("/", authorizeRole("PATIENT"), bookAppointment);
router.get("/mine", authorizeRole("PATIENT"), getMyAppointments);
router.patch("/:id/check-in", authorizeRole("PATIENT"), checkInAppointment);
router.patch("/:id/cancel", authorizeRole("PATIENT"), cancelAppointment);

// Doctor routes
router.get("/doctor/today", authorizeRole("DOCTOR"), getDoctorTodayAppointments);
router.get("/doctor/:id", authorizeRole("DOCTOR"), getDoctorAppointmentById);

router.patch("/:id/start", authorizeRole("DOCTOR"), startConsultation);
router.patch("/:id/complete", authorizeRole("DOCTOR"), completeConsultation);
router.patch("/:id/no-show", authorizeRole("DOCTOR"), markNoShow);

module.exports = router;
