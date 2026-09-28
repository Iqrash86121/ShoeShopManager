import axios from "axios";

// Server address:
// - Android emulator:        http://10.0.2.2:5000/api
// - iOS simulator:           http://localhost:5000/api
// - Physical phone (Wi-Fi):  http://<your-computer-LAN-IP>:5000/api  (e.g. http://192.168.1.5:5000/api)
export const BASE_URL = "https://shoes-qjzn.onrender.com/api"; // <-- replace with your computer's IP

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Called by AuthContext on login/logout so every request carries the token.
export const setAuthToken = (token) => {
  if (token) apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
  else delete apiClient.defaults.headers.common.Authorization;
};

// AuthContext registers a handler here; it runs when the server rejects an expired session.
export const authEvents = { onUnauthorized: null };

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || "";
    const isLoginCall = url.includes("/auth/login");
    if (error?.response?.status === 401 && !isLoginCall && authEvents.onUnauthorized) {
      authEvents.onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export default apiClient;
