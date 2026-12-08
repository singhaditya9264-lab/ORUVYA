export const homeFor = (role) =>
  ({ admin: "/admin", vendor: "/vendor/dashboard", customer: "/my-bookings" })[role] || "/";
