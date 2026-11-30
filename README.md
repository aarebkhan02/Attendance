# College Student Attendance Management System

A full-stack, enterprise-grade, role-based College Student Attendance Management System built with **React.js**, **Express.js**, and **MySQL**.

---

## 1. Technology Stack

### Frontend
- **Framework**: React 18 with Vite
- **Styling**: Tailwind CSS (clean light SaaS theme with white cards, slate backgrounds, and blue accents)
- **Routing**: React Router DOM (v7)
- **HTTP Client**: Axios with interceptors and HTTP-only cookie credentials
- **Analytics & Charts**: Recharts (responsive area charts & bar charts)
- **Icons**: Lucide React
- **QR Engine**: `html5-qrcode` for camera/mobile scanning

### Backend
- **Runtime**: Node.js & Express.js
- **Database Driver**: `mysql2/promise` with connection pooling, prepared statements, and transactions
- **Authentication**: JWT stored in secure HTTP-only cookies (with Authorization header fallback)
- **Password Hashing**: `bcryptjs` (salt rounds: 10)
- **Input Validation**: Zod schema validation
- **Security**: Helmet, Express Rate Limiter, CORS origin whitelisting, comprehensive SQL injection prevention
- **Excel Export**: `exceljs`

### Database
- **Engine**: MySQL 8.0+
- **Architecture**: Normalized relational schema with 20 tables, primary keys, foreign keys, unique constraints, and composite indexes.
- **Transactions**: ACID transactions for atomic bulk manual attendance, student enrollment, and profile provisioning.

---

## 2. Default Demo Login Credentials

The system seeds ready-to-test accounts. A quick one-click credential selector is also provided on the login page:

