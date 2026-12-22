# Retrievix UI

### Frontend for Retrievix, an Agentic Knowledge Intelligence Platform

Retrievix UI is the web frontend for [Retrievix](https://github.com/YOUR_USERNAME/Retrievix), an agentic Retrieval-Augmented Generation (RAG) platform designed for contextual document intelligence and conversational knowledge retrieval.

The interface provides a workspace for managing users, creating conversation sessions, interacting with the AI agent, and revisiting persistent conversations.

## Features

- **Workspace Management:** View and manage user workspaces.
- **Session Management:** Create and navigate between conversation sessions.
- **AI Conversations:** Interact with the Retrievix backend through a conversational interface.
- **Persistent Chat History:** Retrieve previous conversations and continue where you left off.
- **Source-Aware Responses:** Display supporting sources and citations returned by the backend.
- **API Integration:** Communicate with the Retrievix FastAPI backend through a centralized API client.
- **Responsive Interface:** Modern interface built with React and Tailwind CSS.

## Tech Stack

| Technology | Purpose |
|---|---|
| React 19 | UI framework |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| Tailwind CSS v4 | Styling |
| React Markdown | Markdown rendering |
| Vitest | Testing |

## Project Structure

```text
retrievix-ui/
│
├── src/
│   ├── components/       # Reusable UI components
│   ├── pages/            # Application pages
│   ├── services/
│   │   └── api/          # API client and endpoint definitions
│   ├── config/           # Environment configuration
│   └── ...
│
├── public/
├── package.json
├── vite.config.ts
└── ...
```

## Getting Started

### Prerequisites

- Node.js
- npm
- Running Retrievix backend

### Installation

Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/retrievix-ui.git
cd retrievix-ui
```

Install dependencies:

```bash
npm install
```

### Environment Configuration

Create a `.env` file in the project root:

```env
VITE_API_BASE_URL=http://localhost:8000
VITE_API_TIMEOUT_MS=30000
VITE_SESSIONS_PAGE_SIZE=25
```

The default API URL points to the local Retrievix backend.

### Run Development Server

```bash
npm run dev
```

### Production Build

```bash
npm run build
```

## Backend Integration

This frontend requires the Retrievix FastAPI backend to be running.

The backend provides endpoints for:

- User and workspace management
- Session creation and retrieval
- Message history retrieval
- AI message generation

The API client centralizes HTTP requests, error handling, request timeouts, and streaming response support.

## AI-Assisted Development

The frontend was designed and implemented using **Google Antigravity**.

Antigravity was responsible for building the UI, including its component structure, page layouts, styling, and frontend experience.

The frontend was subsequently integrated with the Retrievix backend API.

## Related Project

**[Retrievix](https://github.com/rawatrahul14/Retrievix)** - The backend platform powering the UI, including its agentic RAG pipeline, contextual memory, retrieval infrastructure, and conversational services.