import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import { attachProfileRole, requireRole } from "../middleware/requireRole.js";
import * as adminController from "./admin.controller.js";

const router = express.Router();

router.use(verifyToken, attachProfileRole, requireRole("admin", "super_admin"));

router.get("/stats", adminController.getStats);
router.get("/filter-options", adminController.getFilterOptions);
router.get("/users", adminController.getAllUsers);
router.patch("/users/:id/status", adminController.updateUserStatus);
router.get("/ai-logs", adminController.getActivityLogs);
router.get("/api-key-requests", adminController.getApiKeyRequests);
router.patch("/api-key-requests/:id", adminController.updateApiKeyRequest);

// Backward-compatible aliases for the existing app.
router.get("/logs", adminController.getActivityLogs);
router.put("/api-key-requests/:id", adminController.updateApiKeyRequest);

export default router;
