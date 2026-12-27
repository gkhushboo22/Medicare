import jwt from "jsonwebtoken";
import Doctor from "../models/Doctor.js";
import { resolveClerkUserId } from "./adminAuth.js";

/**
 * Accepts either a Clerk session (patient or admin) OR a doctor JWT.
 * Sets req.clerkUserId / req.isAdmin for Clerk, or req.doctor for doctor JWT.
 */
export default async function anyAuth(req, res, next) {
  // 1. Check Clerk session first
  const clerkUserId = resolveClerkUserId(req);
  if (clerkUserId) {
    req.clerkUserId = clerkUserId;
    const majorAdminId = process.env.MAJOR_ADMIN_ID;
    req.isAdmin = Boolean(majorAdminId && clerkUserId === majorAdminId);
    return next();
  }

  // 2. Otherwise check Doctor Bearer JWT
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET;
    if (secret && token) {
      try {
        const payload = jwt.verify(token, secret);
        if (payload?.id && (!payload.role || payload.role === "doctor")) {
          const doctor = await Doctor.findById(payload.id).select("-password");
          if (doctor) {
            req.doctor = doctor;
            return next();
          }
        }
      } catch {
        // Fall through to 401
      }
    }
  }

  return res.status(401).json({
    success: false,
    message: "Authentication required",
  });
}
