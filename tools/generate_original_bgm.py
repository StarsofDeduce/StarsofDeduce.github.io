"""Generate an original, loop-friendly cyber interface BGM preview.

The composition and synthesis are created from scratch. No source audio is
sampled, transformed, or embedded in the result.

To publish a regenerated Tactical Groove track, run this script, then run from
the repository root (the preview WAV can be deleted after encoding):

    ffmpeg -y -i assets/audio/previews/interface-drift-tactical-groove-preview.wav -map 0:a:0 -c:a libmp3lame -b:a 192k -map_metadata -1 -id3v2_version 0 -write_id3v1 0 assets/audio/site-theme-tactical-groove.mp3
"""

from __future__ import annotations

import math
import wave
from pathlib import Path

import numpy as np


SAMPLE_RATE = 44_100
BPM = 88
BEAT = 60.0 / BPM
BARS = 24
BAR = BEAT * 4
DURATION = BARS * BAR
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "audio" / "previews" / "interface-drift-tactical-groove-preview.wav"
RNG = np.random.default_rng(0x5DED0CE)


def midi_hz(note: float) -> float:
    return 440.0 * (2.0 ** ((note - 69.0) / 12.0))


def envelope(length: int, attack: float, decay: float, sustain: float, release: float) -> np.ndarray:
    result = np.ones(length, dtype=np.float32) * sustain
    attack_n = min(length, max(1, int(attack * SAMPLE_RATE)))
    decay_n = min(length - attack_n, max(1, int(decay * SAMPLE_RATE)))
    release_n = min(length, max(1, int(release * SAMPLE_RATE)))
    result[:attack_n] = np.linspace(0.0, 1.0, attack_n, endpoint=False, dtype=np.float32)
    if decay_n:
        result[attack_n : attack_n + decay_n] = np.linspace(1.0, sustain, decay_n, endpoint=False, dtype=np.float32)
    release_start = max(attack_n + decay_n, length - release_n)
    result[release_start:] *= np.linspace(1.0, 0.0, length - release_start, dtype=np.float32)
    return result


samples = int(DURATION * SAMPLE_RATE)
mix = np.zeros((samples, 2), dtype=np.float32)


def add_mono(start: float, signal: np.ndarray, gain: float = 1.0, pan: float = 0.0) -> None:
    first = max(0, int(start * SAMPLE_RATE))
    if first >= samples:
        return
    signal = signal[: samples - first]
    angle = (pan + 1.0) * math.pi / 4.0
    mix[first : first + len(signal), 0] += signal * gain * math.cos(angle)
    mix[first : first + len(signal), 1] += signal * gain * math.sin(angle)


def synth_pad(note: int, duration: float) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    phase = 2.0 * np.pi * frequency * t
    slow = np.sin(2.0 * np.pi * 0.13 * t)
    tone = (
        0.54 * np.sin(phase + 0.08 * slow)
        + 0.19 * np.sin(phase * 2.0 + 0.2)
        + 0.09 * np.sin(phase * 3.0 + 0.7)
        + 0.17 * np.sin(phase * 0.997 - 0.3)
    )
    return (tone * envelope(length, 0.42, 0.7, 0.72, 0.9)).astype(np.float32)


def synth_pluck(note: int, duration: float = 0.42) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    phase = 2.0 * np.pi * frequency * t
    brightness = np.exp(-t * 10.0)
    tone = (
        0.62 * np.sin(phase)
        + 0.24 * np.sin(phase * 2.0 + 0.35) * brightness
        + 0.11 * np.sin(phase * 4.0 + 0.9) * brightness
    )
    return (tone * np.exp(-t * 6.8) * (1.0 - np.exp(-t * 80.0))).astype(np.float32)


def synth_lead(note: int, duration: float) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    vibrato = 0.004 * np.sin(2.0 * np.pi * 5.1 * t)
    phase = 2.0 * np.pi * frequency * t + vibrato
    tone = 0.72 * np.sin(phase) + 0.18 * np.sin(phase * 2.0 + 0.45) + 0.07 * np.sin(phase * 3.0)
    return (tone * envelope(length, 0.018, 0.13, 0.58, min(0.24, duration * 0.45))).astype(np.float32)


def synth_bass(note: int, duration: float = 0.34) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    phase = 2.0 * np.pi * frequency * t
    tone = np.sin(phase) + 0.28 * np.sin(phase * 2.0) + 0.09 * np.sin(phase * 3.0)
    tone = np.tanh(tone * 1.25)
    return (tone * envelope(length, 0.008, 0.09, 0.62, 0.12)).astype(np.float32)


