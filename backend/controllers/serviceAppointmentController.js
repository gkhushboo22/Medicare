import mongoose from "mongoose";
import Service from "../models/Service.js";
import ServiceAppointment from "../models/ServiceAppointment.js";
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

async function adjustServiceCounts(serviceId, prevStatus, nextStatus) {
  const inc = {};
  if (prevStatus !== "Completed" && nextStatus === "Completed") inc.completed = 1;
  if (prevStatus === "Completed" && nextStatus !== "Completed") inc.completed = -1;
  if (prevStatus !== "Canceled" && nextStatus === "Canceled") inc.canceled = 1;
  if (prevStatus === "Canceled" && nextStatus !== "Canceled") inc.canceled = -1;
  if (Object.keys(inc).length > 0) {
    await Service.findByIdAndUpdate(serviceId, { $inc: inc });
  }
}

async function findConflictingServiceBooking(serviceId, date, time, excludeId = null) {
  return ServiceAppointment.findOne({
    ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    serviceId,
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

function canAccessServiceBooking(req, booking) {
  if (req.isAdmin) return true;
  if (req.clerkUserId && booking.createdBy === req.clerkUserId) return true;
  return false;
}

// Patient: create a service appointment
export const createServiceAppointment = async (req, res) => {
  let createdBooking = null;
  try {
    const clerkUserId = req.clerkUserId || resolveClerkUserId(req);
    if (!clerkUserId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }

    const {
      serviceId,
      patientName,
      mobile,
      age = "",
      gender = "",
      email = "",
      date,
      time,
      paymentMethod = "Cash",
    } = req.body || {};

    if (!serviceId || !mongoose.isValidObjectId(serviceId)) {
      return res.status(400).json({ success: false, message: "A valid serviceId is required." });
    }
    if (!patientName || !String(patientName).trim()) {
      return res.status(400).json({ success: false, message: "Patient name is required." });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({ success: false, message: "A valid mobile number is required." });
    }
    if (!date || !String(date).trim() || !time || !String(time).trim()) {
      return res.status(400).json({ success: false, message: "Date and time slot are required." });
    }

    const normalizedMethod = paymentMethod === "Online" ? "Online" : paymentMethod === "Cash" ? "Cash" : null;
    if (!normalizedMethod) {
      return res.status(400).json({ success: false, message: "Payment method must be 'Cash' or 'Online'." });
    }

    const parsedAge = safeNumber(age);
    if (parsedAge !== null && (parsedAge < 0 || parsedAge > 130)) {
      return res.status(400).json({ success: false, message: "Age must be between 0 and 130." });
    }

    const service = await Service.findById(serviceId).lean();
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }
    if (!service.available) {
      return res.status(400).json({ success: false, message: "This service is currently unavailable." });
    }

    const dateKey = String(date).trim();
    const slotCheck = findSlotInSchedule(service.slots, dateKey, time);
    if (!slotCheck.ok) {
      const msg = slotCheck.hasAnyDate
        ? "Selected time slot is not available for this service."
        : "This service has no schedule slots configured yet.";
      return res.status(400).json({ success: false, message: msg });
    }
    const matchedTime = slotCheck.matchedTime;

    const conflict = await findConflictingServiceBooking(service._id, dateKey, matchedTime);
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked. Please choose another slot.",
      });
    }

    const dbPrice = Math.max(0, Number(service.price) || 0);

    let stripe = null;
    if (normalizedMethod === "Online" && dbPrice > 0) {
      stripe = getStripeClient();
      if (!stripe) {
        return res.status(500).json({
          success: false,
          message: "Online payments are not configured. Set STRIPE_SECRET_KEY in backend/.env or choose Cash.",
        });
      }
    }

    const isFreeOnline = normalizedMethod === "Online" && dbPrice === 0;

    createdBooking = await ServiceAppointment.create({
      createdBy: clerkUserId,
      patientName: String(patientName).trim(),
      mobile: String(mobile).trim(),
      age: parsedAge,
      gender: String(gender || "").trim(),
      email: String(email || "").trim(),
      serviceId: service._id,
      serviceName: service.name || "",
      serviceImage: {
        url: service.imageUrl || "",
        publicId: service.imagePublicId || "",
      },
      date: dateKey,
      time: matchedTime,
      price: dbPrice,
      status: isFreeOnline ? "Confirmed" : "Pending",
      payment: {
        method: normalizedMethod,
        status: isFreeOnline ? "Paid" : "Pending",
        amount: dbPrice,
        providerId: "",
        meta: {},
      },
      paidAt: isFreeOnline ? new Date() : null,
    });

    await Service.findByIdAndUpdate(service._id, { $inc: { totalAppointments: 1 } });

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
                name: service.name,
                description: `Service booking on ${dateKey} at ${matchedTime}`,
              },
              unit_amount: Math.round(dbPrice * 100),
            },
            quantity: 1,
          },
        ],
        success_url: `${frontendBase}/payment/success?session_id={CHECKOUT_SESSION_ID}&type=service&id=${createdBooking._id}`,
        cancel_url: `${frontendBase}/payment/cancel?type=service&id=${createdBooking._id}`,
        metadata: {
          type: "service",
          serviceAppointmentId: String(createdBooking._id),
          serviceId: String(service._id),
          createdBy: clerkUserId,
        },
      });

      createdBooking.sessionId = session.id;
      createdBooking.payment.providerId = session.id;
      await createdBooking.save();

      return res.status(201).json({
        success: true,
        appointment: createdBooking,
        checkoutUrl: session.url,
        sessionId: session.id,
        message: "Service booking created. Redirecting to payment...",
      });
    }

    return res.status(201).json({
      success: true,
      appointment: createdBooking,
      message: "Service booked successfully.",
    });
  } catch (error) {
    if (createdBooking?._id) {
      try {
        await ServiceAppointment.findByIdAndDelete(createdBooking._id);
        await Service.findByIdAndUpdate(createdBooking.serviceId, { $inc: { totalAppointments: -1 } });
      } catch (cleanupErr) {
        console.warn("Failed to roll back service appointment:", cleanupErr?.message || cleanupErr);
      }
    }
    console.error("createServiceAppointment Error:", error);
    return res.status(500).json({
      success: false,
      message: error?.type?.startsWith("Stripe")
        ? `Payment setup failed: ${error.message}`
        : "Server Error",
    });
  }
};

