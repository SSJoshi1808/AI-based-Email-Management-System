import { supabase } from "../config/supabase";

const GOOGLE_SCOPES = [
  "https://mail.google.com/",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
].join(" ");

export const GOOGLE_RECONNECT_ERROR =
  "Google Gmail access expired or is missing. Reconnect your Gmail account to continue.";

export const isGoogleReconnectMessage = (message = "") =>
  String(message).toLowerCase().includes("google gmail access") ||
  String(message).toLowerCase().includes("google access token") ||
  String(message).toLowerCase().includes("grant gmail permissions again");

export const startGoogleOAuth = async () => {
  return supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      scopes: GOOGLE_SCOPES,
      queryParams: {
        access_type: "offline",
        prompt: "consent select_account",
      },
      redirectTo: "http://localhost:5173/dashboard",
    },
  });
};
