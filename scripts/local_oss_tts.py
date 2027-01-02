#!/usr/bin/env python3
"""
local_oss_tts.py — Açık Kaynak Sinir Ağı Türkçe TTS (Piper VITS tr_TR-fahrettin-medium)
+ faster-whisper kelime hizalama + story_beats.json / captions.js / index.html tam senkronu.
"""
import argparse
import json
import math
import re
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from piper_tts import PiperVoice, SynthesisConfig

VOICE_BASE_URL = (
    "https://huggingface.co/rhasspy/piper-voices/resolve/main/tr/tr_TR/dfki/medium"
)
MODEL_NAME = "tr_TR-dfki-medium.onnx"
CONFIG_NAME = "tr_TR-dfki-medium.onnx.json"


def run_ffmpeg(args: list[str]) -> None:
    res = subprocess.run(["ffmpeg", "-y", "-v", "error", *args], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg hatası: {res.stderr}")


def ensure_piper_model(cache_dir: Path) -> tuple[Path, Path]:
    cache_dir.mkdir(parents=True, exist_ok=True)
    model_path = cache_dir / MODEL_NAME
    cfg_path = cache_dir / CONFIG_NAME
    for fname, dest in [(MODEL_NAME, model_path), (CONFIG_NAME, cfg_path)]:
        if not dest.exists():
            url = f"{VOICE_BASE_URL}/{fname}"
            print(f"Açık kaynak Türkçe VITS modeli indiriliyor: {fname}")
            urllib.request.urlretrieve(url, dest)
    return model_path, cfg_path


def trim_silence(audio: np.ndarray, sr: int, threshold: float = 0.010, pad_sec: float = 0.04) -> np.ndarray:
    idx = np.where(np.abs(audio) > threshold)[0]
    if len(idx) == 0:
        return audio
    pad = int(sr * pad_sec)
    return audio[max(0, int(idx[0]) - pad) : min(len(audio), int(idx[-1]) + pad)]


def normalize_rms(audio: np.ndarray, target_rms: float = 0.12) -> np.ndarray:
    rms = float(np.sqrt(np.mean(audio.astype(np.float64) ** 2)) + 1e-8)
    gain = min(4.0, target_rms / rms)
    out = audio * gain
    peak = float(np.max(np.abs(out)) + 1e-8)
    if peak > 0.94:
        out = out * (0.94 / peak)
    return out.astype(np.float32)


def synth_piper_beat(voice: PiperVoice, text: str, length_scale: float = 1.06) -> tuple[np.ndarray, int]:
    syn_cfg = SynthesisConfig(
        length_scale=length_scale,
        noise_scale=0.58,
        noise_w_scale=0.72,
    )
    chunks = []
    sr = voice.config.sample_rate
    for chunk in voice.synthesize(text, syn_config=syn_cfg):
        arr = np.asarray(chunk.audio_float_array, dtype=np.float32)
        chunks.append(arr)
    if not chunks:
        return np.zeros(int(sr * 0.5), dtype=np.float32), sr
    audio = np.concatenate(chunks)
    audio = trim_silence(audio, sr)
    audio = normalize_rms(audio)
    return audio, sr


def align_words(beats: list[dict], beat_ranges: list[tuple[float, float]], voice_wav: Path) -> tuple[list[dict], float | None]:
    whisper_words: list[tuple[float, float, str]] = []
    try:
        from faster_whisper import WhisperModel

        print("faster-whisper (small, CPU int8) ile kelime zaman damgaları çıkarılıyor...")
        wmodel = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=4)
        segments, _ = wmodel.transcribe(str(voice_wav), language="tr", word_timestamps=True, vad_filter=False)
        for seg in segments:
            if not seg.words:
                continue
            for w in seg.words:
                whisper_words.append((float(w.start), float(w.end), w.word.strip()))
        print(f"  Whisper hizalama tamam: {len(whisper_words)} kelime tespit edildi.")
    except Exception as exc:
        print(f"  Uyarı: Whisper atlandı ({exc}); hece-ağırlıklı hizalama kullanılacak.")

    captions: list[dict] = []
    quote_start_s3: float | None = None

    for beat, (b_start, b_end) in zip(beats, beat_ranges):
        script_words = beat["text"].split()
        if not script_words:
            continue

        local_w = [
            (max(b_start, s), min(b_end, e), txt)
            for (s, e, txt) in whisper_words
            if (s + e) * 0.5 >= b_start - 0.12 and (s + e) * 0.5 <= b_end + 0.12
        ]

        word_spans: list[tuple[float, float, str]] = []
        if len(local_w) == len(script_words):
            for (s, e, _), sw in zip(local_w, script_words):
                word_spans.append((s, max(s + 0.08, e), sw))
        else:
            win_start = local_w[0][0] if local_w else b_start
            win_end = local_w[-1][1] if local_w else b_end
            if win_end - win_start < (b_end - b_start) * 0.55:
                win_start, win_end = b_start, b_end
            weights = [
                max(2, len(re.sub(r"[^\wçğıöşüÇĞİÖŞÜ]", "", w)))
                + (1.9 if w[-1] in ".?!;" else 0.7 if w[-1] == "," else 0.0)
                for w in script_words
            ]
            total_w = sum(weights)
            cur = win_start
            span_dur = max(0.3, win_end - win_start)
            for sw, wt in zip(script_words, weights):
                nxt = cur + span_dur * (wt / total_w)
                word_spans.append((cur, nxt, sw))
                cur = nxt

        q_word = beat.get("quoteStartWord")
        if q_word:
            for s, _, sw in word_spans:
                if sw.lower().startswith(q_word.lower()):
                    quote_start_s3 = round(s, 3)
                    break

        i = 0
        while i < len(word_spans):
            s0, e0, w0 = word_spans[i]
            if i + 1 < len(word_spans):
                s1, e1, w1 = word_spans[i + 1]
                combined = f"{w0} {w1}"
                if w0[-1] not in ".?!;:" and len(combined) <= 18:
                    captions.append({"start": round(s0, 3), "end": round(e1, 3), "text": combined})
                    i += 2
                    continue
            captions.append({"start": round(s0, 3), "end": round(e0, 3), "text": w0})
            i += 1

    return captions, quote_start_s3


