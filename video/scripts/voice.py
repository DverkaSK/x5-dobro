"""
Озвучка ролика: обработка записей и длительности сцен.

  python video/scripts/voice.py --from docs/media   — взять новые записи (имена любые: фраза узнаётся по последнему слову),
                                                      сложить исходники в video/voice-src/NN.wav и обработать
  python video/scripts/voice.py                     — заново обработать video/voice-src/NN.wav

Обработка: срез гула ниже 90 Гц, темп ×TEMPO без смены высоты, эквалайзер против «коробки», де-эссер,
тишина по краям убрана, паузы внутри — не длиннее PAUSE секунды, расширитель глушит «комнату», мягкая компрессия, все фразы — к одной громкости (-16 LUFS). Результат — video/public/voice/NN.wav.

Затем распознаёт речь (faster-whisper) и пишет video/src/timing.json: длительность каждой сцены
и «доли» — моменты, когда звучат опорные слова из ANCHORS. По ним в кадре появляются подписи и нажимаются кнопки.
"""

import json
import os
import re
import shutil
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC_DIR = ROOT / "voice-src"
VOICE_DIR = ROOT / "public" / "voice"
PAUSE = float(os.environ.get("PAUSE", "0.34"))
TEMPO = float(os.environ.get("TEMPO", "1.07"))  # голос из Fish Audio неспешный: чуть быстрее, высота та же
LUFS = -16

# Опорные слова сцен, по порядку: beat(n, i) в сценах — начало i-го слова отсюда (0 — начало фразы).
ANCHORS = {
    1: ["что", "хватит", "и"],
    3: ["отвечает", "шаг"],
    4: ["например"],
    6: ["один", "взяли", "нажали", "не"],
    7: ["карточка", "показали"],
    8: ["крупный", "тёмная"],
    9: ["а"],
    10: ["без", "даже"],
    11: ["сам"],
}


def lines() -> list[str]:
    rows = []
    for row in (ROOT / "scenario.md").read_text(encoding="utf-8").splitlines():
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        if len(cells) == 4 and re.fullmatch(r"\d+", cells[0]):
            rows.append(cells[3])
    return rows


def letters(s: str) -> str:
    return re.sub(r"[^а-яё]", "", s.lower().replace("ё", "е"))


def run(*args: str) -> str:
    return subprocess.run(args, capture_output=True, text=True, encoding="utf-8", check=True).stderr


def duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def import_from(folder: Path, texts: list[str]) -> None:
    """Имена файлов из генератора обрезаны посередине, но конец фразы в них виден: по нему и узнаём номер."""
    SRC_DIR.mkdir(parents=True, exist_ok=True)
    ends = {i: letters(t) for i, t in enumerate(texts, start=1)}
    for f in sorted(folder.iterdir()):
        if f.suffix.lower() not in (".wav", ".mp3", ".flac"):
            continue
        tail = letters(f.stem)[-4:]
        hits = [i for i, e in ends.items() if tail and e.endswith(tail)]
        if len(hits) != 1:
            continue
        dest = SRC_DIR / f"{hits[0]:02}.wav"
        if dest.exists() and f.suffix.lower() != ".wav":
            continue  # wav предпочтительнее mp3 того же дубля
        run("ffmpeg", "-v", "error", "-y", "-i", str(f), str(dest))
        print(f"{f.name}  →  voice-src/{dest.name}")


def process(src: Path, dest: Path) -> None:
    edges = (
        # Темп — atempo (WSOLA): на речи чище фазового вокодера, который давал «трубный» призвук.
        f"highpass=f=90,atempo={TEMPO},"
        # Тембр «как в студии»: у голоса Fish Audio завышена низкая середина — отсюда «коробка» и «ведро».
        "equalizer=f=320:t=q:w=1.2:g=-4.5,equalizer=f=180:t=q:w=1:g=-2,"
        "equalizer=f=3200:t=q:w=1.5:g=1.5,highshelf=f=7000:g=3,deesser=i=0.4,"
        "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,"
        "areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse,"
        f"silenceremove=stop_periods=-1:stop_duration={PAUSE + 0.06}:stop_threshold=-45dB:stop_silence={PAUSE},"
        # В записи вшита «комната» (хвост после слова ~200 мс): расширитель глушит хвосты до ~100 мс, как у сухой записи.
        "agate=threshold=0.015:ratio=3:range=0.2:attack=3:release=50:knee=3,"
        "acompressor=threshold=-20dB:ratio=2:attack=10:release=120"
    )
    stats = run(
        "ffmpeg", "-hide_banner", "-i", str(src), "-af",
        f"{edges},loudnorm=I={LUFS}:TP=-1.5:LRA=7:print_format=json", "-f", "null", "-",
    )
    m = json.loads(re.findall(r"\{[^{}]*\}", stats)[-1])
    run(
        "ffmpeg", "-v", "error", "-y", "-i", str(src), "-af",
        f"{edges},loudnorm=I={LUFS}:TP=-1.5:LRA=7:linear=true"
        f":measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
        f":measured_thresh={m['input_thresh']}:offset={m['target_offset']},aresample=48000",
        "-c:a", "pcm_s16le", str(dest),
    )


def words(paths: list[Path]) -> list[list[tuple[str, float]]]:
    from faster_whisper import WhisperModel

    model = WhisperModel("medium", device="cpu", compute_type="int8")
    result = []
    for p in paths:
        segs, _ = model.transcribe(str(p), language="ru", word_timestamps=True, beam_size=5)
        result.append([(letters(w.word), round(float(w.start), 2)) for s in segs for w in s.words])
    return result


def beats(n: int, ws: list[tuple[str, float]]) -> list[float]:
    found, pos = [0.0], 0
    for anchor in ANCHORS.get(n, []):
        a = letters(anchor)
        # распознавание иногда искажает слово («выказали» вместо «показали») — хватит похожего
        while pos < len(ws) and not (ws[pos][0] == a or (len(a) > 3 and SequenceMatcher(None, ws[pos][0], a).ratio() >= 0.7)):
            pos += 1
        if pos == len(ws):
            sys.exit(f"Сцена {n}: не нашёл в записи слово «{anchor}» — проверьте ANCHORS")
        found.append(ws[pos][1])
        pos += 1
    return found


def main() -> None:
    texts = lines()
    if "--from" in sys.argv:
        import_from(Path(sys.argv[sys.argv.index("--from") + 1]), texts)
    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    paths = []
    for i in range(1, len(texts) + 1):
        src, dest = SRC_DIR / f"{i:02}.wav", VOICE_DIR / f"{i:02}.wav"
        if not src.exists():
            sys.exit(f"Нет записи {src}")
        process(src, dest)
        (VOICE_DIR / f"{i:02}.mp3").unlink(missing_ok=True)
        paths.append(dest)
    scenes = []
    for i, (p, ws) in enumerate(zip(paths, words(paths)), start=1):
        scenes.append({"n": i, "text": texts[i - 1], "seconds": round(duration(p), 2), "beats": beats(i, ws)})
        print(f"{i:02}  {scenes[-1]['seconds']:5.2f} c  доли {scenes[-1]['beats']}  {texts[i - 1]}")
    (ROOT / "src" / "timing.json").write_text(
        json.dumps({"scenes": scenes}, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(f"Всего голоса: {sum(s['seconds'] for s in scenes):.1f} c")


if __name__ == "__main__":
    shutil.which("ffmpeg") or sys.exit("Нужен ffmpeg")
    main()
