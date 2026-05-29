# Rocky V0.1 - Codebase Analysis

This document provides a comprehensive analysis of the "Rocky" project, an AI agent inspired by the Eridian character from Andy Weir's *Project Hail Mary*.

## Project Overview

Rocky is designed to be more than a simple chatbot. It is a persona-driven AI agent that simulates an Eridian science officer. The project follows an agentic architecture (Observe → Think → Generate → Critique → Finalize) to maintain high fidelity to the source material.

---

## Architecture & Components

The project is split into two main parts: a backend designed for Hugging Face Spaces and a terminal-based client.

### 1. Backend (`hf_space/`)
This directory contains the logic for the AI agent and the server that exposes it.

*   **`rocky_agent.py`**: The core logic.
    *   **Agentic Loop**: Instead of a single prompt-response, it implements a loop:
        1.  **Observe**: Cleans input.
        2.  **Extract Facts**: Identifies things the human says about themselves (e.g., "My name is...") to build simple memory.
        3.  **Build Prompt**: Combines the system persona, extracted facts, and history into a Mistral-formatted prompt.
        4.  **Generate**: Calls the Hugging Face Inference API (Mistral-7B-Instruct-v0.3).
        5.  **Critique**: Checks if the response contains emotion tags, is too long, or breaks character (e.g., says "I am an AI").
        6.  **Improve**: Heuristically fixes minor issues (adds missing tags or truncates text) before returning the final response.
*   **`rocky_persona.py`**: The "soul" of the agent.
    *   Defines strict **Speech Rules**: Broken English, compound words (e.g., `think-box` for computer), and mandatory emotion tags.
    *   **Relationship Arc**: Changes how Rocky addresses the user based on message count (moving from "human" to "amiko").
    *   **Emotion Tags**: A set of 8 specific Eridian-style sounds (`[happy-trill]`, `[confused-chord]`, etc.) that must prefix every message.
*   **`app.py`**: A Gradio-based server.
    *   Provides a web UI for testing.
    *   Exposes a REST API (`/api/predict`) used by the terminal client.
    *   Manages session state (history and facts).

### 2. Terminal Client (`terminal_client/`)
A polished CLI for interacting with the agent.

*   **`chat.py`**:
    *   **Dual Modes**: Can run the agent **locally** (importing the backend logic directly) or **remotely** (connecting to a deployed HF Space API).
    *   **Visuals**: Uses ANSI colors to distinguish between Rocky, the user, and debug info. Includes unique colors and symbols for different emotions.
    *   **Commands**:
        *   `/reset`: Wipes the current session.
        *   `/debug`: Shows the internal agent steps (critique results, prompt size).
        *   `/facts`: Displays what Rocky has "learned" about you.
        *   `/emotion`: Shows the last detected emotion.

---

## Latest Update: Terminal Mascot System (May 30, 2026)

The project has been updated with a high-fidelity visual representation of Rocky for the terminal interface.

### 1. Mascot Module (`terminal_client/mascot.py`)
*   **Visual Design**: A complex ASCII template using 256-color ANSI codes. It replicates Rocky's movie appearance with a **gray/brown stone texture** and **green gel splotches**.
*   **Emotional Glow**: A dynamic rendering function that injects emotion-specific colors into the core of the ASCII art based on Rocky's response tags.
*   **Sidecar Layout Engine**: A formatter that aligns the ASCII mascot to the left and wraps Rocky's speech to the right, creating a polished, modern CLI experience.

### 2. Integration & Animation (`terminal_client/chat.py`)
*   **Animated Thinking State**: Implemented using a background thread (`ThinkingAnimation` class). While the API is processing, the mascot "pulses" and "vibrates" (mimicking Eridian communication) to provide immediate visual feedback.
*   **Unified UI**: The header and message display now utilize the mascot module for a consistent visual identity.

---

## Technical Stack (Updated)

*   **Model**: Mistral-7B-Instruct-v0.3 (via Hugging Face Inference API).
*   **Language**: Python 3.
*   **Communication**: `httpx` for API calls.
*   **UI/Server**: `Gradio` for the backend, **Advanced ANSI/ASCII rendering** for the terminal.
*   **Animation**: Threaded cursor management in Python for flicker-free terminal updates.
*   **Character Logic**: Custom heuristic-based critique and improvement loop.

---

## Distinctive Features

1.  **Character Integrity**: The agent is hard-coded to reject being an "AI assistant." It views human biology as "bizarre" and "fascinatingly horrifying."
2.  **Fact Extraction**: Unlike basic chatbots that rely purely on context windows, Rocky actively tries to build a list of "human facts" to maintain continuity.
3.  **Eridian Linguistics**: The use of compound words and "Question?" at the end of sentences mimics the unique Eridian communication style from the book.
4.  **Self-Correction**: The "Critique" step ensures that even if the LLM fails to follow instructions (like adding an emotion tag), the agent fixes it before the user sees it.

---

## Future Roadmap (V1)
Based on `SETUP.md`, the project aims to expand into hardware:
*   Raspberry Pi integration with voice (STT/TTS).
*   Vision capabilities (camera module).
*   Physical movement (servo control).
*   Persistent storage (SQLite) for memory across different sessions.
