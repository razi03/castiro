import apiClient from "@/lib/api";

interface SignInPayload {
  email: string;
  password: string;
}

interface SignUpPayload {
  email: string;
  password: string;
  name?: string;
}

interface VerifyOtpPayload {
  email: string;
  otp: string;
}

const authService = {
  signIn: async (payload: SignInPayload) => {
    const response = await apiClient.post("/auth/signin", payload);
    return response.data;
  },

  signUp: async (payload: SignUpPayload) => {
    const response = await apiClient.post("/auth/signup", payload);
    return response.data;
  },

  verifyOtp: async (payload: VerifyOtpPayload) => {
    const response = await apiClient.post("/auth/verify-otp", payload);
    return response.data;
  },

  resendOtp: async (email: string) => {
    const response = await apiClient.post("/auth/resend-otp", { email });
    return response.data;
  },

  googleSignIn: async () => {
    window.location.href = `${import.meta.env.VITE_API_URL || ""}/auth/google`;
  },

  logout: async () => {
    const response = await apiClient.post("/auth/logout");
    return response.data;
  },
};

export default authService;
