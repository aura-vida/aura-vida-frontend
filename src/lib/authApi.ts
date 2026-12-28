import type { EventBooking } from "@/lib/eventsApi";
import type { Review } from "@/lib/reviewsApi";
import { api, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from "@/lib/api";

export const AUTH_USER_KEY = "aura_auth_user";
export const AUTH_PROFILE_KEY = "aura_auth_profile";
export const AUTH_SESSION_KEY = "aura_auth_session";
export const GUEST_TOKEN_KEY = "aura_guest_token";
export const GUEST_EMAIL_KEY = "aura_guest_email";

export type AuthUser = {
  id: string;
  email: string;
};

export type AuthProfile = {
  id?: string;
  full_name: string | null;
  phone: string | null;
  practitioner_slug: string | null;
  referral_code: string | null;
  credit_inr: number | null;
  referral_count?: number;
  role?: string | null;
  status?: string | null;           // e.g. 'active', 'suspended'
  referred_by?: string | null;      // UUID of referrer
  created_at?: string | null;
  updated_at?: string | null;
};

export type AuthSession = {
  access_token: string;
  refresh_token: string | null;
  expires_in?: number;
  token_type?: string;
};

export type AuthResult = {
  message?: string;
  user: AuthUser | null;
  profile: AuthProfile | null;
  session: AuthSession | null;
  requiresGuestVerification?: boolean;
  email?: string;
};

type BackendAuthResponse = {
  message?: string;
  requiresGuestVerification?: boolean;
  email?: string;
  user?: {
    id?: string;
    email?: string;
    profile?: AuthProfile | null;
  } | null;
  session?: AuthSession | null;
};

const toAuthResult = (data: BackendAuthResponse): AuthResult => {
  const raw = data.user;
  const user =
    raw?.id && raw?.email
      ? { id: raw.id, email: raw.email }
      : null;
  return {
    message: data.message,
    user,
    profile: raw?.profile ?? null,
    session: data.session ?? null,
    requiresGuestVerification: data.requiresGuestVerification,
    email: data.email,
  };
};

export const loadStoredAuth = (): AuthResult => {
  try {
    const userRaw = localStorage.getItem(AUTH_USER_KEY);
    const profileRaw = localStorage.getItem(AUTH_PROFILE_KEY);
    const sessionRaw = localStorage.getItem(AUTH_SESSION_KEY);
    return {
      user: userRaw ? (JSON.parse(userRaw) as AuthUser) : null,
      profile: profileRaw ? (JSON.parse(profileRaw) as AuthProfile) : null,
      session: sessionRaw ? (JSON.parse(sessionRaw) as AuthSession) : null,
    };
  } catch {
    return { user: null, profile: null, session: null };
  }
};

export const persistAuth = (result: AuthResult) => {
  if (result.session?.access_token && result.user) {
    localStorage.setItem(ACCESS_TOKEN_KEY, result.session.access_token);
    localStorage.setItem(REFRESH_TOKEN_KEY, result.session.refresh_token ?? "");
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(result.user));
    localStorage.setItem(AUTH_PROFILE_KEY, JSON.stringify(result.profile));
    localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(result.session));
    return;
  }
  clearAuth();
};

export const clearAuth = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
  localStorage.removeItem(AUTH_PROFILE_KEY);
  localStorage.removeItem(AUTH_SESSION_KEY);
};

export const registerUser = async (payload: {
  email: string;
  password: string;
  name: string;
  phone?: string;
  role?: "Customer" | "Practitioner" | "Admin";
  referral_code?: string;
  guest_token?: string;
}) => {
  const data = await api<BackendAuthResponse>("/api/auth/register", {
    method: "POST",
    body: {
      email: payload.email,
      password: payload.password,
      name: payload.name,
      phone: payload.phone,
      role: payload.role ?? "Customer",
      referral_code: payload.referral_code,
      guest_token: payload.guest_token,
    },
  });
  return toAuthResult(data);
};

export const loginUser = async (payload: { email: string; password: string }) => {
  const data = await api<BackendAuthResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
  });
  return toAuthResult(data);
};

export const logoutUser = () =>
  api<{ message: string }>("/api/auth/logout", { method: "POST" });

export const sendOtp = (identifier: string) =>
  api<{ message: string }>("/api/auth/send-otp", {
    method: "POST",
    body: { identifier },
  });

