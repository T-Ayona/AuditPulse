# 🔍 Engineering Audit & CAPA Management System

A full-stack web application for managing engineering audits, findings, and corrective actions (CAPA). Built with the PERN stack (PostgreSQL, Express, React, Node.js) with Gemini AI integration.

---

## 🚀 Quick Start

### Double-click to launch everything:
```
start.bat
```

This will:
1. Check/start PostgreSQL
2. Start the backend API on port 3001
3. Start the frontend on port 5173
4. Open the browser automatically

---

## 🌐 Access URLs

| Service | URL |
|---------|-----|
| Frontend App | http://localhost:5173 |
| Backend API | http://localhost:3001/api/v1 |
| Health Check | http://localhost:3001/api/v1/health |

---

## 👥 Demo Accounts

All accounts use password: **`Password123`**

| Role | Email | Capabilities |
|------|-------|-------------|
| **Admin** | admin@company.com | Full access, user management |
| **Auditor** | sarah@company.com | Create audits, upload docs, AI analyze |
| **Manager** | patricia@company.com | Review findings, create/approve CAPAs |
| **Employee** | tom@company.com | View & submit evidence for assigned CAPAs |

---

## 🏗️ Project Structure

```
audit-capa-system/
├── start.bat                  # One-click startup script
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── api/axios.js       # Axios instance with JWT
│   │   ├── store/authStore.js # Zustand auth state
│   │   ├── pages/             # All pages
│   │   │   ├── LoginPage.jsx
│   │   │   ├── DashboardPage.jsx   # Charts + KPIs
│   │   │   ├── AuditListPage.jsx
│   │   │   ├── AuditDetailPage.jsx # File upload + AI
│   │   │   ├── FindingListPage.jsx
│   │   │   ├── FindingDetailPage.jsx
│   │   │   ├── CAPAListPage.jsx
│   │   │   ├── CAPADetailPage.jsx  # Evidence + workflow
│   │   │   ├── MyCapasPage.jsx     # Employee view
│   │   │   ├── ProfilePage.jsx
│   │   │   └── admin/
│   │   │       ├── UserManagementPage.jsx
│   │   │       ├── DepartmentPage.jsx
│   │   │       └── TemplatePage.jsx
│   │   └── components/
│   │       ├── Layout.jsx
│   │       └── NotificationBell.jsx
│   └── dist/                  # Production build (ready)
│
├── server/                    # Express backend
│   ├── src/
│   │   ├── index.js           # Entry point
│   │   ├── config/db.js       # PostgreSQL pool
│   │   ├── middleware/
│   │   │   ├── auth.js        # JWT + RBAC
│   │   │   ├── upload.js      # Multer file upload
│   │   │   └── errorHandler.js
│   │   ├── controllers/       # Business logic
│   │   │   ├── auth.controller.js
│   │   │   ├── users.controller.js
│   │   │   ├── departments.controller.js
│   │   │   ├── templates.controller.js
│   │   │   ├── audits.controller.js
│   │   │   ├── findings.controller.js
│   │   │   ├── capas.controller.js
│   │   │   ├── ai.controller.js
│   │   │   ├── dashboard.controller.js
│   │   │   ├── notifications.controller.js
│   │   │   └── export.controller.js
│   │   ├── routes/            # Express routers
│   │   └── services/
│   │       ├── gemini.service.js   # Google Gemini AI
│   │       ├── email.service.js    # Gmail SMTP
│   │       ├── notification.service.js
│   │       └── cron.service.js     # Daily deadline checks
│   └── uploads/               # Uploaded files (local)
│
└── database/
    ├── schema.sql             # Full DB schema
    └── seed.sql               # Sample data
```

---

## ✨ Features

### 🔐 Authentication & Roles
- JWT-based authentication (8h expiry)
- Role-based access control (Admin / Auditor / Manager / Employee)
- Force password change on first login

### 📋 Audit Management
- Create audits with department, date, optional checklist template
- Upload supporting documents (PDF, DOCX, XLSX, CSV, JPG, PNG)
- Track audit lifecycle: Draft → In Progress → Completed → Closed
- Export audit reports as **PDF** or **XLSX**

### 🤖 Gemini AI Integration
- **Document Analysis**: Upload files → AI extracts findings automatically
- **Recurring Detection**: AI checks if a finding has occurred before
- **Investigation Questions**: AI generates targeted root-cause questions
- **Audit Summarization**: AI writes a professional audit summary

### 🔍 Findings Management
- AI-suggested and manually created findings
- Severity levels: Critical, Major, Minor, Observation
- Manager confirms findings before CAPA creation
- Recurring finding flagging

### ⚡ CAPA Workflow
```
Manager Creates CAPA → Employee Notified (Email)
        ↓
Employee Uploads Evidence → Submits for Review
        ↓
Manager Reviews → Approve (Closed) or Reject (Resubmit)
        ↓
Employee Notified → CAPA Closed
```

### 📊 Dashboard & Reports
- Real-time KPI cards (total audits, open findings, overdue CAPAs)
- Findings by Department (stacked bar chart)
- CAPA Status Distribution (donut chart)
- Audits Over Time (line chart, 12 months)
- Severity Breakdown (horizontal bar chart)
- Overdue CAPA table

### 📧 Email Notifications
All emails sent via Gmail SMTP (auditcapasystem@gmail.com):
- Account creation with temporary password
- CAPA assignment
- Audit completion
- Evidence submission
- CAPA approval / rejection
- Deadline warnings (3 days before)
- Overdue alerts (daily at 08:00 via cron)

---

## ⚙️ Manual Startup (without start.bat)

### 1. Start Backend
```bash
cd server
node src/index.js
```

### 2. Start Frontend
```bash
cd client
npm run dev
```

---

## 🗄️ Database

**PostgreSQL 18** · Database: `audit_capa_db`

To reset/re-seed:
```bash
# In psql or pgAdmin:
# Run database/schema.sql first, then database/seed.sql
# Then reset passwords:
cd server
node reset-passwords.js
```

---

## 🔑 Environment Variables (`server/.env`)

| Variable | Value |
|----------|-------|
| DATABASE_URL | postgresql://postgres:5432@localhost:5432/audit_capa_db |
| JWT_SECRET | (set in .env) |
| GEMINI_API_KEY | (Gemini AI key) |
| EMAIL_USER | auditcapasystem@gmail.com |
| EMAIL_PASS | Gmail App Password |
| APP_URL | http://localhost:5173 |
| PORT | 3001 |

---

## 📡 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /auth/login | Login |
| GET | /auth/me | Current user |
| GET | /dashboard/stats | KPI stats |
| GET | /audits | List audits |
| POST | /audits | Create audit |
| POST | /audits/:id/documents | Upload document |
| POST | /audits/:id/analyze | **Gemini AI analysis** |
| GET | /findings | List findings |
| PATCH | /findings/:id/confirm | Confirm finding |
| GET | /capas | List CAPAs |
| POST | /capas | Create CAPA |
| POST | /capas/:id/evidence | Upload evidence |
| PATCH | /capas/:id/submit | Submit for review |
| PATCH | /capas/:id/approve | Approve CAPA |
| PATCH | /capas/:id/reject | Reject CAPA |
| GET | /export/audits/:id/pdf | Export PDF |
| GET | /export/audits/:id/xlsx | Export Excel |
| GET | /export/capas/csv | Export CAPAs CSV |

---

*Built with ❤️ — PERN Stack + Google Gemini AI*
