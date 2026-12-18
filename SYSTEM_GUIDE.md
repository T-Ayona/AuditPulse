# AuditPulse — Complete System Guide & Documentation

**AuditPulse** is a full-stack **Engineering Audit & CAPA (Corrective and Preventive Action) Management System** designed to help engineering, safety, and quality teams plan audits, scan inspection documents with AI, track non-conformances, assign corrective actions, verify evidence, and export executive reports.

---

## 1. Purpose of the App

Engineering organizations rely on regular inspections (ISO 9001, safety audits, quality assurance, equipment calibration, compliance reviews) to prevent failures and meet regulatory standards. Doing this with scattered spreadsheets, emails, and PDFs causes:
- Missed or forgotten audit findings
- Delayed corrective actions with no deadline tracking
- No proof/evidence trail when closing issues
- Hours spent manually reading long inspection reports

**AuditPulse solves this** by putting the entire audit-to-closure lifecycle into one secure, role-based platform with automated document text extraction, Gemini AI analysis, email alerts, dashboards, and one-click PDF/Excel/CSV reporting.

---

## 2. How the App Works (End-to-End Workflow)

```text
1. Admin sets up Departments, Audit Templates, and User Accounts
        ↓
2. Auditor creates an Audit & uploads Documents (PDF, DOCX, XLSX, CSV, TXT, Images)
        ↓
3. AI Document Scanner extracts Findings (severity, description, suggested actions)
        ↓
4. Auditor / Manager reviews & confirms Findings (or adds manual findings)
        ↓
5. Manager creates a CAPA from a confirmed Finding & assigns it to an Employee
        ↓
6. Employee receives an email alert, fixes the issue, uploads Evidence, and submits
        ↓
7. Manager reviews Evidence → Approves (Closes CAPA) or Rejects (Resubmit Required)
        ↓
8. Executive PDF, Excel (.xlsx), and CSV reports can be exported at any time
```

---

## 3. Users, Roles & Permissions

There is **no public self-signup** (by design for an internal compliance system). Only an **Admin** can create new user accounts.

### Role Permissions Matrix

| Capability | Admin | Auditor | Manager | Employee |
| :--- | :---: | :---: | :---: | :---: |
| View Dashboard & Charts | ✅ | ✅ | ✅ | Own CAPA stats |
| Create / Edit / Complete Audits | ✅ | ✅ (own) | ❌ (view dept) | ❌ |
| Upload Documents & Run AI Scan | ✅ | ✅ | ❌ | ❌ |
| Add / Confirm / Dismiss Findings | ✅ | ✅ | View | View |
| Create & Assign CAPAs | ✅ | ❌ | ✅ | ❌ |
| View & Submit Assigned CAPAs | All | View | Dept/All | ✅ (own only) |
| Upload CAPA Evidence | ✅ | ❌ | ❌ | ✅ (assigned) |
| Approve / Reject CAPAs | ✅ | ❌ | ✅ | ❌ |
| Export Audit PDF & Excel Reports | ✅ | ✅ | ✅ | ❌ |
| Export All CAPAs CSV | ✅ | ❌ | ✅ | ❌ |
| Manage Users, Departments & Templates | ✅ | ❌ | ❌ | ❌ |
| Change Own Password & Light/Dark Mode | ✅ | ✅ | ✅ | ✅ |

### Premade Demo Accounts
All premade accounts in PostgreSQL currently use the password **`Password123`**:

| Name | Email | Role | Department |
| :--- | :--- | :--- | :--- |
| System Admin | `admin@company.com` | `admin` | *(All / Global)* |
| James Malik | `james@company.com` | `auditor` | Quality Assurance |
| Sarah Chen | `sarah@company.com` | `auditor` | Safety & Compliance |
| Dr. Patricia Osei | `patricia@company.com` | `manager` | Safety & Compliance |
| Raj Verma | `raj@company.com` | `manager` | Quality Assurance |
| Aisha Nkosi | `aisha@company.com` | `employee` | Safety & Compliance |
| Emily Zhang | `emily@company.com` | `employee` | Quality Assurance |
| Luca Romano | `luca@company.com` | `employee` | Quality Assurance |
| Tom Bradley | `tom@company.com` | `employee` | Safety & Compliance |

