import type { SessionSummary } from '../types/domain';

export type SessionDateBucket = 'Today' | 'Yesterday' | 'Previous 7 Days' | 'Older';

export interface SessionGroup {
  label: SessionDateBucket;
  sessions: SessionSummary[];
}

const BUCKET_ORDER: SessionDateBucket[] = [
  'Today',
  'Yesterday',
  'Previous 7 Days',
  'Older',
];

function startOfLocalDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function getDateBucket(
  isoDate: string | null | undefined,
  now: Date = new Date(),
): SessionDateBucket {
  if (!isoDate) return 'Older';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Older';

  const todayStart = startOfLocalDay(now);
  const targetStart = startOfLocalDay(parsed);
  const diffDays = Math.floor((todayStart - targetStart) / 86_400_000);

  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays <= 7) return 'Previous 7 Days';
  return 'Older';
}

export function groupSessionsByDate(
  sessions: SessionSummary[],
  now: Date = new Date(),
): SessionGroup[] {
  const buckets = new Map<SessionDateBucket, SessionSummary[]>();
  for (const label of BUCKET_ORDER) {
    buckets.set(label, []);
  }

  const sorted = [...sessions].sort((a, b) => {
    const timeA = Date.parse(a.updatedAt ?? a.createdAt ?? '') || 0;
    const timeB = Date.parse(b.updatedAt ?? b.createdAt ?? '') || 0;
    return timeB - timeA;
  });

  for (const session of sorted) {
    const bucket = getDateBucket(session.updatedAt ?? session.createdAt, now);
    buckets.get(bucket)?.push(session);
  }

  return BUCKET_ORDER.map((label) => ({
    label,
    sessions: buckets.get(label) ?? [],
  })).filter((group) => group.sessions.length > 0);
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatSessionTimestamp(
  isoDate: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';

  const bucket = getDateBucket(isoDate, now);
  if (bucket === 'Today') {
    return new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    }).format(date);
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(date);
}
