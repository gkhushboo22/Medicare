import Stripe from "stripe";

export function getStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.trim()) return null;
  return new Stripe(key.trim());
}

export function buildFrontendBase(req) {
  const envUrl = process.env.FRONTEND_URL;
  if (envUrl && envUrl.trim()) return envUrl.trim().replace(/\/$/, "");
  const origin = req.get("origin");
  if (origin) return origin.replace(/\/$/, "");
  return "http://localhost:5173";
}
