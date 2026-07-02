# Hostel Escalation System

A comprehensive, real-time escalation management system built for hostel administration to efficiently track, assign, and resolve student issues across multiple departments and hostels.

---

## 📋 Project Overview

### What the System Does

The Hostel Escalation System is a full-stack web application designed to streamline the process of handling student complaints and issues in a hostel environment. It provides a centralized platform where students can report problems, administrators can track escalations in real-time, and employees can manage and resolve issues efficiently.

### The Problem It Solves

In traditional hostel management systems, student complaints are often handled through:
- Physical complaint books
- Email chains that get lost
- Phone calls with no tracking
- Manual assignment processes

This leads to:
- **Lost or forgotten escalations**
- **No accountability or tracking**
- **Delayed response times**
- **Poor visibility into issue resolution**
- **Difficulty in analyzing patterns**

Our system solves these problems by providing:
- **Centralized tracking** of all complaints/escalations
- **Automated assignment** to appropriate supervisors based on department
- **Real-time status updates** for all stakeholders
- **Complete audit trail** with complaint history and comments
- **Analytics dashboard** for data-driven decisions
- **Email notifications** powered by the Brevo Transactional API to keep everyone informed

### Who the Users Are

1. **Admin**
   - Full system access
   - Manages employees, departments, and system settings
   - Views all complaints across all hostels
   - Can create, update, and manage any complaint
   - Access to comprehensive system analytics

2. **Hostel Office**
   - Manages complaints/escalations for their assigned hostel only
   - Receives notifications when escalation status changes
   - Can view and track complaints within their hostel
   - Limited to their specific hostel's data

3. **Supervisor (Department Head)**
   - Receives automatic assignments for their department
   - Manages escalations assigned to their department
   - Can assign team members to handle specific issues
   - Updates complaint status and adds comments

4. **Team Member (Employee)**
   - Assigned to specific complaints by supervisors
   - Updates status and adds progress comments
   - Receives email notifications when assigned

5. **Student**
   - Creates new complaints through the system
   - Can view the status of their submitted issues
   - Receives updates on their complaints

### Why the System is Useful

In a real hostel environment with hundreds or thousands of students, managing complaints efficiently is critical. This system:

- **Reduces response time** by automating assignment to the right department supervisor
- **Improves accountability** with a complete database history and audit trail
- **Enables data-driven decisions** through analytics and reporting
- **Scales easily** as the hostel grows thanks to a robust PostgreSQL database
- **Provides transparency** to students about their issue status
- **Eliminates manual errors** through automated workflows

---

## ✨ Key Features

### 1. Role-Based Access Control (RBAC)

The system implements granular role-based permissions:

- **Admin**: Full system access, can manage everything
- **Hostel Office**: Scoped to their assigned hostel only
- **Supervisor**: Department-specific access
- **Team Member**: Assigned complaint access only
- **Student**: Can create and view their own complaints

Access is enforced at both the UI level (conditional rendering) and API level (server-side validation using custom session tokens, PostgreSQL `users` table roles, and query checks).

### 2. Escalation Creation & Tracking

- **Student Information**: Name, email, hostel, room number
- **Issue Description**: Detailed problem description with AI-powered department suggestion
- **Automatic Assignment**: Based on department selection, automatically assigns to the department's Supervisor
- **Status Tracking**: Multiple statuses (OPEN, ASSIGNED, IN_PROGRESS, ESCALATED, RESOLVED, CLOSED, CANNOT_RESOLVE)
- **Complete History**: Every status change and comment is logged in the database with timestamp and author
- **Real-time Updates**: Changes reflect immediately in dashboard and tables

### 3. Auto + Manual Assignment

**Automatic Assignment:**
- When a student creates an escalation and selects a department, the system automatically:
  1. Finds the Supervisor registered for that department in the database
  2. Assigns the complaint to them
  3. Sends an email notification to the Supervisor using the Brevo API
  4. Links the Supervisor to the complaint's active assignment

**Manual Assignment:**
- Supervisors can manually assign specific complaints to team members
- Team members receive email notifications when assigned
- Assignment history is logged in the complaint's history table

