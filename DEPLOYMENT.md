# SupportGenie Deployment Guide

This guide explains how to deploy the SupportGenie application across Vercel (Frontend), Render or Google Cloud Run (Backend), and MongoDB Atlas (Database).

## Prerequisites
- A GitHub repository containing the complete codebase.
- A free account on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
- A free account on [Vercel](https://vercel.com/).
- A free account on [Render](https://render.com/) or [Google Cloud Platform](https://cloud.google.com/).
- Your Mistral AI API key (`MISTRAL_API_KEY`).

---

## 1. Database Deployment (MongoDB Atlas)

1. **Create a Cluster:** Log into MongoDB Atlas and create a new free M0 cluster (e.g., in AWS/GCP).
2. **Database Access:** 
   - Go to "Database Access" and create a new database user.
   - Note the username and password.
3. **Network Access:**
   - Go to "Network Access" and allow access from anywhere (IP address `0.0.0.0/0`).
4. **Get Connection String:**
   - Go to your Cluster -> click "Connect" -> "Connect your application".
   - Copy the connection string. It will look something like:
     `mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`

---

## 2. Backend Deployment (Render)

Render is recommended for an easy, free-tier FastAPI deployment.

1. **Create Web Service:**
   - Log into Render and click **New +** -> **Web Service**.
   - Connect your GitHub repository.
2. **Configuration:**
   - **Root Directory:** `backend`
   - **Environment:** `Docker` (Render will automatically detect the `Dockerfile` inside the `backend` folder).
   - **Branch:** `main`
3. **Environment Variables:**
   Add the following variables in the Render dashboard:
   - `MISTRAL_API_KEY`: Your Mistral AI API Key
   - `MONGODB_URI`: The MongoDB Atlas connection string from step 1 (replace `<username>` and `<password>`).
   - `DATABASE_NAME`: `supportgenie`
   - `PORT`: `8000`
4. **Deploy:**
   - Click **Deploy**. Render will build the Docker container and provide a public URL (e.g., `https://supportgenie-backend.onrender.com`).
   - *Note down this URL.*

---

## 3. Frontend Deployment (Vercel)

Vercel provides a seamless experience for deploying React/Vite applications.

1. **Create Project:**
   - Log into Vercel and click **Add New** -> **Project**.
   - Import your GitHub repository.
2. **Configuration:**
   - **Root Directory:** Edit the root directory to be `frontend`.
   - **Framework Preset:** Vite (should be auto-detected).
3. **Environment Variables:**
   - Add the following variable:
     - `VITE_API_URL`: The public URL of your Render backend (e.g., `https://supportgenie-backend.onrender.com`).
4. **Deploy:**
   - Click **Deploy**. Vercel will build and serve the application globally.
   - Once completed, Vercel will give you a public production URL (e.g., `https://supportgenie.vercel.app`).

---

## 4. Final Security Configuration (CORS)

Once you have your frontend URL from Vercel:
1. Go to your backend repository.
2. In `backend/app/main.py`, locate the CORS settings:
   ```python
   app.add_middleware(
       CORSMiddleware,
       allow_origins=["*"], # Change this to your Vercel URL for production
       allow_credentials=True,
       allow_methods=["*"],
       allow_headers=["*"],
   )
   ```
3. Update `allow_origins` to restrict access strictly to your frontend URL:
   `allow_origins=["https://supportgenie.vercel.app"]`
4. Push the changes to GitHub, which will automatically trigger a redeploy on Render.

## 5. Verification

1. Open your Vercel URL.
2. Test a basic message like "Hello".
3. Test a tool by saying "Calculate 15 * 3".
4. Upload a document and test the Q&A feature.

SupportGenie is now running in production!