def synth_rubber_bass(note: int, duration: float = 0.44) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    pitch_drop = 1.0 + 0.055 * np.exp(-t * 18.0)
    phase = 2.0 * np.pi * frequency * t * pitch_drop
    tone = 0.78 * np.sin(phase) + 0.24 * np.sin(phase * 2.0 + 0.18)
    tone += 0.08 * np.sin(phase * 3.0 + 0.6) * np.exp(-t * 7.0)
    return (np.tanh(tone * 1.4) * envelope(length, 0.006, 0.11, 0.58, 0.16)).astype(np.float32)


def synth_keys(note: int, duration: float = 1.15) -> np.ndarray:
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    wobble = 0.003 * np.sin(2.0 * np.pi * 0.7 * t)
    phase = 2.0 * np.pi * frequency * t + wobble
    tine = np.sin(phase) + 0.24 * np.sin(phase * 2.0 + 0.55) + 0.07 * np.sin(phase * 3.0 + 1.1)
    tremolo = 0.92 + 0.08 * np.sin(2.0 * np.pi * 3.2 * t + 0.4)
    return (tine * tremolo * envelope(length, 0.014, 0.34, 0.38, 0.42)).astype(np.float32)


def kick() -> np.ndarray:
    duration = 0.34
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    phase = 2.0 * np.pi * (42.0 * t + (112.0 - 42.0) * (1.0 - np.exp(-t * 24.0)) / 24.0)
    body = np.sin(phase) * np.exp(-t * 13.0)
    click = RNG.normal(0.0, 1.0, length).astype(np.float32) * np.exp(-t * 85.0)
    return (0.9 * body + 0.08 * click).astype(np.float32)


def snare() -> np.ndarray:
    duration = 0.27
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    noise = RNG.normal(0.0, 1.0, length).astype(np.float32)
    high = np.concatenate((noise[:1], np.diff(noise))).astype(np.float32)
    body = np.sin(2.0 * np.pi * 182.0 * t) * np.exp(-t * 18.0)
    return (0.36 * high * np.exp(-t * 19.0) + 0.2 * body).astype(np.float32)


def hat(open_hat: bool = False) -> np.ndarray:
    duration = 0.24 if open_hat else 0.075
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    noise = RNG.normal(0.0, 1.0, length).astype(np.float32)
    high = np.concatenate((noise[:1], np.diff(noise))).astype(np.float32)
    return (high * np.exp(-t * (18.0 if open_hat else 65.0))).astype(np.float32)


def ui_chirp(note: int) -> np.ndarray:
    duration = 0.18
    length = int(duration * SAMPLE_RATE)
    t = np.arange(length, dtype=np.float32) / SAMPLE_RATE
    frequency = midi_hz(note)
    phase = 2.0 * np.pi * (frequency * t + frequency * 0.17 * t * t)
    return (np.sin(phase) * np.exp(-t * 22.0)).astype(np.float32)


# Original harmonic language: Bm9 - Gmaj9 - D6/9 - Asus2(add6).
chords = [
    ([50, 54, 57, 61, 62], 35),
    ([47, 50, 54, 57, 59], 31),
    ([50, 54, 57, 59, 64], 38),
    ([45, 50, 52, 54, 57], 33),
]

kick_sound = kick()
snare_sound = snare()
closed_hat = hat(False)
open_hat = hat(True)

