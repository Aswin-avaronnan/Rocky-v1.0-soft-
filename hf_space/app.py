"""
Rocky HuggingFace Space - Gradio API backend.
Exposes /api/predict endpoint consumed by terminal client and (later) Pi.
"""

import json
import gradio as gr
from rocky_agent import RockyAgent


# One agent per session (Gradio handles this via state)
def create_agent():
    return RockyAgent()


def chat(human_input: str, history: list, agent_state: dict) -> tuple:
    """
    Gradio chat function.
    Returns: (response_text, updated_history, updated_agent_state)
    """
    # Reconstruct agent from serialized state
    agent = RockyAgent()
    if agent_state:
        agent.history = agent_state.get("history", [])
        agent.message_count = agent_state.get("message_count", 0)
        agent.human_facts = agent_state.get("human_facts", [])

    result = agent.respond(human_input)

    # Serialize agent state back
    new_state = {
        "history": agent.history,
        "message_count": agent.message_count,
        "human_facts": agent.human_facts,
    }

    response_text = result["response"]
    history = history or []
    history.append([human_input, response_text])

    # Debug info (shown in console, not to user)
    print("\n[DEBUG STEPS]")
    for step in result["steps"]:
        print(f"  {step}")
    print(f"[EMOTION] {result['emotion']}")
    print()

    return response_text, history, new_state


def reset_chat(agent_state: dict) -> tuple:
    return [], {}, "Rocky reset. New conversation started."


# ── Gradio UI (minimal - mainly used as API) ──────────────────────────────────
with gr.Blocks(title="Rocky - Project Hail Mary AI") as demo:
    gr.Markdown("# Rocky 🪨 - Eridian Science Officer\n*Project Hail Mary AI Agent*")

    agent_state = gr.State({})

    with gr.Row():
        with gr.Column():
            chatbot = gr.Chatbot(height=400, label="Conversation")
            with gr.Row():
                txt_input = gr.Textbox(
                    placeholder="Talk to Rocky...",
                    label="You",
                    scale=4,
                )
                submit_btn = gr.Button("Send", scale=1, variant="primary")

            reset_btn = gr.Button("Reset Conversation", variant="secondary")
            status = gr.Textbox(label="Status", interactive=False)

    # Wire up
    def on_submit(human_input, history, state):
        if not human_input.strip():
            return "", history, state
        response, new_history, new_state = chat(human_input, history, state)
        return "", new_history, new_state

    submit_btn.click(
        on_submit,
        inputs=[txt_input, chatbot, agent_state],
        outputs=[txt_input, chatbot, agent_state],
    )
    txt_input.submit(
        on_submit,
        inputs=[txt_input, chatbot, agent_state],
        outputs=[txt_input, chatbot, agent_state],
    )
    reset_btn.click(
        reset_chat,
        inputs=[agent_state],
        outputs=[chatbot, agent_state, status],
    )

    gr.Markdown("""
    ### API Usage
    This Space also exposes a REST API. POST to `/api/predict`:
    ```json
    {"data": ["your message here", [], {}]}
    ```
    Response: `{"data": ["rocky_response", updated_history, updated_state]}`
    """)


if __name__ == "__main__":
    demo.launch(server_name="0.0.0.0", server_port=7860)
