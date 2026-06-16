import * as authService from "./auth.service.js";
//logic
export const signup = async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: "Email and password and name are required" });
  }

  const result = await authService.signupUser(email, password, name);

  if (result.error) {
    return res.status(400).json(result);
  }

  res.json(result);
};

export const verifyOtp = async (req, res) => {
  const { email, code } = req.body;

  const result = await authService.verifyEmailOtp(email, code);

  if (result.error) {
    return res.status(400).json(result);
  }

  res.json(result);
};

export const googleSignIn = async (req, res) => {
  const result = await authService.getGoogleOAuthUrl();
  if (result.error) {
    return res.status(400).json(result);
  }
  // Return the authorization URL so the frontend can redirect the user
  res.json(result);
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  const result = await authService.loginUser(email, password);

  if (result.error) {
    return res.status(401).json(result);
  }

  res.json(result);
};
