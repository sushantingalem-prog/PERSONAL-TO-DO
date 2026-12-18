# Personal To-Do App

A full-stack personal task management web application built for the **GetFly Technologies Internship Assignment (December 2026)**. Multiple users can register, sign in, and manage only their own private tasks with priorities, due dates, search, filters, and profile management.

---

## Key Features

- **User Accounts:** Register, log in, and log out with JWT authentication and `bcryptjs` password hashing.
- **Strict Task Privacy:** Every task belongs to a single user; all task operations are enforced on the backend using the verified JWT user ID.
- **Task Management:** Create, view, edit, delete (with confirmation), mark complete, and reopen tasks.
- **Task Details:** Title, description, priority (`low`, `medium`, `high`), and due date/time.
- **Task Overview & Filtering:**
  - Live summary cards for **Pending**, **Completed**, **Overdue**, and **Upcoming** counts.
  - Case-insensitive search across title and description.
  - Combine search with **Status** (`pending`, `completed`, `overdue`, `upcoming`) and **Priority** (`high`, `medium`, `low`) filters.
  - Sort tasks by newest, due date, or priority.
  - Clear visual `OVERDUE` and priority color badges.
- **Profile Management:** View and update name/email, and change password after verifying the current password.
- **Dark Mode & CI:** Light/dark theme toggle and a GitHub Actions workflow that lints and builds the frontend.

---

## Technologies Used

- **Frontend:** React.js (Vite), `react-router-dom`, `axios`, plain CSS
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) & `bcryptjs`

---

## Project Structure

```text
.
├── .github/workflows/
│   └── frontend-ci.yml      # GitHub Actions CI: installs, lints, and builds frontend
├── backend/
│   ├── middleware/
│   │   └── auth.js          # Verifies Bearer JWT and sets req.userId
│   ├── models/
│   │   ├── User.js          # User schema (name, unique email, hashed password)
│   │   └── Task.js          # Task schema (title, description, priority, dueDate, completed, user)
│   ├── routes/
│   │   ├── auth.js          # /api/auth/register, /api/auth/login
│   │   ├── tasks.js         # Protected CRUD, toggle, summary, search & filters
│   │   └── profile.js       # Protected profile view/update & password change
│   ├── .env.example         # Backend environment variable template
│   ├── package.json
│   └── server.js            # Express app entry point & MongoDB connection
├── frontend/
│   ├── src/
│   │   ├── api/axios.js     # Axios instance with JWT interceptor
│   │   ├── components/      # Navbar, ProtectedRoute
│   │   ├── pages/           # Login, Register, Dashboard, Profile
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example         # Frontend environment variable template
│   └── package.json
├── .gitignore
└── README.md
```

---

## How User Accounts & Private Tasks Work

1. **Password Security:** Passwords are hashed using `bcryptjs` before saving to MongoDB and are never returned in any API response.
2. **JWT Authentication:** On registration or login, the backend signs a JWT containing `userId`. The frontend stores this token in `localStorage` and sends it in the `Authorization: Bearer <token>` header via an Axios interceptor.
3. **Backend Privacy Enforcement:**
   - Every task and profile endpoint runs through `authMiddleware`, which verifies the JWT and sets `req.userId`. Requests without a valid token receive `401 Unauthorized`.
   - The backend **never** trusts a user ID sent in the request body or query params.
   - Task creation sets `user: req.userId` directly from the token.
   - Task queries always scope by both task ID and owner: `Task.findOne({ _id: id, user: req.userId })` (and `Task.findOneAndDelete({ _id: id, user: req.userId })`).
   - If User B tries to view, edit, toggle, or delete User A's task, the backend returns `404 Task not found`.

---

## Environment Variables

### Backend (`backend/.env`)
Create `backend/.env` from `backend/.env.example`:

| Variable     | Description                                       | Example Value                               |
|--------------|---------------------------------------------------|---------------------------------------------|
| `PORT`       | Port the Express server listens on                | `5000`                                      |
| `MONGO_URI`  | Local MongoDB or MongoDB Atlas connection string  | `mongodb://127.0.0.1:27017/personal-todo`   |
| `JWT_SECRET` | Secret string used to sign and verify JWT tokens  | `replace_with_a_long_random_secret`         |

### Frontend (`frontend/.env`)
Create `frontend/.env` from `frontend/.env.example`:

| Variable       | Description                  | Example Value               |
|----------------|------------------------------|-----------------------------|
| `VITE_API_URL` | Base URL of the backend API  | `http://localhost:5000/api` |

> Never commit `.env` files or real secrets to GitHub. Only `.env.example` templates are tracked.

---

## Installation & Running Locally

### Prerequisites
- **Node.js** (v18 or newer) and **npm**
- **MongoDB** running locally (`127.0.0.1:27017`) or a **MongoDB Atlas** cluster URI

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd <repo-folder>
```

### 2. Configure and run the Backend
```bash
cd backend
npm install
```
Create `backend/.env` from `backend/.env.example` (on Windows PowerShell: `Copy-Item .env.example .env`; on macOS/Linux: `cp .env.example .env`), then update `MONGO_URI` and `JWT_SECRET` if needed.

Start the backend server:
```bash
npm run dev
```
The API will run at `http://localhost:5000`.

### 3. Configure and run the Frontend
Open a second terminal from the repository root:
```bash
cd frontend
npm install
```
Create `frontend/.env` from `frontend/.env.example` (`Copy-Item .env.example .env` or `cp .env.example .env`).

Start the Vite dev server:
```bash
npm run dev
```
Open the URL printed by Vite (typically `http://localhost:5173`).

---

## API Endpoints Overview

### Auth (Public)
- `POST /api/auth/register` — Create a new user account; returns `{ token, user }`
- `POST /api/auth/login` — Authenticate user; returns `{ token, user }`

### Tasks (Protected — requires `Authorization: Bearer <token>`)
- `GET /api/tasks` — List logged-in user's tasks (`?status=pending|completed|overdue|upcoming`, `&priority=low|medium|high`, `&search=text`, `&sort=dueDate|priority`)
- `GET /api/tasks/summary` — Get counts of `pending`, `completed`, `overdue`, `upcoming`
- `POST /api/tasks` — Create a task for the logged-in user
- `GET /api/tasks/:id` — Get a single task owned by the logged-in user
- `PUT /api/tasks/:id` — Update a task owned by the logged-in user
- `PATCH /api/tasks/:id/toggle` — Toggle complete / reopen on own task
- `DELETE /api/tasks/:id` — Delete own task

### Profile (Protected — requires `Authorization: Bearer <token>`)
- `GET /api/profile` — Get logged-in user's profile
- `PUT /api/profile` — Update `name` and `email`
- `PUT /api/profile/password` — Verify `oldPassword` and update to `newPassword`

---

## Screenshots

### Login Page
![Login Page](screenshots/login.png)

### Create Account (Dark Mode)
![Register Page](screenshots/register.png)

### Dashboard (Light Mode)
![Dashboard Light Mode](screenshots/dashboard-light.png)

### Filtered & Overdue Tasks View
![Filtered and Overdue View](screenshots/dashboard-filtered.png)

### Dashboard (Dark Mode & Priority Sort)
![Dashboard Dark Mode](screenshots/dashboard-dark.png)

### Profile & Change Password
![Profile Settings](screenshots/profile.png)

---

## Live Demo (Optional)

- **Frontend (Netlify):** `<!-- Add deployed URL if hosted -->`
- **Backend API (Render):** `<!-- Add deployed URL if hosted -->`

