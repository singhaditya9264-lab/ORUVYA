import { getFirebaseAuth } from "../config/firebase.js";
import User from "../models/User.js";

const unauthorized = (res, message = "Authentication required") =>
  res.status(401).json({ success: false, message });

// Returns { decoded } for a valid token, { invalid: reason } for a bad/expired token,
// or { broken: reason } when the SERVER itself is misconfigured (e.g. bad Firebase service account).
const decodeToken = async (req) => {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return { invalid: "No token sent" };
  try {
    return { decoded: await getFirebaseAuth().verifyIdToken(header.slice(7)) };
  } catch (err) {
    console.error("[auth] token verification failed:", err.code || err.name, "-", err.message);
    if (String(err.code || "").startsWith("auth/")) return { invalid: err.message };
    return { broken: err.message };
  }
};

const rejectToken = (res, result) => {
  const dev = process.env.NODE_ENV !== "production";
  if (result.broken) {
    return res.status(500).json({
      success: false,
      message: dev
        ? `Server Firebase setup problem: ${result.broken}`
        : "Authentication service is unavailable",
    });
  }
  return unauthorized(
    res,
    dev && result.invalid ? `Invalid or expired session (${result.invalid})` : "Invalid or expired session. Please log in again."
  );
};

// Verifies the Firebase ID token only. Used by /auth/register, where the
// MongoDB profile does not exist yet.
export const verifyToken = async (req, res, next) => {
  const result = await decodeToken(req);
  if (!result.decoded) return rejectToken(res, result);
  req.firebase = result.decoded;
  next();
};

// Verifies the token AND loads the MongoDB user (the role always comes from MongoDB, never from the client).
export const requireAuth = async (req, res, next) => {
  const result = await decodeToken(req);
  if (!result.decoded) return rejectToken(res, result);
  const decoded = result.decoded;

  const user = await User.findOne({ firebaseUid: decoded.uid });
  if (!user) {
    return res.status(403).json({ success: false, code: "PROFILE_MISSING", message: "Account profile not found" });
  }
  if (!user.isActive) {
    return res.status(403).json({ success: false, message: "This account has been deactivated" });
  }
  req.firebase = decoded;
  req.user = user;
  next();
};

export const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have access to this resource" });
    }
    next();
  };