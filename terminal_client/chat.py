"""
Rocky Terminal Client - V0.1 Beta Test
Talk to Rocky from your terminal.

Usage:
  python chat.py --local                  # run agent locally (needs GROQ_API_KEY env var)
  python chat.py --url https://your-space.hf.space

Commands during chat:
  /reset    - start new conversation
  /debug    - toggle debug step output
  /emotion  - show last emotion tag
  /facts    - show what Rocky remembers about you
  /help     - show commands
  /quit     - exit
"""

import os
import sys
import argparse
import httpx
import threading
import time
import mascot

# ── ANSI colors ───────────────────────────────────────────────────────────────
RESET   = "\033[0m"
BOLD    = "\033[1m"
ROCKY   = "\033[38;5;208m"   # orange-brown
HUMAN   = "\033[38;5;75m"    # light blue
DEBUG   = "\033[38;5;242m"   # dark gray
EMOTION = "\033[38;5;226m"   # yellow
ERROR   = "\033[38;5;196m"   # red
DIM     = "\033[2m"

EMOTION_COLORS = {
    "[happy-trill]":    "\033[38;5;226m",
    "[excited-shriek]": "\033[38;5;201m",
    "[confused-chord]": "\033[38;5;39m",
    "[sad-low]":        "\033[38;5;61m",
    "[thinking-hum]":   "\033[38;5;247m",
    "[curious-ping]":   "\033[38;5;156m",
    "[danger-alarm]":   "\033[38;5;196m",
    "[love-chord]":     "\033[38;5;213m",
}

EMOTION_DISPLAY = {
    "[happy-trill]":    "♪  happy-trill",
    "[excited-shriek]": "!! excited-shriek",
    "[confused-chord]": "~  confused-chord",
    "[sad-low]":        "▼  sad-low",
    "[thinking-hum]":   "…  thinking-hum",
    "[curious-ping]":   "?  curious-ping",
    "[danger-alarm]":   "⚠  danger-alarm",
    "[love-chord]":     "♥  love-chord",
}

EMOTION_TAGS = list(EMOTION_COLORS.keys())


def color_response(text: str) -> str:
    """Colorize Rocky's response, highlighting emotion tag."""
    colored = text
    for tag, col in EMOTION_COLORS.items():
        if tag in colored:
            colored = colored.replace(tag, f"{col}{BOLD}{tag}{RESET}{ROCKY}")
    return f"{ROCKY}{colored}{RESET}"


def extract_emotion(text: str) -> str:
    for tag in EMOTION_TAGS:
        if tag in text:
            return tag
    return "[curious-ping]"


def print_header():
    print(mascot.colorize_mascot(mascot.ROCKY_ASCII, EMOTION_COLORS["[happy-trill]"]))
    print(f"""
{ROCKY}{BOLD}╔══════════════════════════════════════════╗
║   🪨  ROCKY - Eridian Science Officer   ║
║      Project Hail Mary AI  [V0.1]      ║
╚══════════════════════════════════════════╝{RESET}
{DIM}Type /help for commands. Start talking to Rocky.{RESET}
""")


def print_help():
    print(f"""
{BOLD}Commands:{RESET}
  {HUMAN}/reset{RESET}    - Start new conversation
  {HUMAN}/debug{RESET}    - Toggle agent debug steps
  {HUMAN}/emotion{RESET}  - Show last emotion tag
  {HUMAN}/facts{RESET}    - Show what Rocky remembers about you
  {HUMAN}/quit{RESET}     - Exit
""")


def print_rocky(response: str, last_emotion_ref: list):
    """Print Rocky's response with emotion indicator and mascot."""
    emotion = extract_emotion(response)
    last_emotion_ref[0] = emotion

    emo_col = EMOTION_COLORS.get(emotion, EMOTION)
    
    # Use mascot sidecar layout
    output = mascot.get_mascot_with_speech(response, emo_col, emotion)
    print(output)


# ── ANIMATION HELPER ──────────────────────────────────────────────────────────

class ThinkingAnimation(threading.Thread):
    def __init__(self, emotion_color=EMOTION_COLORS["[thinking-hum]"]):
        super().__init__()
        self.stop_event = threading.Event()
        self.emotion_color = emotion_color
        self.lines_printed = 0

    def run(self):
        frame = 0
        while not self.stop_event.is_set():
            art = mascot.get_thinking_frame(frame, self.emotion_color)
            art_lines = art.splitlines()
            if not art_lines[0].strip(): art_lines.pop(0)
            
            # Print art
            for line in art_lines:
                sys.stdout.write(line + "\n")
            sys.stdout.write(f"{DIM}Rocky is thinking...{RESET}\n")
            
            self.lines_printed = len(art_lines) + 1
            time.sleep(0.15)
            
            if not self.stop_event.is_set():
                # Move cursor back up
                sys.stdout.write(f"\033[{self.lines_printed}A")
            frame += 1

    def stop(self):
        self.stop_event.set()
        # Clear the thinking animation area
        for _ in range(self.lines_printed):
            sys.stdout.write("\033[K\n")
        sys.stdout.write(f"\033[{self.lines_printed}A")
        sys.stdout.flush()


