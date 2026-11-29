"""
Озвучка ролика по сценарию video/scenario.md (колонка «Голос за кадром») и длительности сцен.

  python video/scripts/voice.py          — синтез голосом ru-RU-SvetlanaNeural (edge-tts, нужен интернет)
  python video/scripts/voice.py --keep   — свои записи уже лежат в video/public/voice/NN.mp3: только пересчитать длительности
  VOICE=ru-RU-DmitryNeural python ...    — другой голос

Пишет video/public/voice/NN.mp3 и video/src/timing.json — по нему ролик раскладывает сцены.
"""

import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
VOICE_DIR = ROOT / "public" / "voice"
VOICE = os.environ.get("VOICE", "ru-RU-SvetlanaNeural")
RATE = os.environ.get("RATE", "+12%")


def lines() -> list[str]:
    rows = []
    for row in (ROOT / "scenario.md").read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if len(cells) == 4 and re.fullmatch(r"\d+", cells[0]):
            rows.append(cells[3])
    return rows


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True,
        text=True,
        check=True,
    )
    return float(out.stdout.strip())


def beats(path: Path) -> list[float]:
    """Начала фраз (после пауз) — по ним в кадре сменяются вопросы, нажимаются кнопки."""
    out = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(path), "-af", "silencedetect=n=-40dB:d=0.15", "-f", "null", "-"],
        capture_output=True,
        text=True,
    ).stderr
    ends = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", out)]
    total = duration(path)
    return [0.0] + [round(e, 2) for e in ends if 0.3 < e < total - 0.3]


async def synth(text: str, path: Path) -> None:
    import edge_tts

    for attempt in range(12):
        try:
            await edge_tts.Communicate(text, VOICE, rate=RATE).save(str(path))
            return
        except edge_tts.exceptions.NoAudioReceived:
            if attempt == 11:
                raise
            await asyncio.sleep(3)


def tighten(path: Path) -> None:
    """Паузы между фразами — не длиннее четверти секунды, тишина в начале и конце убрана: ролик динамичнее."""
    tmp = path.with_suffix(".tmp.mp3")
    path.replace(tmp)
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af",
            "silenceremove=start_periods=1:start_threshold=-45dB,"
            "silenceremove=stop_periods=-1:stop_duration=0.25:stop_threshold=-45dB:stop_silence=0.22",
            "-b:a", "128k", str(path),
        ],
        check=True,
    )
    tmp.unlink()


def main() -> None:
    keep = "--keep" in sys.argv
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    scenes = []
    for i, text in enumerate(lines(), start=1):
        path = VOICE_DIR / f"{i:02}.mp3"
        if not keep:
            asyncio.run(synth(text, path))
            tighten(path)
        scenes.append(
            {"n": i, "text": text, "seconds": round(duration(path), 2), "beats": beats(path)}
        )
        print(f"{i:02}  {scenes[-1]['seconds']:5.2f} c  {text}")
    (ROOT / "src" / "timing.json").write_text(
        json.dumps({"voice": "own" if keep else VOICE, "scenes": scenes}, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Всего голоса: {sum(s['seconds'] for s in scenes):.1f} c")


if __name__ == "__main__":
    main()