> **Tip:** The Login page includes **Quick Fill** buttons for Admin (`admin@company.com`), Auditor (`sarah@company.com`), Manager (`patricia@company.com`), and Employee (`tom@company.com`).
>
> **Note for Production:** Before deploying publicly, replace `Password123`, remove the quick-fill demo box on the login screen, and delete `server/reset-passwords.js`.

---

## 4. Complete Feature List

### 1. Authentication & Security
- JWT-based login (8-hour token expiry)
- Passwords hashed with `bcryptjs` (12 salt rounds)
- Role-Based Access Control (RBAC) enforced on both frontend routes and backend APIs
- Deactivated users cannot log in (`is_active = false`)
- API rate limiting on `/api/v1/auth` and security headers via `helmet`

### 2. Executive Dashboard
- **Compliance Health Index** gauge calculated from active risks, critical findings, overdue CAPAs, and closures
- **KPI Cards:** Total Audits, Open Findings, Critical Findings, Open CAPAs, Overdue CAPAs, Closed This Month
- **Interactive Charts (Recharts):**
  - Findings by Department (stacked bar chart by severity)
  - CAPA Status Distribution (donut chart)
  - Audits Over Time (12-month area chart)
  - Finding Severity Breakdown (horizontal bar chart)
- **Overdue CAPAs Escalation Table** linking directly to each overdue CAPA
- **Employee View:** Simplified dashboard showing only the employee's assigned Open, Overdue, Pending Review, and Completed CAPAs

### 3. Audit Management
- Create new audits with title, department, date, optional checklist template, and scope notes
- Status lifecycle: `Draft` → `In Progress` (automatically triggered on first document upload) → `Completed` → `Closed`
- Search and filter audits by title, department, and status
- Track document count, finding count, and checklist responses inside each audit

### 4. Document Upload & AI Scanning
- Drag-and-drop multi-file uploader (up to **20 MB per file**)
- Supported formats:
  - **PDF** (`.pdf` — both text-based via `pdf-parse` v2 and scanned image-only PDFs via Gemini multimodal vision)
  - **Word** (`.docx`, `.doc` via `mammoth`)
  - **Spreadsheets** (`.xlsx`, `.xls` via `exceljs`, `.csv`)
  - **Plain Text** (`.txt`)
  - **Images** (`.jpg`, `.jpeg`, `.png`, `.webp` via Gemini Vision)
- **Automatic text pre-extraction** on upload with a **Preview** modal to inspect extracted text
- **Single-document Scan / Re-scan** or **Scan All Pending Documents** with live progress beam animation
- **Gemini AI Analysis** extracts:
  - Document summary
  - Findings with title, detailed description, severity (`critical`, `major`, `minor`, `observation`)
  - Recommended corrective actions
  - Root-cause investigation questions (5-Why style)
  - Recurring issue flags

### 5. Findings Management
- Central searchable/filterable list of all findings (by severity, status, audit, department)
- Visual badges indicating **Gemini AI** vs **Manual**, **Confirmed**, and **Recurring**
- Add manual findings through a clean modal dialog (no browser popups)
- Confirm or dismiss AI-suggested findings before CAPA creation
- **AI Root-Cause Investigation Questions** generator on each finding detail page
- **AI Recurring Issue Check** compares a finding against up to 50 historical findings to flag repeat problems

### 6. CAPA (Corrective & Preventive Action) Workflow
- Create CAPAs linked to confirmed findings with required action, severity, owner (employee), and due date
- Full status lifecycle:
  - `Open` → Employee works on the fix & uploads evidence
  - `Pending Review` → Submitted for manager verification
  - `Resubmit Required` → Manager rejected with feedback comment; employee fixes & resubmits
  - `Closed` → Manager approved; finding & corrective action resolved
