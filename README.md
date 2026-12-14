# Student Placement Portal

A full-stack college placement management application built with React, Node.js, Express, and local MongoDB.

## Roles
- **Student:** manage profile, upload a resume, browse eligible jobs, apply, and track application status.
- **Recruiter:** create and manage job posts, review applicants, and update application status.
- **Admin / Placement Officer:** view platform statistics, manage users, and oversee jobs and applications.

## Requirements
- Node.js 20+
- npm
- MongoDB Community Server running locally

## 1. Configure the backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Edit `backend/.env` if your MongoDB connection or port differs. The default connection is:
`mongodb://127.0.0.1:27017/student_placement_portal`

Create the first admin account:

```powershell
npm run create-admin
```

The default admin credentials are printed only if you leave the example values unchanged. Change `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env` before running this command.

Start the API:

```powershell
npm run dev
```

API health check: http://localhost:5000/api/health

## 2. Configure the frontend

Open a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in the terminal, normally http://localhost:5173.

## 3. First login
Use the admin email and password configured in `backend/.env`. From the admin dashboard, create recruiter accounts. Students can register from the registration page.

## Important setup notes
- MongoDB must be running before starting the backend.
- The backend stores uploaded resumes in `backend/uploads/`. Resume downloads require authentication; students can access their own resume, admins can access resumes, and recruiters can access resumes of students who applied to their jobs.
- Resume uploads accept PDF and DOC/DOCX files up to 5 MB.
- This is an academic starter project. Before real deployment, add HTTPS, email verification, password reset, rate limiting, malware scanning for uploads, backups, audit logging, and a production-grade secrets manager.
- Never commit `.env`, real credentials, uploaded resumes, or database files to GitHub.

## GitHub
Create a `.gitignore`-protected repository and upload the project source. Do not upload `node_modules`, `.env`, or private student data.
