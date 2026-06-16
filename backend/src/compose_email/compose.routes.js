import express from "express";
import { scheduleEmail, sendEmail } from "./compose.controller.js";

const router = express.Router();

router.post("/send", sendEmail);
router.post("/schedule", scheduleEmail);

export default router;
