"""
Rocky Agent - Core loop with memory and Groq API.
Observe → Think → Generate → Critique → Finalize

Backend: Groq (free, no credit card)
Model:   llama-3.3-70b-versatile  (falls back to llama3-8b-8192)
Get key: console.groq.com → API Keys (takes 60 seconds, free)
"""

import os
import httpx
from rocky_persona import ROCKY_SYSTEM_PROMPT, EMOTION_TAGS


GROQ_API_URL    = "https://api.groq.com/openai/v1/chat/completions"
GROQ_API_KEY    = os.environ.get("GROQ_API_KEY", "")
PRIMARY_MODEL   = "llama-3.3-70b-versatile"
FALLBACK_MODEL  = "llama3-8b-8192"

MAX_HISTORY = 20
MAX_TOKENS  = 180
TIMEOUT     = 30.0


class RockyAgent:
    def __init__(self):
        self.history: list[dict]    = []
        self.message_count: int     = 0
        self.human_facts: list[str] = []
        self.model: str             = PRIMARY_MODEL
        self._headers = {
            "Authorization": f"Bearer {GROQ_API_KEY}",
            "Content-Type":  "application/json",
        }

    # ── Observe ───────────────────────────────────────────────────────────────
    def observe(self, human_input: str) -> str:
        text = human_input.strip()
        if not text:
            raise ValueError("Empty input")
        return text

    # ── Build messages ────────────────────────────────────────────────────────
    def build_messages(self, human_input: str) -> list[dict]:
        system = ROCKY_SYSTEM_PROMPT
        if self.human_facts:
            system += "\n\nFACTS ROCKY KNOWS ABOUT THIS HUMAN:\n"
            system += "\n".join(f"- {f}" for f in self.human_facts[-10:])

        messages = [{"role": "system", "content": system}]
        messages += self.history[-MAX_HISTORY:]
        messages.append({"role": "user", "content": human_input})
        return messages

    # ── Generate ──────────────────────────────────────────────────────────────
    def generate(self, messages: list[dict]) -> str:
        payload = {
            "model":       self.model,
            "messages":    messages,
            "max_tokens":  MAX_TOKENS,
            "temperature": 0.82,
            "top_p":       0.92,
        }

        with httpx.Client(timeout=TIMEOUT) as client:
            resp = client.post(GROQ_API_URL, headers=self._headers, json=payload)

        # Primary model unavailable → try fallback once
        if resp.status_code in (400, 404) and self.model == PRIMARY_MODEL:
            self.model = FALLBACK_MODEL
            payload["model"] = FALLBACK_MODEL
            with httpx.Client(timeout=TIMEOUT) as client:
                resp = client.post(GROQ_API_URL, headers=self._headers, json=payload)

        if resp.status_code == 429:
            raise RuntimeError("Rate limit hit. Wait a moment and try again.")

        resp.raise_for_status()
        return resp.json()["choices"][0]["message"]["content"].strip()

    # ── Critique ──────────────────────────────────────────────────────────────
    def critique(self, response: str) -> tuple[bool, list[str]]:
        issues = []

        if not response:
            issues.append("empty response")
            return False, issues

        has_emotion = any(tag in response for tag in EMOTION_TAGS)
        if not has_emotion:
            issues.append("missing emotion tag")

        sentences = [s.strip() for s in response.split(".") if s.strip()]
        if len(sentences) > 5:
            issues.append("too long")

        forbidden = ["I am an AI", "language model", "I'm an AI", "assistant"]
        for f in forbidden:
            if f.lower() in response.lower():
                issues.append(f"broke character: contains '{f}'")

        return len(issues) == 0, issues

    # ── Improve ───────────────────────────────────────────────────────────────
    def improve(self, response: str, issues: list[str]) -> str:
        fixed = response

        if "missing emotion tag" in issues:
            fixed = "[curious-ping] " + fixed

        if "too long" in issues:
            sentences = fixed.split(".")
            fixed = ".".join(sentences[:3]).strip()
            if not fixed.endswith("."):
                fixed += "."

        return fixed

    # ── Extract facts ─────────────────────────────────────────────────────────
    def extract_human_facts(self, human_input: str) -> None:
        lower = human_input.lower()
        triggers = ["my name is", "i am", "i'm", "i work", "i like", "i love",
                    "i have", "i live", "i study", "i'm from", "i feel"]
        for t in triggers:
            if t in lower:
                fact = human_input.strip()
                if fact not in self.human_facts:
                    self.human_facts.append(fact)
                break

    # ── Main respond loop ─────────────────────────────────────────────────────
    def respond(self, human_input: str) -> dict:
        steps = []

        # 1. Observe
        text = self.observe(human_input)
        steps.append(f"observe: '{text[:60]}...'" if len(text) > 60 else f"observe: '{text}'")

        # 2. Extract facts about human
        self.extract_human_facts(text)
        self.message_count += 1

        # 3. Build messages
        messages = self.build_messages(text)
        steps.append(f"context: {len(messages)} messages, facts={len(self.human_facts)}")

        # 4. Generate
        raw = self.generate(messages)
        steps.append(f"generated ({self.model}): '{raw[:80]}...'" if len(raw) > 80 else f"generated: '{raw}'")

        # 5. Critique
        valid, issues = self.critique(raw)
        steps.append(f"critique: valid={valid}, issues={issues}")

        # 6. Improve if needed
        final = raw if valid else self.improve(raw, issues)
        if not valid:
            steps.append(f"improved: '{final[:80]}'")

        # 7. Extract emotion tag
        emotion = "[curious-ping]"
        for tag in EMOTION_TAGS:
            if tag in final:
                emotion = tag
                break

        # 8. Update history
        self.history.append({"role": "user",      "content": text})
        self.history.append({"role": "assistant",  "content": final})

        return {
            "response":      final,
            "emotion":       emotion,
            "message_count": self.message_count,
            "model":         self.model,
            "steps":         steps,
        }

    def reset(self):
        self.history       = []
        self.message_count = 0
        self.human_facts   = []
        self.model         = PRIMARY_MODEL