| Role | Email | Password | Details |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@college.edu` | `Admin@123` | Institutional Administrator |
| **Faculty** | `faculty@college.edu` | `Faculty@123` | Dr. Alan Turing (CSE Department) |
| **Faculty 2** | `faculty2@college.edu` | `Faculty@123` | Prof. Grace Hopper (ECE Department) |
| **Student** | `student@college.edu` | `Student@123` | John Doe (Roll: CS2401) |
| **Student 2** | `student2@college.edu` | `Student@123` | Jane Smith (Roll: CS2402) |
| **Student (Defaulter)** | `student3@college.edu` | `Student@123` | Bob Wilson (Roll: CS2403 - Low Attendance Defaulter) |

---

## 3. Architecture & Repository Structure

```
college-attendance/
├── client/                     # React + Vite Frontend
│   ├── public/
│   ├── src/
│   │   ├── api/client.js       # Axios client with interceptors
│   │   ├── components/common/  # Reusable UI (Navbar, Sidebar, Badges, Layout)
│   │   ├── context/AuthContext # Authentication context
│   │   ├── pages/
│   │   │   ├── auth/           # LoginPage
│   │   │   ├── admin/          # Admin Dashboard, Students, Faculty, Academic, Timetable, Records, Reports, Settings
│   │   │   ├── faculty/        # Faculty Dashboard, Manual Attendance, QR Generator, Session History, Timetable
│   │   │   └── student/        # Student Dashboard, QR Scanner, My Attendance, Timetable, Leaves, Notifications
│   │   ├── App.jsx             # Role-based protected routing
│   │   ├── main.jsx
│   │   └── index.css           # Tailwind directives
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── server/                     # Express.js Backend
│   ├── src/
│   │   ├── config/             # MySQL connection pool & constants
│   │   ├── controllers/        # REST route controllers
│   │   ├── middleware/         # Auth, RBAC, Zod validation, Rate limiter, Error handler
│   │   ├── routes/             # Modular express routers
│   │   ├── scripts/initDb.js   # Automated DB initialiser
│   │   ├── utils/              # Attendance calculator, audit logger, hash, jwt
│   │   ├── app.js              # Express app setup
│   │   └── server.js           # Server entry point
│   ├── package.json
│   └── .env
│
├── database/                   # Normalized SQL Scripts
│   ├── schema.sql              # 20 relational tables with foreign keys and indexes
│   └── seed.sql                # Seed data for academic structure, timetable & attendance
│
├── .env.example                # Template environment variables
├── .replit                     # Replit cloud configuration
├── package.json                # Monorepo root scripts (concurrent dev)
└── README.md                   # Full documentation
```

---

## 4. Database Schema (20 Tables)

1. `users`: Authentication identities (id, email, password_hash, role: admin/faculty/student, is_active).
2. `departments`: Academic departments (CSE, ECE, MECH).
3. `courses`: Degree programs linked to departments (B.Tech CSE, etc.).
4. `academic_years`: Academic calendar years (e.g. 2026-2027, is_current flag).
5. `semesters`: Course semester terms (ODD/EVEN, is_active flag).
6. `sections`: Cohort sections (Section A, Section B, capacity).
7. `students`: Student profile details linked to `users.id` with roll and admission numbers.
8. `faculty`: Faculty profile details linked to `users.id` with employee ID and designation.
9. `subjects`: Courses/modules with credits, course links, and semester numbers.
10. `enrollments`: Student enrollment in subjects per semester & section (`UNIQUE(student_id, subject_id, semester_id)`).
11. `faculty_assignments`: Faculty assignments to subjects and sections.
12. `classrooms`: Room numbers, buildings, capacities, and facility types.
13. `timetable`: Weekly lecture schedule slots with days of week, start and end times.
14. `class_sessions`: Conducted or active lecture sessions with dates, topics, and completion status.
15. `attendance_records`: Normalized records per session and student (`UNIQUE(session_id, student_id)`).
16. `qr_tokens`: Short-lived cryptographic SHA-256 hashed tokens for dynamic QR attendance.
17. `leave_requests`: Student leave submissions with review notes and status (`PENDING`, `APPROVED`, `REJECTED`).
18. `notifications`: In-app alert notices for students and faculty.
19. `audit_logs`: Detailed system change history tracking modifications with mandatory reasons.
20. `attendance_settings`: Configurable minimum percentage thresholds, policy flags, and QR token validity lifetimes.

---

## 5. Attendance Engine & Recovery Calculator

### Calculation Formula
$$\text{Attendance Percentage} = \left(\frac{\text{Attended Classes}}{\text{Total Conducted Classes}}\right) \times 100$$

- **Attended**: Count of `PRESENT` + `LATE` (plus `EXCUSED` if enabled in institutional settings).
- **Denominator**: Only includes `COMPLETED` class sessions. `CANCELLED` sessions are strictly excluded.
- **Unmarked**: Sessions where attendance has not yet been taken are not automatically marked as absent.

### Deficit Recovery Calculator
If a student drops below the minimum institutional threshold $T$ (default $75\%$, or $0.75$), the system computes the exact number of consecutive upcoming classes ($x$) they must attend:

$$\frac{A + x}{C + x} \ge T \implies x \ge \left\lceil \frac{T \cdot C - A}{1 - T} \right\rceil$$

Where:
- $A$ = Current Attended Classes
- $C$ = Current Conducted Classes
- $T$ = Threshold fraction ($0.75$)

---

## 6. Secure Dynamic QR Attendance Workflow

1. **Faculty Initiation**:
   - Faculty selects or starts an active session (`status = 'IN_PROGRESS'`).
   - The server creates a cryptographically secure random 32-byte hex token.
   - The token's SHA-256 hash is saved in `qr_tokens` with an expiry window (default: 45 seconds).
   - An interactive QR code is rendered on screen and automatically regenerated every 30-45 seconds.
2. **Student Check-In**:
   - Student logs in to their authenticated portal.
   - Student points their camera at the screen using `html5-qrcode`.
   - Student sends the token to `POST /api/qr/verify`.
   - **Identity Verification**: Student identity is derived exclusively from the authenticated HTTP-only JWT session (`req.user.studentId`). Student-supplied IDs are not trusted.
   - The server verifies enrollment in that specific subject and section.
   - The server verifies that the session is still active and rejects expired or tampered tokens.
   - Duplicate submissions are prevented by a database unique constraint.
3. **Faculty Live Feed & Finalization**:
   - Faculty sees students check in live on their screen.
   - Faculty reviews the final headcount and clicks **Finalize & Close Session**.

---

## 7. Step-by-Step Setup & Running

### Prerequisites
- Node.js (v18+)
- MySQL Server (v8.0+)

### 1. Database Configuration
Ensure MySQL is running, then initialize schema and seed data:
```bash
# From workspace root
mysql -u root -p < database/schema.sql
mysql -u root -p college_attendance < database/seed.sql
```
*(Alternatively, run `npm run db:init` after configuring `.env`)*

### 2. Environment Variables
Create `server/.env` based on `.env.example`:
```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=college_attendance
JWT_SECRET=super_secure_college_attendance_jwt_secret_key_2026_!@#
COOKIE_SECURE=false
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Run Development Server
To run both backend Express server and Vite React frontend concurrently:
```bash
npm run dev
```

- Frontend will be available at: `http://localhost:5173`
- Backend API will be available at: `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

---

## 8. Replit Deployment
1. Import this repository into Replit.
2. Set your MySQL connection details in **Replit Secrets** (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`).
3. Replit will automatically detect `.replit` and start the application using `npm run dev`.

---

## 9. Future Deployment (Vercel & Render)
- **Frontend (Vercel)**:
  - Framework: Vite
  - Root directory: `client`
  - Build command: `npm run build`
  - Output directory: `dist`
  - Environment variable: `VITE_API_BASE_URL=https://your-backend.onrender.com`
- **Backend (Render)**:
  - Environment: Node
  - Root directory: `server`
  - Build command: `npm install`
  - Start command: `node src/server.js`
  - Environment variables: `CLIENT_URL=https://your-frontend.vercel.app`, `COOKIE_SECURE=true`, database credentials for managed MySQL (Aiven, PlanetScale, Railway, or AWS RDS).