### 4. Dynamic Status Updates

- Uses Next.js data revalidation and client-side updates for real-time responsiveness
- Optimistic UI updates for a seamless user experience
- Dynamic comments and audit trails reload on updates

### 5. Employee Management Module

- **Add Employees**: Admins can create new employee accounts
- **Role Assignment**: Assign roles (Admin, Supervisor, Team Member, Hostel Office)
- **Department Assignment**: Link employees to specific departments (e.g., Maintenance, Mess)
- **Hostel Assignment**: For Hostel Office role, assign to specific hostels
- **Status Management**: Enable/disable employee accounts
- **Edit Employee Details**: Update employee names and configurations in the database

### 6. Dashboard Analytics

**Statistics Cards:**
- Total Escalations
- In Progress count
- Resolved count
- Average Resolution Time

**Interactive Charts:**
- **Escalations by Initial Department**: Bar chart showing distribution across departments
- **Escalations by Status**: Bar chart showing status breakdown
- **Escalations by Hostel**: Bar chart showing distribution across hostels

All charts are:
- Responsive (mobile-friendly)
- Interactive with tooltips
- Rendered dynamically using Recharts

### 7. Filtering, Sorting & Pagination

**Data Table Features:**
- **Column Filtering**: Filter by status, department, hostel, etc.
- **Global Search**: Search across all columns
- **Column Sorting**: Click column headers to sort
- **Pagination**: Configurable page size (default: 5 per page)
- **View Options**: Toggle column visibility
- **Faceted Filters**: Quick filter chips for common filters

### 8. Email Notifications

**Notification Types:**
1. **New Escalation Notification**: Sent to Supervisor when a new escalation is assigned to their department
2. **Team Member Assignment**: Sent to team member when assigned to a complaint
3. **Status Update Notification**: Sent to Hostel Office employees when escalation status changes

**Features:**
- HTML email templates with MANIT branding
- Professional design with clear call-to-actions
- Includes escalation details, student information, and links
- Powered directly by the **Brevo Transactional Email HTTP API** (with Nodemailer SMTP fallback)

### 9. Login + Authentication

- **Custom Authentication**: Secure credentials-based authentication
- **Session Management**: Secure sessions stored in a PostgreSQL `sessions` table and managed with cookies
- **Password Hashing**: Secure password storage utilizing `bcryptjs`
- **Email Verification**: Built-in verification flow with 6-digit OTP codes

### 10. AI-Powered Department Suggestion

- Uses Google Gemini AI to analyze escalation descriptions
- Suggests the most appropriate department automatically
- Reduces errors in manual department selection
- Validates suggestions against configured database departments
- Optional feature - users can still select manually

---

## 🛠 Tech Stack

### Frontend
- **Next.js 15.3.3**: React framework with App Router
- **TypeScript 5**: Type-safe development
- **React 18.3.1**: UI library
- **Tailwind CSS 3.4.1**: Utility-first CSS framework
- **shadcn/ui**: High-quality component library built on Radix UI
- **Recharts 2.15.1**: Charting library for analytics
- **React Hook Form 7.54.2**: Form management
- **Zod 3.24.2**: Schema validation
- **TanStack Table 8.19.3**: Powerful data table component

### Backend & Database
- **Next.js API Routes**: Serverless API endpoints
- **PostgreSQL**: Robust relational database hosted on **Neon**
- **pg**: Client pool driver for PostgreSQL database operations
- **Bcryptjs**: Secure password hashing

### Services
- **Brevo API**: Email delivery service via direct Transactional HTTP endpoint
- **Google Gemini AI**: AI-powered department suggestions

---

## 🚀 Why I Used Next.js

1. **Server-Side Rendering (SSR)**: Pre-renders pages, improving performance, loading times, and SEO metadata.
2. **API Routes**: Allows full-stack capability within a single project, avoiding CORS issues and sharing TypeScript interfaces easily.
3. **File-Based App Router**: Nested layout configurations, dynamic slug routes, and grouping options keep the codebase highly maintainable.
4. **Developer Experience**: Fast refreshes, bundle splits, and built-in CSS/TS integrations speed up development iterations.

