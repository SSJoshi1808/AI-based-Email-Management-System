import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import cron from "node-cron";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const storeDirectory = path.join(__dirname, "..", "data");
const storePath = path.join(storeDirectory, "scheduled-emails.json");

const allowedAttachmentExtensions = new Set([
  ".pdf",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".txt",
  ".csv",
]);

let schedulerStarted = false;
let flushInProgress = false;

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const htmlToText = (value = "") =>
  String(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .trim();

const normalizeEmailList = (value) => {
  const rawValues = Array.isArray(value)
    ? value
    : String(value || "")
        .split(/[\n,;]+/g)
        .map((item) => item.trim());

  return [...new Set(rawValues.filter(Boolean))];
};

const normalizeAttachments = (attachments) => {
  if (!Array.isArray(attachments)) return [];

  return attachments
    .map((attachment) => ({
      filename: String(attachment?.filename || "").trim(),
      mimeType: String(attachment?.mimeType || "application/octet-stream").trim(),
      data: String(attachment?.data || "").trim(),
    }))
    .filter((attachment) => attachment.filename && attachment.data);
};

const isValidEmail = (value = "") => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());

const isValidAttachment = (attachment) => {
  const extension = path.extname(attachment.filename || "").toLowerCase();
  if (!allowedAttachmentExtensions.has(extension)) {
    return `Unsupported attachment type for ${attachment.filename}.`;
  }

  if (!/^[a-zA-Z0-9+/=\r\n]+$/.test(attachment.data)) {
    return `Attachment data is invalid for ${attachment.filename}.`;
  }

  return "";
};

const ensureStore = async () => {
  await fs.mkdir(storeDirectory, { recursive: true });
  try {
    await fs.access(storePath);
  } catch {
    await fs.writeFile(storePath, "[]", "utf8");
  }
};

const readStore = async () => {
  await ensureStore();
  const raw = await fs.readFile(storePath, "utf8");

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStore = async (records) => {
  await ensureStore();
  await fs.writeFile(storePath, JSON.stringify(records, null, 2), "utf8");
};

export const validateEmailPayload = ({
  to,
  cc,
  bcc,
  subject,
  body,
  attachments,
  scheduledAt,
  requireSchedule = false,
} = {}) => {
  const toList = normalizeEmailList(to);
  const ccList = normalizeEmailList(cc);
  const bccList = normalizeEmailList(bcc);
  const normalizedAttachments = normalizeAttachments(attachments);
  const bodyHtml = String(body || "").trim();
  const bodyText = htmlToText(bodyHtml);
  const trimmedSubject = String(subject || "").trim();

  if (!toList.length) {
    return { error: "At least one recipient is required." };
  }

  const invalidEmail = [...toList, ...ccList, ...bccList].find((email) => !isValidEmail(email));
  if (invalidEmail) {
    return { error: `Invalid email address: ${invalidEmail}` };
  }

  const invalidAttachmentMessage = normalizedAttachments
    .map((attachment) => isValidAttachment(attachment))
    .find(Boolean);
  if (invalidAttachmentMessage) {
    return { error: invalidAttachmentMessage };
  }

  if (!trimmedSubject) {
    return { error: "Subject is required." };
  }

  if (!bodyText && !normalizedAttachments.length) {
    return { error: "Email content is required." };
  }

  let scheduledAtIso = null;
  if (scheduledAt) {
    const parsedDate = new Date(scheduledAt);
    if (Number.isNaN(parsedDate.getTime())) {
      return { error: "Scheduled date and time is invalid." };
    }

    if (parsedDate.getTime() < Date.now()) {
      return { error: "Past dates and past times are not allowed." };
    }

    scheduledAtIso = parsedDate.toISOString();
  }

  if (requireSchedule && !scheduledAtIso) {
    return { error: "Scheduled date and time is required." };
  }

  return {
    data: {
      toList,
      ccList,
      bccList,
      trimmedSubject,
      bodyHtml,
      bodyText,
      attachments: normalizedAttachments,
      scheduledAtIso,
    },
  };
};

const buildMimeMessage = ({
  toList,
  ccList,
  bccList,
  trimmedSubject,
  bodyHtml,
  bodyText,
  attachments,
  threadId,
  messageId,
}) => {
  const mixedBoundary = `mailmind_mixed_${crypto.randomBytes(8).toString("hex")}`;
  const alternativeBoundary = `mailmind_alt_${crypto.randomBytes(8).toString("hex")}`;
  const utf8Subject = `=?utf-8?B?${Buffer.from(trimmedSubject).toString("base64")}?=`;

  const lines = [
    `To: ${toList.join(", ")}`,
    ...(ccList.length ? [`Cc: ${ccList.join(", ")}`] : []),
    ...(bccList.length ? [`Bcc: ${bccList.join(", ")}`] : []),
    `Subject: ${utf8Subject}`,
    ...(messageId ? [`In-Reply-To: ${messageId}`, `References: ${messageId}`] : []),
    "MIME-Version: 1.0",
    `Content-Type: multipart/mixed; boundary="${mixedBoundary}"`,
    "",
    `--${mixedBoundary}`,
    `Content-Type: multipart/alternative; boundary="${alternativeBoundary}"`,
    "",
    `--${alternativeBoundary}`,
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    bodyText || " ",
    "",
    `--${alternativeBoundary}`,
    "Content-Type: text/html; charset=utf-8",
    "Content-Transfer-Encoding: 7bit",
    "",
    `<div style="font-family: Arial, sans-serif; color: #111827; line-height: 1.6;">${bodyHtml || "<p></p>"}</div>`,
    "",
    `--${alternativeBoundary}--`,
  ];

  for (const attachment of attachments || []) {
    lines.push(
      "",
      `--${mixedBoundary}`,
      `Content-Type: ${attachment.mimeType}; name="${attachment.filename}"`,
      "Content-Transfer-Encoding: base64",
      `Content-Disposition: attachment; filename="${attachment.filename}"`,
      "",
      attachment.data.match(/.{1,76}/g)?.join("\n") || attachment.data
    );
  }

  lines.push("", `--${mixedBoundary}--`);

  return {
    raw: Buffer.from(lines.join("\n"))
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, ""),
    threadId,
  };
};

