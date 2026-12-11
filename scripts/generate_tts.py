#!/usr/bin/env python3
"""Generate narration audio, word-level VTT and scene timings with edge-tts."""
import argparse
import asyncio
import json
import os
import sys
import time

import edge_tts

TICKS_PER_SECOND = 10_000_000


def format_vtt_time(ticks: int) -> str:
    total_ms = int(round(ticks / 10_000))
    ms = total_ms % 1000
    total_s = total_ms // 1000
    s = total_s % 60
    m = (total_s // 60) % 60
    h = total_s // 3600
    return f"{h:02d}:{m:02d}:{s:02d}.{ms:03d}"


def build_vtt(words):
    lines = ["WEBVTT", ""]
    for index, word in enumerate(words, start=1):
        start = int(word["offset"])
        end = start + int(word["duration"])
        text = str(word["text"]).replace("\n", " ").strip()
        lines.append(str(index))
        lines.append(f"{format_vtt_time(start)} --> {format_vtt_time(end)}")
        lines.append(text)
        lines.append("")
    return "\n".join(lines)


def distribute_scene_timings(scenes, words, total_duration_ticks):
    """Map word boundaries onto scenes so every scene gets a real start/end."""
    word_counts = [max(1, len(str(scene.get("narration", "")).split())) for scene in scenes]
    if words:
        per_scene = []
        cursor = 0
        for count in word_counts:
            chunk = words[cursor:cursor + count]
            cursor += count
            if chunk:
                start = int(chunk[0]["offset"])
                end = int(chunk[-1]["offset"]) + int(chunk[-1]["duration"])
            else:
                start = end = 0
            per_scene.append((start, end))
        last_end = int(words[-1]["offset"]) + int(words[-1]["duration"])
        # Stretch the final scene to the true audio length.
        s, _ = per_scene[-1]
        per_scene[-1] = (s, max(last_end, s + 1))
    else:
        per_scene = []
        cursor = 0.0
        for count in word_counts:
            span = total_duration_ticks * (count / sum(word_counts))
            per_scene.append((int(cursor), int(cursor + span)))
            cursor += span

    result = []
    for scene, (start, end) in zip(scenes, per_scene):
        duration = max(0.4, (end - start) / TICKS_PER_SECOND)
        item = dict(scene)
        item["start"] = round(start / TICKS_PER_SECOND, 3)
        item["duration"] = round(duration, 3)
        result.append(item)
    return result


async def synthesize(text, voice, rate, pitch):
    communicate = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
    audio = bytearray()
    boundaries = []
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio.extend(chunk["data"])
        elif chunk["type"] in ("WordBoundary", "SentenceBoundary"):
            boundaries.append({
                "type": chunk["type"],
                "text": chunk.get("text", ""),
                "offset": chunk.get("offset", 0),
                "duration": chunk.get("duration", 0),
            })
    return bytes(audio), boundaries


def expand_words(boundaries):
    """edge-tts 7.4 emits sentence boundaries; split them into estimated word timings."""
    if not boundaries:
        return []
    if any(item["type"] == "WordBoundary" for item in boundaries):
        return [
            {"text": item["text"], "offset": int(item["offset"]), "duration": int(item["duration"])}
            for item in boundaries
            if item["type"] == "WordBoundary" and str(item["text"]).strip()
        ]

    words = []
    for item in boundaries:
        tokens = str(item["text"]).split()
        if not tokens:
            continue
        total_chars = sum(len(token) for token in tokens) or 1
        cursor = int(item["offset"])
        for token in tokens:
            span = max(1, int(int(item["duration"]) * len(token) / total_chars))
            words.append({"text": token, "offset": cursor, "duration": span})
            cursor += span
    return words


def synthesize_with_retry(text, voice, rate, pitch, attempts=3):
    """edge-tts sering gagal sesaat (koneksi ditutup); ulangi beberapa kali."""
    last_error = None
    for attempt in range(1, attempts + 1):
        try:
            audio, boundaries = asyncio.run(synthesize(text, voice, rate, pitch))
            if audio:
                return audio, boundaries
            last_error = RuntimeError("edge-tts returned no audio")
        except Exception as error:  # noqa: BLE001 - variasi error jaringan edge-tts
            last_error = error
        if attempt < attempts:
            time.sleep(2 * attempt)
    raise last_error


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--text-file", required=True)
    parser.add_argument("--scenes-file", required=True)
    parser.add_argument("--out-dir", required=True)
    parser.add_argument("--voice", default="id-ID-ArdiNeural")
    parser.add_argument("--rate", default="+0%")
    parser.add_argument("--pitch", default="+0Hz")
    args = parser.parse_args()

    with open(args.text_file, "r", encoding="utf-8") as handle:
        text = handle.read().strip()
    with open(args.scenes_file, "r", encoding="utf-8") as handle:
        scenes = json.load(handle)

    if not text:
        print(json.dumps({"error": "Narration text is empty"}))
        sys.exit(2)

    try:
        audio, boundaries = synthesize_with_retry(text, args.voice, args.rate, args.pitch)
    except Exception as error:  # noqa: BLE001
        print(json.dumps({"error": f"edge-tts gagal setelah 3 percobaan: {error}"}))
        sys.exit(4)
    words = expand_words(boundaries)
    if not audio:
        print(json.dumps({"error": "edge-tts returned no audio"}))
        sys.exit(3)

    os.makedirs(args.out_dir, exist_ok=True)
    mp3_path = os.path.join(args.out_dir, "narasi.mp3")
    vtt_path = os.path.join(args.out_dir, "narasi.vtt")
    scenes_path = os.path.join(args.out_dir, "scenes.json")

    with open(mp3_path, "wb") as handle:
        handle.write(audio)
    with open(vtt_path, "w", encoding="utf-8") as handle:
        handle.write(build_vtt(words))

    total_ticks = int(words[-1]["offset"]) + int(words[-1]["duration"]) if words else 0
    timed_scenes = distribute_scene_timings(scenes, words, total_ticks)
    with open(scenes_path, "w", encoding="utf-8") as handle:
        json.dump(timed_scenes, handle, ensure_ascii=False, indent=2)

    print(json.dumps({
        "mp3": mp3_path,
        "vtt": vtt_path,
        "scenes": scenes_path,
        "words": len(words),
        "duration": round(total_ticks / TICKS_PER_SECOND, 3),
    }))


if __name__ == "__main__":
    main()
