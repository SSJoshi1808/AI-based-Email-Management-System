import express from "express";
import cors from "cors";
import authRoutes from "./auth/auth.routes.js";
import emailRoutes from "./email/email.routes.js";
import taskRoutes from "./task_extract/task.routes.js";
import translationRoutes from "./translate_email/translation.routes.js";
import generateRoutes from "./generate_email/generate.routes.js";
import adminRoutes from "./admin/admin.routes.js";
import superAdminRoutes from "./superadmin/superadmin.routes.js";
import apiKeyRoutes from "./api_keys/apiKey.routes.js";
import composeRoutes from "./compose_email/compose.routes.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "35mb" }));
app.use(express.urlencoded({ extended: true, limit: "35mb" }));

//folder routes 
app.use("/api/auth", authRoutes);
app.use("/api/email", emailRoutes);
app.use("/api/task_extract", taskRoutes);
app.use("/api/api-keys", apiKeyRoutes);
app.use("/api/compose-email", composeRoutes);

app.use("/api/translate_email", translationRoutes);
app.use("/api/generate_email", generateRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/superadmin", superAdminRoutes);

export default app;