---

## 💾 Why I Used PostgreSQL (on Neon)

1. **Relational Data Integrity**: Clean constraints and foreign keys between `users`, `sessions`, `complaints`, `comments`, and `history` prevent orphan records.
2. **Transactions**: Safe, transactional SQL runs (using `BEGIN` / `COMMIT` / `ROLLBACK`) ensure that multi-step operations (like updating a complaint and logging history) never leave the database in an inconsistent state.
3. **Neon Serverless Pooling**: Optimized for serverless Next.js functions, allowing instant scaling of connection pools without crashing database resources.
4. **Dynamic Schema Seeding**: Integrated with an automatic schema runner that verifies and updates table definitions on startup.

---

## 🏗 System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Browser                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Dashboard  │  │ Complaints   │  │  Employees   │      │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘      │
│         │                 │                  │               │
│         └─────────────────┴──────────────────┘               │
│                           │                                   │
│                    ┌──────▼───────┐                           │
│                    │  Next.js App  │                           │
│                    │  (Frontend)   │                           │
│                    └──────┬───────┘                           │
└───────────────────────────┼───────────────────────────────────┘
                             │
                ┌────────────┼────────────┐
                │            │            │
         ┌──────▼─────┐ ┌───▼────┐ ┌───▼──────┐
         │  Next.js    │ │  Neon  │ │  Brevo   │
         │  API Routes │ │  Post- │ │   API    │
         │  (Backend)  │ │  gres  │ │ (Emails) │
         └──────┬──────┘ └────────┘ └──────────┘
                │
         ┌──────▼──────┐
         │  Node pg    │
         │  Client     │
         └─────────────┘
```

### Data Flow

**1. Escalation Creation Flow:**
```
Student → New Complaint Form → Next.js API Route → pg Pool Client
                                                        │
                                                        ├─→ Neon DB (Save Complaint)
                                                        │
                                                        └─→ Neon DB (Find Department HOD/Supervisor)
                                                        │
                                                        └─→ Brevo API (HTTP Email Notification)
