import ContactMessage from "../models/ContactMessage.js";
import { resolveClerkUserId } from "../middlewares/adminAuth.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function createContactMessage(req, res) {
  try {
    const {
      name = "",
      email = "",
      phone = "",
      department = "",
      service = "",
      message = "",
    } = req.body || {};

    if (!String(name).trim()) {
      return res.status(400).json({ success: false, message: "Full name is required." });
    }
    if (!EMAIL_RE.test(String(email).trim())) {
      return res.status(400).json({ success: false, message: "Please provide a valid email address." });
    }
    if (String(message).trim().length < 5) {
      return res.status(400).json({ success: false, message: "Message must be at least 5 characters." });
    }

    const clerkUserId = resolveClerkUserId(req);

    const saved = await ContactMessage.create({
      name: String(name).trim(),
      email: String(email).trim().toLowerCase(),
      phone: String(phone || "").trim(),
      department: String(department || "").trim(),
      service: String(service || "").trim(),
      message: String(message).trim(),
      createdBy: clerkUserId || null,
    });

    return res.status(201).json({
      success: true,
      data: saved,
      message: "Thank you! Your message has been sent successfully.",
    });
  } catch (error) {
    console.error("createContactMessage Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to save your message. Please try again.",
    });
  }
}

export async function getContactMessages(req, res) {
  try {
    const messages = await ContactMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.json({ success: true, messages });
  } catch (error) {
    console.error("getContactMessages Error:", error);
    return res.status(500).json({ success: false, message: "Server Error" });
  }
}
