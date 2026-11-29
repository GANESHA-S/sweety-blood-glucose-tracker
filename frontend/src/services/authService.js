import api from "./api";

// Create a new account
export async function registerUser(userData) {
  const response = await api.post("/auth/register", userData);
  return response.data;
}

// Log in; the response contains the token and the user
export async function loginUser(credentials) {
  const response = await api.post("/auth/login", credentials);
  return response.data;
}
