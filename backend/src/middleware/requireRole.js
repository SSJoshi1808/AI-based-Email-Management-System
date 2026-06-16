import { supabase } from "../config/supabase.js";

export const attachProfileRole = async (req, res, next) => {
  const userId = req.user?.id;

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("role, status, name")
    .eq("id", userId)
    .single();

  if (error || !data) {
    return res
      .status(403)
      .json({ error: "Profile not found or inaccessible." });
  }

  req.user.role = data.role;
  req.user.status = data.status;
  req.user.name = data.name;

  if (data.status === "inactive") {
    return res.status(403).json({ error: "Account is inactive." });
  }

  next();
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user?.role || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Access denied." });
    }

    next();
  };
};
