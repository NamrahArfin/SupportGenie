<div align="center">
  <img src="frontend/public/logo-circle.png" alt="SupportGenie Logo" width="200"/>
  <h1>SupportGenie</h1>
  <p><strong>A production-quality, full-stack Autonomous AI Agent application.</strong></p>
  
  <p>
    <img src="https://img.shields.io/badge/React_18-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/Python_3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
    <img src="https://img.shields.io/badge/Mistral_AI-FF7000?style=for-the-badge&logo=mistral&logoColor=white" alt="Mistral AI" />
  </p>
</div>

---

## 🌟 Overview

SupportGenie goes far beyond a simple ChatGPT wrapper. It features a custom **ReAct (Reasoning + Acting) Agent Orchestrator** powered by **Mistral AI**. It analyzes your natural language requests, autonomously routes tasks to specialized local tools, builds summaries, and personalizes responses using long-term memory extraction.

## ✨ Key Features

- 🧠 **Autonomous Agent Orchestrator**: Intent-driven Mistral function-calling router to execute local Python services without user intervention.
- 🛠️ **Real-World Tools**: Built-in AST Calculator, Open-Meteo live weather forecasts, and DuckDuckGo web search integration.
- 📚 **Local RAG Pipeline**: Upload PDFs, DOCX, and TXT files. SupportGenie parses chunks, generates embeddings via Mistral, and stores them in ChromaDB for instantaneous context retrieval.
- 💭 **Background Memory Harvester**: Asynchronously extracts your preferences, routines, and goals from chats, securely storing them in MongoDB to personalize future responses.
- 🎙️ **Voice Integration**: Web Speech API integration for hands-free voice recognition (STT) and optional agent speech synthesis (TTS).
- 🖥️ **Beautiful UI/UX**: Multi-zone workspace, glassmorphism design, real-time Markdown streaming, and dynamic responsiveness across desktop and mobile.

---

## 🏗️ Architecture Diagram

```mermaid
graph TD
    A[React Client Web App] -->|SSE Stream / REST| B[FastAPI Backend Server]
    B -->|Intent Routing| C[Mistral Orchestrator]
    C -->|Vector Embeddings| D[Mistral text-embedding]
    C -->|Function Calls| E[Tool Dispatcher]
    E -->|Safe AST| F[AST Calculator]
    E -->|Open-Meteo API| G[Weather Tool]
    E -->|DuckDuckGo DDGS| H[Web Search Tool]
    E -->|ChromaDB Cosine Sim| I[RAG Document Query]
    B -->|Async Task| J[Memory Harvester]
    J -->|MongoDB storage| K[(MongoDB Atlas)]
```

---

## 🛠️ Tech Stack

### Frontend

- **Framework**: React 18 (Vite SPA template)
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Icons**: Lucide React

### Backend

- **Framework**: Python 3.11 + FastAPI
- **AI Integration**: Official Mistral AI SDK (`mistralai`)
- **Database**: Motor + PyMongo (Async connection), ChromaDB (Vector Search)
- **Document Extraction**: `pypdf`, `python-docx`

---

## 🚀 Local Development Setup

### 1. Database Setup

You can run a local MongoDB instance or configure a MongoDB Atlas Cluster:

```bash
# Using Docker for local MongoDB
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 2. Backend Setup

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:

   ```bash
   python -m venv venv
   # Windows:
   .\venv\Scripts\activate
   # macOS/Linux:
   source venv/bin/activate
   ```

3. Install dependencies:

   ```bash
   pip install -r requirements.txt
   ```

4. Create a `.env` file from the example and add your Mistral API key:

   ```bash
   MISTRAL_API_KEY=your_mistral_api_key
   MONGODB_URI=mongodb://localhost:27017
   DATABASE_NAME=supportgenie
   PORT=8000
   HOST=0.0.0.0
   ```

5. Launch the backend server:

   ```bash
   uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
   ```

### 3. Frontend Setup

1. Navigate to the frontend directory:

   ```bash
   cd frontend
   ```

2. Install npm packages:

   ```bash
   npm install
   ```

3. Create a `.env` file for the frontend:

   ```bash
   VITE_API_URL=http://localhost:8000
   ```

4. Launch the local Vite dev server:

   ```bash
   npm run dev
   ```

5. Open your browser to the local URL (typically `http://localhost:5173`).

---

## 🔒 Environment Variables

| Variable | Location | Description |
| ---------- | ---------- | ------------- |
| `MISTRAL_API_KEY` | `backend/.env` | Your Mistral AI API key for LLM and Embeddings |
| `MONGODB_URI` | `backend/.env` | Connection string for MongoDB |
| `DATABASE_NAME` | `backend/.env` | Name of the database to use (default: `supportgenie`) |
| `VITE_API_URL` | `frontend/.env` | URL pointing to the FastAPI backend |

---

## 📝 License

This project is licensed under the MIT License.

<div align="center">
  <i>Built with ❤️ by the SupportGenie Development Team</i>
</div>
