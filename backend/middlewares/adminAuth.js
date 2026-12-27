import { getAuth } from "@clerk/express";

export function resolveClerkUserId(req) {
  try {
    const serverAuth = typeof getAuth === "function" ? getAuth(req) : null;
    if (serverAuth?.userId) return serverAuth.userId;
  } catch (err) {
    console.warn("Clerk getAuth warning:", err?.message || err);
  }
  const auth = req.auth;
  if (typeof auth === "function") {
    try {
      return auth()?.userId || null;
    } catch {
      return null;
    }
  }
  return auth?.userId || null;
}

export default function adminAuth(req, res, next) {
  const majorAdminId = process.env.MAJOR_ADMIN_ID;
  if (!majorAdminId) {
    console.error("MAJOR_ADMIN_ID is not configured");
    return res.status(500).json({
      success: false,
      message: "Server misconfigured: MAJOR_ADMIN_ID is not set",
    });
  }

  const userId = resolveClerkUserId(req);
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: "Authentication required",
    });
  }

  if (userId !== majorAdminId) {
    return res.status(403).json({
      success: false,
      message: "Admin access required",
    });
  }

  req.adminUserId = userId;
  next();
}
