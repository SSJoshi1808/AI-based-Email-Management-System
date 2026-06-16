import express from "express";
import { processEmail } from "../task_extract/task.controller.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/analyze-email", verifyToken, processEmail);

export default router;
