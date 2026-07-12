# HireSense AI - Enterprise AI Recruitment & Assessment Platform

HireSense AI is a production-ready, glassmorphic Applicant Tracking System (ATS) and AI assessment platform. It enables companies to parse resumes, administer aptitude screenings, conduct dynamic AI technical/coding interviews, evaluate behavioral conduct, detect tab-switching cheat attempts, and compile comprehensive final score dossiers.

---

## Technical Stack
- **Frontend**: React + Vite + Recharts + Lucide Icons + Framer Motion (Styled with HSL Custom CSS variables).
- **Backend**: Python + Flask + SQLAlchemy + JWT Auth + SQLite (database).
- **AI Engines**: Dynamic whiteboarding evaluations, speaking speed WPM calculators, grammar/filler audits, and composite ranking algorithms.
- **Reporting**: ReportLab PDF document compilation and byte-streaming.

---

## Architectural & System Flow

```mermaid
graph TD
    A[Candidate Register/Login] --> B[Stage 1: Resume Upload]
    B --> C[Stage 2: Job Role Selection]
    C --> D[AI Resume Parser & ATS Score]
    D -->|ATS Score >= 60%| E[Stage 3: Aptitude Assessment]
    D -->|ATS Score < 60%| F[Reject Candidate]
    E -->|Aptitude Passed| G[Stage 4: Technical Interview]
    E -->|Aptitude Failed| F
    G -->|Tech Complete| H[Stage 5: Live Coding Challenge]
    H -->|Coding Complete| I[Stage 6: Behavioral HR Interview]
    I -->|HR Complete| J[Stage 7: Final AI Evaluation Dossier]
    J --> K[Recruiter Shortlist or Reject]
```

---

## Database Documentation

The SQLite database schema is defined in `models.py`:

| Table Name | Description | Key Relationships |
|---|---|---|
| `users` | Credentials, hashed passwords, roles (`candidate`, `recruiter`, `hr`). | `profile`, `session`, `reports`, `histories` |
| `profiles` | Demographic profiles, bio details, skills, and preset avatar links. | Foreign key to `users.id` |
| `job_descriptions` | Seeding parameters for 14 roles (required/preferred skills, experiences). | Foreign key to `ats_results` |
| `resumes` | Resume file details (filenames, system paths, uploaded timestamp). | `resume_analyses`, `ats_results` |
| `resume_analyses` | Parsed details (skills lists, education fits, project lists). | Foreign key to `resumes.id` |
| `ats_results` | Overall ATS, keyword matches, skill matches, experience fits. | `skill_matches` |
| `assessment_sessions` | Aptitude test attempts, expiry limits, proctoring warning totals. | `answers`, `warnings`, `result` |
| `assessment_results` | Aptitude counts (correct, wrong, unanswered), accuracy, scores. | Foreign key to `assessment_sessions.id` |
| `warning_logs` | Infraction histories (tab switches, fullscreen exits). | Foreign key to `assessment_sessions.id` |
| `interview_questions` | Dynamic technical questions, categories, code templates. | `answers` |
| `interview_answers` | Speech transcript, correctness grades, feed complexity, feedback. | Foreign key to `interview_questions.id` |
| `behavioral_questions` | HR situational question prompts and text. | `answers` |
| `behavioral_answers` | HR response transcribes, communication grades, filler counts, speeds. | Foreign key to `behavioral_questions.id` |
| `behavioral_warning_logs`| Real-time webcam proctoring infractions. | Foreign key to `interview_sessions.id` |
| `reports` | Scoring breakdown card containing PDF streams references. | Foreign key to `interview_sessions.id` |

---

## API Documentation

All endpoints require JWT authorization (with the exception of auth login/registers):
`Authorization: Bearer <Token>`

### 1. Authentication Endpoints
- `POST /api/auth/register`: Create user account.
- `POST /api/auth/login`: Validate credentials, return JWT.
- `GET /api/auth/me`: Fetch active session metadata.
- `POST /api/auth/forgot-password` & `/verify-otp` & `/reset-password`: Handoff passwords recovery flow.

### 2. Candidate Assessment Endpoints
- `POST /api/assessment/upload`: Upload PDF/DOCX resume file.
- `POST /api/assessment/select-job`: Bind active position role to candidate session.
- `GET /api/assessment/status`: Check current stage (timeline milestones).
- `POST /api/assessment/aptitude/start` & `/submit`: Launch aptitude test, check tab switches.
- `POST /api/assessment/interview/generate`: Dynamically trigger tech/coding questions.
- `POST /api/assessment/interview/answer`: Save speech transcribes and coding templates.
- `POST /api/assessment/behavioral/generate` & `/answer` & `/submit`: HR round transcribes.
- `POST /api/assessment/evaluation/generate`: Compile overall report scoring dossiers.
- `GET /api/assessment/evaluation/pdf`: Return printable report byte streams.
- `GET /api/assessment/coach`: Compiles customized Roadmaps, courses, and project specifications.
- `GET /api/assessment/history` & `/history/<id>`: Pull past records and Q&A transcribes.

### 3. Recruiter Endpoints
- `GET /api/recruiter/dashboard`: Fetch stats widgets counts.
- `GET /api/recruiter/candidates`: Retrieve directory list supporting search, filters, and sorting.
- `GET /api/recruiter/candidate/<id>`: Load detailed candidate dossier.
- `POST /api/recruiter/candidate/<id>/action`: Shortlist/Reject candidates and alert candidates.
- `POST /api/recruiter/job-description`: Create and seed new job opening profiles.
- `GET /api/recruiter/export/excel`: Export all candidate metrics in CSV format.

---

## Deployment Guide

### Frontend Deployment (Vercel)
Vite requires routing adjustments to support React Router single-page refreshes.
1. Create a `vercel.json` file in the frontend folder:
```json
{
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```
2. Deploy via terminal or Vercel Git Integration:
```bash
cd frontend
vercel --prod
```
3. Set Environment Variable:
   - `VITE_API_BASE_URL`: Base URL of Render API (e.g. `https://hiresense-backend.onrender.com/api`).

### Backend Deployment (Render)
Render runs WSGI setups (such as `gunicorn`) to host Flask apps.
1. Create a `render.yaml` or deploy directly:
   - **Environment**: Python 3
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `gunicorn run:app`
2. Set Environment Variables:
   - `SECRET_KEY`: Random string.
   - `JWT_SECRET_KEY`: Hashing signature string.
   - `DATABASE_URL`: `sqlite:///instance/hiresense.db` (or PostgreSQL URI).
   - `FLASK_ENV`: `production`.