export const verifyOtp = async (payload: { identifier: string; otp: string }) => {
  const data = await api<BackendAuthResponse>("/api/auth/verify-otp", {
    method: "POST",
    body: payload,
  });
  return toAuthResult(data);
};

export const verifyMagicLink = async (tokenHash: string) => {
  const data = await api<BackendAuthResponse>("/api/auth/verify-magic-link", {
    method: "POST",
    body: { token_hash: tokenHash },
  });
  return toAuthResult(data);
};

export const requestPasswordReset = (email: string) =>
  api<{ message: string }>("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
  });

export const resetPassword = (token: string, payload: { email: string; password: string }) =>
  api<{ message: string }>(`/api/auth/reset-password/${encodeURIComponent(token)}`, {
    method: "POST",
    body: payload,
  });

// ─── Guest Booking Access & Account Conversion ──────────────────────────────

export type GuestSession = {
  guestToken: string;
  email: string;
};

export type GuestVerifyResponse = {
  message: string;
  guestToken: string;
  email: string;
  isGuestAccount: boolean;
  bookingsCount: number;
};

export type GuestBooking = {
  id: string;
  practitioner_slug: string | null;
  practitioner_name: string | null;
  practitioner_whatsapp_number?: string | null;
  item_id: string | null;
  amount: number | null;
  currency: string | null;
  mode: string | null;
  scheduled_at: string | null;
  status: string | null;
  group_size?: number | null;
  attendees?: { name?: string; email?: string }[] | null;
  meeting_location?: {
    address?: string;
    meet_link?: string;
    type?: string;
  } | null;
  pin?: string | null;
  razorpay_order_id?: string | null;
  guest_email?: string | null;
  is_guest?: boolean | null;
  created_at?: string | null;
};

export const loadStoredGuestSession = (): GuestSession | null => {
  try {
    const guestToken = localStorage.getItem(GUEST_TOKEN_KEY);
    const email = localStorage.getItem(GUEST_EMAIL_KEY);
    if (!guestToken || !email) return null;
    return { guestToken, email };
  } catch {
    return null;
  }
};

export const persistGuestSession = (session: GuestSession) => {
  localStorage.setItem(GUEST_TOKEN_KEY, session.guestToken);
  localStorage.setItem(GUEST_EMAIL_KEY, session.email);
};

export const clearGuestSession = () => {
  localStorage.removeItem(GUEST_TOKEN_KEY);
  localStorage.removeItem(GUEST_EMAIL_KEY);
};

export const sendGuestCode = (email: string) =>
  api<{ message: string; email: string; expiresInSeconds: number }>("/api/auth/guest/send-code", {
    method: "POST",
    body: { email },
  });

export const verifyGuestAccess = (payload: { email: string; otp?: string; token?: string }) =>
  api<GuestVerifyResponse>("/api/auth/guest/verify", {
    method: "POST",
    body: payload,
  });

export const completeGuestSignup = async (payload: {
  email: string;
  otp: string;
  password: string;
  name?: string;
  phone?: string;
}) => {
  const data = await api<BackendAuthResponse>("/api/auth/guest/complete-signup", {
    method: "POST",
    body: payload,
  });
  return toAuthResult(data);
};

export const getGuestBookings = (token?: string) => {
  const guestToken = token || loadStoredGuestSession()?.guestToken;
  if (!guestToken) {
    return Promise.reject(new Error("Guest verification required. Please verify your email."));
  }
  return api<{
    email: string;
    isGuestAccount: boolean;
    bookings: GuestBooking[];
    eventBookings?: EventBooking[];
    reviewsByBooking?: Record<string, Review>;
  }>("/api/guest/bookings", {
    headers: {
      "X-Guest-Token": guestToken,
    },
  });
};

export const submitGuestReview = (
  payload: { booking_id: string; practitioner_id?: string; rating: number; comment?: string },
  token?: string
) => {
  const guestToken = token || loadStoredGuestSession()?.guestToken;
  if (!guestToken) {
    return Promise.reject(new Error("Guest verification required. Please verify your email."));
  }
  return api<{ message: string; data: Review }>("/api/guest/reviews", {
    method: "POST",
    body: payload,
    headers: {
      "X-Guest-Token": guestToken,
    },
  });
};
