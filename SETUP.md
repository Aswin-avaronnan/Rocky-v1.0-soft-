# Rocky V0.1 - Setup & Deploy Guide

## Quick Start (Terminal Testing)

### Option A: Anthropic API backend (recommended for dev)
```bash
# 1. Install deps
pip install httpx

# 2. Set your Anthropic API key
export ANTHROPIC_API_KEY=sk-ant-xxx

# 3. Run
cd rocky-v0.1/terminal_client
python chat.py --local
```

### Option B: HuggingFace Inference API (free, production path)
```bash
# 1. Install deps
pip install httpx

# 2. Get free HF token from https://huggingface.co/settings/tokens
export HF_TOKEN=hf_xxx

# 3. Run
cd rocky-v0.1/terminal_client
python chat.py --local
```

---

## Deploy to HuggingFace Space (Remote Mode)

```bash
# 1. Create a new Space at https://huggingface.co/new-space
#    - SDK: Gradio
#    - Name: rocky (or any name)

# 2. Clone your space
git clone https://huggingface.co/spaces/YOUR_USERNAME/rocky
cd rocky

# 3. Copy hf_space files into it
cp -r rocky-v0.1/hf_space/* .

# 4. Add your HF token as a Space secret:
#    Settings → Variables and Secrets → HF_TOKEN = hf_xxx

# 5. Push
git add .
git commit -m "Rocky V0.1"
git push

# 6. Run terminal client pointing to your space
python chat.py --url https://YOUR_USERNAME-rocky.hf.space
```

---

## File Structure

```
rocky-v0.1/
├── hf_space/                        # Deploy this to HuggingFace
│   ├── app.py                       # Gradio server + API
│   ├── rocky_agent.py               # Agent loop (HF Inference backend)
│   ├── rocky_agent_anthropic.py     # Agent loop (Anthropic backend, local dev)
│   ├── rocky_persona.py             # Persona, prompt, emotion tags
│   └── requirements.txt
│
└── terminal_client/
    ├── chat.py                      # Terminal UI
    └── requirements.txt
```

---

## Terminal Commands

| Command   | Action                                |
|-----------|---------------------------------------|
| `/reset`  | Start fresh conversation              |
| `/debug`  | Toggle agent step-by-step output      |
| `/emotion`| Show last emotion tag                 |
| `/facts`  | Show what Rocky remembers about you   |
| `/help`   | Show all commands                     |
| `/quit`   | Exit                                  |

---

## What's Next (V1 Roadmap)

- [ ] Raspberry Pi client with microphone input (Whisper STT)
- [ ] Text-to-speech with custom Rocky voice filter
- [ ] Emotion → audio tone generator (numpy sine waves)
- [ ] IR/color camera module + vision description
- [ ] 3D print model files for Rocky's body
- [ ] Servo control for movement reactions
- [ ] Persistent memory across sessions (SQLite)
