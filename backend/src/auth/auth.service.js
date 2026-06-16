import { supabase } from "../config/supabase.js";

const getFriendlyAuthError = (message = "") => {
  const normalizedMessage = String(message).toLowerCase();

  if (
    normalizedMessage.includes("weak_password") ||
    normalizedMessage.includes("password should") ||
    normalizedMessage.includes("password is too weak")
  ) {
    return "Password is too weak. Use at least 6 characters with a mix of letters, numbers, or symbols.";
  }

  return message || "Authentication failed. Please try again.";
};

//backend interaction
export const signupUser = async (email, password, name) => {
  console.log("🔥 SIGNUP FUNCTION CALLED");

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        name: name,
      }
    }
  });

  if (error) {
    console.error("Signup error:", error);
    return { error: getFriendlyAuthError(error.message) };
  }

  return { message: "OTP sent to email. Please verify." };
};

export const loginUser = async (email, password) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: error.message };
  }
  const userId = data.user.id;

  // 🔥 get role from profiles
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    console.error("Profile fetch error:", profileError);
  }
  return {
    message: "Login successful",
    session: data.session,
    role: profile?.role || 'user' // ✅ IMPORTANT
  };
};

export const verifyEmailOtp = async (email, token) => {
  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "signup", // ✅ Fixed to 'signup' to match traditional password registration
  });

  if (error) {
    console.error("Verify OTP error:", error);
    return { error: error.message };
  }

  return {
    message: "Email verified successfully!",
    session: data.session,
  };
};

export const getGoogleOAuthUrl = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      scopes: `
        https://www.googleapis.com/auth/userinfo.email 
        https://www.googleapis.com/auth/userinfo.profile 
        https://www.googleapis.com/auth/gmail.readonly
      `,
      queryParams: {
        access_type: "offline",
        prompt: "consent select_account",
      },
      redirectTo: "http://localhost:5173/dashboard",
    },
  });

  if (error) return { error: error.message };

  return { url: data.url };
};
