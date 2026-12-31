import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mic, Pause, Play, Send, Trash2 } from 'lucide-react';

export function formatVoiceDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const DEFAULT_BARS = [
  24, 38, 62, 48, 76, 54, 32, 68, 84, 52, 42, 74, 58, 36, 80, 64, 44, 28, 70, 56, 40, 60, 46, 30,
];

function resampleWaveform(samples: number[], targetCount = 24): number[] {
  if (!samples || samples.length === 0) return DEFAULT_BARS;
  if (samples.length === targetCount) {
    return samples.map((n) => Math.max(12, Math.min(100, Math.round(n))));
  }
  const out: number[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    const start = Math.floor((i * samples.length) / targetCount);
    const end = Math.max(start + 1, Math.floor(((i + 1) * samples.length) / targetCount));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end && j < samples.length; j += 1) {
      sum += samples[j];
      count += 1;
    }
    out.push(Math.max(12, Math.min(100, Math.round(count > 0 ? sum / count : 18))));
  }
  return out;
}

export const VoiceMessagePlayer: React.FC<{
  mediaUrl: string;
  durationMs?: number;
  waveform?: number[];
  mine?: boolean;
}> = ({ mediaUrl, durationMs = 0, waveform, mine = false }) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [resolvedDurationMs, setResolvedDurationMs] = useState(durationMs);
  const [rate, setRate] = useState<1 | 1.5 | 2>(1);
  const [loadError, setLoadError] = useState(false);

  const bars = useMemo(() => resampleWaveform(waveform || [], 24), [waveform]);

  useEffect(() => {
    setResolvedDurationMs(durationMs || 0);
  }, [durationMs]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = rate;
  }, [rate]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  const togglePlay = async () => {
    const audio = audioRef.current;
    if (!audio || loadError) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    try {
      audio.playbackRate = rate;
      await audio.play();
      setPlaying(true);
    } catch {
      setLoadError(true);
    }
  };

  const progress =
    resolvedDurationMs > 0 ? Math.min(1, Math.max(0, currentMs / resolvedDurationMs)) : 0;

  const handleSeek = (barIdx: number) => {
    const audio = audioRef.current;
    if (!audio || !resolvedDurationMs) return;
    const ratio = (barIdx + 0.5) / bars.length;
    const targetSec = (ratio * resolvedDurationMs) / 1000;
    if (Number.isFinite(targetSec)) {
      audio.currentTime = targetSec;
      setCurrentMs(targetSec * 1000);
    }
  };

  const cycleRate = (e: React.MouseEvent) => {
    e.stopPropagation();
    setRate((prev) => (prev === 1 ? 1.5 : prev === 1.5 ? 2 : 1));
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex items-center gap-2.5 min-w-[205px] max-w-[265px] py-0.5 select-none"
    >
      <audio
        ref={audioRef}
        src={mediaUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) {
            setResolvedDurationMs(Math.round(d * 1000));
          }
        }}
        onTimeUpdate={(e) => {
          setCurrentMs(Math.round(e.currentTarget.currentTime * 1000));
        }}
        onEnded={() => {
          setPlaying(false);
          setCurrentMs(0);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setLoadError(true)}
      />

      <button
        type="button"
        onClick={() => void togglePlay()}
        disabled={loadError}
        aria-label={playing ? 'إيقاف الرسالة الصوتية' : 'تشغيل الرسالة الصوتية'}
        className={`w-10 h-10 rounded-full shrink-0 flex items-center justify-center transition-all active:scale-95 cursor-pointer disabled:opacity-45 ${
          mine
            ? 'bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#05201D] shadow-[0_4px_14px_rgba(45,212,191,0.28)]'
            : 'bg-black/[0.08] dark:bg-white/[0.12] text-[#0F766E] dark:text-[#2DD4BF] hover:bg-black/[0.12] dark:hover:bg-white/[0.18]'
        }`}
      >
        {playing ? (
          <Pause className="w-4 h-4 fill-current" />
        ) : (
          <Play className="w-4 h-4 fill-current -mr-0.5" />
        )}
      </button>

      <div className="flex-1 min-w-0 space-y-1.5">
        <div
          className="flex items-center gap-[2.5px] h-7 cursor-pointer"
          dir="ltr"
          role="slider"
          aria-label="تقدم الرسالة الصوتية"
          aria-valuemin={0}
          aria-valuemax={Math.max(1, Math.round(resolvedDurationMs / 1000))}
          aria-valuenow={Math.round(currentMs / 1000)}
        >
          {bars.map((amp, idx) => {
            const filled = idx / bars.length <= progress && (playing || currentMs > 0);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSeek(idx)}
                aria-label={`الانتقال إلى ${Math.round(((idx + 1) / bars.length) * 100)}%`}
                style={{ height: `${Math.max(18, amp)}%` }}
                className={`flex-1 min-w-[2.5px] rounded-full transition-colors cursor-pointer ${
                  filled
                    ? mine
                      ? 'bg-[#0D9488] dark:bg-[#2DD4BF]'
                      : 'bg-[#0D9488] dark:bg-[#5EEAD4]'
                    : mine
                      ? 'bg-[#0D9488]/30 dark:bg-white/25'
                      : 'bg-black/20 dark:bg-white/25'
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 text-[10.5px] tabular-nums">
          <span
            className={
              mine
                ? 'text-[#0F766E]/80 dark:text-[#99DFD4]/85 font-semibold'
                : 'text-[#5C6070] dark:text-[#A4A8B8] font-semibold'
            }
          >
            {loadError
              ? 'تعذر التشغيل'
              : formatVoiceDuration(playing || currentMs > 0 ? currentMs : resolvedDurationMs)}
          </span>

          <button
            type="button"
            onClick={cycleRate}
            aria-label="سرعة التشغيل"
            className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold transition-colors cursor-pointer ${
              mine
                ? 'bg-[#0D9488]/14 dark:bg-white/10 text-[#0F766E] dark:text-[#99F6E4]'
                : 'bg-black/[0.06] dark:bg-white/10 text-[#3F4455] dark:text-[#DCE0EC]'
            }`}
          >
            {rate}x
          </button>
        </div>
      </div>
    </div>
  );
};

export interface RecordedVoiceNote {
  dataUrl: string;
  durationMs: number;
  waveform: number[];
}

function normalizeAudioDataUrl(rawDataUrl: string): string {
  const match = rawDataUrl.match(/^data:([^;]+)(?:;[^,]*)?;base64,(.+)$/);
  if (!match) return rawDataUrl;
  const rawMime = match[1].toLowerCase().trim();
  const b64 = match[2];
  let safeMime = 'audio/webm';
  if (rawMime.includes('mp4') || rawMime.includes('m4a') || rawMime.includes('aac')) {
    safeMime = 'audio/mp4';
  } else if (rawMime.includes('ogg') || rawMime.includes('opus')) {
    safeMime = 'audio/ogg';
  } else if (rawMime.includes('mpeg') || rawMime.includes('mp3')) {
    safeMime = 'audio/mpeg';
  } else if (rawMime.includes('wav')) {
    safeMime = 'audio/wav';
  } else if (rawMime.includes('webm')) {
    safeMime = 'audio/webm';
  }
  return `data:${safeMime};base64,${b64}`;
}

export const VoiceRecorderBar: React.FC<{
  elapsedMs: number;
  levels: number[];
  sending?: boolean;
  onCancel: () => void;
  onSend: () => void;
}> = ({ elapsedMs, levels, sending = false, onCancel, onSend }) => {
  const shownLevels = levels.length > 0 ? levels.slice(-26) : DEFAULT_BARS.slice(0, 18);

  return (
    <div className="flex items-center gap-2 w-full">
      <button
        type="button"
        onClick={onCancel}
        disabled={sending}
        aria-label="إلغاء التسجيل الصوتي"
        className="min-w-[42px] min-h-[42px] rounded-full bg-[#E5484D]/14 hover:bg-[#E5484D]/22 border border-[#E5484D]/35 text-[#DC2626] dark:text-[#FB7185] flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
      >
        <Trash2 className="w-[18px] h-[18px]" />
      </button>

      <div className="flex-1 min-w-0 h-[42px] px-3.5 rounded-full bg-black/[0.06] dark:bg-black/45 border border-[#FB7185]/35 backdrop-blur-md flex items-center gap-2.5 overflow-hidden">
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <Mic className="w-3.5 h-3.5 text-[#FB7185]" />
          <span className="text-[12px] font-extrabold text-[#DC2626] dark:text-[#FDA4AF] tabular-nums min-w-[34px]">
            {formatVoiceDuration(elapsedMs)}
          </span>
        </span>

        <div className="flex-1 flex items-center justify-end gap-[2.5px] h-5 overflow-hidden" dir="ltr">
          {shownLevels.map((lvl, idx) => (
            <span
              key={idx}
              style={{ height: `${Math.max(18, Math.min(100, lvl))}%` }}
              className="w-[3px] rounded-full bg-gradient-to-t from-[#FB3B6B] to-[#FDA4AF] transition-[height] duration-100 shrink-0"
            />
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onSend}
        disabled={sending}
        aria-label="إرسال الرسالة الصوتية"
        className="min-w-[42px] min-h-[42px] rounded-full bg-[#0D9488] dark:bg-[#2DD4BF] text-white dark:text-[#05201D] shadow-[0_4px_16px_rgba(45,212,191,0.35)] flex items-center justify-center shrink-0 active:scale-95 transition-all disabled:opacity-45 cursor-pointer"
      >
        <Send className="w-[17px] h-[17px]" />
      </button>
    </div>
  );
};

export function useVoiceRecorder(onError: (msg: string) => void) {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const samplesRef = useRef<number[]>([]);
  const startedAtRef = useRef<number>(0);
  const discardRef = useRef(false);
  const stopResolveRef = useRef<((note: RecordedVoiceNote | null) => void) | null>(null);

  const cleanup = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    recorderRef.current = null;
    setIsRecording(false);
    setElapsedMs(0);
    setLevels([]);
  }, []);

  const stopRecording = useCallback(
    (discard = false): Promise<RecordedVoiceNote | null> => {
      discardRef.current = discard;
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        cleanup();
        return Promise.resolve(null);
      }
      return new Promise((resolve) => {
        stopResolveRef.current = resolve;
        try {
          recorder.stop();
        } catch {
          cleanup();
          resolve(null);
        }
      });
    },
    [cleanup]
  );

  const startRecording = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError('التسجيل الصوتي غير مدعوم في هذا المتصفح.');
      return;
    }
    if (typeof MediaRecorder === 'undefined') {
      onError('جهازك لا يدعم تسجيل الرسائل الصوتية حالياً.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const mimeCandidates = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
      const recorder = new MediaRecorder(stream, {
        ...(chosenMime ? { mimeType: chosenMime } : {}),
        audioBitsPerSecond: 24000,
      });

      chunksRef.current = [];
      samplesRef.current = [];
      discardRef.current = false;
      startedAtRef.current = Date.now();
      recorderRef.current = recorder;

      try {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          src.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          let lastSampleTime = 0;
          const tick = (now: number) => {
            if (!recorderRef.current || recorderRef.current.state === 'inactive') return;
            if (now - lastSampleTime > 90) {
              lastSampleTime = now;
              analyser.getByteFrequencyData(data);
              let sum = 0;
              for (let i = 0; i < data.length; i += 1) sum += data[i];
              const avg = sum / Math.max(1, data.length);
              const normalized = Math.max(14, Math.min(100, Math.round((avg / 145) * 100)));
              samplesRef.current.push(normalized);
              setLevels((prev) => [...prev.slice(-26), normalized]);
            }
            rafRef.current = requestAnimationFrame(tick);
          };
          rafRef.current = requestAnimationFrame(tick);
        }
      } catch {
        // Fallback waveform if AnalyserNode fails
      }

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const durationMs = Math.max(500, Date.now() - startedAtRef.current);
        const waveform = resampleWaveform(samplesRef.current, 24);
        const blobType = recorder.mimeType || chosenMime || 'audio/webm';
        const chunks = chunksRef.current;
        const shouldDiscard = discardRef.current;
        const resolve = stopResolveRef.current;
        stopResolveRef.current = null;
        cleanup();

        if (shouldDiscard || chunks.length === 0) {
          resolve?.(null);
          return;
        }

        const blob = new Blob(chunks, { type: blobType });
        const reader = new FileReader();
        reader.onloadend = () => {
          const raw = typeof reader.result === 'string' ? reader.result : '';
          const normalized = normalizeAudioDataUrl(raw);
          if (!normalized || normalized.length > 350000) {
            onError('الرسالة الصوتية طويلة جداً، حاول تسجيل مقطع أقصر.');
            resolve?.(null);
            return;
          }
          resolve?.({
            dataUrl: normalized,
            durationMs,
            waveform,
          });
        };
        reader.onerror = () => {
          onError('تعذر تجهيز الرسالة الصوتية.');
          resolve?.(null);
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setIsRecording(true);
      setElapsedMs(0);

      timerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAtRef.current;
        setElapsedMs(elapsed);
        if (elapsed >= 50000 && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, 200);
    } catch {
      cleanup();
      onError('يرجى السماح بالوصول إلى الميكروفون لإرسال رسالة صوتية.');
    }
  }, [cleanup, onError]);

  useEffect(() => cleanup, [cleanup]);

  return {
    isRecording,
    elapsedMs,
    levels,
    startRecording,
    stopRecording,
  };
}
