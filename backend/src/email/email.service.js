import { google } from "googleapis";
import { formatGoogleAuthError, isGoogleAuthError } from "../utils/googleAuthError.js";

const getGmailClient = (accessToken) => {
    const oauth2Client = new google.auth.OAuth2();
    oauth2Client.setCredentials({ access_token: accessToken });

    return google.gmail({ version: "v1", auth: oauth2Client });
};

const getAttachments = (parts) => {
    let attachments = [];
    if (!parts) return attachments;
    for (let part of parts) {
        if (part.filename && part.filename.length > 0) {
            attachments.push({
                filename: part.filename,
                mimeType: part.mimeType,
                attachmentId: part.body?.attachmentId,
                size: part.body?.size
            });
        }
        if (part.parts) {
            attachments = attachments.concat(getAttachments(part.parts));
        }
    }
    return attachments;
};

const getBody = (payload) => {
    if (payload.body && payload.body.data) {
        return Buffer.from(payload.body.data, 'base64').toString('utf8');
    }
    if (payload.parts) {
        let textHtml = payload.parts.find(p => p.mimeType === 'text/html');
        if (textHtml && textHtml.body && textHtml.body.data) {
            return Buffer.from(textHtml.body.data, 'base64').toString('utf8');
        }
        let textPlain = payload.parts.find(p => p.mimeType === 'text/plain');
        if (textPlain && textPlain.body && textPlain.body.data) {
            return Buffer.from(textPlain.body.data, 'base64').toString('utf8');
        }
        for (let part of payload.parts) {
            if (part.parts) {
                const innerBody = getBody(part);
                if (innerBody) return innerBody;
            }
        }
    }
    return null;
};

export const fetchEmails = async (accessToken, filterType = "INBOX", maxResults = 250, pageToken = "") => {
    try {
        const gmail = getGmailClient(accessToken);

        let listParams = { userId: "me", maxResults };
        if (pageToken) listParams.pageToken = pageToken;

        if (filterType === "ARCHIVED") {
            listParams.q = "-in:inbox -in:trash -in:spam";
        } else {
            listParams.labelIds = [filterType];
        }

        // Get total messages if possible
        let totalMessages = "Many";
        try {
            if (filterType !== "ARCHIVED") {
                const labelInfo = await gmail.users.labels.get({ userId: "me", id: filterType });
                totalMessages = labelInfo.data.messagesTotal || 0;
            }
        } catch (err) {
            console.log("Could not fetch label info", err);
        }

        const response = await gmail.users.messages.list(listParams);

        const messages = response.data.messages || [];
        const nextToken = response.data.nextPageToken || "";
        const emailsData = [];

        for (let i = 0; i < messages.length; i += 25) {
            const chunk = messages.slice(i, i + 25);
            const fetchedChunk = await Promise.all(chunk.map(async (message) => {
                try {
                    const msgData = await gmail.users.messages.get({
                        userId: "me",
                        id: message.id,
                    });

                    const payload = msgData.data.payload;
                    const headers = payload.headers;

                    const getHeader = (name) => {
                        const header = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
                        return header ? header.value : "";
                    };

                    let bodyContent = getBody(payload) || msgData.data.snippet || "No content";
                    let attachments = getAttachments(payload.parts);

                    return {
                        id: message.id,
                        threadId: msgData.data.threadId,
                        sender: getHeader("From"),
                        receiver: getHeader("To"),
                        subject: getHeader("Subject") || "(No Subject)",
                        date: getHeader("Date"),
                        timestamp: msgData.data.internalDate,
                        snippet: msgData.data.snippet,
                        body: bodyContent,
                        attachments: attachments,
                        isStarred: msgData.data.labelIds ? msgData.data.labelIds.includes("STARRED") : false,
                        isUnread: msgData.data.labelIds ? msgData.data.labelIds.includes("UNREAD") : false
                    };
                } catch(err) {
                    console.error(`Failed fetching message ${message.id}`);
                    return null;
                }
            }));
            emailsData.push(...fetchedChunk.filter(Boolean));
        }

        return { data: emailsData, nextPageToken: nextToken, totalMessages };
    } catch (error) {
        if (isGoogleAuthError(error)) {
            return formatGoogleAuthError();
        }
        console.error("Error fetching emails:", error);
        return { error: error.message };
    }
};

export const toggleStar = async (accessToken, messageId, addStar) => {
    try {
        const gmail = getGmailClient(accessToken);

        await gmail.users.messages.modify({
            userId: "me",
            id: messageId,
            addLabelIds: addStar ? ["STARRED"] : [],
            removeLabelIds: addStar ? [] : ["STARRED"]
        });
        return { success: true };
    } catch (error) {
        if (isGoogleAuthError(error)) {
            return formatGoogleAuthError();
        }
        return { error: error.message };
    }
};

export const trashEmail = async (accessToken, messageId) => {
    try {
        const gmail = getGmailClient(accessToken);

        await gmail.users.messages.trash({
            userId: "me",
            id: messageId
        });
        return { success: true };
    } catch (error) {
        if (isGoogleAuthError(error)) {
            return formatGoogleAuthError();
        }
        return { error: error.message };
    }
};

export const markUnread = async (accessToken, messageId) => {
    try {
        const gmail = getGmailClient(accessToken);

        await gmail.users.messages.modify({
            userId: "me",
            id: messageId,
            addLabelIds: ["UNREAD"]
        });
        return { success: true };
    } catch (error) {
         if (isGoogleAuthError(error)) {
            return formatGoogleAuthError();
        }
        return { error: error.message };
    }
};

export const downloadAttachment = async (accessToken, messageId, attachmentId) => {
    try {
        const oauth2Client = new google.auth.OAuth2();
        oauth2Client.setCredentials({ access_token: accessToken });
        const gmail = google.gmail({ version: "v1", auth: oauth2Client });

        const response = await gmail.users.messages.attachments.get({
            userId: "me",
            messageId: messageId,
            id: attachmentId
        });

        const data = response.data.data.replace(/-/g, '+').replace(/_/g, '/');
        
        return { success: true, data };
    } catch (error) {
        console.error("Error downloading attachment:", error);
        return { error: error.message };
    }
};
