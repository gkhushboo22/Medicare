import { resolveClerkUserId } from "./adminAuth.js";

export default function patientAuth(req, res, next) {
  const userId = resolveClerkUserId(req);
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }
  req.clerkUserId = userId;
  next();
}
