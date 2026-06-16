import nodemailer from "nodemailer";
import { supabase, supabaseAdmin } from "../config/supabase.js";

const db = supabaseAdmin || supabase;

const DEFAULT_APP_URL = "http://localhost:5173";

const getFrontendBaseUrl = () => {
  return (process.env.FRONTEND_URL || process.env.APP_URL || DEFAULT_APP_URL).replace(/\/+$/, "");
};

const getAdminLoginUrl = () => {
  return `${getFrontendBaseUrl()}/login`;
};

const normalizeEmailList = (value) =>
  String(value || "")
    .split(/[,\n;]+/g)
    .map((item) => item.trim())
    .filter(Boolean);

const createTransporter = () => {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: String(process.env.SMTP_SECURE || "").toLowerCase() === "true" || port === 465,
    auth: {
      user,
      pass,
    },
  });
};

const getSuperAdminRecipients = async () => {
  const envRecipients = [
    ...normalizeEmailList(process.env.SUPERADMIN_EMAILS),
    ...normalizeEmailList(process.env.SUPER_ADMIN_EMAILS),
    ...normalizeEmailList(process.env.API_KEY_NOTIFICATION_EMAILS),
  ];
  const dedupedEnvRecipients = [...new Set(envRecipients)];

  let profiles = [];

  const { data, error } = await db
    .from("profiles")
    .select("*")
    .eq("role", "super_admin")
    .eq("status", "active");

  if (error) {
    throw new Error(`Failed to load super admin profiles: ${error.message}`);
  }

  profiles = data || [];

  const recipients = dedupedEnvRecipients.map((email) => ({
    email,
    name: "Super Admin",
  }));

  if (!profiles.length) {
    return recipients;
  }

  const profileRecipients = profiles
    .map((profile) => ({
      email:
        profile.email ||
        profile.user_email ||
        profile.mail ||
        profile.contact_email ||
        "",
      name: profile.name || "Super Admin",
    }))
    .filter((recipient) => recipient.email);

  let authRecipients = [];
  if (supabaseAdmin) {
    authRecipients = await Promise.all(
      profiles.map(async (profile) => {
        const { data, error: userError } = await supabaseAdmin.auth.admin.getUserById(profile.id);
        if (userError || !data?.user?.email) {
          return null;
        }

        return {
          email: data.user.email,
          name: profile.name || "Super Admin",
        };
      })
    );
  }

  const merged = [...recipients, ...profileRecipients, ...authRecipients.filter(Boolean)];
  const seen = new Set();

  return merged.filter((recipient) => {
    const key = recipient.email.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const sendApiKeyRequestNotification = async ({
  requestId,
  requesterId,
  requesterEmail,
  requesterName,
}) => {
  const transporter = createTransporter();
  if (!transporter) {
    console.warn("[API KEY NOTIFICATION] Skipped: SMTP environment variables are not configured.");
    return {
      skipped: true,
      reason: "SMTP environment variables are not configured.",
    };
  }

  const recipients = await getSuperAdminRecipients();
  if (!recipients.length) {
    console.warn("[API KEY NOTIFICATION] Skipped: No active super admin email recipients were found.");
    return {
      skipped: true,
      reason: "No active super admin email recipients were found.",
    };
  }

  const loginUrl = getAdminLoginUrl();
  const fromAddress = process.env.MAIL_FROM || process.env.SMTP_USER;
  const requesterLabel = requesterName || requesterEmail || requesterId;

  await transporter.sendMail({
    from: fromAddress,
    to: recipients.map((recipient) => recipient.email).join(", "),
    subject: "New API key request pending review",
    text: [
      "A user has submitted a new API key request.",
      "",
      `Requester: ${requesterLabel}`,
      `Requester email: ${requesterEmail || "Not available"}`,
      `Requester ID: ${requesterId}`,
      `Request ID: ${requestId}`,
      "",
      "Message: API key request sent from this user.",
      `Admin login page: ${loginUrl}`,
    ].join("\n"),
    html: `
      <div style="font-family: Arial, sans-serif; color: #1f2937; line-height: 1.6;">
        <h2 style="margin-bottom: 12px;">New API key request pending review</h2>
        <p>A user has submitted a new API key request.</p>
        <p><strong>Requester:</strong> ${requesterLabel}</p>
        <p><strong>Requester email:</strong> ${requesterEmail || "Not available"}</p>
        <p><strong>Requester ID:</strong> ${requesterId}</p>
        <p><strong>Request ID:</strong> ${requestId}</p>
        <p><strong>Message:</strong> API key request sent from this user.</p>
        <p>
          <a href="${loginUrl}" style="display: inline-block; padding: 10px 16px; background: #111827; color: #ffffff; text-decoration: none; border-radius: 6px;">
            Open admin login
          </a>
        </p>
      </div>
    `,
  });

  console.log(
    `[API KEY NOTIFICATION] Email sent to: ${recipients.map((recipient) => recipient.email).join(", ")}`
  );

  return {
    skipped: false,
    recipients: recipients.map((recipient) => recipient.email),
  };
};
