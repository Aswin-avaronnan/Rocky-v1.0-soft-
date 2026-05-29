"""
Rocky Agent - Core loop with memory and HuggingFace Inference API.
Observe → Think → Generate → Critique → Finalize
"""

import os
import re
import json
import time
import httpx
from typing import Optional
from rocky_persona import ROCKY_SYSTEM_PROMPT, EMOTION_TAGS


HF_API_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3"
HF_TOKEN = os.environ.get("HF_TOKEN", "")

MAX_HISTORY = 20        # messages kept in context
MAX_RETRIES = 3
TIMEOUT = 60.0


class RockyAgent:
    def __init__(self):
        self.history: list[dict] = []
        self.message_count: int = 0
        self.human_facts: list[str] = []   # things Rocky remembers about the human
        self.headers = {
            "Authorization": f"Bearer {HF_TOKEN}",
            "Content-Type": "application/json",
        }

    # ── Observe ──────────────────────────────────────────────────────────────
    def observe(self, human_input: str) -> str:
        """Clean and validate input."""
        text = human_input.strip()
        if not text:
            raise ValueError("Empty input")
        return text

    # ── Build prompt ─────────────────────────────────────────────────────────
    def build_prompt(self, human_input: str) -> str:
        """Assemble full prompt with system context and history."""
        facts_block = ""
        if self.human_facts:
            facts_block = "\nFACTS ROCKY KNOWS ABOUT THIS HUMAN:\n" + "\n".join(
                f"- {f}" for f in self.human_facts[-10:]
            )

        messages = [{"role": "system", "content": ROCKY_SYSTEM_PROMPT + facts_block}]
        messages += self.history[-MAX_HISTORY:]
        messages.append({"role": "user", "content": human_input})

        # Mistral instruct format
        prompt = "<s>"
        for msg in messages:
            if msg["role"] == "system":
                prompt += f"[INST] <<SYS>>\n{msg['content']}\n<</SYS>>\n\n"
            elif msg["role"] == "user":
                if not prompt.endswith("[INST] "):
                    prompt += "[INST] "
                prompt += f"{msg['content']} [/INST]"
            elif msg["role"] == "assistant":
                prompt += f" {msg['content']} </s><s>"

        return prompt

    # ── Generate ─────────────────────────────────────────────────────────────
    def generate(self, prompt: str) -> str:
        """Call HuggingFace Inference API with retries."""
        payload = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": 150,
                "temperature": 0.82,
                "top_p": 0.92,
                "repetition_penalty": 1.15,
                "do_sample": True,
                "return_full_text": False,
            },
        }

        for attempt in range(MAX_RETRIES):
            try:
                with httpx.Client(timeout=TIMEOUT) as client:
                    resp = client.post(HF_API_URL, headers=self.headers, json=payload)

                if resp.status_code == 503:
                    # Model loading - wait and retry
                    wait = resp.json().get("estimated_time", 20)
                    print(f"  [agent] Model loading, waiting {wait:.0f}s...")
                    time.sleep(min(wait, 30))
                    continue

                resp.raise_for_status()
                data = resp.json()

                if isinstance(data, list) and data:
                    return data[0].get("generated_text", "").strip()
                elif isinstance(data, dict):
                    return data.get("generated_text", "").strip()

            except httpx.TimeoutException:
                print(f"  [agent] Timeout on attempt {attempt + 1}")
                if attempt == MAX_RETRIES - 1:
                    raise
                time.sleep(5)

        return ""

    # ── Critique ─────────────────────────────────────────────────────────────
    def critique(self, response: str) -> tuple[bool, list[str]]:
        """Check response quality. Returns (is_valid, issues)."""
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

    # ── Improve ──────────────────────────────────────────────────────────────
    def improve(self, response: str, issues: list[str]) -> str:
        """Fix common issues without another API call."""
        fixed = response

        # Add emotion tag if missing
        if "missing emotion tag" in issues:
            fixed = "[curious-ping] " + fixed

        # Truncate if too long - cut at sentence boundary
        if "too long" in issues:
            sentences = fixed.split(".")
            fixed = ".".join(sentences[:3]).strip()
            if not fixed.endswith("."):
                fixed += "."

        return fixed

    # ── Extract facts ─────────────────────────────────────────────────────────
    def extract_human_facts(self, human_input: str) -> None:
        """Simple heuristic to remember what human says about themselves."""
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
        """
        Full agent loop:
        observe → build prompt → generate → critique → improve → finalize
        """
        steps = []

        # 1. Observe
        text = self.observe(human_input)
        steps.append(f"observe: '{text[:60]}...' " if len(text) > 60 else f"observe: '{text}'")

        # 2. Extract facts about human
        self.extract_human_facts(text)
        self.message_count += 1

        # 3. Build prompt
        prompt = self.build_prompt(text)
        steps.append(f"prompt built: {len(prompt)} chars, history={len(self.history)} msgs")

        # 4. Generate
        raw = self.generate(prompt)
        steps.append(f"generated: '{raw[:80]}...' " if len(raw) > 80 else f"generated: '{raw}'")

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
        self.history.append({"role": "user", "content": text})
        self.history.append({"role": "assistant", "content": final})

        return {
            "response": final,
            "emotion": emotion,
            "message_count": self.message_count,
            "steps": steps,
        }

    def reset(self):
        self.history = []
        self.message_count = 0
        self.human_facts = []