// Patient: verify Stripe Checkout session for service booking
export const verifyServicePayment = async (req, res) => {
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
      return res.status(500).json({ success: false, message: "Stripe is not configured on the server." });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const bookingId = session.metadata?.serviceAppointmentId;

    const booking =
      (await ServiceAppointment.findOne({ sessionId })) ||
      (bookingId && mongoose.isValidObjectId(bookingId)
        ? await ServiceAppointment.findById(bookingId)
        : null);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Service booking not found for this session." });
    }

    const isAdmin = Boolean(process.env.MAJOR_ADMIN_ID && clerkUserId === process.env.MAJOR_ADMIN_ID);
    if (booking.createdBy !== clerkUserId && !isAdmin) {
      return res.status(403).json({ success: false, message: "Not authorized to verify this payment." });
    }

    if (booking.payment?.status === "Paid") {
      return res.json({ success: true, appointment: booking, alreadyPaid: true, message: "Payment already verified." });
    }

    const expectedAmount = Math.round((Number(booking.price) || 0) * 100);
    if (
      session.payment_status === "paid" &&
      String(session.currency || "").toLowerCase() === "inr" &&
      Number(session.amount_total) === expectedAmount
    ) {
      booking.payment.status = "Paid";
      booking.payment.amount = Number(booking.price) || 0;
      booking.payment.providerId = typeof session.payment_intent === "string"
        ? session.payment_intent
        : session.id;
      booking.sessionId = session.id;
      booking.paidAt = new Date();
      if (booking.status === "Pending") {
        booking.status = "Confirmed";
      }
      await booking.save();

      return res.json({
        success: true,
        appointment: booking,
        message: "Payment verified and service booking confirmed.",
      });
    }

    if (session.status === "expired") {
      booking.payment.status = "Failed";
      await booking.save();
    }

    return res.status(400).json({
      success: false,
      message: "Payment has not been completed.",
      paymentStatus: session.payment_status,
      sessionStatus: session.status,
    });
  } catch (error) {
    console.error("verifyServicePayment Error:", error);
    return res.status(500).json({
      success: false,
      message: error?.type?.startsWith("Stripe")
        ? `Stripe verification error: ${error.message}`
        : "Server Error",
    });
  }
};

