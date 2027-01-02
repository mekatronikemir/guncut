#!/usr/bin/env python3
"""
colab_gpu_tts.py — GünCut Açık Kaynak GPU Türkçe Seslendirme & Altyazı Senkron Motoru
Varsayılan Model: Resemble AI Chatterbox Multilingual V3 (MIT, 0.5B Llama, CUDA GPU)
Kelime Hizalama: faster-whisper (large-v3-turbo, CUDA float16) + kesin Türkçe metin eşleme
"""
import argparse
import json
import math
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

import numpy as np
import soundfile as sf
import torch

DEFAULT_TR_PROMPT_URL = "https://storage.googleapis.com/chatterbox-demo-samples/mtl_prompts/tr_m.flac"


def run_ffmpeg(args: list[str]) -> None:
    res = subprocess.run(["ffmpeg", "-y", "-v", "error", *args], capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"ffmpeg hatası: {res.stderr}")


def ensure_reference_audio(work_dir: Path, custom_ref: str | None) -> Path:
    ref_wav = work_dir / "ref_tr_male.wav"
    if custom_ref and Path(custom_ref).exists():
        src = Path(custom_ref)
    else:
        src = work_dir / "tr_m.flac"
        if not src.exists():
            print(f"Türkçe erkek anlatıcı referans sesi indiriliyor: {DEFAULT_TR_PROMPT_URL}")
            urllib.request.urlretrieve(DEFAULT_TR_PROMPT_URL, src)
    run_ffmpeg(["-i", str(src), "-ac", "1", "-ar", "24000", str(ref_wav)])
    return ref_wav


def trim_silence(audio: np.ndarray, sr: int, threshold: float = 0.012, pad_sec: float = 0.04) -> np.ndarray:
    abs_a = np.abs(audio)
    idx = np.where(abs_a > threshold)[0]
    if len(idx) == 0:
        return audio
    pad = int(sr * pad_sec)
    start = max(0, int(idx[0]) - pad)
    end = min(len(audio), int(idx[-1]) + pad)
    return audio[start:end]


def normalize_rms(audio: np.ndarray, target_rms: float = 0.11) -> np.ndarray:
    rms = float(np.sqrt(np.mean(audio.astype(np.float64) ** 2)) + 1e-8)
    gain = min(4.0, target_rms / rms)
    out = audio * gain
    peak = float(np.max(np.abs(out)) + 1e-8)
    if peak > 0.94:
        out = out * (0.94 / peak)
    return out.astype(np.float32)


def load_chatterbox(device: str):
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS

    print(f"Chatterbox Multilingual V3 ({device}) yükleniyor...")
    try:
        model = ChatterboxMultilingualTTS.from_pretrained(device=device, t3_model="v3")
        print("Chatterbox Multilingual V3 yüklendi.")
        return model
    except TypeError:
        model = ChatterboxMultilingualTTS.from_pretrained(device=device)
        print("Chatterbox Multilingual (standart) yüklendi.")
        return model


def synthesize_beats_chatterbox(beats: list[dict], ref_wav: Path, device: str, seed: int) -> tuple[list[np.ndarray], int]:
    model = load_chatterbox(device)
    sr = int(model.sr)
    clips: list[np.ndarray] = []

    for idx, beat in enumerate(beats):
        text = beat["text"].strip()
        exag = float(beat.get("exaggeration", 0.48))
        print(f"  [{idx + 1}/{len(beats)}] GPU TTS sentezleniyor ({beat['id']}): {text}")
        torch.manual_seed(seed + idx)
        if torch.cuda.is_available():
            torch.cuda.manual_seed_all(seed + idx)
        wav_tensor = model.generate(
            text,
            language_id="tr",
            audio_prompt_path=str(ref_wav),
            exaggeration=exag,
            cfg_weight=0.45,
        )
        wav_np = wav_tensor.squeeze().detach().cpu().float().numpy()
        wav_np = trim_silence(wav_np, sr)
        wav_np = normalize_rms(wav_np)
        clips.append(wav_np)

    del model
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
    return clips, sr


