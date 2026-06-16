import * as emailService from "./email.service.js";
import { sendReply as sendReplyService } from "../compose_email/compose.service.js";

export const getInbox = async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Missing or invalid Google Access Token in Authorization header" });
    }
    
    // The token from the frontend should be the Google Provider Token
    const accessToken = authHeader.split(" ")[1];
    const label = req.query.label || "INBOX";
    const pageToken = req.query.pageToken || "";
    
    console.log(`[getInbox] label: ${label}, pageToken: ${pageToken}`);
    const result = await emailService.fetchEmails(accessToken, label, 50, pageToken);
    if (result.error) {
        return res.status(result.status || 500).json(result);
    }
    
    res.json({
        data: result.data,
        nextPageToken: result.nextPageToken,
        totalMessages: result.totalMessages
    });
};

export const toggleStar = async (req, res) => {
    const accessToken = req.headers.authorization?.split(" ")[1];
    const { id } = req.params;
    const { addStar } = req.body;
    const result = await emailService.toggleStar(accessToken, id, addStar);
    if (result.error) return res.status(result.status || 500).json(result);
    res.json(result);
};

export const trashEmail = async (req, res) => {
    const accessToken = req.headers.authorization?.split(" ")[1];
    const { id } = req.params;
    const result = await emailService.trashEmail(accessToken, id);
    if (result.error) return res.status(result.status || 500).json(result);
    res.json(result);
};

export const sendReply = async (req, res) => {
    const accessToken = req.headers.authorization?.split(" ")[1];
    const { to, cc, bcc, subject, body, attachments, threadId, messageId } = req.body;
    const result = await sendReplyService(accessToken, to, cc, bcc, subject, body, attachments, threadId, messageId);
    if (result.error) return res.status(500).json(result);
    res.json(result);
};

export const markUnread = async (req, res) => {
    const accessToken = req.headers.authorization?.split(" ")[1];
    const { id } = req.params;
    const result = await emailService.markUnread(accessToken, id);
    if (result.error) return res.status(500).json(result);
    res.json(result);
};

export const downloadAttachment = async (req, res) => {
    const accessToken = req.headers.authorization?.split(" ")[1];
    const { messageId, attachmentId } = req.params;
    const result = await emailService.downloadAttachment(accessToken, messageId, attachmentId);
    if (result.error) return res.status(500).json(result);
    res.json(result);
};

