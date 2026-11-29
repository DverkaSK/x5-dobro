"""
Сведение после рендера: громкость ролика — −14 LUFS, пики — не выше −1 dBTP (норма YouTube и браузерных плееров).
Видео не перекодируется, только звук.

  python video/scripts/master.py   — out/raw.mp4 → out/yasnaya-pokupka.mp4 и docs/media/yasnaya-pokupka.mp4
"""

import json
import re
import shutil
import sys
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "out" / "raw.mp4"
OUT = ROOT / "out" / "yasnaya-pokupka.mp4"
TARGET = "I=-14:TP=-1:LRA=11"


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    stats = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(RAW), "-af", f"loudnorm={TARGET}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", check=True,
    ).stderr
    m = json.loads(re.findall(r"\{[^{}]*\}", stats)[-1])
    subprocess.run(
        [
            "ffmpeg", "-v", "error", "-y", "-i", str(RAW), "-c:v", "copy", "-af",
            f"loudnorm={TARGET}:linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
            f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},"
            "aresample=48000",
            "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(OUT),
        ],
        check=True,
    )
    shutil.copy(OUT, ROOT.parent / "docs" / "media" / OUT.name)
    print(f"Было {m['input_i']} LUFS, пик {m['input_tp']} dBTP, стало -14 LUFS. Готово: {OUT}")


if __name__ == "__main__":
    main()