```

**2. Authentication Flow:**
```
User Login → Credentials Request → API Route → Bcrypt verify → Create Session Document → Set Cookie
```

---

## 💾 Database Structure

### Database Tables (PostgreSQL)

#### 1. `users`
Tracks all students, admins, supervisors, and office employees.
* `id` (TEXT PRIMARY KEY) - Generated UID
* `email` (TEXT UNIQUE NOT NULL)
* `name` (TEXT NOT NULL)
* `password_hash` (TEXT NOT NULL)
* `role` (TEXT NOT NULL DEFAULT 'student') - admin, supervisor, team_member, hostel_office, student
* `department` (TEXT NOT NULL DEFAULT 'General')
* `hostel` (TEXT NULL)
* `is_admin` (BOOLEAN DEFAULT FALSE)
* `is_active` (BOOLEAN DEFAULT TRUE)
* `email_verified_at` (TIMESTAMPTZ)
* `verification_token_hash` (TEXT)
* `verification_token_expires_at` (TIMESTAMPTZ)
* `reset_token_hash` (TEXT)
* `reset_token_expires_at` (TIMESTAMPTZ)
* `created_at`/`updated_at` (TIMESTAMPTZ)

#### 2. `sessions`
Manages user authentication sessions.
* `id` (TEXT PRIMARY KEY)
* `user_id` (TEXT NOT NULL REFERENCES users)
* `token_hash` (TEXT UNIQUE NOT NULL)
* `expires_at` (TIMESTAMPTZ NOT NULL)

#### 3. `complaints`
Stores individual escalations/complaints.
* `id` (TEXT PRIMARY KEY)
* `title` (TEXT NOT NULL)
* `student_name` (TEXT NOT NULL)
* `student_email` (TEXT NOT NULL)
* `hostel_name` (TEXT NOT NULL)
* `room_number` (TEXT NOT NULL)
* `category` (TEXT NOT NULL)
* `department` (TEXT NOT NULL)
* `description` (TEXT NOT NULL)
* `status` (TEXT NOT NULL DEFAULT 'OPEN') - OPEN, ASSIGNED, IN_PROGRESS, RESOLVED, CLOSED, etc.
* `priority` (TEXT NOT NULL DEFAULT 'MEDIUM')
* `assigned_supervisor_id` (TEXT REFERENCES users)
* `assigned_team_member_id` (TEXT REFERENCES users)
* `created_by_user_id` (TEXT REFERENCES users)
* `created_by_email` (TEXT NOT NULL)
* `created_at`/`updated_at` (TIMESTAMPTZ)

#### 4. `complaint_comments`
Audit track of individual comments.
* `id` (TEXT PRIMARY KEY)
* `complaint_id` (TEXT NOT NULL REFERENCES complaints)
* `user_id` (TEXT REFERENCES users)
* `author` (TEXT NOT NULL)
* `text` (TEXT NOT NULL)
* `comment_type` (TEXT NOT NULL DEFAULT 'comment')
* `created_at` (TIMESTAMPTZ)

#### 5. `complaint_history`
Detailed audit log of system status and field changes.
* `id` (TEXT PRIMARY KEY)
* `complaint_id` (TEXT NOT NULL REFERENCES complaints)
* `actor_user_id` (TEXT REFERENCES users)
* `actor_name` (TEXT NOT NULL)
* `action` (TEXT NOT NULL)
* `notes` (TEXT)
* `old_value` (TEXT)
* `new_value` (TEXT)

---

## 🔄 How Assignment Works

### Auto Assignment Logic

When a student submits a complaint:
1. User selects a department (e.g. `Mess`).
2. The backend queries the `users` table:
   - Match: `role = 'supervisor'` AND `department = 'Mess'`
3. If a supervisor is found:
   - Sets `assigned_supervisor_id = supervisor.id`
   - Sets complaint status to `ASSIGNED`
   - Dispatches a transaction email notification to the Supervisor via the **Brevo API**
4. If no supervisor is found:
   - Fallbacks/defaults are assigned, or HOD alert is sent.

---

## 🏃 How to Run the Project

### Prerequisites

- Node.js 18.17.0 or higher
- npm or yarn package manager
- Neon PostgreSQL database instance
- Brevo account (for API-driven transactional email)
- Google Cloud Gemini API key (optional)

### Setup Steps

#### 1. Clone the Repository
```bash
git clone <repository-url>
cd Escalation-tracker-main
```

#### 2. Install Dependencies
```bash
npm install
```

#### 3. Database Initialization
1. Create a PostgreSQL project inside your [Neon console](https://neon.tech).
2. Connect to your database using the SQL Editor.
3. Run the schema commands in [`db/neon-schema.sql`](file:///c:/Users/atulj/OneDrive/Desktop/Escalation-tracker-main/db/neon-schema.sql) to set up tables, initial seed configurations, and indexes.

#### 4. Environment Variables
Create a `.env` or `.env.local` file in your root folder:

```env
# Database Settings
DATABASE_URL=postgresql://neondb_owner:npg_xxxx@ep-xxxx.us-east-1.aws.neon.tech/neondb?sslmode=require

# App URL
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Brevo API Email Credentials
BREVO_API_KEY=xkeysib-xxxxxx-xxxxxx
BREVO_FROM_EMAIL=atuljaiswalmanit@gmail.com
BREVO_FROM_NAME="MANIT Hostel Escalation"

# Gemini AI Credentials
GEMINI_API_KEY=AIzaSyxxxx

# Nodemailer SMTP settings (Optional fallback)
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=atuljaiswalmanit@gmail.com
SMTP_PASSWORD=YOUR_BREVO_SMTP_KEY

# Administrative codes
ADMIN_SECRET_CODE=1234567890123456
```

#### 5. Run Development Server
```bash
npm run dev
```

The application will be live at `http://localhost:3000` (or `http://localhost:3001` based on your next config settings).

---

## 👤 Author

Developed as a comprehensive escalation management solution for hostel administration.

---

**Built with ❤️ using Next.js, PostgreSQL (Neon), and TypeScript**
