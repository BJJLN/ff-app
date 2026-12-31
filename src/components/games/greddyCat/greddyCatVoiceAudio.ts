/**
 * Real recorded cat meow & victory celebration audio URLs for Greddy Cat <audio> elements,
 * paired with a procedural WAV fallback if static media ever fails to load.
 */

export interface GreddyCatVoiceClips {
  meowUrl: string;
  winUrl: string;
  bigWinUrl: string;
}

export const REAL_CAT_AUDIO_URLS: GreddyCatVoiceClips = {
  meowUrl: '/assets/greddy-cat/audio/cat-meow.mp3?v=2',
  winUrl: '/assets/greddy-cat/audio/cat-win.mp3?v=2',
  bigWinUrl: '/assets/greddy-cat/audio/cat-big-win.mp3?v=2',
};

const SAMPLE_RATE = 22050;

/**
 * Simple deterministic PRNG for gentle breathy aspiration & applause shimmer.
 */
function createNoise(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

/**
 * Second-order resonant bandpass filter (RBJ cookbook) to sculpt vocal-tract formants.
 */
class FormantFilter {
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  private b0 = 0;
  private b1 = 0;
  private b2 = 0;
  private a1 = 0;
  private a2 = 0;

  public configure(freq: number, q: number): void {
    const clampedFreq = Math.max(120, Math.min(SAMPLE_RATE * 0.44, freq));
    const w0 = (2 * Math.PI * clampedFreq) / SAMPLE_RATE;
    const sinW = Math.sin(w0);
    const cosW = Math.cos(w0);
    const alpha = sinW / (2 * Math.max(0.5, q));
    const a0 = 1 + alpha;

    this.b0 = alpha / a0;
    this.b1 = 0;
    this.b2 = -alpha / a0;
    this.a1 = (-2 * cosW) / a0;
    this.a2 = (1 - alpha) / a0;
  }

  public process(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

interface MeowOptions {
  startSec: number;
  durationSec: number;
  basePitchHz: number;
  peakPitchHz: number;
  endPitchHz: number;
  gain: number;
  purrTrill?: number; // 0..1 feline trill intensity
  brightness?: number; // 0.8..1.3 formant shift
  seed?: number;
}

/**
 * Renders a lifelike formant-filtered cat meow ("mrr-mee-oww") into a Float32 PCM buffer.
 */
function renderCatMeow(buffer: Float32Array, opts: MeowOptions): void {
  const {
    startSec,
    durationSec,
    basePitchHz,
    peakPitchHz,
    endPitchHz,
    gain,
    purrTrill = 0.25,
    brightness = 1,
    seed = 42,
  } = opts;

  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const length = Math.max(1, Math.floor(durationSec * SAMPLE_RATE));
  const endIdx = Math.min(buffer.length, startIdx + length);

  const f1 = new FormantFilter();
  const f2 = new FormantFilter();
  const f3 = new FormantFilter();
  const noise = createNoise(seed);

  let phase = 0;
  let lastNoise = 0;

  for (let i = startIdx; i < endIdx; i++) {
    const n = i - startIdx;
    const t = n / length; // 0..1 normalized progress through the meow
    const sec = n / SAMPLE_RATE;

    // Natural feline pitch contour: gentle rise to peak around 38%, expressive glide down
    let pitch: number;
    if (t < 0.38) {
      const u = t / 0.38;
      const smooth = u * u * (3 - 2 * u);
      pitch = basePitchHz + (peakPitchHz - basePitchHz) * smooth;
    } else {
      const u = (t - 0.38) / 0.62;
      const smooth = Math.pow(u, 1.15);
      pitch = peakPitchHz + (endPitchHz - peakPitchHz) * smooth;
    }

    // Subtle organic vibrato + feline purr/trill modulation near the onset
    const vibrato = 1 + Math.sin(2 * Math.PI * 6.4 * sec) * 0.016 * Math.sin(Math.PI * t);
    const trillEnv = purrTrill * Math.max(0, 1 - t * 2.4);
    const trillFreqMod = 1 + Math.sin(2 * Math.PI * 29 * sec) * 0.065 * trillEnv;
    const instFreq = pitch * vibrato * trillFreqMod;

    // Rich glottal harmonic source (band-limited warm pulse + sawtooth blend)
    phase += (2 * Math.PI * instFreq) / SAMPLE_RATE;
    if (phase > Math.PI * 2) phase -= Math.PI * 2;

    const glottal =
      0.55 * Math.sin(phase) +
      0.38 * Math.sin(2 * phase) +
      0.26 * Math.sin(3 * phase) +
      0.18 * Math.sin(4 * phase) +
      0.12 * Math.sin(5 * phase) +
      0.08 * Math.sin(6 * phase) +
      0.05 * Math.sin(7 * phase);

    // Soft filtered breath aspiration so the vocal sounds organic rather than robotic
    const rawNoise = noise();
    lastNoise = lastNoise * 0.68 + rawNoise * 0.32;
    const source = glottal + lastNoise * 0.14;

    // Update vocal-tract formants every 16 samples (~0.7ms) for smooth "/m/ -> /ee/ -> /aa/ -> /ow/" vowel glide
    if ((n & 15) === 0) {
      let form1: number;
      let form2: number;
      let form3: number;

      if (t < 0.14) {
        // Nasal "mrr-" onset
        const u = t / 0.14;
        form1 = (420 + 220 * u) * brightness;
        form2 = (1280 + 760 * u) * brightness;
        form3 = 2750 * brightness;
      } else if (t < 0.56) {
        // Bright open "-ee-aa-" expressive center
        const u = (t - 0.14) / 0.42;
        form1 = (640 + 290 * Math.sin(u * Math.PI)) * brightness;
        form2 = (2040 + 280 * Math.sin(u * Math.PI * 0.85)) * brightness;
        form3 = (2950 + 220 * u) * brightness;
      } else {
        // Soft closing "-ow-oo" tail
        const u = (t - 0.56) / 0.44;
        form1 = (680 - 250 * u) * brightness;
        form2 = (1960 - 820 * u) * brightness;
        form3 = (3100 - 450 * u) * brightness;
      }

      f1.configure(form1, 5.2);
      f2.configure(form2, 7.4);
      f3.configure(form3, 8.5);
    }

    const voiced = f1.process(source) * 1.15 + f2.process(source) * 0.88 + f3.process(source) * 0.36;

    // Smooth amplitude envelope with subtle purr-amplitude flutter at onset
    const attack = Math.min(1, t / 0.11);
    const release = t > 0.72 ? Math.pow(Math.max(0, (1 - t) / 0.28), 1.35) : 1;
    const trillAmp = 1 - trillEnv * 0.22 * (0.5 + 0.5 * Math.sin(2 * Math.PI * 29 * sec));
    const env = attack * release * trillAmp;

    buffer[i] += voiced * env * gain;
  }
}

/**
 * Renders a warm feline purr-trill burst ("prrr~") expressing excitement & delight.
 */
function renderHappyPurr(
  buffer: Float32Array,
  startSec: number,
  durationSec: number,
  gain: number,
  seed: number = 99,
): void {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const length = Math.max(1, Math.floor(durationSec * SAMPLE_RATE));
  const endIdx = Math.min(buffer.length, startIdx + length);
  const noise = createNoise(seed);
  const lp = new FormantFilter();
  lp.configure(320, 1.8);

  for (let i = startIdx; i < endIdx; i++) {
    const n = i - startIdx;
    const t = n / length;
    const sec = n / SAMPLE_RATE;

    const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 27 * sec);
    const carrier =
      0.65 * Math.sin(2 * Math.PI * 195 * sec) +
      0.35 * Math.sin(2 * Math.PI * 390 * sec) +
      noise() * 0.22;
    const shaped = lp.process(carrier);
    const env = Math.sin(Math.PI * t);
    buffer[i] += shaped * pulse * env * gain;
  }
}

/**
 * Renders a sparkling golden bell/chime note for celebratory victory music.
 */
function renderBellNote(
  buffer: Float32Array,
  startSec: number,
  durationSec: number,
  freqHz: number,
  gain: number,
): void {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const length = Math.max(1, Math.floor(durationSec * SAMPLE_RATE));
  const endIdx = Math.min(buffer.length, startIdx + length);

  for (let i = startIdx; i < endIdx; i++) {
    const n = i - startIdx;
    const sec = n / SAMPLE_RATE;
    const attack = Math.min(1, sec / 0.008);
    const decay = Math.exp((-sec / durationSec) * 4.2);

    const sample =
      0.62 * Math.sin(2 * Math.PI * freqHz * sec) +
      0.26 * Math.sin(2 * Math.PI * freqHz * 2 * sec) * Math.exp(-sec * 6) +
      0.12 * Math.sin(2 * Math.PI * freqHz * 3 * sec) * Math.exp(-sec * 11);

    buffer[i] += sample * attack * decay * gain;
  }
}

/**
 * Renders soft celebratory sparkle/applause shimmer for big victory joy.
 */
function renderCheerShimmer(
  buffer: Float32Array,
  startSec: number,
  durationSec: number,
  gain: number,
  seed: number = 777,
): void {
  const startIdx = Math.max(0, Math.floor(startSec * SAMPLE_RATE));
  const length = Math.max(1, Math.floor(durationSec * SAMPLE_RATE));
  const endIdx = Math.min(buffer.length, startIdx + length);
  const noise = createNoise(seed);
  const bp1 = new FormantFilter();
  const bp2 = new FormantFilter();
  bp1.configure(1450, 2.2);
  bp2.configure(3200, 2.8);

  for (let i = startIdx; i < endIdx; i++) {
    const n = i - startIdx;
    const t = n / length;
    const sec = n / SAMPLE_RATE;

    // Gentle rhythmic clap-like swell envelope
    const flutter = 0.65 + 0.35 * Math.sin(2 * Math.PI * 9.5 * sec);
    const env = Math.min(1, t / 0.14) * Math.pow(Math.max(0, 1 - t), 1.3) * flutter;
    const white = noise();
    const crowd = bp1.process(white) * 0.7 + bp2.process(white) * 0.45;
    buffer[i] += crowd * env * gain;
  }
}

/**
 * Soft-limits a Float32 buffer and encodes it into a valid mono 16-bit PCM WAV Blob URL.
 */
function encodeWavBlobUrl(samples: Float32Array): string {
  // Normalize with gentle tanh soft-clipping for loud, clean, distortion-free playback
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) peak = a;
  }
  const scale = peak > 0.001 ? 0.9 / peak : 1;

  const numBytes = samples.length * 2;
  const wav = new ArrayBuffer(44 + numBytes);
  const view = new DataView(wav);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true); // Byte rate
  view.setUint16(32, 2, true); // Block align
  view.setUint16(34, 16, true); // Bits per sample
  writeStr(36, 'data');
  view.setUint32(40, numBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const limited = Math.tanh(samples[i] * scale * 1.15);
    const s16 = Math.max(-32768, Math.min(32767, Math.round(limited * 32767)));
    view.setInt16(offset, s16, true);
    offset += 2;
  }

  const blob = new Blob([wav], { type: 'audio/wav' });
  return URL.createObjectURL(blob);
}

