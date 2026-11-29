"""
Музыка под ролик: трек подрезается по тактам так, чтобы подъём совпал с названием (сцена 3),
а родная концовка трека — с финалом.

  python video/scripts/music.py

Трек: Mixkit «Curiosity» (https://mixkit.co/free-stock-music/, Mixkit Stock Music Free License —
можно в роликах, в том числе коммерческих, без указания автора). Скачивается в video/music-src/.

Пишет video/public/music.wav и video/src/music.json (длина — по ней продлевается финальный кадр).
Сетка тактов посчитана librosa по треку: доля 0,747 с (80,7 BPM), такт — 4 доли, подъём — на 12,03 с.
"""

import json
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
URL = "https://assets.mixkit.co/music/480/480.mp3"
SRC = ROOT / "music-src" / "curiosity-480.mp3"

LIFT = 12.03  # сильная доля, где в треке вступает ритм
BAR = 4 * 0.747
END = 99.75  # последний звук трека
EXTRA_INTRO_BARS = 1  # ещё такт тихого вступления: подъём ложится на появление названия
CUT_AFTER_BARS = 8  # сколько тактов после подъёма играть до склейки
JUMP_BARS = 10  # сколько тактов выкинуть из середины
LEAD = 0.03  # резать чуть раньше сильной доли, чтобы не срезать атаку
FADE = 0.02


def scene_start(n: int) -> float:
    timing = json.loads((ROOT / "src" / "timing.json").read_text(encoding="utf-8"))
    frames = 0
    for s in timing["scenes"][: n - 1]:
        frames += int(np.ceil(s["seconds"] * 30)) + 6 + 18 - 10  # VOICE_DELAY + TAIL - TRANSITION (src/kit.tsx)
    return frames / 30


def main() -> None:
    if not SRC.exists():
        SRC.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(URL, headers={"User-Agent": "Mozilla/5.0"})
        SRC.write_bytes(urllib.request.urlopen(req).read())
    wav = SRC.with_suffix(".wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(SRC), "-ar", "48000", str(wav)], check=True)
    y, sr = sf.read(wav)
    wav.unlink()

    def part(a: float, b: float) -> np.ndarray:
        seg = y[int(a * sr) : int(b * sr)].copy()
        n = int(FADE * sr)
        ramp = np.linspace(0, 1, n)[:, None]
        seg[:n] *= ramp
        seg[-n:] *= ramp[::-1]
        return seg

    title = scene_start(3)
    lift_out = LIFT + EXTRA_INTRO_BARS * BAR
    start = max(0.0, lift_out - title)  # подъём — ровно в кадр с названием
    cut = LIFT + CUT_AFTER_BARS * BAR - LEAD
    resume = cut + JUMP_BARS * BAR
    pieces = [
        part(start, LIFT - LEAD),
        part(LIFT - EXTRA_INTRO_BARS * BAR - LEAD, LIFT - LEAD),
        part(LIFT - LEAD, cut),
        part(resume, END),
    ]
    out = np.concatenate(pieces)
    sf.write(ROOT / "public" / "music.wav", out, sr, subtype="PCM_16")
    seconds = round(len(out) / sr, 2)
    (ROOT / "src" / "music.json").write_text(json.dumps({"seconds": seconds}) + "\n", encoding="utf-8")
    print(f"Музыка {seconds} c: подъём на {lift_out - start:.2f} c (название — {title:.2f} c), "
          f"склейка на {cut - start + EXTRA_INTRO_BARS * BAR:.2f} c")


if __name__ == "__main__":
    main()
