# RAG Full-Stack Application

A complete RAG (Retrieval-Augmented Generation) application with document upload, processing, and intelligent chat functionality.

## Features

- 📄 PDF document upload and processing
- 🔍 Semantic search with vector embeddings
- 💬 Intelligent chat interface
- 🗄️ PostgreSQL with pgvector for vector storage
- 🚀 Production-ready deployment configuration

## Tech Stack

**Frontend:**
- React 18
- Tailwind CSS
- Axios for API calls
- React Hot Toast for notifications

**Backend:**
- Node.js with Express
- PostgreSQL with pgvector extension
- LangChain for text processing
- Google Gemini for embeddings
- Groq for chat completions

## Local Development

### Prerequisites
- Node.js 18+
- PostgreSQL with pgvector extension
- Google AI API key
- Groq API key

### Setup

1. Clone the repository
2. Install dependencies:
   ```bash
   # Backend
   cd backend
   npm install
   
   # Frontend
   cd ../frontend
   npm install
   ```

3. Set up environment variables:
   - Copy `backend/.env.example` to `backend/.env`
   - Copy `frontend/.env.example` to `frontend/.env`
   - Fill in your API keys and database credentials

4. Run the application:
   ```bash
   # Backend (port 5000)
   cd backend
   npm start
   
   # Frontend (port 3000)
   cd frontend
   npm start
   ```

## Deployment

### Backend (Render)
1. Create a new Web Service on Render
2. Connect your GitHub repository
3. Set environment variables in Render dashboard
4. Deploy

### Frontend (Vercel)
1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in the frontend directory
3. Follow the prompts
4. Update environment variables

## Environment Variables

### Backend (.env)
```
NODE_ENV=production
PORT=5000
DB_HOST=your-postgres-host
DB_PORT=5432
DB_NAME=your-database
DB_USER=your-username
DB_PASSWORD=your-password
GROQ_API_KEY=your-groq-key
GOOGLE_API_KEY=your-google-key
FRONTEND_URL=https://your-frontend.vercel.app
```

### Frontend (.env.production)
```
REACT_APP_API_URL=https://your-backend.onrender.com
```

## API Endpoints

- `POST /api/documents/upload` - Upload PDF document
- `GET /api/documents` - Get all documents
- `POST /api/chat/message` - Send chat message
- `GET /api/chat/history/:sessionId` - Get chat history

## License

MIT

A complete full-stack Retrieval-Augmented Generation (RAG) chatbot application built with React frontend and Express.js backend.

## Features

- **Document Upload**: Upload PDF documents for analysis
- **Vector Storage**: Uses PostgreSQL with pgvector extension for efficient similarity search
- **Smart Embeddings**: Google Gemini embeddings for high-quality text representations
- **Intelligent Chat**: Groq LLM for natural conversation about your documents
- **Real-time Interface**: Modern React UI with real-time chat capabilities
- **Document Management**: Full CRUD operations for uploaded documents

## Tech Stack

### Backend
- **Express.js** - Web framework
- **PostgreSQL** - Database with pgvector extension
- **Google Gemini** - Text embeddings (text-embedding-004)
- **Groq** - LLM for chat responses (llama-3.3-70b-versatile)
- **LangChain** - Document processing and chunking
- **Multer** - File upload handling

### Frontend
- **React** - User interface
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **React Dropzone** - File upload component
- **React Hot Toast** - Notifications
- **Lucide React** - Icons

## Prerequisites

1. **Node.js** (v16 or higher)
2. **PostgreSQL** (v12 or higher) with **pgvector extension**
3. **Google AI API Key** (for embeddings)
4. **Groq API Key** (for chat)

## Installation

### 1. Install PostgreSQL and pgvector

```bash
# Install PostgreSQL
# Windows: Download from https://www.postgresql.org/download/
# macOS: brew install postgresql
# Ubuntu: sudo apt-get install postgresql postgresql-contrib

# Install pgvector extension
# Follow instructions at: https://github.com/pgvector/pgvector
```

### 2. Setup Database

```sql
-- Connect to PostgreSQL and create database
CREATE DATABASE rag_chatbot;

-- Connect to the database and enable pgvector
\c rag_chatbot;
CREATE EXTENSION IF NOT EXISTS vector;
```

### 3. Clone and Setup Backend

```bash
cd backend
npm install
```

Create `.env` file in backend directory:
```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rag_chatbot
DB_USER=your_postgres_user
DB_PASSWORD=your_postgres_password

# API Keys
GOOGLE_AI_API_KEY=your_google_ai_api_key
GROQ_API_KEY=your_groq_api_key

# Server Configuration
PORT=3001
NODE_ENV=development
```

### 4. Setup Frontend

```bash
cd frontend
npm install
```

Create `.env` file in frontend directory:
```env
REACT_APP_API_URL=http://localhost:3001/api
```

## Running the Application

### Start Backend Server
```bash
cd backend
npm start
```
Server will run on http://localhost:3001

### Start Frontend Development Server
```bash
cd frontend
npm start
```
Frontend will run on http://localhost:3000

## Usage

1. **Upload Documents**: Use the Upload tab to add PDF documents
2. **Select Document**: Choose a document from the Document Library
3. **Start Chatting**: Ask questions about the selected document in the Chat tab

## API Endpoints

### Documents
- `POST /api/documents/upload` - Upload a new document
- `GET /api/documents` - Get all documents
- `DELETE /api/documents/:id` - Delete a document

### Chat
- `POST /api/chat/session` - Create a new chat session
- `POST /api/chat/message` - Send a message
- `GET /api/chat/:sessionId/history` - Get chat history

## Database Schema

```sql
-- Documents table
CREATE TABLE documents (
    id SERIAL PRIMARY KEY,
    original_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size INTEGER,
    upload_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    chunk_count INTEGER DEFAULT 0
);

-- Document chunks with vector embeddings
CREATE TABLE document_chunks (
    id SERIAL PRIMARY KEY,
    document_id INTEGER REFERENCES documents(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    embedding vector(768),
    chunk_index INTEGER,
    metadata JSONB
);

-- Chat sessions
CREATE TABLE chat_sessions (
    id SERIAL PRIMARY KEY,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Chat messages
CREATE TABLE chat_messages (
    id SERIAL PRIMARY KEY,
    session_id INTEGER REFERENCES chat_sessions(id) ON DELETE CASCADE,
    message_type VARCHAR(20) NOT NULL,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    context JSONB
);
```

## Configuration

### Environment Variables

#### Backend (.env)
- `DB_HOST` - PostgreSQL host
- `DB_PORT` - PostgreSQL port
- `DB_NAME` - Database name
- `DB_USER` - Database user
- `DB_PASSWORD` - Database password
- `GOOGLE_AI_API_KEY` - Google AI API key for embeddings
- `GROQ_API_KEY` - Groq API key for chat
- `PORT` - Server port (default: 3001)

#### Frontend (.env)
- `REACT_APP_API_URL` - Backend API URL

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

This project is licensed under the MIT License.

## Support

For support and questions, please open an issue in the repository.