let cachedClips: GreddyCatVoiceClips | null = null;

/**
 * Generates (once per session) and returns cached WAV Blob URLs for <audio> elements.
 */
export function getGreddyCatVoiceClips(): GreddyCatVoiceClips {
  if (cachedClips) return cachedClips;
  if (typeof window === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined') {
    return { meowUrl: '', winUrl: '', bigWinUrl: '' };
  }

  // 1) Pure cat meow fallback (~0.64s, no music)
  const meowBuf = new Float32Array(Math.floor(SAMPLE_RATE * 0.64));
  renderCatMeow(meowBuf, {
    startSec: 0.03,
    durationSec: 0.56,
    basePitchHz: 480,
    peakPitchHz: 785,
    endPitchHz: 530,
    gain: 0.92,
    purrTrill: 0.34,
    brightness: 1.04,
    seed: 101,
  });

  // 2) Pure joyful win cat meow fallback (~1.25s, no music)
  const winBuf = new Float32Array(Math.floor(SAMPLE_RATE * 1.25));
  renderCatMeow(winBuf, {
    startSec: 0.04,
    durationSec: 0.42,
    basePitchHz: 520,
    peakPitchHz: 860,
    endPitchHz: 625,
    gain: 0.9,
    purrTrill: 0.38,
    brightness: 1.08,
    seed: 202,
  });
  renderCatMeow(winBuf, {
    startSec: 0.6,
    durationSec: 0.54,
    basePitchHz: 560,
    peakPitchHz: 940,
    endPitchHz: 680,
    gain: 0.95,
    purrTrill: 0.28,
    brightness: 1.12,
    seed: 204,
  });

  // 3) Pure double ecstatic big-win cat meow fallback (~1.75s, no music)
  const bigWinBuf = new Float32Array(Math.floor(SAMPLE_RATE * 1.75));
  renderCatMeow(bigWinBuf, {
    startSec: 0.04,
    durationSec: 0.38,
    basePitchHz: 560,
    peakPitchHz: 910,
    endPitchHz: 710,
    gain: 0.9,
    purrTrill: 0.46,
    brightness: 1.12,
    seed: 301,
  });
  renderHappyPurr(bigWinBuf, 0.48, 0.28, 0.45, 303);
  renderCatMeow(bigWinBuf, {
    startSec: 0.86,
    durationSec: 0.62,
    basePitchHz: 580,
    peakPitchHz: 1000,
    endPitchHz: 710,
    gain: 0.96,
    purrTrill: 0.3,
    brightness: 1.15,
    seed: 304,
  });

  cachedClips = {
    meowUrl: encodeWavBlobUrl(meowBuf),
    winUrl: encodeWavBlobUrl(winBuf),
    bigWinUrl: encodeWavBlobUrl(bigWinBuf),
  };

  return cachedClips;
}