export const sendPreparedEmail = async (gmail, payload) => {
  const { raw, threadId } = buildMimeMessage(payload);

  await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw,
      ...(threadId ? { threadId } : {}),
    },
  });
};

export const createScheduledEmailRecord = async ({
  accessToken,
  to,
  cc,
  bcc,
  subject,
  body,
  attachments,
  scheduledAt,
  threadId = "",
  messageId = "",
} = {}) => {
  const validated = validateEmailPayload({
    to,
    cc,
    bcc,
    subject,
    body,
    attachments,
    scheduledAt,
    requireSchedule: true,
  });

  if (validated.error) {
    return { error: validated.error };
  }

  const record = {
    id: crypto.randomUUID(),
    accessToken,
    toList: validated.data.toList,
    ccList: validated.data.ccList,
    bccList: validated.data.bccList,
    trimmedSubject: validated.data.trimmedSubject,
    bodyHtml: validated.data.bodyHtml,
    bodyText: validated.data.bodyText,
    attachments: validated.data.attachments,
    scheduledAt: validated.data.scheduledAtIso,
    threadId: threadId || "",
    messageId: messageId || "",
    status: "scheduled",
    createdAt: new Date().toISOString(),
    sentAt: null,
    error: "",
  };

  const records = await readStore();
  records.push(record);
  await writeStore(records);

  return {
    message: "Email scheduled successfully.",
    data: {
      id: record.id,
      status: record.status,
      scheduledAt: record.scheduledAt,
      subject: record.trimmedSubject,
      to: record.toList,
      cc: record.ccList,
      bcc: record.bccList,
      attachments: record.attachments.map(({ filename, mimeType }) => ({ filename, mimeType })),
    },
  };
};

export const processScheduledEmails = async (dispatchFn) => {
  if (flushInProgress) return;
  flushInProgress = true;

  try {
    const records = await readStore();
    let hasChanges = false;
    const now = Date.now();

    for (const record of records) {
      if (record.status !== "scheduled") continue;

      const scheduledTimestamp = new Date(record.scheduledAt).getTime();
      if (Number.isNaN(scheduledTimestamp) || scheduledTimestamp > now) {
        continue;
      }

      try {
        await dispatchFn(record);
        record.status = "sent";
        record.sentAt = new Date().toISOString();
        record.error = "";
      } catch (error) {
        record.status = "failed";
        record.error = error.message || "Scheduled send failed.";
      }

      hasChanges = true;
    }

    if (hasChanges) {
      await writeStore(records);
    }
  } finally {
    flushInProgress = false;
  }
};

export const startScheduledEmailProcessor = (dispatchFn) => {
  if (schedulerStarted) return;
  schedulerStarted = true;

  cron.schedule("*/15 * * * * *", () => {
    void processScheduledEmails(dispatchFn);
  });
};
