const FIREBASE_ERRORS = {
  "auth/invalid-credential": "Incorrect email or password",
  "auth/invalid-email": "Enter a valid email address",
  "auth/user-not-found": "No account found with this email",
  "auth/wrong-password": "Incorrect email or password",
  "auth/email-already-in-use": "An account with this email already exists",
  "auth/weak-password": "Password must be at least 6 characters",
  "auth/too-many-requests": "Too many attempts. Please try again later",
  "auth/network-request-failed": "Network error. Check your connection",
};

export const authErrorMessage = (err) =>
  FIREBASE_ERRORS[err?.code] || err?.response?.data?.message || err?.message || "Something went wrong";
