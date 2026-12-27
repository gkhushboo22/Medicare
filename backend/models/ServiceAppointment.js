import mongoose from "mongoose";

const serviceAppointmentSchema = new mongoose.Schema(
  {
    createdBy: { type: String, required: true, index: true },

    // Patient info
    patientName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    age: { type: Number, default: null },
    gender: { type: String, default: "" },
    email: { type: String, default: "", trim: true },

    // Service info
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Service",
      required: true,
      index: true,
    },
    serviceName: { type: String, default: "" },
    serviceImage: {
      url: { type: String, default: "" },
      publicId: { type: String, default: "" },
    },

    date: { type: String, required: true },
    time: { type: String, required: true },

    // Always computed from Service.price in DB
    price: { type: Number, required: true, min: 0, default: 0 },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Completed", "Canceled", "Rescheduled"],
      default: "Pending",
    },

    rescheduledTo: {
      date: { type: String },
      time: { type: String },
    },

    payment: {
      method: {
        type: String,
        enum: ["Cash", "Online"],
        default: "Cash",
      },
      status: {
        type: String,
        enum: ["Pending", "Paid", "Failed", "Refunded"],
        default: "Pending",
      },
      amount: { type: Number, default: 0 },
      providerId: { type: String, default: "" },
      meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    },

    sessionId: { type: String, default: null, index: true },
    paidAt: { type: Date, default: null },
  },
  { timestamps: true }
);

const ServiceAppointment =
  mongoose.models.ServiceAppointment ||
  mongoose.model("ServiceAppointment", serviceAppointmentSchema);

export default ServiceAppointment;
