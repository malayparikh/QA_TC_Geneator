# QA Application Backend

This directory contains the Node.js and Express backend for the Local LLM Test Generator application.

## Overview

The backend serves as a proxy to handle external API requests securely, ensuring that sensitive information like API tokens are not exposed to the frontend. It manages communication with Jira for fetching stories and creating defects, and integrates with multiple LLM services to generate test cases.

## Features

- **Jira Fetch API** (`POST /api/jira/fetch`): Retrieves Jira ticket details including summary and description/acceptance criteria.
- **Test Case Generation API** (`POST /api/generate`): Connects to OpenAI, Gemini, Groq, or a local Ollama instance to generate test cases based on a given prompt and Jira content.
- **Jira Defect Logging API** (`POST /api/jira/defect`): Creates a bug report in Jira with structured details (steps to reproduce, expected/actual results).

## Prerequisites

- Node.js installed
- Running instance of Ollama (if using the local provider option)
- Atlassian API Token for Jira integration

## Installation and Setup

1. Install the dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   node server.js
   ```

The server will start on `http://localhost:5000`.

## Dependencies

- `express`: Web framework for handling HTTP routing.
- `axios`: For making outgoing REST API requests to Jira and LLM providers.
- `cors`: To allow cross-origin requests from the React frontend.
