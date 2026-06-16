import express from "express";
import { verifyToken } from "../middleware/authMiddleware.js";
import * as apiKeyController from "./apiKey.controller.js";

const router = express.Router();

router.post("/request", verifyToken, apiKeyController.createApiKeyRequest);

export default router;
