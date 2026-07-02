# Project Resume: MANIT Hostel Escalation Management System

A full-stack, enterprise-ready web application built using **Next.js**, **PostgreSQL (Neon)**, **Google Gemini**, and **Brevo API** to automate, route, and resolve student grievances across campus hostels at Maulana Azad National Institute of Technology (MANIT).

---

## 🚀 Technical Profile & Summary

Developed a robust ticketing and workflow automation platform for university hostel administration. The system features custom session authentication, role-based access control (RBAC), AI-driven issue classification, real-time email notifications, and an auditable tracking ledger.

*   **Role:** Full-Stack Developer
*   **Target Audience:** Students (escalation creation), Hostel Office (management), Supervisors/Team Members (resolution), and System Administrators.
*   **Core Architecture:** Next.js App Router (React 18 & TypeScript) + PostgreSQL Serverless Database (Neon) + REST API Route Handlers.

---

## 🛠️ Tech Stack & Technologies

*   **Frontend:** Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI / shadcn/ui primitives, Lucide React, React Hook Form, TanStack Table (v8), Recharts (data visualization).
*   **Backend & DB:** Serverless API Routes, PostgreSQL, raw `pg` client connection pooling, secure custom cookie-based session management, Bcrypt.js password hashing.
*   **Third-Party Integrations:**
    *   **Google Gemini AI:** `@google/generative-ai` SDK (`gemini-2.5-flash` model) for real-time semantic categorization of complaint descriptions.
    *   **Brevo API:** Transmit transaction/verification emails (OTP Verification, Password Reset Links, Critical Escalation Notifications).

---

## 🏆 Key Technical Achievements & Metrics

### 1. AI-Powered Smart Triaging (Google Gemini API)
*   **Implemented** automated complaint categorization by integrating the **Gemini 2.5 Flash** model. 
*   **Mechanism:** Analyzes unstructured, student-submitted complaint descriptions (e.g., *"My room's fan is making a clicking sound and stopped spinning"*) and maps them instantly to pre-defined departments (e.g., `Maintenance`, `Electricity`, `Mess`, `Water`, `Cleaning`, `Internet`).
*   **Impact:** Eliminated manual sorting work by the Hostel Office, achieving instant routing to the correct supervisor upon submission.

### 2. Secure Custom Auth & Email Workflows
*   **Designed** a compliant, self-contained cookie-based session authentication system.
*   **Features:** Email verification using unique, time-expiring **OTP tokens** and a **Forgot Password / Password Reset** recovery flow.
*   **Notification Engine:** Configured **Brevo API** to send transaction status updates and notify supervisors/team members automatically when issues are escalated or assigned.

### 3. High-Performance PostgreSQL Database Design
*   **Developed** a clean, normalized relational schema supporting tables for `users`, `sessions`, `complaints`, `complaint_assignments`, `complaint_comments`, `complaint_history`, and `notifications`.
*   **Optimization:** Configured target database indexes on high-frequency filters (`status`, `priority`, `supervisor`, `hostel_name`, `category`).
*   **Data Integrity:** Implemented a **partial unique index** (`idx_complaints_dedupe_key_open`) on the `dedupe_key` column for active complaints. This automatically prevents duplicate open complaints from being filed for the same issue, protecting database storage and team efficiency.

### 4. Interactive Administrative & Operational Dashboards
*   **Built** responsive dashboards featuring clean HSL color schemes, dark modes, and subtle micro-animations for high readability.
*   **UI Features:**
    *   Dynamic metrics visualization using **Recharts** (resolution rate, category distribution, supervisor workload).
    *   Comprehensive filtering, sorting, pagination, and keyword search using **TanStack Table**.
    *   Multi-role view rendering (e.g., HOD views supervisor-level performance; team members see only assigned tasks; students track personal complaints).

### 5. Audit Logging & State Tracking
*   **Engineered** a dedicated ledger (`complaint_history`) recording every event in a complaint's lifecycle.
*   **Auditing:** Stores actor ID/name, specific action taken, comment additions, and old vs. new values for every field modification (e.g., status changes from `OPEN` to `IN_PROGRESS`). Provides complete operational auditability.

---

## 💼 Resume Bullet Points (Copy & Paste Ready)

*   **Designed and deployed** a full-stack hostel grievance system using **Next.js (App Router)** and **PostgreSQL (Neon DB)**, enabling 1,000+ students to report issues and admins to resolve them.
*   **Integrated Google Gemini (2.5 Flash)** to automate category prediction from free-form complaint descriptions, routing tickets directly to 7+ departments and saving hours of administrative manual triaging.
*   **Engineered secure, cookie-based session authentication** and a multi-role authorization system (Student, Supervisor, HOD, Admin) complete with **OTP-based email verification** via **Brevo API**.
*   **Architected relational PostgreSQL schemas** optimized with indexes and a partial unique index constraint to prevent duplicate active ticket filings, improving database query reliability.
*   **Developed an auditable event ledger** tracking status history, assigned supervisors, comment logs, and action metrics, ensuring complete compliance transparency.
*   **Created responsive dashboards** using **Tailwind CSS** and **Recharts**, delivering real-time metrics, search, and dynamic filtering for staff monitoring ticket workloads.
