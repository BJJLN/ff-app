export interface RoomVideoItem {
  id: string;
  title: string;
  source: string;
  kind: 'mp4' | 'youtube';
  duration: string;
}

export const ROOM_VIDEO_CLIPS: RoomVideoItem[] = [
  {
    id: 'vid_blazes',
    title: 'عرض النجوم المباشر — افتتاح الحفل',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    kind: 'mp4',
    duration: '00:15',
  },
  {
    id: 'vid_escapes',
    title: 'جولة المغامرة والتحديات الجماعية',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    kind: 'mp4',
    duration: '00:15',
  },
  {
    id: 'vid_joy',
    title: 'احتفالية الفائزين — FFF',
    source: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
    kind: 'mp4',
    duration: '00:15',
  },
];

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
      const segs = parsed.pathname.split('/').filter(Boolean);
      if (segs.length >= 2 && ['embed', 'shorts', 'live', 'v'].includes(segs[0])) {
        const id = segs[1];
        return id && /^[a-zA-Z0-9_-]{6,20}$/.test(id) ? id : null;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function parseVideoLink(rawUrl: string): { source: string; kind: 'mp4' | 'youtube' } | null {
  const url = rawUrl.trim();
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const ytId = extractYouTubeId(url);
    if (ytId) {
      return { source: `https://www.youtube.com/embed/${ytId}`, kind: 'youtube' };
    }
    return { source: parsed.toString(), kind: 'mp4' };
  } catch {
    return null;
  }
}

export function fmtSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
