# ✉️ MailMind - AI-Based Email Management System

MailMind is an advanced, enterprise-grade AI-powered email management and automation client. It integrates directly with the **Google Gmail API** and uses **Large Language Models (LLMs via Groq & OpenAI)** to provide users with smart email summaries, translations, sentiment analyses, automated response drafts, task extraction, and scheduled dispatching.

Designed with a dual-dashboard interface, it supports both **Standard Users** (for daily productivity) and **Admins/Superadmins** (for monitoring AI usage, token billing, user roles, logs, and API key approvals).

---

## 🚀 Key Modules & Features

### 1. User Authentication & Google OAuth
* **Secure Auth:** Seamless Sign Up & Sign In powered by **Supabase Auth**.
* **Google Integration:** Whitelisted OAuth flow to securely authorize and fetch emails, profiles, and scopes directly from Google's Gmail API.

### 2. Interactive Email Dashboard (User Workspace)
* **Real-time Inbox Feed:** Fetches and displays inbox emails (sender details, subjects, bodies, and exact dates).
* **Smart Search & Filters:** Search for emails by keywords, sender, or subject.
* **Detail Card Panel:** Comprehensive display of selected emails with quick-action AI buttons.

### 3. AI Email Copilot (Groq & OpenAI Engines)
* **Email Translation:** Translate messages into multiple target languages (e.g., Hindi, German, Spanish, French, etc.) instantly.
* **Sentiment Analysis:** Scan email context to classify emotional tone (Positive, Neutral, Negative).
* **Smart Compose & Tone Customizer:** Draft custom responses on the fly. Choose from pre-set tones: *Formal, Friendly, Corporate, or Casual*.
* **Task Extraction:** Detect actionable tasks, deadlines, and dates from the email body to schedule them.

### 4. Automated Email Scheduling
* Queue and schedule draft emails to be sent at any future timestamp.
* A Node-based automated cron job runs in the background to dispatch scheduled emails automatically using `nodemailer` / SMTP.

### 5. Control Center & Admin Dashboard
* **Role-Based Access Control (RBAC):** Distinct workspaces for `super_admin`, `admin`, and standard `user`.
* **Dynamic AI Logs Search:** Filter logs by specific users, AI feature types, date ranges, models used, and text queries.
* **API Key Lifecycle Management:** Issue, approve, or revoke custom developer API keys for API integration.
* **Activity & Token Metrics:** Visual and numerical statistics tracking request counts, features used, and total tokens consumed.

---

## 💎 Academic Unique Selling Points (USPs)
MailMind goes beyond a basic email client to solve real-world productivity issues:
1. **AI Priority Scoring:** Intelligently assigns priority values (0-100) based on sender history, urgency keywords, and sentiment.
2. **Context-Aware Smart Replies:** Drafts replies referencing the historical email thread context instead of sending one-line answers.
3. **Auto Follow-Up Reminder Queue:** Detects if an incoming email requires an answer and warns the user if no response has been sent after a given time window.
4. **Email Productivity Analytics Dashboard:** Visualizes weekly email activity, average reply speed, workload volume, and inbox clean-up progress.
5. **Privacy-First AI Processing:** Email bodies are processed completely in-memory during AI cycles; no content is permanently cached in databases, safeguarding user data privacy.

---

## 🛠️ Technology Stack

| Layer | Technology Used |
| :--- | :--- |
| **Frontend** | React (Vite), Tailwind CSS (v4), React Router DOM, Lucide Icons, Axios |
| **Backend** | Node.js, Express.js, Supabase Admin SDK, Google APIs (Gmail), OpenAI & Groq SDKs, Node-Cron, Nodemailer |
| **Database** | Supabase (PostgreSQL) |
| **State Management** | React Hooks & Browser LocalStorage |

---

## 🗄️ Database Schema & Roles

The project uses a structured Supabase PostgreSQL schema. Due to Row-Level Security (RLS) constraints, backend services employ a secure server bypass using the `SUPABASE_SERVICE_ROLE_KEY` for admin routes.

### Tables Overview
* **`profiles`**: Stores user metadata (UUID, email, full name, role: `super_admin`/`admin`/`user`).
* **`api_keys`**: Manages generated developer API keys, scopes, limits, and expiration values.
* **`api_key_requests`**: Handles requested API keys waiting for admin approval.
* **`ai_outputs`**: Logs AI feature calls, queries, LLM response texts, and token count indicators for monitoring.
* **`scheduled_emails`**: Queue management for outgoing emails scheduled for future cron dispatch.

---

## 📂 Project Directory Structure

```bash
AI_Based_Email_Management_System/
├── backend/
│   ├── src/
│   │   ├── admin/             # Admin routers, controllers, stats
│   │   ├── api_keys/          # API key generation, validation, approval
│   │   ├── auth/              # Authentication middleware & OAuth helpers
│   │   ├── compose_email/     # Compose and send mail handlers
│   │   ├── config/            # Supabase and API clients configurations
│   │   ├── email/             # Gmail API fetching logic
│   │   ├── generate_email/    # AI email composition
│   │   ├── middleware/        # RBAC and Auth token validation
│   │   ├── superadmin/        # Superadmin metrics and global user operations
│   │   ├── task_extract/      # AI task extraction engine
│   │   ├── translate_email/   # Translation logic
│   │   └── utils/             # Database inserts, timestamps helper scripts
│   ├── server.js              # Express entrypoint
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/        # Layout, Navbar, Modal elements
│   │   ├── pages/             # Home, Login, Signup, Dashboard, User/Admin Dashboards
│   │   ├── App.jsx            # Router and pages configurations
│   │   └── main.jsx
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## ⚙️ Installation & Setup Instructions

### Prerequisites
1. **Google Cloud Console:** Create a project, enable the **Gmail API**, configure the OAuth Consent Screen, and create OAuth credentials (type: Web Application). Use redirect URIs matching your Supabase backend callback URLs.
2. **Supabase Project:** Create a project and setup the database tables.
3. **Groq API Key:** Get a token from the Groq console.

### 🔌 Environment Variables Configuration

Create a `.env` file in the `backend/` directory:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_public_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_secret_key
GROQ_API_KEY=your_groq_api_token
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# SMTP Email Configuration for Scheduling Notification
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_sender_gmail@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_SECURE=false
MAIL_FROM=your_sender_gmail@gmail.com

SUPERADMIN_EMAILS=greenculturepro@gmail.com
FRONTEND_URL=http://localhost:5173
```

Create a `.env` file in the `frontend/` directory:
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_public_key
```

---

## 🏃 Running the Application Locally

Follow these steps to spin up the local development servers:

### 1. Setup Backend Server
```bash
cd backend
npm install
node server.js
```
The server will boot and run on `http://localhost:5000`.

### 2. Setup Frontend Application
Open a new terminal window:
```bash
cd frontend
npm install
npm run dev
```
The application will boot and run on `http://localhost:5173`. Open this URL in your browser.

---

## 🔑 Promoting Admin / Superadmin Roles
To promote a user to `super_admin` role programmatically, run the following backend utility script:
```bash
cd backend
node promote-superadmin.js
```
Follow the console prompts to input the target user's email to instantly elevate their privileges.

---

## 📝 License
This project is developed for MCA Semester IV capstone submission. All rights reserved.
