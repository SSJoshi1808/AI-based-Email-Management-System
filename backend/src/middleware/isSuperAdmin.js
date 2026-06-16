import { attachProfileRole, requireRole } from "./requireRole.js";

export const isSuperAdmin = [attachProfileRole, requireRole("super_admin")];
