# CampusBridge

**AI-powered university networking, mentorship and career preparation platform.**

CampusBridge connects seniors, juniors and peers through interview experience sharing, community Q&A, student discovery and consent-based private messaging. It combines a MERN application with a dedicated Python AI service for resume analysis and retrieval-augmented generation (RAG).

[Live Demo](https://campus-bridge-mocha.vercel.app) | [GitHub Repository](https://github.com/BhanuPrakashReddy-B/CampusBridge)

![React](https://img.shields.io/badge/React-Frontend-61DAFB) ![Node.js](https://img.shields.io/badge/Node.js-Backend-339933) ![MongoDB](https://img.shields.io/badge/MongoDB-Database-47A248) ![FastAPI](https://img.shields.io/badge/FastAPI-AI_Service-009688) ![Gemini](https://img.shields.io/badge/Gemini-Generative_AI-4285F4)

## Features

| Module | Capabilities |
| --- | --- |
| Authentication | JWT access and refresh tokens, role-based authorization |
| Student profiles | Profile management, skills, placement information and student discovery |
| Interview experiences | Share interview rounds, questions and preparation tips; comments, likes and bookmarks |
| Community Q&A | Ask questions, post answers, vote and accept answers |
| Messaging | Consent-based message requests, real-time private chat, typing and read indicators |
| Notifications | Updates for relevant community and messaging activities |
| Resume analyzer | PDF parsing, skill matching, semantic similarity, weighted scoring and optional AI recommendations |
| AI assistant | University and community RAG, general questions, conversational history and source citations |
| Administration | User management, content moderation, PDF and website knowledge management |
| Interface | Responsive design with light and dark modes |

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Axios, Framer Motion, Lucide |
| Backend | Node.js, Express, Mongoose, JWT, bcrypt, Socket.IO |
| Database | MongoDB Atlas |
| Media | Cloudinary |
| AI service | Python, FastAPI, Uvicorn, NumPy, PyPDF, Beautiful Soup |
| Generative AI | Google Gemini API, LangChain Core, LangChain Text Splitters |
| Embeddings | Gemini Embedding 001 (768 dimensions) |
| Vector database | ChromaDB |
| Deployment | Vercel (frontend), Render (backend and AI service) |

## System Architecture

```mermaid
flowchart TD
    U[Student or Admin] --> F[React frontend - Vercel]
    F -->|REST API via proxy| B[Express backend - Render]
    F <-->|Socket.IO| B
    B --> M[(MongoDB Atlas)]
    B --> C[Cloudinary]
    B -->|Authenticated internal HTTP| A[FastAPI AI service - Render]
    A --> E[Gemini Embedding API]
    A --> G[Gemini LLM]
    A --> V[(ChromaDB)]
```

The Express backend handles application authentication, authorization and business logic. AI requests are forwarded to the separate FastAPI service using a shared service secret. This separation allows the application and AI layers to be developed and deployed independently.

## AI Resume Analyzer

The analyzer compares a resume with a job description using deterministic scoring and semantic embeddings. Optional LLM recommendations provide additional feedback.

```mermaid
flowchart TD
    A[Resume PDF and job description] --> B[Validate input and extract PDF text]
    B --> C[Text preprocessing and skill extraction]
    C --> D[Skill matching]
    C --> E[Gemini embeddings and cosine similarity]
    C --> F[Resume completeness checks]
    D --> G[Weighted match score]
    E --> G
    F --> G
    G --> H[Matched skills, gaps and scores]
    H --> I[Optional Gemini recommendations]
```

| Scoring component | Weight |
| --- | ---: |
| Skill matching | 50% |
| Semantic similarity | 35% |
| Resume completeness | 15% |

The score is a heuristic comparison, not an employer's ATS score or a prediction of hiring success. Resume text is sent to the Gemini embedding API even when optional AI recommendations are disabled. Use synthetic or appropriately consented resumes.

## RAG-Based AI Assistant

The assistant answers university questions using administrator-managed PDFs and website content, and placement questions using eligible community interview experiences and Q&A. General questions can be answered without retrieval and are marked as not source-grounded.

```mermaid
flowchart TD
    A[University PDFs and websites] --> C[Extract and chunk text]
    B[Community experiences and Q&A] --> C
    C --> D[Gemini document embeddings]
    D --> E[(ChromaDB)]
    Q[User question] --> R[Intent routing]
    R -->|University or community| S[Gemini query embedding]
    S --> T[Similarity search]
    E --> T
    T --> U[Retrieved context and metadata]
    U --> V[Gemini grounded generation]
    V --> W[Answer with source citations]
    R -->|General question| X[Gemini general response]
    R -->|Greeting| Y[Direct response]
```

- Recursive text splitting and normalized 768-dimensional embeddings.
- Cosine similarity retrieval with configurable candidate count, threshold and context size.
- Source metadata for PDF filenames, page numbers and community links.
- Conversation-aware questions, partial answers and insufficient-context handling.
- Admin indexing, reindexing and deletion of university knowledge sources.

## Engineering Decisions

The initial AI service used a local Sentence Transformers model. It was migrated to Gemini embeddings to remove the PyTorch dependency and reduce the resource requirements of deployment on Render's 512 MB free instance. NumPy-based cosine similarity replaced the scikit-learn dependency in the resume similarity calculation.

The migration required a new vector collection and reindexing because embeddings from different models are not interchangeable. Local and deployed AI workflows were tested after the migration. This does not establish long-term memory stability or high-concurrency performance.

## Project Structure

```text
CampusBridge/
├── frontend/          # React application
├── backend/           # REST APIs and Socket.IO
├── ai-service/        # FastAPI, resume analysis and RAG
│   ├── config/        # Application and RAG configuration
│   ├── src/           # AI processing modules
│   ├── tests/         # Automated tests
│   ├── main.py
│   ├── requirements.txt
│   └── requirements-render.txt
├── docs/
│   └── screenshots/  # Application screenshots
├── .gitignore
└── README.md
```

## Local Setup

Prerequisites: Git, Node.js 24, Python 3.12, MongoDB Atlas, Cloudinary and a Gemini API key.

```powershell
git clone https://github.com/BhanuPrakashReddy-B/CampusBridge.git
cd CampusBridge
```

### 1. Backend

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Configure `.env` using the supplied example. Set the MongoDB URI, JWT secrets, Cloudinary credentials and AI service secret. For local development, use `CLIENT_URL=http://localhost:5173` and `AI_SERVICE_URL=http://127.0.0.1:8000`.

```powershell
npm start
```

### 2. AI Service

In a separate terminal from the project root:

```powershell
cd ai-service
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
Copy-Item .env.example .env
```

Configure the Gemini API key and the same `AI_SERVICE_SECRET` used by the backend. Important model settings:

```dotenv
APP_ENV=development
LLM_MODEL=gemini-3.5-flash-lite
LLM_FALLBACK_MODEL=gemini-3.1-flash-lite
EMBEDDING_MODEL=gemini-embedding-001
EMBEDDING_BATCH_SIZE=16
RAG_COLLECTION_NAME=campusbridge_knowledge_gemini_v2
```

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 3. Frontend

In a separate terminal from the project root:

```powershell
cd frontend
npm ci
```

Create a local `.env` with the following settings:

```dotenv
VITE_APP_NAME=CampusBridge
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

```powershell
npm run dev
```

Open http://localhost:5173. Never commit actual `.env` files or credentials.

## Testing

Run targeted AI migration tests from the activated AI service virtual environment:

```powershell
python -m pytest tests/test_embeddings.py tests/test_rag_chunking.py tests/test_rag_config.py -q
```

Run frontend checks from `frontend/`:

```powershell
npm run lint
npm run build
```

## Deployment

| Service | URL |
| --- | --- |
| Frontend | [CampusBridge](https://campus-bridge-mocha.vercel.app) |
| Backend | [Health endpoint](https://campusbridge-backend-bkty.onrender.com/api/health) |
| AI service | [Health endpoint](https://campusbridge-ai-service.onrender.com/api/health/) |

The production frontend uses a same-origin API proxy and a direct Socket.IO connection to the backend. The AI service uses `requirements-render.txt` and a single Uvicorn worker.

## Screenshots

### Landing Page

![Landing Page](docs/screenshots/landing.png)

### Interview Experiences

![Interview Experiences](docs/screenshots/experiences.png)

### Student Discovery

![Student Discovery](docs/screenshots/student-discovery.png)

### Private Messaging

![Private Messaging](docs/screenshots/messaging.png)

### AI Resume Analyzer

![AI Resume Analyzer](docs/screenshots/resume-analyzer.png)

### RAG Chatbot

![RAG Chatbot](docs/screenshots/ai-chatbot.png)

### Admin Dashboard

![Admin Dashboard](docs/screenshots/admin-dashboard.png)

### Knowledge Management

![Knowledge Management](docs/screenshots/knowledge-management.png)

## Security and Privacy

- Role-based access control and JWT-based authentication.
- HTTP-only refresh cookies, input validation and API rate limiting.
- Consent-based messaging and authenticated AI service requests.
- Environment-based credential management.
- External AI processing requires appropriate privacy disclosure and consent.

## Known Limitations and Future Improvements

- Render free-tier services may experience cold starts and resource constraints.
- Locally stored PDFs and ChromaDB data are ephemeral on the free deployment. Knowledge may need to be uploaded and indexed again after a restart or redeployment.
- Gemini API quotas can restrict indexing and generation throughput.
- Scanned PDFs without extractable text are not supported by the current text extraction workflow.
- Future improvements include durable object storage, a hosted vector database, retrieval evaluation and load testing.

## Project Status

Core development and deployment completed. Production AI workflows have been manually tested. Long-term reliability, persistent knowledge storage and scalability remain future improvements.

## Author

**Bhanu Prakash Reddy** — B.Tech Computer Science and Engineering (AI & Data Science)

[GitHub](https://github.com/BhanuPrakashReddy-B)
