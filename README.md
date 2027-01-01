# PyArena — Multi-User College Coding Platform

PyArena uses a **React + TypeScript + Tailwind** frontend connected to a **Python FastAPI + MongoDB** custom backend so student accounts, faculty profiles, coding problems, groups, and submissions sync across all computers and laptops.

## 1. Setup MongoDB (Atlas Cloud or Local)

### Option A: MongoDB Atlas (Recommended — works across all laptops)
1. Create a free cluster at https://www.mongodb.com/atlas
2. Create a Database User (username + password) and allow Network Access (`0.0.0.0/0` for development/cloud hosting).
3. Copy your connection string (`mongodb+srv://...`) and paste it into `backend/.env`:
   ```env
   MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB_NAME=pyarena
   JWT_SECRET=change-this-to-a-long-random-secret
   CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
   ```

### Option B: Local MongoDB
Keep `MONGODB_URI=mongodb://localhost:27017` in `backend/.env`.

## 2. Start the FastAPI Backend

```powershell
cd backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

On first connection to MongoDB, PyArena automatically seeds:
- **Admin**: `admin@pyarena.edu` / `Admin@123`
- **Faculty**: `faculty@pyarena.edu` / `Faculty@123`
- **Student**: `student@pyarena.edu` / `Student@123`
- **30 Coding Questions** from `backend/app/seed_questions.json`

API docs are available at `http://localhost:8000/docs`.

## 3. Start the React Frontend

In a second terminal from the project root:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`.

## 4. Using PyArena Across Multiple Computers
- **Students** click **Create Account** on the home page, enter Name, Email, Password, Department, and Semester. Their account is saved in MongoDB.
- **Admins** sign in from any laptop and immediately see every registered student in **Students**, and can add/edit/delete students or faculty.
- **Faculty** sign in from any laptop to publish coding problems, which immediately appear in every Student's **Problems** list.
- To host online for everyone: deploy `backend/` to **Render** or **Railway** (set `MONGODB_URI`, `JWT_SECRET`, `CORS_ORIGINS`), and deploy the root React app to **Vercel** (set `VITE_API_URL=https://your-backend-url`).