- Overdue detection with red warning banners and days-overdue counters
- Drag-and-drop **Evidence Upload** (photos, documents, receipts, reports) with descriptions

### 7. Executive Report Exports
All exports use **authenticated JWT requests** and download directly to your computer:
- **Audit PDF Report** (`/export/audits/:id/pdf`):
  - Branded navy header banner, report reference ID, status pill, and generation date
  - Metadata card (department, lead auditor, audit date, template, notes)
  - KPI strip and color-coded severity distribution bar
  - Detailed finding cards with source, confirmation info, and AI recommended actions
  - Linked CAPAs section with owners, due dates, and evidence counts
  - Supporting documents appendix
  - `Page X of Y` footers on every page
- **Audit Excel Workbook** (`/export/audits/:id/xlsx`):
  - 4 styled sheets: `Executive Summary`, `Findings` (with autofilter and severity colors), `CAPAs`, and `Documents`
- **CAPAs CSV Export** (`/export/capas/csv`):
  - Includes title, description, required action, severity, status, due date, department, assigned employee, creator, and created date

### 8. Notifications & Automated Reminders
- Real-time **In-App Notification Bell** (auto-refreshes every 30 seconds) with unread badge count and Mark All Read
- Clicking a notification navigates directly to the related audit or CAPA
- **Gmail SMTP Email Alerts** (`auditcapasystem@gmail.com`) for:
  - New account creation (with temporary password)
  - Audit completion
  - CAPA assignment
  - Evidence submission
  - CAPA approval or rejection
  - Daily cron job (`08:00`) checking upcoming deadlines (3 days prior) and overdue CAPAs

### 9. Administration Panel (Admin Only)
- **Users:** Create, edit, filter, deactivate, and reactivate user accounts
- **Departments:** Create departments and assign department managers
- **Audit Templates:** Create reusable checklists for different audit types (process, product, system, supplier, safety, environmental, compliance)

### 10. UI & Theme Features
- **Light & Dark Mode Toggle** (`Sun` / `Moon` button in the topbar and login page)
  - **Night Mode:** Rich sapphire-blue theme
  - **Light Mode:** Crisp white theme with dark navy typography
  - Persists in browser `localStorage` (`audit-capa-theme`)
  - Charts, tooltips, modals, tables, dropdowns, and toast notifications adapt automatically
- **Responsive Design:** Adapts cleanly across desktop, tablet, and mobile viewports
- **Custom Visual Assets:** Split-screen login hero, dashboard command-center banner, AI scanner graphic, and clean empty-state artwork

---

## 5. Step-by-Step How to Use

### How to Run the App
**Option A — One-Click (Windows):**
Double-click `start.bat` in `D:\WEB ENGINEERING\audit-capa-system\`.

**Option B — Manual:**
```powershell
# Terminal 1 — Backend
cd "D:\WEB ENGINEERING\audit-capa-system\server"
node src/index.js

