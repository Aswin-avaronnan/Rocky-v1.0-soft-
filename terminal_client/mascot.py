"""
Rocky Mascot - ASCII Art and Animations
High-quality, movie-inspired Rocky with 5-fold symmetry.
Uses 256-color ANSI for stone texture and green gel splotches.
"""

import time
import sys

# ── ANSI COLORS (256-color) ──────────────────────────────────────────────────
RESET       = "\033[0m"
BOLD        = "\033[1m"
STONE_BASE  = "\033[38;5;242m"  # Gray rock
STONE_DARK  = "\033[38;5;238m"  # Darker crevices
BROWN_HINT  = "\033[38;5;94m"   # Warm mineral
GEL_GREEN   = "\033[38;5;46m"   # The movie's green splotches
GEL_DIM     = "\033[38;5;22m"   # Darker green

# ── MASCOT ASSETS ────────────────────────────────────────────────────────────

# Base structure of Rocky (Radial 5-legged silhouette)
# Using symbols to denote where colors go:
#  @ = Emotion Glow
#  # = Stone Base
#  % = Stone Dark
#  $ = Brown Hint
#  & = Green Gel

ROCKY_ASCII = r"""
             _____
          _./  %  \._
        .'  #  $  &  '.
       /  %  _____  #  \
    _./  #  / @ @ \  $  \._
  .'  &  $ | @ @ @ | #  %  '.
 /  #  ___  \ @ @ /  ___  &  \
|  $  /   \  '---'  /   \  #  |
 \_&_/     \_______/     \_$_/
   #         $   #         &
"""

def colorize_mascot(ascii_art: str, emotion_color: str = RESET) -> str:
    """Apply the movie color palette and emotion glow to the ASCII template."""
    lines = []
    for line in ascii_art.splitlines():
        if not line.strip():
            lines.append("")
            continue
        
        colored_line = ""
        for char in line:
            if char == '@':
                colored_line += f"{emotion_color}{BOLD}#{RESET}"
            elif char == '#':
                colored_line += f"{STONE_BASE}#{RESET}"
            elif char == '%':
                colored_line += f"{STONE_DARK}#{RESET}"
            elif char == '$':
                colored_line += f"{BROWN_HINT}#{RESET}"
            elif char == '&':
                colored_line += f"{GEL_GREEN}*{RESET}"
            elif char in ['/', '\\', '_', '.', "'", '|', '-']:
                colored_line += f"{STONE_DARK}{char}{RESET}"
            else:
                colored_line += char
        lines.append(colored_line)
    return "\n".join(lines)

# ── THINKING ANIMATION ───────────────────────────────────────────────────────

def get_thinking_frame(frame: int, emotion_color: str = RESET) -> str:
    """Returns a 'vibrating' Rocky for the thinking state."""
    # Subtle shift in the center glow and splotches
    glow_chars = ["*", "o", "+", " "]
    center = glow_chars[frame % len(glow_chars)]
    
    # We'll just use a slightly modified version of the main ASCII for the pulse
    pulsing_ascii = ROCKY_ASCII.replace("@", center)
    return colorize_mascot(pulsing_ascii, emotion_color)

def print_thinking(stop_event, emotion_color: str = STONE_BASE):
    """Animated thinking printed to terminal. To be run in a thread or loop."""
    frame = 0
    while not stop_event.is_set():
        sys.stdout.write("\033[H\033[J") # Clear screen or use a fixed area
        # For simplicity in this first version, we'll just use the line-based clear
        # But for a true "Claude Code" feel, we might want a fixed UI block.
        frame += 1
        time.sleep(0.1)

# ── FINAL RENDERED MASCOT ─────────────────────────────────────────────────────

def get_mascot_with_speech(text: str, emotion_color: str, emotion_tag: str):
    """
    Returns Rocky mascot on the left and speech on the right.
    Sidecar layout.
    """
    mascot_lines = colorize_mascot(ROCKY_ASCII, emotion_color).splitlines()
    # Remove leading empty line if any
    if not mascot_lines[0].strip(): mascot_lines.pop(0)
    
    # Wrap text to fit next to mascot
    import textwrap
    wrapped_text = textwrap.wrap(text, width=50)
    
    # Header with name and emotion
    header = f"{emotion_color}{BOLD}Rocky {RESET}{STONE_DARK}({emotion_tag}){RESET}"
    
    output = ["", header]
    
    max_lines = max(len(mascot_lines), len(wrapped_text))
    
    for i in range(max_lines):
        m_line = mascot_lines[i] if i < len(mascot_lines) else " " * 30
        t_line = wrapped_text[i] if i < len(wrapped_text) else ""
        output.append(f"{m_line}   {t_line}")
        
    output.append("")
    return "\n".join(output)
