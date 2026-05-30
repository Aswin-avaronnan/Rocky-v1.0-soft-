"""
Rocky FastAPI Backend - Main Server Application.
Exposes clean JSON REST endpoints and configures CORS for the Next.js frontend.
"""

import os
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from rocky_agent import RockyAgent

app = FastAPI(
    title="Rocky Eridian Agent API",
    description="FastAPI backend for Rocky, the Eridian AI Science Officer",
    version="1.0.0",
)

# Configure CORS Middleware
# Allows Next.js frontend (local development and Vercel hosting) to make API calls
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Permits all origins for easy hosting; refine in production if needed
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[Dict[str, Any]]] = []
    message_count: Optional[int] = 0
    human_facts: Optional[List[str]] = []


class ChatResponse(BaseModel):
    response: str
    emotion: str
    message_count: int
    model: str
    steps: List[str]
    history: List[Dict[str, Any]]
    human_facts: List[str]


class ResetResponse(BaseModel):
    message: str
    history: List[Dict[str, Any]]
    message_count: int
    human_facts: List[str]


@app.get("/health")
def health_check():
    """Simple health check endpoint."""
    # Ensure GROQ_API_KEY is available (warns but does not fail startup)
    has_key = bool(os.environ.get("GROQ_API_KEY"))
    return {
        "status": "healthy",
        "api_key_configured": has_key,
        "service": "Rocky FastAPI Backend",
    }


@app.post("/api/chat", response_model=ChatResponse)
def chat_endpoint(payload: ChatRequest):
    """
    Stateful chat endpoint. Receives user message and current conversation state,
    runs the agentic observe-think-generate-critique-improve loop, and returns
    the updated state along with Rocky's response.
    """
    if not payload.message.strip():
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    try:
        # Initialize agent with the sent client-side state
        agent = RockyAgent()
        agent.history = payload.history or []
        agent.message_count = payload.message_count or 0
        agent.human_facts = payload.human_facts or []

        # Execute Rocky's agentic reasoning and speech pipeline
        result = agent.respond(payload.message)

        # Build response containing Rocky's reply and the updated agent state
        return ChatResponse(
            response=result["response"],
            emotion=result["emotion"],
            message_count=result["message_count"],
            model=result["model"],
            steps=result["steps"],
            history=agent.history,
            human_facts=agent.human_facts,
        )
    except Exception as e:
        # Catch errors gracefully and return detail to user
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/reset", response_model=ResetResponse)
def reset_endpoint():
    """Returns a clean initial agent state to wipe a conversation."""
    return ResetResponse(
        message="Rocky memory wiped. Ready for new exploration.",
        history=[],
        message_count=0,
        human_facts=[],
    )


if __name__ == "__main__":
    import uvicorn
    # Default port on HuggingFace Spaces Docker SDK is 7860
    port = int(os.environ.get("PORT", 7860))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