# ── LOCAL MODE ────────────────────────────────────────────────────────────────
def run_local():
    """Import and run agent directly in-process. No HTTP needed."""
    hf_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "hf_space")
    sys.path.insert(0, hf_path)

    try:
        from rocky_agent import RockyAgent
    except ImportError as e:
        print(f"{ERROR}Cannot import RockyAgent: {e}{RESET}")
        print(f"{DIM}Ensure hf_space/ is sibling of terminal_client/{RESET}")
        sys.exit(1)

    print(f"{DIM}[Backend: Groq API — Llama 3.3 70B (free)]{RESET}\n")

    agent = RockyAgent()
    debug = False
    last_emotion = ["[curious-ping]"]

    print_header()
    print(f"{DIM}[Mode: LOCAL — agent running in-process]{RESET}\n")

    if not os.environ.get("GROQ_API_KEY"):
        print(f"{ERROR}Warning: GROQ_API_KEY not set. Set it with: export GROQ_API_KEY=gsk_xxx{RESET}\n")

    while True:
        try:
            raw = input(f"{HUMAN}{BOLD}You:{RESET} ").strip()
        except (EOFError, KeyboardInterrupt):
            print(f"\n{ROCKY}Rocky: Goodbye, amiko. Safe travels.{RESET}")
            break

        if not raw:
            continue

        # Commands
        if raw.startswith("/"):
            cmd = raw.lower().strip()
            if cmd == "/quit":
                print(f"\n{ROCKY}Rocky: Goodbye, amiko. Safe travels.{RESET}")
                break
            elif cmd == "/reset":
                agent.reset()
                print(f"{EMOTION}[Conversation reset — Rocky forgets everything]{RESET}\n")
            elif cmd == "/debug":
                debug = not debug
                print(f"{EMOTION}[Debug {'ON' if debug else 'OFF'}]{RESET}\n")
            elif cmd == "/emotion":
                emo = last_emotion[0]
                print(f"{EMOTION}Last emotion: {EMOTION_DISPLAY.get(emo, emo)}{RESET}\n")
            elif cmd == "/facts":
                if agent.human_facts:
                    print(f"{EMOTION}Rocky remembers about you:{RESET}")
                    for f in agent.human_facts:
                        print(f"  {DIM}• {f}{RESET}")
                    print()
                else:
                    print(f"{DIM}Rocky doesn't know anything specific about you yet.{RESET}\n")
            else:
                print_help()
            continue

        # Call agent with animation
        anim = ThinkingAnimation()
        anim.start()
        try:
            result = agent.respond(raw)
        except Exception as e:
            anim.stop()
            print(f"{ERROR}Agent error: {e}{RESET}\n")
            continue
        finally:
            anim.stop()

        if debug:
            print(f"\n{DEBUG}[DEBUG STEPS]{RESET}")
            for step in result["steps"]:
                print(f"{DEBUG}  {step}{RESET}")
            print()

        print_rocky(result["response"], last_emotion)


# ── REMOTE MODE ───────────────────────────────────────────────────────────────
class RockyRemoteClient:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.history = []
        self.state = {}
        self.client = httpx.Client(timeout=90.0)

    def send(self, message: str) -> str:
        url = f"{self.base_url}/api/predict"
        payload = {"data": [message, self.history, self.state]}
        resp = self.client.post(url, json=payload)
        resp.raise_for_status()
        data = resp.json()
        self.history = data["data"][1]
        self.state = data["data"][2]
        return data["data"][0]

    def reset(self):
        self.history = []
        self.state = {}

    def close(self):
        self.client.close()


def run_remote(url: str):
    client = RockyRemoteClient(url)
    last_emotion = ["[curious-ping]"]

    print_header()
    print(f"{DIM}[Mode: REMOTE → {url}]{RESET}\n")

    while True:
        try:
            raw = input(f"{HUMAN}{BOLD}You:{RESET} ").strip()
        except (EOFError, KeyboardInterrupt):
            print(f"\n{ROCKY}Rocky: Goodbye, amiko. Safe travels.{RESET}")
            client.close()
            break

        if not raw:
            continue

        if raw.startswith("/"):
            cmd = raw.lower().strip()
            if cmd == "/quit":
                print(f"\n{ROCKY}Rocky: Goodbye, amiko. Safe travels.{RESET}")
                client.close()
                break
            elif cmd == "/reset":
                client.reset()
                print(f"{EMOTION}[Conversation reset]{RESET}\n")
            elif cmd == "/emotion":
                print(f"{EMOTION}Last emotion: {EMOTION_DISPLAY.get(last_emotion[0], last_emotion[0])}{RESET}\n")
            else:
                print_help()
            continue

        anim = ThinkingAnimation()
        anim.start()
        try:
            response = client.send(raw)
        except httpx.HTTPStatusError as e:
            anim.stop()
            print(f"{ERROR}HTTP {e.response.status_code}: {e.response.text[:200]}{RESET}\n")
            continue
        except httpx.RequestError as e:
            anim.stop()
            print(f"{ERROR}Connection error: {e}{RESET}\n")
            continue
        finally:
            anim.stop()

        print_rocky(response, last_emotion)


# ── Entry point ───────────────────────────────────────────────────────────────
def main():
    parser = argparse.ArgumentParser(
        description="Rocky Terminal Client V0.1",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  python chat.py --local
  python chat.py --url https://your-username-rocky.hf.space
        """,
    )
    parser.add_argument("--local", action="store_true", help="Run agent locally (needs GROQ_API_KEY)")
    parser.add_argument("--url", default="", help="HuggingFace Space URL for remote mode")
    args = parser.parse_args()

    if args.local:
        run_local()
    elif args.url:
        run_remote(args.url)
    else:
        print(f"{ERROR}Specify --local or --url https://your-space.hf.space{RESET}")
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
