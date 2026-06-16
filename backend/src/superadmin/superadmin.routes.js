import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import { attachProfileRole, requireRole } from "../middleware/requireRole.js";
import * as superAdminController from "./superadmin.controller.js";

const router = express.Router();

router.use(verifyToken, attachProfileRole, requireRole("super_admin"));

router.put("/roles/:id", superAdminController.updateUserRole);
router.put("/token-limit/:userId", superAdminController.updateTokenLimit);
router.put("/api-keys/:userId", superAdminController.saveUserApiKey);
router.patch("/api-key-requests/:id", superAdminController.reviewApiKeyRequest);
router.get("/analytics", superAdminController.getAnalytics);
router.get("/api-keys", superAdminController.getApiKeys);

export default router;
