import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { resolveClerkUserId } from "../middlewares/adminAuth.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { findSlotInSchedule, isValidMobile } from "../utils/schedule.js";
import { buildFrontendBase, getStripeClient } from "../utils/stripe.js";

const VALID_STATUSES = ["Pending", "Confirmed", "Completed", "Canceled", "Rescheduled"];

const safeNumber = (v) => {
  if (v === "" || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

async function findConflictingAppointment(doctorId, date, time, excludeId = null) {
  return Appointment.findOne({
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    doctorId,
    status: { $ne: "Canceled" },
    $or: [
      { date, time, status: { $ne: "Rescheduled" } },
      {
        status: "Rescheduled",
        "rescheduledTo.date": date,
        "rescheduledTo.time": time,
      },
    ],
  }).lean();
}

function canAccessAppointment(req, appointment) {
  if (req.isAdmin) return true;
  if (req.clerkUserId && appointment.createdBy === req.clerkUserId) return true;
  if (req.doctor && String(req.doctor._id) === String(appointment.doctorId)) return true;
  return false;
}

// Admin: list all appointments
export const getAppointment = async (req, res) => {
  try {
    const {
      doctorId,
      mobile,
      status,
      search = "",
      limit: limitRaw = 50,
      page: pageRaw = 1,
      patientClerkId,
      createdBy,
    } = req.query;

    const limit = Math.min(200, Math.max(1, parseInt(limitRaw, 10) || 50));
    const page = Math.max(1, parseInt(pageRaw, 10) || 1);
    const skip = (page - 1) * limit;

    const filter = {};
    if (doctorId) {
      if (!mongoose.isValidObjectId(doctorId)) {
        return res.status(400).json({ success: false, message: "Invalid doctorId" });
      }
      filter.doctorId = doctorId;
    }
    if (mobile) filter.mobile = String(mobile).trim();
    if (status && VALID_STATUSES.includes(status)) filter.status = status;
    if (patientClerkId) filter.createdBy = String(patientClerkId);
    if (createdBy) filter.createdBy = String(createdBy);
    if (search && typeof search === "string" && search.trim()) {
      const re = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ patientName: re }, { mobile: re }, { doctorName: re }];
    }

    const items = await Appointment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("doctorId", "name specialization owner imageUrl image")
      .lean();
    const total = await Appointment.countDocuments(filter);

    return res.json({
      success: true,
      appointments: items,
      meta: { page, limit, total, count: items.length },
    });
  } catch (error) {
    console.error("GetAppointments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// Patient: get own appointments strictly from Clerk user ID
export const getAppointmentByPatient = async (req, res) => {
  try {
    const clerkUserId = req.clerkUserId || resolveClerkUserId(req);
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }
    const appointments = await Appointment.find({ createdBy: clerkUserId })
      .sort({ createdAt: -1 })
      .populate("doctorId", "name specialization imageUrl fee location schedule availability")
      .lean();
    return res.json({ success: true, appointments });
  } catch (error) {
    console.error("GetAppointmentsByPatient Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// Doctor: get logged-in doctor's own appointments
export const getDoctorAppointments = async (req, res) => {
  try {
    const {
      status,
      search = "",
      limit: limitRaw = 100,
      page: pageRaw = 1,
    } = req.query;

    const limit = Math.min(200, Math.max(1, parseInt(limitRaw, 10) || 100));
    const page = Math.max(1, parseInt(pageRaw, 10) || 1);
    const skip = (page - 1) * limit;

    const filter = { doctorId: req.doctor._id };
    if (status && status !== "All" && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }
    if (search && typeof search === "string" && search.trim()) {
      const re = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ patientName: re }, { mobile: re }];
    }

    const [appointments, total] = await Promise.all([
      Appointment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("doctorId", "name specialization imageUrl fee schedule availability")
        .lean(),
      Appointment.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      appointments,
      meta: { page, limit, total, count: appointments.length },
    });
  } catch (error) {
    console.error("getDoctorAppointments Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Doctor: dashboard stats scoped to logged-in doctor
export const getDoctorDashboardStats = async (req, res) => {
  try {
    const doctorId = req.doctor._id;
    const todayStr = new Date().toISOString().slice(0, 10);

    const appointments = await Appointment.find({ doctorId })
      .sort({ createdAt: -1 })
      .lean();

    let pending = 0;
    let confirmed = 0;
    let completed = 0;
    let canceled = 0;
    let rescheduled = 0;
    let paid = 0;
    let earnings = 0;
    let collectedEarnings = 0;
    let todayCount = 0;

    for (const a of appointments) {
      if (a.status === "Pending") pending += 1;
      else if (a.status === "Confirmed") confirmed += 1;
      else if (a.status === "Completed") completed += 1;
      else if (a.status === "Canceled") canceled += 1;
      else if (a.status === "Rescheduled") rescheduled += 1;

      if (a.status === "Confirmed" || a.status === "Completed") {
        earnings += Number(a.fees) || 0;
      }
      if (a.payment?.status === "Paid") {
        paid += 1;
        collectedEarnings += Number(a.payment?.amount ?? a.fees) || 0;
      }

      const effectiveDate =
        a.status === "Rescheduled" && a.rescheduledTo?.date
          ? a.rescheduledTo.date
          : a.date;
      if (effectiveDate === todayStr && a.status !== "Canceled") {
        todayCount += 1;
      }
    }

    return res.json({
      success: true,
      stats: {
        total: appointments.length,
        pending,
        confirmed,
        completed,
        canceled,
        rescheduled,
        paid,
        earnings,
        collectedEarnings,
        todayCount,
      },
      recent: appointments.slice(0, 8),
    });
  } catch (error) {
    console.error("getDoctorDashboardStats Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient/Doctor/Admin: get one appointment
export const getAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    const appointment = await Appointment.findById(id)
      .populate("doctorId", "name specialization imageUrl fee location schedule availability")
      .lean();
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (!canAccessAppointment(req, appointment)) {
      return res.status(403).json({ success: false, message: "Not authorized to view this appointment" });
    }
    return res.json({ success: true, appointment });
  } catch (error) {
    console.error("getAppointmentById Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient: create an appointment (Cash or Online Stripe Checkout in INR)
export const createAppointment = async (req, res) => {
  let createdAppointment = null;
  try {
    const clerkUserId = req.clerkUserId || resolveClerkUserId(req);
    if (!clerkUserId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to book an appointment.",
      });
    }

    const {
      doctorId,
      patientName,
      mobile,
      age = "",
      gender = "",
      date,
      time,
      paymentMethod = "Cash",
    } = req.body || {};

    // Input validation
    if (!doctorId || !mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ success: false, message: "A valid doctorId is required." });
    }
    if (!patientName || !String(patientName).trim()) {
      return res.status(400).json({ success: false, message: "Patient name is required." });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({ success: false, message: "A valid mobile number is required." });
    }
    if (!date || !String(date).trim()) {
      return res.status(400).json({ success: false, message: "Appointment date is required." });
    }
    if (!time || !String(time).trim()) {
      return res.status(400).json({ success: false, message: "Appointment time slot is required." });
    }

    const normalizedMethod = paymentMethod === "Online" ? "Online" : paymentMethod === "Cash" ? "Cash" : null;
    if (!normalizedMethod) {
      return res.status(400).json({ success: false, message: "Payment method must be 'Cash' or 'Online'." });
    }

    const parsedAge = safeNumber(age);
    if (parsedAge !== null && (parsedAge < 0 || parsedAge > 130)) {
      return res.status(400).json({ success: false, message: "Age must be between 0 and 130." });
    }

    // Verify doctor exists and is available
    const doctor = await Doctor.findById(doctorId).lean();
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
    }
    if (doctor.availability !== "Available") {
      return res.status(400).json({ success: false, message: "This doctor is currently unavailable." });
    }

    // Verify requested slot is in the doctor's schedule
    const dateKey = String(date).trim();
    const slotCheck = findSlotInSchedule(doctor.schedule, dateKey, time);
    if (!slotCheck.ok) {
      const msg = slotCheck.hasAnyDate
        ? "Selected time slot is not available in this doctor's schedule."
        : "This doctor has no schedule slots configured yet.";
      return res.status(400).json({ success: false, message: msg });
    }
    const matchedTime = slotCheck.matchedTime;

    // Prevent double booking
    const conflict = await findConflictingAppointment(doctor._id, dateKey, matchedTime);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked. Please choose another slot.",
      });
    }

    // Fee MUST come from the database, never from the client
    const dbFee = Math.max(0, Number(doctor.fee) || 0);

    // Ensure Stripe is configured BEFORE saving if online payment is required
    let stripe = null;
    if (normalizedMethod === "Online" && dbFee > 0) {
      stripe = getStripeClient();
      if (!stripe) {
        return res.status(500).json({
          success: false,
          message: "Online payments are not configured. Set STRIPE_SECRET_KEY in backend/.env or choose Cash.",
        });
      }
    }

    const isFreeOnline = normalizedMethod === "Online" && dbFee === 0;

    createdAppointment = await Appointment.create({
      owner: String(doctor._id),
      createdBy: clerkUserId,
      patientName: String(patientName).trim(),
      mobile: String(mobile).trim(),
      age: parsedAge,
      gender: String(gender || "").trim(),
      doctorId: doctor._id,
      doctorName: doctor.name || "",
      speciality: doctor.specialization || "",
      doctorImage: {
        url: doctor.imageUrl || "",
        publicId: doctor.imagePublicId || "",
      },
      date: dateKey,
      time: matchedTime,
      fees: dbFee,
      status: isFreeOnline ? "Confirmed" : "Pending",
      payment: {
        method: normalizedMethod,
        status: isFreeOnline ? "Paid" : "Pending",
        amount: dbFee,
        providerId: "",
        meta: {},
      },
      paidAt: isFreeOnline ? new Date() : null,
    });

    // If Online payment with fee > 0, create Stripe Checkout Session (INR, test mode)
    if (stripe) {
      const frontendBase = buildFrontendBase(req);
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ["card"],
        mode: "payment",
        line_items: [
          {
            price_data: {
              currency: "inr",
              product_data: {
                name: `Consultation: Dr. ${doctor.name}`,
                description: `${doctor.specialization || "Consultation"} on ${dateKey} at ${matchedTime}`,
              },
              unit_amount: Math.round(dbFee * 100),
            },
            quantity: 1,
          },
        ],
        success_url: `${frontendBase}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=doctor&id=${createdAppointment._id}`,
        cancel_url: `${frontendBase}/payment/cancel?type=doctor&id=${createdAppointment._id}`,
        metadata: {
          type: "doctor",
          appointmentId: String(createdAppointment._id),
          doctorId: String(doctor._id),
          createdBy: clerkUserId,
        },
      });

      createdAppointment.sessionId = session.id;
      createdAppointment.payment.providerId = session.id;
      await createdAppointment.save();

      return res.status(201).json({
        success: true,
        appointment: createdAppointment,
        checkoutUrl: session.url,
        sessionId: session.id,
        message: "Appointment created. Redirecting to payment...",
      });
    }

    return res.status(201).json({
      success: true,
      appointment: createdAppointment,
      message: "Appointment booked successfully.",
    });
  } catch (error) {
    // Roll back dangling unpaid appointment if Stripe session creation failed
    if (createdAppointment?._id) {
      try {
        await Appointment.findByIdAndDelete(createdAppointment._id);
      } catch (cleanupErr) {
        console.warn("Failed to roll back appointment:", cleanupErr?.message || cleanupErr);
      }
    }
    console.error("createAppointment Error:", error);
    return res.status(500).json({
      success: false,
      message: error?.type?.startsWith("Stripe")
        ? `Payment setup failed: ${error.message}`
        : "Server Error",
    });
  }
};

