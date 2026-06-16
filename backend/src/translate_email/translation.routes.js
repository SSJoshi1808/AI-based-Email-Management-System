import express from "express";
import { translateEmailController } from "./translation.controller.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/translate-email", verifyToken, translateEmailController);

export default router;
