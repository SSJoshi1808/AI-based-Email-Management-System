import "dotenv/config";
import app from "./src/app.js";

const PORT = 5000;
const hasSmtpConfig =
  Boolean(process.env.SMTP_HOST) &&
  Boolean(process.env.SMTP_USER) &&
  Boolean(process.env.SMTP_PASS);
const hasSuperAdminRecipientFallback =
  Boolean(process.env.SUPERADMIN_EMAILS) ||
  Boolean(process.env.SUPER_ADMIN_EMAILS) ||
  Boolean(process.env.API_KEY_NOTIFICATION_EMAILS);

app.get("/", (req, res) => {
  res.send("Server is working");
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);

  if (!hasSmtpConfig) {
    console.warn(
      "[STARTUP WARNING] API key notification emails are disabled because SMTP_HOST / SMTP_USER / SMTP_PASS are not configured."
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY && !hasSuperAdminRecipientFallback) {
    console.warn(
      "[STARTUP WARNING] Super admin recipient lookup may fail. Configure SUPABASE_SERVICE_ROLE_KEY or SUPERADMIN_EMAILS."
    );
  }
});
