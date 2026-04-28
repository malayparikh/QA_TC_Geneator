# QA Application Frontend

This directory contains the React frontend for the Local LLM Test Generator application, built using Vite.

## Overview

The frontend provides an intuitive chat-like interface for QA Engineers to interact with various AI models. It allows users to fetch requirements from Jira, generate comprehensive test cases, and log bugs or defects directly back into Jira.

## Features

- **Chat Interface**: A ChatGPT-like UI for interacting with the AI.
- **Jira Integration**: Fetch Jira stories using ticket IDs and log defects with specific severity and priority.
- **Model Selection**: Switch between different LLM providers (OpenAI, Gemini, Groq, Ollama) and their respective models.
- **Test Case Management**: View generated test cases (functional, negative, boundary) in a clear and structured format.

## Setup

1. Install the dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the local server URL provided by Vite (usually `http://localhost:5173`).

## Available Scripts

- `npm run dev`: Starts the Vite development server.
- `npm run build`: Builds the application for production.
- `npm run lint`: Runs ESLint to catch code quality issues.
- `npm run preview`: Previews the production build locally.

## Technologies Used

- **React 19**
- **Vite**
- **Axios** (for API calls to the local backend)
- **Vanilla CSS**
