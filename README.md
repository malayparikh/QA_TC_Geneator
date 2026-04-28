# Local LLM QA Test Generator

This is a comprehensive QA Test Case Application designed to streamline the quality assurance process. The application integrates with Jira and various LLM providers (OpenAI, Gemini, Groq, and local Ollama) to automatically generate test cases from Jira stories and log defects back into Jira.

## Project Structure

This project is a monorepo consisting of a frontend and a backend application.

- **`/frontend`**: A React application built with Vite that provides a user-friendly chat interface for QA engineers. It allows users to input Jira requirements, generate functional and non-functional test cases, and manage them effectively.
- **`/backend`**: A Node.js/Express server that acts as a middle layer to communicate with Jira's APIs and multiple AI model providers (including local models like phi3 via Ollama). 

## Features

- **Jira Integration**: Fetch Jira tickets, requirements, and acceptance criteria automatically.
- **Multi-LLM Support**: Generate test cases using OpenAI, Google Gemini, Groq, or local models using Ollama.
- **Test Case Generation**: AI-driven generation of functional, negative, and boundary test cases.
- **Defect Logging**: Log bugs directly to Jira from the application.

## Prerequisites

- Node.js (v18 or higher)
- npm or yarn
- Optional: Ollama (if running local LLMs like phi3)
- API Keys for OpenAI, Gemini, or Groq (depending on which you use)
- Jira Domain, Email, and API Token for integration

## Quick Start

### 1. Backend Setup

Navigate to the backend directory, install dependencies, and start the server:

```bash
cd backend
npm install
node server.js
```
The backend server will run on `http://localhost:5000`.

### 2. Frontend Setup

Navigate to the frontend directory, install dependencies, and start the development server:

```bash
cd frontend
npm install
npm run dev
```
The frontend application will typically be accessible at `http://localhost:5173`.

## Architecture

- **Frontend**: React, Vite, Axios
- **Backend**: Node.js, Express, Axios
- **AI Integration**: OpenAI API, Google Gemini API, Groq API, Local Ollama API

## License
[ISC License]
