# MANABI — JLPT Examination Portal

**MANABI** is a role-based JLPT examination platform designed to provide a structured environment for Japanese language mock tests. It supports separate workflows for Administrators, Teachers, and Students, with examination management, timed assessments, and performance tracking.

## Features

### Role-Based Access Control

- Separate Admin, Teacher, and Student roles.
- Role-specific dashboards and workflows.
- Access restrictions based on user roles.

### Examination Management

- Create and manage JLPT mock examinations.
- Organize questions and examination sections.
- Configure timed examination sessions.
- Support structured Japanese language assessments.

### Student Examination Experience

- Browse available examinations.
- Attempt timed mock tests.
- Track examination progress.
- View results and performance summaries.

### Security and Backend

- **Role-Based Access Control (RBAC):** Controls access to application functionality based on user roles.
- **Redis Rate Limiting:** Helps protect API endpoints against excessive or repeated requests.
- **PostgreSQL:** Relational database for structured application data.
- **Supabase:** Backend platform supporting database infrastructure.

## Technology Stack

| Category                | Technologies                         |
| ----------------------- | ------------------------------------ |
| Frontend                | Next.js, React, TypeScript           |
| Database                | PostgreSQL                           |
| Backend Platform        | Supabase                             |
| Caching / Rate Limiting | Redis                                |
| Styling                 | CSS                                  |
| Deployment              | Vercel                                      |

## Architecture Overview

```text
                 MANABI
                    |
              Next.js Frontend
                    |
              Backend / APIs
                    |
          +---------+---------+
          |                   |
    PostgreSQL              Redis
    (Application Data)    (Rate Limiting)
          |
       Supabase
```

## Project Structure

```text
MANABI/
├── app/              # Application routes and pages
├── components/       # Reusable UI components
├── lib/              # Shared utilities and application logic
├── public/           # Static assets
├── README.md
└── package.json
```

## Getting Started

### Prerequisites

- Node.js
- npm
- PostgreSQL / Supabase configuration
- Redis instance

### Installation

```bash
git clone <your-repository-url>
cd manabi
npm install
```

### Environment Variables

Create a `.env.local` file using `.env.example` as a reference.

Add the required database, Supabase, and Redis configuration.

**Never commit actual credentials or secret keys to GitHub.**

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## Security Considerations

- Role-based access control for differentiated user permissions.
- Redis-based rate limiting to restrict excessive API requests.
- Environment variables for managing sensitive configuration.
- Database-backed application data management.

## Project Status

MANABI is an ongoing full-stack project. Its goal is to provide a structured and accessible JLPT mock-examination experience while incorporating backend functionality and application security practices.

---

**MANABI — Making Japanese language practice more structured.**
