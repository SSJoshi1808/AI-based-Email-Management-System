import express from "express";
import { generateEmail, improveEmail } from "./generate.controller.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/generate", verifyToken, generateEmail);
router.post("/improve", verifyToken, improveEmail);

export default router;
