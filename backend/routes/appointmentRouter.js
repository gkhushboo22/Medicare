import express from "express";
import adminAuth from "../middlewares/adminAuth.js";
import patientAuth from "../middlewares/patientAuth.js";
import doctorAuth from "../middlewares/doctorAuth.js";
import anyAuth from "../middlewares/anyAuth.js";
import {
  cancelAppointment,
  createAppointment,
  getAppointment,
  getAppointmentById,
  getAppointmentByPatient,
  getDoctorAppointments,
  getDoctorDashboardStats,
  rescheduleAppointment,
  updateAppointmentStatus,
  verifyAppointmentPayment,
} from "../controllers/appointmentController.js";

const appointmentRouter = express.Router();

// Static routes MUST come before /:id
appointmentRouter.get("/me", patientAuth, getAppointmentByPatient);
appointmentRouter.get("/doctor", doctorAuth, getDoctorAppointments);
appointmentRouter.get("/stats", doctorAuth, getDoctorDashboardStats);
appointmentRouter.get("/verify-payment", patientAuth, verifyAppointmentPayment);
appointmentRouter.post("/verify-payment", patientAuth, verifyAppointmentPayment);

// Collection routes
appointmentRouter.post("/", patientAuth, createAppointment);
appointmentRouter.get("/", adminAuth, getAppointment);

// Item routes
appointmentRouter.get("/:id", anyAuth, getAppointmentById);
appointmentRouter.patch("/:id/status", anyAuth, updateAppointmentStatus);
appointmentRouter.put("/:id/status", anyAuth, updateAppointmentStatus);
appointmentRouter.post("/:id/cancel", anyAuth, cancelAppointment);
appointmentRouter.patch("/:id/cancel", anyAuth, cancelAppointment);
appointmentRouter.post("/:id/reschedule", anyAuth, rescheduleAppointment);
appointmentRouter.patch("/:id/reschedule", anyAuth, rescheduleAppointment);

export default appointmentRouter;
