export const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

export const formatDate = (d) =>
  new Date(d).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// Turns any axios/network error into a readable message for alerts.
export const getErrorMessage = (err, fallback = "Something went wrong. Please try again.") => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (err?.message === "Network Error") {
    return "Cannot reach the server. Check your internet connection and the server address.";
  }
  return err?.message || fallback;
};
