# AuditPulse — Complete System Documentation & Demo Testing Playbook

**AuditPulse** is a full-stack **Engineering Audit & CAPA (Corrective and Preventive Action) Management System** built on the **PERN stack** (PostgreSQL, Express, React, Node.js) with **Google Gemini AI** integration, **automated Gmail SMTP notifications**, **daily deadline cron jobs**, and **one-click PDF / Excel / CSV executive reporting**.

Use this document to understand **everything the app can do**, **who the users are**, **every screen and button**, and **how to test every feature step-by-step during a live demo**.

---

## Table of Contents
1. [What AuditPulse Is & Why It Exists](#1-what-auditpulse-is--why-it-exists)
2. [All Users, Roles & Premade Accounts](#2-all-users-roles--premade-accounts)
3. [Complete Feature & Capability Breakdown](#3-complete-feature--capability-breakdown)
4. [Every Page in the App (Screen-by-Screen Guide)](#4-every-page-in-the-app-screen-by-screen-guide)
5. [Automated Emails & Background Cron Jobs](#5-automated-emails--background-cron-jobs)
6. [Step-by-Step Demo & Testing Playbook (All Scenarios)](#6-step-by-step-demo--testing-playbook-all-scenarios)
   - [Test 1: Starting the App & Verifying Health](#test-1-starting-the-app--verifying-health)
   - [Test 2: Admin — User Creation & Real Email Delivery](#test-2-admin--user-creation--real-email-delivery)
   - [Test 3: Admin — Departments & Audit Checklist Templates](#test-3-admin--departments--audit-checklist-templates)
   - [Test 4: Auditor — Create Audit, Upload Documents & Scan](#test-4-auditor--create-audit-upload-documents--scan)
   - [Test 5: Auditor — Confirm Findings & Complete Audit (Triggers Manager Email)](#test-5-auditor--confirm-findings--complete-audit-triggers-manager-email)
   - [Test 6: Manager — AI Investigation, Recurring Check & Creating a CAPA](#test-6-manager--ai-investigation-recurring-check--creating-a-capa)
   - [Test 7: Employee — My CAPAs, Evidence Upload & Submission](#test-7-employee--my-capas-evidence-upload--submission)
   - [Test 8: Manager — Rejecting vs Approving a CAPA (Full Loop)](#test-8-manager--rejecting-vs-approving-a-capa-full-loop)
   - [Test 9: Executive Reports (PDF, Excel .xlsx, CSV)](#test-9-executive-reports-pdf-excel-xlsx-csv)
   - [Test 10: UI Features (Light/Dark Mode, Global Search, Notifications, Profile)](#test-10-ui-features-lightdark-mode-global-search-notifications-profile)
7. [Troubleshooting & Known Notes](#7-troubleshooting--known-notes)

---

## 1. What AuditPulse Is & Why It Exists

In engineering, manufacturing, and safety-critical organizations, teams perform regular audits (Safety Inspections, Quality Assurance, ISO Compliance, Equipment Calibration, Environmental Checks). Without a dedicated system:
- Inspection notes sit inside disconnected PDFs, Word docs, or Excel sheets.
- Issues ("Findings") are forgotten or never linked to a responsible owner.
- Employees don't know deadlines or have nowhere to upload proof ("Evidence").
- Managers have no real-time visibility into overdue corrective actions.

**AuditPulse** solves the entire lifecycle in one web application:
1. **Plan & Standardize:** Admins set up departments, users, and reusable audit checklist templates.
2. **Inspect & Scan:** Auditors create audits, upload inspection documents (PDF, DOCX, XLSX, CSV, TXT, or site photos), extract text automatically, and run **Gemini AI** to detect findings and severities.
3. **Verify & Escalate:** Auditors confirm valid findings; Managers run AI root-cause questions and recurring-issue checks, then assign **CAPAs** (Corrective & Preventive Actions) to employees with due dates.
4. **Fix & Prove:** Employees receive email + in-app alerts, complete the fix, upload photographic/document evidence, and submit for review.
5. **Approve & Report:** Managers approve (close) or reject (request resubmission) CAPAs, and export executive **PDF** and **Excel** reports anytime.

---

## 2. All Users, Roles & Premade Accounts

There is **no public registration page** because internal audit systems restrict access to authorized staff only. **Only an Admin can create new accounts.**

### Role Capabilities & Sidebar Access

| Feature / Access | Admin | Auditor | Manager | Employee |
| :--- | :---: | :---: | :---: | :---: |
| **Dashboard** | Full KPIs + Charts + Activity | Full KPIs + Charts + Activity | Full KPIs + Charts + Activity | Personal CAPA KPIs + Queue |
| **Audits** (`/audits`) | View all, Create, Edit, Complete | View own, Create, Edit, Complete | View own department's audits | Hidden |
| **Upload Docs & AI Scan** | Yes | Yes | View only | Hidden |
| **Findings** (`/findings`) | View all, Add, Confirm, Dismiss | View, Add, Confirm, Dismiss | View all | View all |
| **AI Questions & Recurring Check** | Yes | Yes | Yes | Hidden |
| **CAPAs** (`/capas`) | View all, Create, Approve, Reject | View only | View all, Create, Approve, Reject | Hidden (uses *My CAPAs*) |
| **My CAPAs** (`/my-capas`) | Hidden | Hidden | Hidden | View assigned, Upload Evidence, Submit |
| **Export Audit PDF / Excel** | Yes | Yes | Yes | Hidden |
| **Export All CAPAs CSV** | Yes | Hidden | Yes | Hidden |
| **Users / Departments / Templates** | Full CRUD + Deactivate/Reactivate | Hidden | Hidden | Hidden |
| **Profile, Password Change & Theme** | Yes | Yes | Yes | Yes |

### Premade Demo Accounts (Ready to Test Immediately)
All 9 premade accounts in PostgreSQL are **active** and use password **`Password123`**:

| Role | Name | Email | Department | Best Used To Test |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | System Admin | `admin@company.com` | *(Global)* | User creation, departments, templates, full oversight |
| **Auditor** | Sarah Chen | `sarah@company.com` | Safety & Compliance | Creating audits, uploading PDFs/images, AI scanning, confirming findings |
| **Auditor** | James Malik | `james@company.com` | Quality Assurance | Auditing Quality Assurance department |
| **Manager** | Dr. Patricia Osei | `patricia@company.com` | Safety & Compliance | Reviewing findings, creating CAPAs, approving/rejecting evidence |
| **Manager** | Raj Verma | `raj@company.com` | Quality Assurance | Managing Quality Assurance CAPAs |
| **Employee** | Tom Bradley | `tom@company.com` | Safety & Compliance | Viewing *My CAPAs*, uploading evidence, submitting for review |
| **Employee** | Aisha Nkosi | `aisha@company.com` | Safety & Compliance | Assigning a second Safety employee |
| **Employee** | Emily Zhang | `emily@company.com` | Quality Assurance | Quality Assurance CAPA tasks |
| **Employee** | Luca Romano | `luca@company.com` | Quality Assurance | Quality Assurance CAPA tasks |

> **Shortcut:** On the Login screen (`http://localhost:5173/login`), the **Quick Fill Demo Accounts** box lets you click **Admin**, **Auditor**, **Manager**, or **Employee** to auto-fill email + `Password123`.

---

## 3. Complete Feature & Capability Breakdown

### A. Document Parsing & Gemini AI Intelligence
- **Multi-format file ingestion (up to 20 MB per file):**
  - **PDF** (`.pdf`): Extracts text via `pdf-parse` v2. If a PDF is a scanned image with no selectable text, it automatically falls back to **Gemini Multimodal Vision** to read the pages visually.
  - **Word** (`.docx`, `.doc`): Extracts full document text via `mammoth`.
  - **Excel & CSV** (`.xlsx`, `.xls`, `.csv`): Reads every worksheet and row cleanly via `exceljs` / UTF-8 parser.
  - **Plain Text** (`.txt`): Reads raw inspection notes directly.
  - **Images** (`.jpg`, `.jpeg`, `.png`, `.webp`): Analyzed directly by **Gemini Vision** to spot physical safety/quality hazards in site photos.
- **Instant Text Pre-Extraction & Preview:** As soon as you upload a document, the backend extracts its text and saves it to PostgreSQL (`audit_documents.text_content`). You can click **Preview** on any document to inspect what text was extracted.
- **Selective or Bulk Scanning:** Scan all pending documents at once, scan a single document, or **Re-scan** previously analyzed documents.
- **AI Outputs Stored per Finding:**
  - `title` & `description`
  - `severity` (`critical`, `major`, `minor`, `observation`)
  - `suggested_action` (recommended fix)
  - `investigation_questions` (root-cause 5-Why questions)
  - `summary` & `recurring_flags`
- **AI Finding Assistant Tools:**
  - **Generate Investigation Questions** (`POST /api/v1/ai/suggest-questions`): Creates 5–7 structured root-cause analysis questions for any finding.
  - **Recurring Issue Check** (`POST /api/v1/ai/recurring-check`): Compares a finding against up to 50 historical findings and flags `is_recurring = true` if a repeat pattern is detected.
  - **AI Executive Audit Summary** (`POST /api/v1/ai/summarize-audit`): Generates a concise executive risk paragraph on the Audit Overview tab.

### B. CAPA Lifecycle & Evidence Management
- Every CAPA has a strict state machine:
  1. **`open`** — Created by Manager/Admin from a confirmed finding and assigned to an Employee with a `due_date`.
  2. **`pending_review`** — Employee uploads at least one evidence file and clicks **Submit for Review**.
  3. **`resubmit_required`** — Manager clicks **Reject** and enters a mandatory `rejection_comment` explaining what is missing. Employee can upload additional evidence and resubmit.
  4. **`closed`** — Manager clicks **Approve & Close**, setting `closed_at` and resolving the CAPA.
- **Overdue Tracking:** Any non-closed CAPA past `due_date` is automatically flagged as overdue in the Dashboard, CAPA list, and *My CAPAs* with red warning banners and `days_overdue` counts.

### C. Executive Reports & Exports
- **Audit PDF Report (`/export/audits/:id/pdf`):** Branded multi-page PDF generated with `pdfkit` containing:
  - Header banner with report reference ID & status pill
  - Audit metadata card (department, lead auditor, date, template, scope notes)
  - Executive Summary KPI strip + severity distribution bar
  - Color-coded finding cards with source, confirmation status, and AI recommended action
  - Linked CAPAs list with owner, due date, and evidence count
  - Supporting documents appendix + `Page X of Y` footers
- **Audit Excel Workbook (`/export/audits/:id/xlsx`):** Multi-sheet `.xlsx` file generated with `exceljs`:
  - Sheet 1: `Executive Summary`
  - Sheet 2: `Findings` (with auto-filter and color-coded severity cells)
  - Sheet 3: `CAPAs`
  - Sheet 4: `Documents`
- **CAPAs CSV Export (`/export/capas/csv`):** Filterable by status, includes department, owner, creator, required action, severity, and due date.

### D. Security & Theme
- **JWT Authentication** (8h expiry) + `bcryptjs` (12 salt rounds) + `helmet` security headers + `/auth` rate limiting.
- **Light & Dark Mode:** Toggle anytime using the Sun/Moon button in the topbar or login page. Persists in `localStorage` (`audit-capa-theme`) and updates charts, tooltips, modals, tables, and toast notifications automatically.

---

## 4. Every Page in the App (Screen-by-Screen Guide)

| Route | Page | What You Can Do There |
| :--- | :--- | :--- |
| `/login` | **Login Page** | Sign in with email & password, use Quick Fill demo buttons, toggle Light/Dark mode |
| `/dashboard` | **Dashboard** | View 4 sparkline KPIs, Audit Overview trend chart, Severity Distribution donut, Recent Activity timeline, Overdue CAPAs table |
| `/audits` | **Audits List** | Search audits by title/department, filter by status, click **+ New Audit**, open any audit |
| `/audits/new` | **Create Audit** | Set title, department, audit date, optional checklist template, and scope notes |
| `/audits/:id` | **Audit Workspace** | **4 Tabs:** *Overview* (metadata, severity bar, AI Executive Summary), *Documents & AI Scan* (drag-drop upload, preview text, Scan/Re-scan), *Findings* (Confirm, Dismiss, Add Manual Finding modal), *Checklist* (responses). Top buttons: **Complete Audit**, **PDF Report**, **Excel Report** |
| `/findings` | **Findings List** | Search findings, filter by severity (`critical`/`major`/`minor`/`observation`) or status (`open`/`capa_created`/`closed`), see AI vs Manual & Recurring badges |
| `/findings/:id` | **Finding Detail** | View full description, AI recommended action, run **Check Recurring**, click **Confirm Finding**, generate **AI Root-Cause Investigation Questions**, view or **Create CAPA** |
| `/capas` | **CAPAs List** | Search CAPAs, filter by status or *Overdue only*, click **+ New CAPA**, **Export CSV** |
| `/capas/new` | **Create CAPA** | Select confirmed finding, enter title, description, required action, severity, assign to an employee, pick due date |
| `/capas/:id` | **CAPA Detail** | View required action, rejection banner (if rejected), upload evidence files, **Submit for Review** (Employee), **Approve & Close** or **Reject** with comment (Manager/Admin) |
| `/my-capas` | **My CAPAs** *(Employee)* | Priority-sorted cards (`open` / `resubmit_required` first), overdue warning banner, days remaining countdown, quick **Upload Evidence →** button |
| `/admin/users` | **User Management** *(Admin)* | Create users (sends welcome email with temp password), edit role/department, deactivate/reactivate accounts |
| `/admin/departments` | **Departments** *(Admin)* | Create departments, view member counts, assign department managers |
| `/admin/templates` | **Audit Templates** *(Admin)* | Create reusable checklist templates with custom audit types and checklist items |
| `/profile` | **Profile** | View your user details & department, change your password (8+ chars, upper, lower, number) |

---

## 5. Automated Emails & Background Cron Jobs

AuditPulse sends real HTML emails via **Gmail SMTP** (`auditcapasystem@gmail.com`) configured in `server/.env`.

| Trigger Event | Who Receives the Email | In-App Notification? |
| :--- | :--- | :---: |
| **Admin creates a new user** | The new user's email (contains temporary password + login link) | No |
| **Auditor completes an audit** | The department's assigned Manager | Yes |
| **Manager creates & assigns a CAPA** | The assigned Employee (includes severity, due date, required action) | Yes |
| **Employee submits CAPA evidence for review** | The CAPA creator / Manager | Yes |
| **Manager approves & closes a CAPA** | The assigned Employee | Yes |
| **Manager rejects a CAPA** | The assigned Employee (includes the rejection reason) | Yes |
| **Daily Cron (`08:00` server time)** | Employees with CAPAs due in **3 days** (warning) | Yes |
| **Daily Cron (`08:00` server time)** | Employees & Managers for **overdue** CAPAs (marks `is_overdue = true`) | Yes |

> **Important for Testing Real Email Delivery:**
> The premade `@company.com` emails are fictional sample addresses — emails sent to `tom@company.com` or `patricia@company.com` will bounce/not reach a real inbox!
> To actually **see emails arrive in a real inbox**, use **Test 2** below to create a user with your **own real Gmail address** (or assign yourself as a department manager / CAPA owner).

---

## 6. Step-by-Step Demo & Testing Playbook (All Scenarios)

Follow these 10 tests in order to verify every single capability of the system.

### Test 1: Starting the App & Verifying Health
1. Double-click `start.bat` in `D:\WEB ENGINEERING\audit-capa-system\` (or run `node src/index.js` in `server/` and `npm run dev` in `client/`).
2. Open **Frontend:** `http://localhost:5173`
3. Open **API Health Check:** `http://localhost:3001/api/v1/health` → Should return `{"success":true,"message":"Audit CAPA System API is running",...}`.
4. On `/login`, click **Admin** in the Quick Fill box and click **Sign In →**.
5. **Expected:** You land on `/dashboard` with 4 KPI cards, Audit Overview chart, Severity Distribution donut, and Recent Activity timeline.

---

### Test 2: Admin — User Creation & Real Email Delivery
1. While logged in as **Admin** (`admin@company.com`), click **Users** in the sidebar (`/admin/users`).
2. Click **+ New User** (or Create User).
3. Enter:
   - **Name:** Your Name (e.g., `Test Employee`)
   - **Email:** **A real email address you can open** (e.g., your personal Gmail)
   - **Role:** `employee`
   - **Department:** `Safety & Compliance`
4. Submit.
5. **Expected:**
   - The new user appears in the Users table immediately.
   - Check that real email inbox (and Spam folder just in case) — you should receive a **Welcome to AuditPulse** email from `auditcapasystem@gmail.com` containing an auto-generated temporary password!
   - Also test **Deactivate** → verify that user cannot log in → click **Reactivate**.

---

### Test 3: Admin — Departments & Audit Checklist Templates
1. Click **Departments** (`/admin/departments`) → verify `Safety & Compliance` and `Quality Assurance` appear, and try creating a test department (e.g., `Electrical Engineering`) with a manager assigned.
2. Click **Templates** (`/admin/templates`) → view existing templates or create a new checklist template (e.g., `ISO 45001 Safety Walk`, type `safety`) with 3–4 checklist questions.

---

### Test 4: Auditor — Create Audit, Upload Documents & Scan
1. Sign out and log in as **Auditor** (`sarah@company.com` / `Password123`).
2. Go to **Audits** → click **+ New Audit**.
3. Fill in:
   - **Title:** `Q4 Welding Bay & Fire Safety Inspection`
   - **Department:** `Safety & Compliance`
   - **Audit Date:** Today's date
   - **Checklist Template:** Select a template (optional)
   - **Notes:** `Routine quarterly inspection of Building B.`
4. Click **Create Audit →** (opens `/audits/:id`).
5. Click the **Documents & AI Scan** tab.
6. Drag and drop any `.pdf`, `.docx`, `.xlsx`, `.csv`, `.txt`, or `.png`/`.jpg` file into the upload zone.
   - *Tip:* Create a quick `.txt` or `.pdf` file containing 2–3 realistic issues, e.g.:
     > *"1. Critical: Fire extinguisher #FE-14 in Welding Bay 3 expired in May 2026.
     > 2. Major: Emergency exit B-2 is blocked by hydraulic pallets.
     > 3. Minor: Torque wrench #TW-09 is missing calibration sticker."*
7. **Expected:**
   - Audit status automatically changes from `draft` to `in_progress`.
   - File appears in the list showing file size and **`X chars extracted`** (for text documents) or **`AI Vision ready`** (for images).
   - Click **Preview** to verify the backend extracted the exact text from your PDF/DOCX/XLSX/TXT file.
8. Click **Scan Pending Documents** (or **Scan** on the individual file):
   - *If your Gemini API key has active billing/quota:* Gemini scans the file (laser sweep animation plays), creates AI-suggested findings with severity & recommended actions, marks the document `✓ AI Scanned`, and switches to the **Findings** tab.
   - *If your Gemini API key still has the Google 403 free-tier billing error:* You will see a clear error toast. You can still test the full workflow using **Add Manual Finding** in the next step!

---

### Test 5: Auditor — Confirm Findings & Complete Audit (Triggers Manager Email)
1. In the **Findings** tab of your audit:
   - If you don't have AI findings yet, click **+ Add Manual Finding** → add a `critical` or `major` finding via the modal.
   - Click **Confirm** on the finding(s) you want to keep. (Note: you can also click **Dismiss** on an unconfirmed AI finding to delete it.)
2. Click **Complete Audit** in the top-right header.
   - *Note:* An audit with 0 findings cannot be completed (enforced business rule).
3. **Expected:**
   - Audit status changes to `completed`.
   - The department manager (`Dr. Patricia Osei` for `Safety & Compliance`) receives an **in-app notification** (and an **email** if the manager has a real email address).

---

### Test 6: Manager — AI Investigation, Recurring Check & Creating a CAPA
1. Sign out and log in as **Manager** (`patricia@company.com` / `Password123`).
2. Check the **Notification Bell** in the top-right → you should see *"Audit Completed — Findings Ready"*. Click it to jump straight to the audit.
3. Open **Findings** (`/findings`) → click a confirmed finding to open `/findings/:id`.
4. *(If Gemini billing is active)* Click **Check Recurring** and **Generate Questions** to test AI root-cause questions and historical matching.
5. Click **Create CAPA** at the bottom (or go to **CAPAs** → **+ New CAPA**):
   - Select the confirmed finding
   - Enter **Title**, **Description**, and **Required Action** (e.g., *"Replace expired extinguisher #FE-14 and update monthly inspection tag"*)
   - Set **Severity** (`critical`)
   - **Assign To:** Select `Tom Bradley` (or your newly created real-email user from Test 2!)
   - **Due Date:** Pick a date 7 days from today (or pick yesterday's date to test **Overdue** alerts!).
6. Click **Create CAPA**.
7. **Expected:** Assigned employee receives an in-app notification + email alert with the required action and due date.

---

### Test 7: Employee — My CAPAs, Evidence Upload & Submission
1. Sign out and log in as **Employee** (`tom@company.com` or your real-email test user from Test 2).
2. Notice the sidebar only shows **Dashboard**, **Findings**, **My CAPAs**, and **Profile** (admin/auditor tools are hidden).
3. Open **My CAPAs** (`/my-capas`):
   - If any CAPA is past its due date, a red **Overdue CAPAs** banner appears at the top.
   - Click the assigned CAPA card (or **Upload Evidence →**).
4. On `/capas/:id`:
   - Enter an optional evidence description (e.g., *"Installed new UL-listed ABC extinguisher and updated tag"*).
   - Drag and drop an image or PDF proof into the evidence dropzone.
   - Verify the uploaded file appears in the **Submitted Evidence** list.
   - Click **Submit for Review**.
5. **Expected:**
   - CAPA status changes from `open` to `pending_review`.
   - The Manager receives a notification + email that evidence was submitted.

---

### Test 8: Manager — Rejecting vs Approving a CAPA (Full Loop)
1. Log back in as **Manager** (`patricia@company.com`).
2. Open the CAPA in `pending_review` status (`/capas/:id`).
3. **Test Rejection Flow first:**
   - Click **Reject** → enter a reason (e.g., *"Please upload a clear photo showing the inspection tag date"*) → confirm.
   - Status becomes `resubmit_required`, and the Employee receives an email + notification with your rejection comment.
4. **Test Resubmission & Approval:**
   - Log in as the **Employee** → see the red rejection comment banner → upload another file → click **Submit for Review**.
   - Log in as **Manager** → click **Approve & Close**.
5. **Expected:** CAPA status becomes `closed`, `closed_at` timestamp is recorded, and Employee receives an approval email.

---

### Test 9: Executive Reports (PDF, Excel `.xlsx`, CSV)
1. Logged in as **Admin**, **Auditor**, or **Manager**, open any audit (`/audits/:id`).
2. Click **PDF Report** in the top-right → downloads `audit-report-<title>.pdf`.
   - Open the PDF and verify: dark navy banner, metadata card, KPI summary strip, severity bar, finding cards, linked CAPAs, documents list, and `Page 1 of X` footer.
3. Click **Excel Report** → downloads `audit-report-<title>.xlsx`.
   - Open in Excel/LibreOffice and verify the 4 tabs: `Executive Summary`, `Findings`, `CAPAs`, and `Documents`.
4. Logged in as **Admin** or **Manager**, go to **CAPAs** (`/capas`) → click **Export CSV** → downloads `capas-export.csv`.

---

### Test 10: UI Features (Light/Dark Mode, Global Search, Notifications, Profile)
1. **Light / Dark Mode:** Click the **Sun / Moon** icon in the topbar (and on `/login`). Verify the UI switches cleanly between the **Warm Obsidian & Gold** glass theme and **Crisp White** Light Mode, and stays saved after refreshing the browser (`F5`).
2. **Global Search:** Type `capa`, `audit`, `finding`, or `user` in the topbar search bar and press **Enter** → jumps to the matching section.
3. **Notifications:** Click the **Bell** icon → click an unread notification to navigate to its audit/CAPA, or click **Mark all read**.
4. **Profile & Password Change:** Click your avatar or **Profile** (`/profile`) → test changing a password (must be 8+ chars with uppercase, lowercase, and number).

---

## 7. Troubleshooting & Known Notes

| Issue | Cause & How to Resolve |
| :--- | :--- |
| **Gemini AI Scan returns `403 Forbidden`** | Google returned `The Gemini API free tier is not available for this project` for the current `GEMINI_API_KEY`. Enable billing at `https://aistudio.google.com/billing` or replace `GEMINI_API_KEY` in `server/.env` with a key that has active quota, then restart the backend (`node src/index.js`). All other features (upload, text extraction, preview, manual findings, CAPAs, emails, PDF/Excel/CSV reports) work without it. |
| **Test emails not arriving for `@company.com` users** | `@company.com` addresses are fictional seed accounts. Create a user with your real email in `/admin/users` to test live Gmail SMTP delivery. |
| **Ports already in use or servers stopped** | Run `start.bat` or start `node src/index.js` (port `3001`) and `npm run dev` (port `5173`) manually. Ensure PostgreSQL 18 Windows service (`postgresql-x64-18`) is running. |
| **Resetting all demo passwords** | Run `node reset-passwords.js` inside `server/` to reset all user passwords back to `Password123`. *(Remove this script before production deployment.)* |
