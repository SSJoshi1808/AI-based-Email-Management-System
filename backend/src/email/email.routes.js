import express from "express";
import { getInbox, toggleStar, trashEmail, sendReply, markUnread, downloadAttachment } from "./email.controller.js";

const router = express.Router();

router.get("/inbox", getInbox);
router.post("/:id/star", toggleStar);
router.post("/:id/trash", trashEmail);
router.post("/:id/unread", markUnread);
router.post("/reply", sendReply);
router.get("/attachment/:messageId/:attachmentId", downloadAttachment);

export default router;
