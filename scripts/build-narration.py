#!/usr/bin/env python
"""Synthesise Atlas of Ages narration with free Edge-TTS.

Voices the NPCs a pilgrim actually meets plus every codex entry, so the world
speaks. No key, no account, no license - same source as The Divine Quest.

Run from the repo root:
    python scripts/build-narration.py
    python scripts/build-narration.py --force
    python scripts/build-narration.py --voice en-US-GuyNeural
    python scripts/build-narration.py --only keeper,paul,codex

Each clip is one chunk of text: a dialogue line, or a codex paragraph.
"""
from __future__ import annotations

import argparse
import asyncio
import json
import re
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
VOICE_DIR = ROOT / "assets" / "vendor" / "voice"
MANIFEST = VOICE_DIR / "manifest.json"

# A warm, measured voice for a narrative about redemption history.
DEFAULT_VOICE = "en-GB-RyanNeural"
RATE = "-6%"
PITCH = "-2Hz"

# NPCs are voiced with a distinct character voice per era so the world does not
# sound like one person muttering at you.
VOICES = {
    "keeper": "en-GB-RyanNeural",
    "miriam": "en-GB-LibbyNeural",
    "peter": "en-GB-RyanNeural",
    "guide": "en-US-GuyNeural",
    "scribe": "en-GB-ThomasNeural",
    "athanasius": "en-GB-ThomasNeural",
    "luther": "en-GB-RyanNeural",
    "stephen": "en-GB-LibbyNeural",
    "mary": "en-GB-SoniaNeural",
    "paul": "en-GB-ThomasNeural",
    "john1": "en-GB-ThomasNeural",
}


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "_", s.lower()).strip("_")[:48] or "clip"


def load_content() -> str:
    return (ROOT / "js" / "content.js").read_text(encoding="utf-8")


def collect(src: str):
    """Yield (key, text, voice) for every statable line."""
    out = []

    # NPC dialogue lines
    for m in re.finditer(
        r"\{ id: '([a-z0-9_]+)', x: \d+, y: \d+, name: '([^']*)', emoji: '[^']*', color: '[^']*',\s*lines: \[([^\]]*)\]",
        src,
    ):
        nid, name, body = m.group(1), m.group(2), m.group(3)
        lines = re.findall(r"'((?:[^'\\]|\\.)*)'", body)
        voice = VOICES.get(nid, DEFAULT_VOICE)
        for i, line in enumerate(lines):
            out.append((f"npc_{nid}_{i}", name + ": " + line, voice))

    # Codex entries: title + text
    for m in re.finditer(r"codex: \{ title: '([^']*)', text: '([^']*)'(?:, source: '([^']*)')?", src):
        title, text, source = m.group(1), m.group(2), m.group(3) or ""
        key = "codex_" + slug(title)
        # A codex paragraph is short; voice whole. Keep under ~340 chars so the
        # clip stays a beat rather than a sermon.
        out.append((key, f"{title}. {text}", DEFAULT_VOICE))
        del source

    # Intro Chronicler: lives in game.js (synthetic NPC), not content.js.
    game_src = (ROOT / "js" / "game.js").read_text(encoding="utf-8")
    for m in re.finditer(
        r"\{ id: 'chronicler', name: 'The Chronicler'[^}]*\},\s*\[([^\]]*)\]",
        game_src,
        re.S,
    ):
        for i, line in enumerate(re.findall(r"'((?:[^'\\]|\\.)*)'", m.group(1))):
            out.append((f"npc_chronicler_{i}", "The Chronicler: " + line, DEFAULT_VOICE))

    # Codex entries built inside game.js (trial rewards) — content.js misses them.
    for m in re.finditer(r"const \w+ = \{ title: '([^']*)', text: '([^']*)'", game_src):
        title, text = m.group(1), m.group(2)
        out.append((f"codex_{slug(title)}", f"{title}. {text}", DEFAULT_VOICE))

    # Era titles: one short spoken title per era (content.js: id/name/sub).
    for m in re.finditer(r"id: '([a-z-]+)', name: '([^']*)', sub: '([^']*)'", src):
        eid, name, sub = m.group(1), m.group(2), m.group(3)
        out.append((f"era_{eid}", f"{name}. {sub}", DEFAULT_VOICE))

    return out


async def synth(text: str, out: Path, voice: str) -> None:
    await edge_tts.Communicate(text, voice, rate=RATE, pitch=PITCH).save(str(out))


async def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default=DEFAULT_VOICE)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", default="", help="comma-separated id substrings")
    args = ap.parse_args()

    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    src = load_content()
    items = collect(src)
    if args.only:
        want = [w.strip() for w in args.only.split(",") if w.strip()]
        items = [it for it in items if any(w in it[0] for w in want)]

    existing = {}
    if MANIFEST.exists():
        try:
            existing = json.loads(MANIFEST.read_text(encoding="utf-8")).get("clips", {})
        except Exception:
            existing = {}

    manifest = {"voice": args.voice, "rate": RATE, "pitch": PITCH, "clips": dict(existing)}
    made = skipped = failed = 0

    for key, text, voice in items:
        text = re.sub(r"\s+", " ", text).strip()
        text = text[:360]
        if not text:
            continue
        out = VOICE_DIR / f"{key}.mp3"
        if out.exists() and not args.force:
            skipped += 1
        else:
            try:
                await synth(text, out, voice)
                made += 1
            except Exception as e:
                print(f"  ! {key}: {e}", file=sys.stderr)
                failed += 1
                continue
        manifest["clips"][key] = {
            "file": f"assets/vendor/voice/{key}.mp3",
            "text": text,
            "voice": voice,
        }

    MANIFEST.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"narration: {made} rendered, {skipped} already present, {failed} failed")
    print(f"manifest: {len(manifest['clips'])} clips -> assets/vendor/voice/manifest.json")

    # Mirror the clips into a tiny JS module so the game can read the manifest
    # offline without a fetch (same pattern as Divine's voice-manifest.js).
    js = (
        "/* Generated by scripts/build-narration.py — do not edit by hand. */\n"
        "window.ATLAS_VOICE_MANIFEST = "
        + json.dumps(manifest, indent=2, ensure_ascii=False, sort_keys=True)
        + ";\n"
    )
    (ROOT / "voice-manifest.js").write_text(js, encoding="utf-8")
    print(f"voice-manifest.js: {len(manifest['clips'])} clips (offline, no fetch)")
    return 0 if failed == 0 else 2


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))