for bar_index in range(BARS):
    bar_start = bar_index * BAR
    chord, root = chords[(bar_index // 2) % len(chords)]
    intro = bar_index < 4
    break_section = 16 <= bar_index < 20
    outro = bar_index >= 20
    pad_gain = 0.037 if intro else (0.03 if break_section else 0.034)

    if bar_index % 2 == 0:
        for voice_index, note in enumerate(chord):
            pan = -0.68 + voice_index * (1.36 / max(1, len(chord) - 1))
            add_mono(bar_start - 0.02, synth_pad(note, BAR * 2 + 0.9), pad_gain, pan)

    # Muted electric-key stabs carry the harmony without a bright arpeggio.
    if bar_index % 2 == 0:
        for voice_index, note in enumerate(chord):
            pan = -0.5 + voice_index * 0.25
            add_mono(bar_start + 0.08 * BEAT, synth_keys(note, 1.55), 0.042, pan)
    if not intro:
        for voice_index, note in enumerate((chord[1], chord[2], chord[4])):
            add_mono(bar_start + 2.58 * BEAT, synth_keys(note, 0.9), 0.026 if not outro else 0.018, -0.28 + voice_index * 0.28)

    if 2 <= bar_index < 22:
        bass_pattern = [(0.0, root), (1.72, root + 7), (2.58, root + 12), (3.48, root + 7)]
        if break_section:
            bass_pattern = [(0.0, root), (2.72, root + 7)]
        for beat_offset, note in bass_pattern:
            add_mono(bar_start + beat_offset * BEAT, synth_rubber_bass(note, 0.48), 0.135 if not break_section else 0.09, 0.0)

    if 4 <= bar_index < 22 and not break_section:
        kick_pattern = (0.0, 2.72) if bar_index % 2 == 0 else (0.0, 1.74, 2.72)
        for beat_offset in kick_pattern:
            add_mono(bar_start + beat_offset * BEAT, kick_sound, 0.235 if beat_offset == 0 else 0.145, 0.0)
        add_mono(bar_start + 2.0 * BEAT, snare_sound, 0.115, -0.1)
        if bar_index % 2 == 1:
            add_mono(bar_start + 3.58 * BEAT, snare_sound, 0.028, 0.24)
        swung_hats = (0.52, 1.16, 1.52, 2.52, 3.16, 3.52)
        for step, beat_offset in enumerate(swung_hats):
            add_mono(bar_start + beat_offset * BEAT, closed_hat, 0.014 if step % 2 == 0 else 0.009, -0.34 if step % 2 == 0 else 0.34)

    if bar_index in (7, 15, 23):
        add_mono(bar_start + 3.68 * BEAT, ui_chirp(chord[-1] + 12), 0.026, 0.68)


# A compact two-bar hook makes it game-like while remaining newly composed.
lead_motifs = {
    8: [(0.28, 71, 0.42), (1.12, 74, 0.34), (2.18, 78, 0.48), (3.18, 76, 0.34)],
    9: [(0.42, 74, 0.38), (1.62, 69, 0.52), (2.72, 71, 0.42)],
    12: [(0.28, 71, 0.42), (1.12, 74, 0.34), (2.18, 78, 0.48), (3.18, 81, 0.34)],
    13: [(0.42, 78, 0.38), (1.62, 74, 0.52), (2.72, 69, 0.42)],
    20: [(0.28, 71, 0.42), (1.12, 74, 0.34), (2.18, 78, 0.48), (3.18, 76, 0.34)],
}
for bar_index, notes in lead_motifs.items():
    for event_index, (beat_offset, note, duration_beats) in enumerate(notes):
        signal = synth_lead(note, duration_beats * BEAT)
        add_mono(bar_index * BAR + beat_offset * BEAT, signal, 0.052, -0.2 if event_index % 2 == 0 else 0.2)
        add_mono(bar_index * BAR + beat_offset * BEAT + 0.34, signal, 0.014, 0.42)


# Low-level air and three short cross-channel delays add space without samples.
air = RNG.normal(0.0, 1.0, samples).astype(np.float32)
air = np.concatenate((air[:1], np.diff(air))).astype(np.float32)
mix[:, 0] += air * 0.0008
mix[:, 1] += np.roll(air, 173) * 0.0008

dry = mix.copy()
for delay_seconds, gain in ((0.17, 0.09), (0.31, 0.055), (0.47, 0.032)):
    delay = int(delay_seconds * SAMPLE_RATE)
    mix[delay:, 0] += dry[:-delay, 1] * gain
    mix[delay:, 1] += dry[:-delay, 0] * gain

# Keep the opening and ending clean while preserving an intentional loop handoff.
fade = int(0.025 * SAMPLE_RATE)
mix[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)[:, None]
mix[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)[:, None]
mix -= np.mean(mix, axis=0, keepdims=True)
mix = np.tanh(mix * 1.38)
peak = float(np.max(np.abs(mix)))
mix *= 0.92 / max(peak, 1e-9)

OUTPUT.parent.mkdir(parents=True, exist_ok=True)
pcm = (mix * 32767.0).astype("<i2")
with wave.open(str(OUTPUT), "wb") as output_file:
    output_file.setnchannels(2)
    output_file.setsampwidth(2)
    output_file.setframerate(SAMPLE_RATE)
    output_file.writeframes(pcm.tobytes())

rms = float(np.sqrt(np.mean(np.square(mix), dtype=np.float64)))
print(f"Created: {OUTPUT.relative_to(ROOT).as_posix()}")
print(f"Duration: {DURATION:.2f}s | BPM: {BPM} | Peak: {float(np.max(np.abs(mix))):.3f} | RMS: {rms:.3f}")
