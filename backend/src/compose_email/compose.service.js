import { google } from "googleapis";
import {
  createScheduledEmailRecord,
  sendPreparedEmail,
  startScheduledEmailProcessor,
  validateEmailPayload,
} from "../email/scheduledEmail.service.js";
import { formatGoogleAuthError, isGoogleAuthError } from "../utils/googleAuthError.js";

const getGmailClient = (accessToken) => {
  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({ access_token: accessToken });

  return google.gmail({ version: "v1", auth: oauth2Client });
};

export const sendEmailNow = async (accessToken, payload = {}) => {
  try {
    if (!accessToken) {
      return { error: "Missing Google access token." };
    }

    const validated = validateEmailPayload(payload);
    if (validated.error) return { error: validated.error };

    const gmail = getGmailClient(accessToken);
    await sendPreparedEmail(gmail, {
      ...validated.data,
      threadId: payload.threadId || "",
      messageId: payload.messageId || "",
    });

    return { success: true };
  } catch (error) {
    if (isGoogleAuthError(error)) {
      return formatGoogleAuthError();
    }
    return { error: error.message };
  }
};

export const sendReply = async (accessToken, to, cc, bcc, subject, body, attachments, threadId, messageId) => {
  return sendEmailNow(accessToken, {
    to,
    cc,
    bcc,
    subject,
    body,
    attachments,
    threadId,
    messageId,
  });
};

export const scheduleEmail = async (accessToken, payload = {}) => {
  if (!accessToken) {
    return { error: "Missing Google access token." };
  }

  try {
    return await createScheduledEmailRecord({
      accessToken,
      ...payload,
    });
  } catch (error) {
    if (isGoogleAuthError(error)) {
      return formatGoogleAuthError();
    }
    return { error: error.message };
  }
};

startScheduledEmailProcessor(async (record) => {
  const gmail = getGmailClient(record.accessToken);
  await sendPreparedEmail(gmail, record);
});