# Terminal 2 — Frontend
cd "D:\WEB ENGINEERING\audit-capa-system\client"
npm run dev
```
Then open:
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:3001/api/v1
- **Health Check:** http://localhost:3001/api/v1/health

---

### Guide by Role

#### As an Auditor (`sarah@company.com`)
1. Go to **Audits** → click **New Audit**.
2. Enter the title, select a department, pick the audit date, optionally choose a checklist template, and add notes.
3. Inside the audit workspace, open the **Documents & AI Scan** tab.
4. Drag and drop your PDF, DOCX, XLSX, CSV, TXT, or image files.
5. Click **Preview** on any uploaded file to verify extracted text.
6. Click **Scan Pending Documents** (or **Scan** on an individual file) to extract findings with Gemini AI.
7. Open the **Findings** tab to **Confirm** valid findings, **Dismiss** false positives, or click **Add Manual Finding**.
8. Click **Complete Audit** once findings are ready (notifies the department manager).
9. Click **PDF Report** or **Excel Report** in the top-right to download executive reports.

#### As a Manager (`patricia@company.com`)
1. Open the **Dashboard** to monitor open risks, overdue CAPAs, and department charts.
2. Go to **Findings** and open a confirmed finding.
3. Click **Check Recurring** or **Generate Questions** for AI root-cause insights.
4. Click **Create CAPA** → specify the required action, assign an employee, and set a due date.
5. Once an employee submits evidence, open the CAPA and either:
   - **Approve & Close** (marks CAPA as closed), or
   - **Reject** with a comment explaining what needs to be fixed (`resubmit_required`).
6. Export **PDF/Excel** audit reports or **CAPAs CSV** for compliance reviews.

#### As an Employee (`tom@company.com`)
1. Log in and open **My CAPAs** from the sidebar.
2. Review any overdue banners and click a CAPA card to view the required action.
3. Upload evidence files (photos, signed checklists, calibration certificates) in the dropzone.
4. Click **Submit for Review** once the corrective action is complete.
5. You will receive an email and notification when your manager approves or requests resubmission.

#### As an Admin (`admin@company.com`)
1. You have full access to all audits, findings, CAPAs, and exports.
2. Use the **Administration** sidebar section to:
   - Manage **Users** (create accounts, change roles, deactivate/reactivate)
   - Manage **Departments** (assign managers)
   - Manage **Templates** (build reusable audit checklists)

---

## 6. Architecture & Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 8, React Router 7, Zustand, TanStack React Query, Recharts, Lucide Icons, React Hook Form, React Dropzone, React Hot Toast, Axios |
| **Backend** | Node.js, Express 5, Multer, JWT, bcryptjs, Helmet, CORS, Express Rate Limit, node-cron |
| **Database** | PostgreSQL 18 (`audit_capa_db`), `pg` connection pool, UUID primary keys, triggers & indexes |
| **Document Parsing** | `pdf-parse` v2 (`PDFParse`), `mammoth` (DOCX), `exceljs` (XLSX), native CSV/TXT |
| **AI Engine** | Google Generative AI (`@google/generative-ai`), `gemini-2.5-flash` with fallback models & multimodal vision |
| **Report Generation** | `pdfkit` (PDF), `exceljs` (multi-sheet XLSX), CSV generator |
| **Email** | `nodemailer` via Gmail SMTP |

### Important Project Paths
```text
audit-capa-system/
├── start.bat               # One-click Windows launcher
├── README.md               # Quick reference README
├── SYSTEM_GUIDE.md         # This complete guide
├── database/
│   ├── schema.sql          # PostgreSQL tables, enums, triggers & indexes
│   └── seed.sql            # Initial sample departments, users, audits, findings & CAPAs
├── server/
│   ├── .env                # DB, JWT, Gemini API & SMTP config
│   ├── reset-passwords.js  # Dev utility to reset demo passwords to Password123
│   ├── uploads/            # Local storage for audit documents & CAPA evidence
│   └── src/                # Express controllers, routes, middleware, services & utils
└── client/
    ├── public/images/      # Custom generated visual assets (hero, banner, scanner, empty)
    ├── dist/               # Production build output
    └── src/                # React pages, components, stores, API & theme CSS
```

---

## 7. Known Notes & Setup Checklist
- **Gemini AI API Billing:** The currently configured `GEMINI_API_KEY` in `server/.env` returns `403 Forbidden` from Google stating the free tier is unavailable on that project and billing must be enabled at https://aistudio.google.com/billing (or replaced with a key from a project with active quota). Document upload, text extraction, preview, manual findings, CAPAs, and PDF/Excel/CSV report exports all work without billing.
- **Database Credentials:** PostgreSQL 18 runs locally on port `5432` with database `audit_capa_db`.
- **Uploads Storage:** Uploaded audit documents and CAPA evidence are stored locally under `server/uploads/`.