// Patient: verify Stripe Checkout session on the server before marking Paid
export const verifyAppointmentPayment = async (req, res) => {
  try {
    const clerkUserId = req.clerkUserId || resolveClerkUserId(req);
    if (!clerkUserId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const sessionId = req.query.session_id || req.body?.session_id || req.body?.sessionId;
    if (!sessionId || typeof sessionId !== "string") {
      return res.status(400).json({ success: false, message: "session_id is required." });
    }

    const stripe = getStripeClient();
    if (!stripe) {
      return res.status(500).json({
        success: false,
        message: "Stripe is not configured on the server.",
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const appointmentId = session.metadata?.appointmentId;

    const appointment =
      (await Appointment.findOne({ sessionId })) ||
      (appointmentId && mongoose.isValidObjectId(appointmentId)
        ? await Appointment.findById(appointmentId)
        : null);

    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found for this payment session." });
    }

    const isAdmin = Boolean(process.env.MAJOR_ADMIN_ID && clerkUserId === process.env.MAJOR_ADMIN_ID);
    if (appointment.createdBy !== clerkUserId && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not authorized to verify this payment." });
    }

    if (appointment.payment?.status === "Paid") {
      return res.json({ success: true, appointment, alreadyPaid: true, message: "Payment already verified." });
    }

    const expectedAmount = Math.round((Number(appointment.fees) || 0) * 100);
    if (
      session.payment_status === "paid" &&
      String(session.currency || "").toLowerCase() === "inr" &&
      Number(session.amount_total) === expectedAmount
    ) {
      appointment.payment.status = "Paid";
      appointment.payment.amount = Number(appointment.fees) || 0;
      appointment.payment.providerId = typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.id;
      appointment.sessionId = session.id;
      appointment.paidAt = new Date();
      if (appointment.status === "Pending") {
        appointment.status = "Confirmed";
      }
      await appointment.save();

      return res.json({
        success: true,
        appointment,
        message: "Payment verified and appointment confirmed.",
      });
    }

    if (session.status === "expired") {
      appointment.payment.status = "Failed";
      await appointment.save();
    }

    return res.status(400).json({
      success: false,
      message: "Payment has not been completed.",
      paymentStatus: session.payment_status,
      sessionStatus: session.status,
    });
  } catch (error) {
    console.error("verifyAppointmentPayment Error:", error);
    return res.status(500).json({
      success: false,
      message: error?.type?.startsWith("Stripe")
        ? `Stripe verification error: ${error.message}`
        : "Server Error",
    });
  }
};

// Doctor (own) or Admin: update status
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_STATUSES.join(", ")}`,
      });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }

    const isDoctorOwner = req.doctor && String(req.doctor._id) === String(appointment.doctorId);
    if (!req.isAdmin && !isDoctorOwner) {
      return res.status(403).json({ success: false, message: "Only the assigned doctor or admin can update status." });
    }

    if (appointment.status === "Completed" && !req.isAdmin && status !== "Completed") {
      return res.status(400).json({ success: false, message: "Completed appointments cannot be modified." });
    }

    appointment.status = status;
    await appointment.save();

    return res.json({ success: true, appointment, message: "Appointment status updated." });
  } catch (error) {
    console.error("updateAppointmentStatus Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient (own), Doctor (own), or Admin: cancel appointment
export const cancelAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (!canAccessAppointment(req, appointment)) {
      return res.status(403).json({ success: false, message: "Not authorized to cancel this appointment." });
    }
    if (appointment.status === "Completed") {
      return res.status(400).json({ success: false, message: "Completed appointments cannot be canceled." });
    }
    if (appointment.status === "Canceled") {
      return res.status(400).json({ success: false, message: "Appointment is already canceled." });
    }

    appointment.status = "Canceled";
    await appointment.save();

    return res.json({ success: true, appointment, message: "Appointment canceled." });
  } catch (error) {
    console.error("cancelAppointment Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient (own), Doctor (own), or Admin: reschedule appointment
export const rescheduleAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, time } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid appointment ID" });
    }
    if (!date || !String(date).trim() || !time || !String(time).trim()) {
      return res.status(400).json({ success: false, message: "New date and time are required." });
    }

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: "Appointment not found" });
    }
    if (!canAccessAppointment(req, appointment)) {
      return res.status(403).json({ success: false, message: "Not authorized to reschedule this appointment." });
    }
    if (appointment.status === "Completed" || appointment.status === "Canceled") {
      return res.status(400).json({
        success: false,
        message: `${appointment.status} appointments cannot be rescheduled.`,
      });
    }

    const doctor = await Doctor.findById(appointment.doctorId).lean();
    if (!doctor) {
      return res.status(404).json({ success: false, message: "Doctor not found." });
    }

    const dateKey = String(date).trim();
    const slotCheck = findSlotInSchedule(doctor.schedule, dateKey, time);
    if (!slotCheck.ok) {
      return res.status(400).json({
        success: false,
        message: "Selected slot is not in this doctor's schedule.",
      });
    }

    const conflict = await findConflictingAppointment(
      appointment.doctorId,
      dateKey,
      slotCheck.matchedTime,
      appointment._id
    );
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked. Please choose another slot.",
      });
    }

    appointment.status = "Rescheduled";
    appointment.rescheduledTo = { date: dateKey, time: slotCheck.matchedTime };
    await appointment.save();

    return res.json({ success: true, appointment, message: "Appointment rescheduled." });
  } catch (error) {
    console.error("rescheduleAppointment Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};
