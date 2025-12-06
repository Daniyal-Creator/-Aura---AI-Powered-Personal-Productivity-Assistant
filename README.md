# Aura - AI-Powered Personal Productivity Assistant

Aura is an intelligent, all-in-one productivity platform that unifies task management, note-taking, and contextual AI assistance into a single, privacy-first experience.

## Project Structure

```
aura/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── controllers/    # API controllers
│   │   ├── drizzle/        # Database schema and connection
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/         # API routes
│   │   ├── services/       # Business logic and external services
│   │   ├── utils/          # Utility functions
│   │   └── server.ts       # Main server file
│   ├── .env               # Environment variables
│   ├── drizzle.config.ts   # Drizzle ORM configuration
│   └── package.json
├── frontend/               # Next.js frontend application
│   ├── src/
│   │   ├── app/           # App Router pages
│   │   ├── components/     # Reusable UI components
│   │   ├── hooks/          # Custom React hooks
│   │   ├── lib/           # Utility libraries
│   │   ├── store/         # Zustand state management
│   │   ├── types/         # TypeScript type definitions
│   │   └── utils/         # Utility functions
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── next.config.js
├── docs/                  # Documentation
├── specs/                  # Technical specifications
└── database-setup.md       # Database setup instructions
```

## Technology Stack

### Backend

- **Runtime**: Node.js 22.x (LTS)
- **Framework**: Express.js 4.21+
- **Database**: PostgreSQL 16 (hosted on local instance)
- **ORM**: Drizzle ORM 0.30+
- **Authentication**: JWT with HTTP-only cookies
- **Validation**: Joi
- **AI Integration**: OpenAI API, Whisper API

### Frontend

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS 4.0
- **UI Components**: Radix UI primitives
- **State Management**: Zustand 5.0
- **HTTP Client**: Axios

## Setup Instructions

### Prerequisites

- Node.js 22.x or higher
- PostgreSQL 16 or higher
- npm or yarn package manager

### Backend Setup

1. Navigate to the backend directory:

   ```bash
   cd backend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Set up environment variables:

   - Copy `.env.example` to `.env` (if it exists)
   - Update the following variables:
     - `DB_HOST`: Database host (default: localhost)
     - `DB_PORT`: Database port (default: 5432)
     - `DB_NAME`: Database name (default: aura)
     - `DB_USER`: Database username (default: postgres)
     - `DB_PASSWORD`: Database password
     - `JWT_SECRET`: Secret for JWT signing
     - `JWT_REFRESH_SECRET`: Secret for refresh token signing
     - `OPENAI_API_KEY`: OpenAI API key for AI features

4. Run database migrations:

   ```bash
   npm run db:migrate
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

The API will be available at `http://localhost:3001`

### Frontend Setup

1. Navigate to the frontend directory:

   ```bash
   cd frontend
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Set up environment variables:

   - Create `.env.local` file
   - Add the following variable:
     - `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:3001)

4. Start the development server:
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:3000`

## Features

### Core Features

- ✅ User authentication with JWT
- ✅ Task management with CRUD operations
- ✅ Note-taking with markdown support
- ✅ Meeting transcription and AI summarization
- ✅ AI-powered task prioritization
- ✅ Daily digest generation
- ✅ Integration endpoints for external services

### Planned Features

- 🔄 Google Calendar integration
- 🔄 Gmail integration
- 🔄 Notion integration
- 🔄 Trello integration
- 🔄 Real-time updates with WebSockets
- 🔄 Advanced AI features
- 🔄 Testing suite
- 🔄 Deployment configuration

## API Documentation

### Authentication Endpoints

- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh access token

### Task Endpoints

- `GET /api/tasks` - List tasks (with filtering)
- `POST /api/tasks` - Create new task
- `GET /api/tasks/:id` - Get specific task
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task
- `GET /api/tasks/today/list` - Get today's tasks
- `GET /api/tasks/overdue/list` - Get overdue tasks

### Note Endpoints

- `GET /api/notes` - List notes (with filtering)
- `POST /api/notes` - Create new note
- `GET /api/notes/:id` - Get specific note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note
- `POST /api/notes/:id/enhance` - AI enhancement for notes

### Meeting Endpoints

- `GET /api/meetings` - List meetings
- `POST /api/meetings` - Create new meeting
- `GET /api/meetings/:id` - Get specific meeting
- `PUT /api/meetings/:id` - Update meeting
- `DELETE /api/meetings/:id` - Delete meeting
- `POST /api/meetings/transcribe` - Upload and transcribe audio
- `GET /api/meetings/:id/transcription-status` - Get transcription status
- `POST /api/meetings/:id/create-tasks` - Create tasks from meeting

### Integration Endpoints

- `GET /api/integrations` - List integrations
- `POST /api/integrations` - Create new integration
- `GET /api/integrations/:id` - Get specific integration
- `PUT /api/integrations/:id` - Update integration
- `DELETE /api/integrations/:id` - Delete integration
- `GET /api/integrations/google/calendar/connect` - Google Calendar OAuth
- `GET /api/integrations/gmail/connect` - Gmail OAuth
- `GET /api/integrations/notion/connect` - Notion OAuth
- `POST /api/integrations/trello/connect` - Trello API setup
- `POST /api/integrations/:service/sync` - Sync data from integration

### Digest Endpoints

- `GET /api/digest/today` - Get today's digest
- `GET /api/digest/history` - Get digest history
- `GET /api/digest/:id` - Get specific digest
- `POST /api/digest/generate` - Generate daily digest
- `DELETE /api/digest/:id` - Delete digest

## Development Workflow

1. **Backend Development**:

   - Make changes to backend code
   - Restart the development server
   - Test API endpoints using tools like Postman or curl

2. **Frontend Development**:

   - Make changes to frontend code
   - The development server will automatically reload
   - Test the UI in the browser

3. **Database Changes**:
   - Modify schema in `backend/src/drizzle/schema.ts`
   - Generate migration: `npm run db:generate`
   - Apply migration: `npm run db:migrate`

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make your changes
4. Commit your changes: `git commit -m 'Add some feature'`
5. Push to the branch: `git push origin feature-name`
6. Open a pull request

## License

This project is licensed under the MIT License.
