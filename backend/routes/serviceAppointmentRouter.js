import express from "express";
import adminAuth from "../middlewares/adminAuth.js";
import patientAuth from "../middlewares/patientAuth.js";
import anyAuth from "../middlewares/anyAuth.js";
import {
  cancelServiceAppointment,
  createServiceAppointment,
  getMyServiceAppointments,
  getServiceAppointmentById,
  getServiceAppointments,
  rescheduleServiceAppointment,
  updateServiceAppointmentStatus,
  verifyServicePayment,
} from "../controllers/serviceAppointmentController.js";

const serviceAppointmentRouter = express.Router();

// Static routes MUST come before /:id
serviceAppointmentRouter.get("/me", patientAuth, getMyServiceAppointments);
serviceAppointmentRouter.get("/verify-payment", patientAuth, verifyServicePayment);
serviceAppointmentRouter.post("/verify-payment", patientAuth, verifyServicePayment);

// Collection routes
serviceAppointmentRouter.post("/", patientAuth, createServiceAppointment);
serviceAppointmentRouter.get("/", adminAuth, getServiceAppointments);

// Item routes
serviceAppointmentRouter.get("/:id", anyAuth, getServiceAppointmentById);
serviceAppointmentRouter.patch("/:id/status", adminAuth, updateServiceAppointmentStatus);
serviceAppointmentRouter.put("/:id/status", adminAuth, updateServiceAppointmentStatus);
serviceAppointmentRouter.post("/:id/cancel", anyAuth, cancelServiceAppointment);
serviceAppointmentRouter.patch("/:id/cancel", anyAuth, cancelServiceAppointment);
serviceAppointmentRouter.post("/:id/reschedule", anyAuth, rescheduleServiceAppointment);
serviceAppointmentRouter.patch("/:id/reschedule", anyAuth, rescheduleServiceAppointment);

export default serviceAppointmentRouter;
