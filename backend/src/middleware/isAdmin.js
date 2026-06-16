import { attachProfileRole, requireRole } from "./requireRole.js";

export const isAdmin = [attachProfileRole, requireRole("admin", "super_admin")];