// Patient: own service bookings
export const getMyServiceAppointments = async (req, res) => {
  try {
    const clerkUserId = req.clerkUserId || resolveClerkUserId(req);
    if (!clerkUserId) {
      return res.status(401).json({ success: false, message: "Authentication required." });
    }
    const appointments = await ServiceAppointment.find({ createdBy: clerkUserId })
      .sort({ createdAt: -1 })
      .populate("serviceId", "name price imageUrl slots available")
      .lean();
    return res.json({ success: true, appointments });
  } catch (error) {
    console.error("getMyServiceAppointments Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Admin: list all service bookings
export const getServiceAppointments = async (req, res) => {
  try {
    const {
      serviceId,
      status,
      search = "",
      limit: limitRaw = 50,
      page: pageRaw = 1,
    } = req.query;

    const limit = Math.min(200, Math.max(1, parseInt(limitRaw, 10) || 50));
    const page = Math.max(1, parseInt(pageRaw, 10) || 1);
    const skip = (page - 1) * limit;

    const filter = {};
    if (serviceId) {
      if (!mongoose.isValidObjectId(serviceId)) {
        return res.status(400).json({ success: false, message: "Invalid serviceId" });
      }
      filter.serviceId = serviceId;
    }
    if (status && VALID_STATUSES.includes(status)) filter.status = status;
    if (search && typeof search === "string" && search.trim()) {
      const re = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ patientName: re }, { mobile: re }, { serviceName: re }];
    }

    const [appointments, total] = await Promise.all([
      ServiceAppointment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("serviceId", "name price imageUrl")
        .lean(),
      ServiceAppointment.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      appointments,
      meta: { page, limit, total, count: appointments.length },
    });
  } catch (error) {
    console.error("getServiceAppointments Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient (own) or Admin: get one service booking
export const getServiceAppointmentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID" });
    }
    const booking = await ServiceAppointment.findById(id)
      .populate("serviceId", "name price imageUrl slots available")
      .lean();
    if (!booking) {
      return res.status(404).json({ success: false, message: "Service booking not found" });
    }
    if (!canAccessServiceBooking(req, booking)) {
      return res.status(403).json({ success: false, message: "Not authorized to view this booking" });
    }
    return res.json({ success: true, appointment: booking });
  } catch (error) {
    console.error("getServiceAppointmentById Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Admin: update service booking status & sync Service counts
export const updateServiceAppointmentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID" });
    }
    if (!status || !VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status must be one of: ${VALID_STATUSES.join(", ")}`,
      });
    }

    const booking = await ServiceAppointment.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Service booking not found" });
    }

    const prevStatus = booking.status;
    if (prevStatus !== status) {
      booking.status = status;
      await booking.save();
      await adjustServiceCounts(booking.serviceId, prevStatus, status);
    }

    return res.json({ success: true, appointment: booking, message: "Service booking status updated." });
  } catch (error) {
    console.error("updateServiceAppointmentStatus Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient (own) or Admin: cancel service booking & sync Service.canceled
export const cancelServiceAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID" });
    }

    const booking = await ServiceAppointment.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Service booking not found" });
    }
    if (!canAccessServiceBooking(req, booking)) {
      return res.status(403).json({ success: false, message: "Not authorized to cancel this booking." });
    }
    if (booking.status === "Completed") {
      return res.status(400).json({ success: false, message: "Completed bookings cannot be canceled." });
    }
    if (booking.status === "Canceled") {
      return res.status(400).json({ success: false, message: "Booking is already canceled." });
    }

    const prevStatus = booking.status;
    booking.status = "Canceled";
    await booking.save();
    await adjustServiceCounts(booking.serviceId, prevStatus, "Canceled");

    return res.json({ success: true, appointment: booking, message: "Service booking canceled." });
  } catch (error) {
    console.error("cancelServiceAppointment Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Patient (own) or Admin: reschedule service booking
export const rescheduleServiceAppointment = async (req, res) => {
  try {
    const { id } = req.params;
    const { date, time } = req.body || {};

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID" });
    }
    if (!date || !String(date).trim() || !time || !String(time).trim()) {
      return res.status(400).json({ success: false, message: "New date and time are required." });
    }

    const booking = await ServiceAppointment.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Service booking not found" });
    }
    if (!canAccessServiceBooking(req, booking)) {
      return res.status(403).json({ success: false, message: "Not authorized to reschedule this booking." });
    }
    if (booking.status === "Completed" || booking.status === "Canceled") {
      return res.status(400).json({
        success: false,
        message: `${booking.status} bookings cannot be rescheduled.`,
      });
    }

    const service = await Service.findById(booking.serviceId).lean();
    if (!service) {
      return res.status(404).json({ success: false, message: "Service not found." });
    }

    const dateKey = String(date).trim();
    const slotCheck = findSlotInSchedule(service.slots, dateKey, time);
    if (!slotCheck.ok) {
      return res.status(400).json({
        success: false,
        message: "Selected slot is not available for this service.",
      });
    }

    const conflict = await findConflictingServiceBooking(
      booking.serviceId,
      dateKey,
      slotCheck.matchedTime,
      booking._id
    );
    if (conflict) {
      return res.status(409).json({
        success: false,
        message: "This time slot is already booked. Please choose another slot.",
      });
    }

    booking.status = "Rescheduled";
    booking.rescheduledTo = { date: dateKey, time: slotCheck.matchedTime };
    await booking.save();

    return res.json({ success: true, appointment: booking, message: "Service booking rescheduled." });
  } catch (error) {
    console.error("rescheduleServiceAppointment Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
};