def update_index_html(project_dir: Path, shot_times: list[float], total_duration: float) -> None:
    html_path = project_dir / "index.html"
    html = html_path.read_text(encoding="utf-8")
    t0, t1, t2, t3, t4, t5, t6 = shot_times

    html = re.sub(r'data-duration="[\d.]+"(\s+data-width="1080")', f'data-duration="{total_duration:.2f}"\\1', html)
    html = re.sub(r'(_d:\s*)[\d.]+', f'\\g<1>{total_duration:.2f}', html)
    html = re.sub(r'(id="bgm"[^>]*data-duration=")[\d.]+(")', f'\\g<1>{total_duration:.2f}\\2', html)

    d_office = min(5.90, max(0.5, t1 - t0))
    span_r1 = max(0.5, t3 - t1)
    r1a_d = min(5.80, span_r1)
    r1b_s = t1 + max(0.1, min(5.55, span_r1 * 0.34))
    r1b_d = min(5.80, max(0.4, t3 - r1b_s))
    r1c_s = min(t3 - 0.5, r1b_s + 5.55)
    r1c_d = min(5.80, max(0.4, t3 - r1c_s))

    span_r2 = max(0.5, t5 - t4)
    r2a_d = min(5.80, span_r2)
    r2b_s = min(t5 - 0.5, t4 + 5.55)
    r2b_d = min(5.80, max(0.4, t5 - r2b_s))

    replacements = [
        (r'(id="amb-office"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{t0:.2f}\\g<2>{d_office:.2f}\\3'),
        (r'(id="amb-rain-1a"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{t1:.2f}\\g<2>{r1a_d:.2f}\\3'),
        (r'(id="amb-rain-1b"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{r1b_s:.2f}\\g<2>{r1b_d:.2f}\\3'),
        (r'(id="amb-rain-1c"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{r1c_s:.2f}\\g<2>{r1c_d:.2f}\\3'),
        (r'(id="amb-rain-2a"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{t4:.2f}\\g<2>{r2a_d:.2f}\\3'),
        (r'(id="amb-rain-2b"[^>]*data-start=")[\d.]+("[^>]*data-duration=")[\d.]+(")', f'\\g<1>{r2b_s:.2f}\\g<2>{r2b_d:.2f}\\3'),
        (r'(id="sfx-walk-steps"[^>]*data-start=")[\d.]+(")', f'\\g<1>{t1 + 0.35:.2f}\\2'),
        (r'(id="sfx-whip-s3"[^>]*data-start=")[\d.]+(")', f'\\g<1>{max(0.0, t2 - 0.04):.2f}\\2'),
        (r'(id="sfx-zoom-s4"[^>]*data-start=")[\d.]+(")', f'\\g<1>{max(0.0, t3 - 0.04):.2f}\\2'),
        (r'(id="sfx-clock-s4"[^>]*data-start=")[\d.]+(")', f'\\g<1>{t3 + (t4 - t3) * 0.32:.2f}\\2'),
        (r'(id="sfx-whip-s6"[^>]*data-start=")[\d.]+(")', f'\\g<1>{max(0.0, t5 - 0.04):.2f}\\2'),
        (r'(id="sfx-idea-s6"[^>]*data-start=")[\d.]+(")', f'\\g<1>{t5 + (t6 - t5) * 0.36:.2f}\\2'),
    ]
    for pat, rep in replacements:
        html = re.sub(pat, rep, html)

    html_path.write_text(html, encoding="utf-8")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--project", required=True)
    args = parser.parse_args()

    project_dir = Path(args.project).resolve()
    meta = json.loads((project_dir / "story_beats.json").read_text(encoding="utf-8"))
    beats = meta["beats"]

    work_dir = project_dir / ".tts_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)
    model_path, _ = ensure_piper_model(Path.home() / ".cache" / "piper_voices")
    voice = PiperVoice.load(str(model_path))

    chunks: list[np.ndarray] = []
    beat_ranges: list[tuple[float, float]] = []
    shot_times: list[float] = [0.0]
    cursor = 0.0
    sr = voice.config.sample_rate

    for idx, beat in enumerate(beats):
        print(f"  [{idx + 1}/{len(beats)}] Piper VITS Türkçe sentez ({beat['id']}): {beat['text']}")
        clip, sr = synth_piper_beat(voice, beat["text"], length_scale=1.08)
        dur = len(clip) / sr
        pause = float(beat.get("pauseAfter", 0.34))
        beat_ranges.append((cursor, cursor + dur))
        chunks.append(clip)
        chunks.append(np.zeros(int(round(pause * sr)), dtype=np.float32))
        cursor += dur + pause
        shot_times.append(round(cursor, 3))

    full_audio = np.concatenate(chunks)
    raw_wav = work_dir / "voice_raw.wav"
    sf.write(str(raw_wav), full_audio, sr)

    voice_mp3 = project_dir / "assets" / "voice.mp3"
    # Sıcak sinematik radyo/belgesel anlatıcı EQ + kompresör + limiter
    run_ffmpeg([
        "-i", str(raw_wav),
        "-af", (
            "highpass=f=75,"
            "equalizer=f=180:t=q:w=1.2:g=2.0,"
            "equalizer=f=3200:t=q:w=1.4:g=1.5,"
            "acompressor=threshold=-18dB:ratio=2.4:attack=8:release=110:makeup=2,"
            "alimiter=limit=-1.5dB"
        ),
        "-ar", "48000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k",
        str(voice_mp3),
    ])

    voice_duration = round(len(full_audio) / sr, 3)
    total_duration = round(voice_duration + 0.35, 2)
    shot_times[-1] = total_duration

    captions, quote_start_s3 = align_words(beats, beat_ranges, raw_wav)
    if quote_start_s3 is None:
        quote_start_s3 = round(shot_times[2] + (shot_times[3] - shot_times[2]) * 0.38, 3)

    (project_dir / "captions.json").write_text(
        json.dumps(
            {
                "voiceDuration": voice_duration,
                "totalDuration": total_duration,
                "shotTimes": shot_times,
                "quoteStartS3": quote_start_s3,
                "captions": captions,
            },
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )

    captions_js = (
        "// Açık Kaynak Sinir Ağı Türkçe TTS (Piper VITS tr_TR-fahrettin-medium) + faster-whisper ile üretildi\n"
        f"export const VOICE_DURATION = {voice_duration:.3f};\n"
        f"export const SHOT_TIMES = {json.dumps(shot_times)};\n"
        f"export const QUOTE_START_S3 = {quote_start_s3:.3f};\n"
        f"export const CAPTIONS = {json.dumps(captions, ensure_ascii=False, indent=2)};\n"
    )
    (project_dir / "captions.js").write_text(captions_js, encoding="utf-8")

    update_index_html(project_dir, shot_times, total_duration)

    mood_parts = [
        f"0-{int(round(shot_times[2]))}:noir",
        f"{int(round(shot_times[2]))}-{int(round(shot_times[3]))}:curious",
        f"{int(round(shot_times[3]))}-{int(round(shot_times[4]))}:noir",
        f"{int(round(shot_times[4]))}-{int(round(shot_times[5]))}:curious",
        f"{int(round(shot_times[5]))}-{int(math.ceil(total_duration))}:happy",
    ]
    mood_str = ",".join(mood_parts)
    (work_dir / "bgm_meta.json").write_text(
        json.dumps({"duration": total_duration, "moods": mood_str}, indent=2),
        encoding="utf-8",
    )

    print(f"\nSESLENDIRME TAMAMLANDI!")
    print(f"  Ses dosyasi : {voice_mp3} ({voice_duration:.2f} sn)")
    print(f"  Toplam sure : {total_duration:.2f} sn")
    print(f"  Sahne zaman : {shot_times}")
    print(f"  Alinti (S3) : {quote_start_s3:.2f} sn")
    print(f"  Altyazi     : {len(captions)} parca")
    print(f"  BGM moods   : {mood_str}")


if __name__ == "__main__":
    main()
