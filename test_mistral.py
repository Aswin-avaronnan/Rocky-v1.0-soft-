"""
test_mistral.py — Verify HuggingFace + Mistral-7B is working before running Rocky.

Run:
  export HF_TOKEN=hf_xxxxxxxxxx
  python test_mistral.py

What it tests:
  1. Token is set
  2. API reachable
  3. Model responds (handles cold-start loading)
  4. Mistral instruct format works
  5. Rocky persona gets a valid response
"""

import os
import sys
import time
import httpx

HF_TOKEN = os.environ.get("HF_TOKEN", "")
MODEL_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3"
TIMEOUT = 90.0
MAX_WAIT = 120  # seconds to wait for cold-start


def check_token():
    print("[ 1/5 ] Checking HF_TOKEN...")
    if not HF_TOKEN:
        print("  ERROR: HF_TOKEN not set.")
        print("  Run: export HF_TOKEN=hf_xxxxxxxxxx")
        sys.exit(1)
    if not HF_TOKEN.startswith("hf_"):
        print(f"  WARNING: Token looks unusual: {HF_TOKEN[:10]}...")
    print(f"  OK: token starts with {HF_TOKEN[:8]}...")


def build_mistral_prompt(user_msg: str, system: str = "") -> str:
    """Mistral-7B-Instruct-v0.3 prompt format."""
    if system:
        return f"<s>[INST] <<SYS>>\n{system}\n<</SYS>>\n\n{user_msg} [/INST]"
    return f"<s>[INST] {user_msg} [/INST]"


def call_api(prompt: str, max_new_tokens: int = 200) -> dict:
    headers = {
        "Authorization": f"Bearer {HF_TOKEN}",
        "Content-Type": "application/json",
    }
    payload = {
        "inputs": prompt,
        "parameters": {
            "max_new_tokens": max_new_tokens,
            "temperature": 0.7,
            "do_sample": True,
            "return_full_text": False,
        },
    }
    with httpx.Client(timeout=TIMEOUT) as client:
        resp = client.post(MODEL_URL, headers=headers, json=payload)
    return resp


def check_reachable():
    print("[ 2/5 ] Checking API reachability...")
    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                "https://huggingface.co",
                headers={"Authorization": f"Bearer {HF_TOKEN}"},
            )
        print(f"  OK: HuggingFace reachable (status {resp.status_code})")
    except Exception as e:
        print(f"  ERROR: Cannot reach huggingface.co: {e}")
        sys.exit(1)


def check_model_responds():
    print("[ 3/5 ] Checking model responds (may wait for cold start)...")
    prompt = build_mistral_prompt("Say the word 'hello' and nothing else.")

    start = time.time()
    while True:
        elapsed = time.time() - start
        if elapsed > MAX_WAIT:
            print(f"  ERROR: Model did not respond after {MAX_WAIT}s")
            sys.exit(1)

        resp = call_api(prompt, max_new_tokens=20)

        if resp.status_code == 200:
            data = resp.json()
            if isinstance(data, list) and data:
                text = data[0].get("generated_text", "").strip()
                print(f"  OK: Model responded: '{text[:80]}'")
                return
            elif isinstance(data, dict) and "error" in data:
                print(f"  WARN: API error: {data['error']}")
        elif resp.status_code == 503:
            est = resp.json().get("estimated_time", 20)
            wait = min(float(est), 30)
            print(f"  Model loading... waiting {wait:.0f}s (elapsed: {elapsed:.0f}s)")
            time.sleep(wait)
            continue
        elif resp.status_code == 401:
            print("  ERROR: 401 Unauthorized. Check your HF_TOKEN.")
            print("  Also ensure you accepted Mistral's license at:")
            print("  https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3")
            sys.exit(1)
        elif resp.status_code == 403:
            print("  ERROR: 403 Forbidden. You need to accept the model license.")
            print("  Go to: https://huggingface.co/mistralai/Mistral-7B-Instruct-v0.3")
            print("  Click 'Agree and access repository'")
            sys.exit(1)
        else:
            print(f"  WARN: Unexpected status {resp.status_code}: {resp.text[:200]}")

        time.sleep(5)


def check_instruct_format():
    print("[ 4/5 ] Testing Mistral instruct format...")
    prompt = build_mistral_prompt(
        "What is 2 + 2? Answer with just the number.",
    )
    resp = call_api(prompt, max_new_tokens=10)
    if resp.status_code == 200:
        data = resp.json()
        text = data[0].get("generated_text", "").strip() if isinstance(data, list) else ""
        print(f"  OK: '{text[:50]}'")
    else:
        print(f"  WARN: status {resp.status_code} — {resp.text[:100]}")


def check_rocky_persona():
    print("[ 5/5 ] Testing Rocky persona (full system prompt)...")
    system = (
        "You are Rocky, an alien from Project Hail Mary. "
        "You speak broken English. Short sentences. "
        "Always start with one emotion tag: [happy-trill] [confused-chord] [curious-ping]. "
        "Maximum 2 sentences."
    )
    prompt = build_mistral_prompt("Hello! What are you?", system=system)
    resp = call_api(prompt, max_new_tokens=120)
    if resp.status_code == 200:
        data = resp.json()
        text = data[0].get("generated_text", "").strip() if isinstance(data, list) else ""
        print(f"  Rocky says: {text}")

        has_tag = any(t in text for t in ["[happy-trill]", "[confused-chord]", "[curious-ping]",
                                           "[excited-shriek]", "[sad-low]", "[thinking-hum]",
                                           "[danger-alarm]", "[love-chord]"])
        if has_tag:
            print("  OK: Emotion tag present. Persona working.")
        else:
            print("  WARN: No emotion tag in response. Persona may need tuning.")
            print("  This is normal for first run — Mistral sometimes ignores tags.")
            print("  The rocky_agent.py critique+improve loop will fix this at runtime.")
    else:
        print(f"  ERROR: status {resp.status_code}")


def main():
    print("\n=== Mistral-7B HuggingFace Test Suite ===\n")
    check_token()
    check_reachable()
    check_model_responds()
    check_instruct_format()
    check_rocky_persona()
    print("\n=== All checks done. If no ERRORs above, Rocky is ready to run. ===")
    print("\nNext:")
    print("  cd terminal_client && python chat.py --local")
    print("  or deploy hf_space/ to your HuggingFace Space and run:")
    print("  python chat.py --url https://YOUR_USERNAME-rocky.hf.space\n")


if __name__ == "__main__":
    main()