def align_words_whisper(
    beats: list[dict],
    beat_ranges: list[tuple[float, float]],
    voice_wav: Path,
    device: str,
) -> tuple[list[dict], float | None]:
    """
    faster-whisper ile GPU'da kelime zaman damgalarını çıkarır ve her beat içindeki
    orijinal Türkçe kelimelerle eşleştirerek imla/şapka hatasız 1-2 kelimelik Reels altyazısı üretir.
    """
    whisper_words: list[tuple[float, float, str]] = []
    try:
        from faster_whisper import WhisperModel

        compute_type = "float16" if device == "cuda" else "int8"
        print(f"faster-whisper (large-v3-turbo, {device}/{compute_type}) ile kelime zamanlaması çıkarılıyor...")
        wmodel = WhisperModel("large-v3-turbo", device=device, compute_type=compute_type)
        segments, _ = wmodel.transcribe(
            str(voice_wav),
            language="tr",
            word_timestamps=True,
            vad_filter=False,
        )
        for seg in segments:
            if not seg.words:
                continue
            for w in seg.words:
                whisper_words.append((float(w.start), float(w.end), w.word.strip()))
        del wmodel
        if torch.cuda.is_available():
            torch.cuda.empty_cache()
    except Exception as exc:
        print(f"Uyarı: faster-whisper kullanılamadı ({exc}); hece-ağırlıklı deterministik hizalama kullanılacak.")

    captions: list[dict] = []
    quote_start_s3: float | None = None

    for b_idx, (beat, (b_start, b_end)) in enumerate(zip(beats, beat_ranges)):
        script_words = beat["text"].split()
        if not script_words:
            continue

        # Bu beat aralığına düşen Whisper kelimelerini topla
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
            # Karakter/hece ağırlıklı kesintisiz dağıtım (Whisper'ın başlangıç-bitiş penceresini korur)
            win_start = local_w[0][0] if local_w else b_start
            win_end = local_w[-1][1] if local_w else b_end
            if win_end - win_start < (b_end - b_start) * 0.5:
                win_start, win_end = b_start, b_end
            weights = [max(2, len(re.sub(r"[^\wçğıöşüÇĞİÖŞÜ]", "", w))) + (1.8 if w[-1] in ".?!;" else 0.7 if w[-1] == "," else 0.0) for w in script_words]
            total_w = sum(weights)
            cur = win_start
            span_dur = max(0.3, win_end - win_start)
            for sw, wt in zip(script_words, weights):
                nxt = cur + span_dur * (wt / total_w)
                word_spans.append((cur, nxt, sw))
                cur = nxt

        # Sahne 3 alıntı başlangıcını yakala
        q_word = beat.get("quoteStartWord")
        if q_word:
            for s, _, sw in word_spans:
                if sw.lower().startswith(q_word.lower()):
                    quote_start_s3 = round(s, 3)
                    break

        # 1-2 kelimelik okunaklı Reels altyazı parçalarına böl (max 18 karakter veya noktalama sonu)
        i = 0
        while i < len(word_spans):
            s0, e0, w0 = word_spans[i]
            if i + 1 < len(word_spans):
                s1, e1, w1 = word_spans[i + 1]
                combined = f"{w0} {w1}"
                ends_clause = w0[-1] in ".?!;:"
                if not ends_clause and len(combined) <= 18:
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

    # Ortam yatakları (6s medya sınırına uyumlu döşeme) ve sahne geçiş SFX zamanlarını hizala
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
    parser = argparse.ArgumentParser(description="GünCut Açık Kaynak GPU Türkçe TTS & Altyazı Senkronizasyonu")
    parser.add_argument("--project", required=True, help="Proje klasörü (ör. projects/karanliktaki-fener)")
    parser.add_argument("--ref-audio", default=None, help="İsteğe bağlı özel Türkçe referans ses dosyası")
    parser.add_argument("--seed", type=int, default=42, help="Tekrarlanabilir ses üretimi için seed")
    args = parser.parse_args()

    project_dir = Path(args.project).resolve()
    beats_path = project_dir / "story_beats.json"
    if not beats_path.exists():
        sys.exit(f"story_beats.json bulunamadı: {beats_path}")

    meta = json.loads(beats_path.read_text(encoding="utf-8"))
    beats = meta["beats"]

    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Cihaz: {device}" + (f" ({torch.cuda.get_device_name(0)})" if device == "cuda" else ""))

    work_dir = project_dir / ".tts_tmp"
    work_dir.mkdir(parents=True, exist_ok=True)
    ref_wav = ensure_reference_audio(work_dir, args.ref_audio)

    clips, sr = synthesize_beats_chatterbox(beats, ref_wav, device=device, seed=args.seed)

    # Beatleri doğal nefes paylarıyla birleştir ve kesin SHOT_TIMES sınırlarını hesapla
    chunks: list[np.ndarray] = []
    beat_ranges: list[tuple[float, float]] = []
    shot_times: list[float] = [0.0]
    cursor = 0.0

    for idx, (beat, clip) in enumerate(zip(beats, clips)):
        clip_dur = len(clip) / sr
        pause = float(beat.get("pauseAfter", 0.30))
        b_start = cursor
        b_end = cursor + clip_dur
        beat_ranges.append((b_start, b_end))
        chunks.append(clip)
        chunks.append(np.zeros(int(round(pause * sr)), dtype=np.float32))
        cursor = b_end + pause
        shot_times.append(round(cursor, 3))

    full_audio = np.concatenate(chunks)
    raw_wav = work_dir / "voice_raw.wav"
    sf.write(str(raw_wav), full_audio, sr)

    voice_mp3 = project_dir / "assets" / "voice.mp3"
    run_ffmpeg([
        "-i", str(raw_wav),
        "-af", "highpass=f=75,acompressor=threshold=-18dB:ratio=2.4:attack=8:release=110:makeup=2,alimiter=limit=-1.5dB",
        "-ar", "48000", "-ac", "1", "-c:a", "libmp3lame", "-b:a", "192k",
        str(voice_mp3),
    ])

    voice_duration = round(len(full_audio) / sr, 3)
    total_duration = round(voice_duration + 0.30, 2)
    shot_times[-1] = total_duration

    captions, quote_start_s3 = align_words_whisper(beats, beat_ranges, raw_wav, device=device)
    if quote_start_s3 is None:
        quote_start_s3 = round(shot_times[2] + (shot_times[3] - shot_times[2]) * 0.38, 3)

    # captions.json ve captions.js yaz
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
        "// GPU Açık Kaynak TTS (Chatterbox Multilingual V3) + faster-whisper ile otomatik üretildi\n"
        f"export const VOICE_DURATION = {voice_duration:.3f};\n"
        f"export const SHOT_TIMES = {json.dumps(shot_times)};\n"
        f"export const QUOTE_START_S3 = {quote_start_s3:.3f};\n"
        f"export const CAPTIONS = {json.dumps(captions, ensure_ascii=False, indent=2)};\n"
    )
    (project_dir / "captions.js").write_text(captions_js, encoding="utf-8")

    # index.html sürelerini ve ses efektlerini güncelle
    update_index_html(project_dir, shot_times, total_duration)

    # BGM mood aralığını yazdır (Colab hücresi synth-audio'ya geçer)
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

    print(f"\nTAMAMLANDI!")
    print(f"  Ses dosyası : {voice_mp3} ({voice_duration:.2f} sn)")
    print(f"  Toplam süre : {total_duration:.2f} sn")
    print(f"  Sahne zaman : {shot_times}")
    print(f"  Alıntı (S3) : {quote_start_s3:.2f} sn")
    print(f"  Altyazı     : {len(captions)} parça")
    print(f"  BGM moods   : {mood_str}")


if __name__ == "__main__":
    main()
