import { describe, expect, it } from 'vitest';
import type { SessionSummary } from '../types/domain';
import { getDateBucket, groupSessionsByDate } from '../utils/dateGroups';

function makeSession(
  id: string,
  updatedAt: string | null,
): SessionSummary {
  return {
    sessionId: id,
    userId: 'user-a',
    title: `Session ${id}`,
    createdAt: updatedAt,
    updatedAt,
    messageCount: 2,
    activeContextId: null,
  };
}

describe('dateGroups', () => {
  const now = new Date(2026, 11, 15, 14, 0, 0); // Dec 15, 2026 14:00 local

  it('categorizes Today, Yesterday, Previous 7 Days, and Older accurately', () => {
    expect(getDateBucket(new Date(2026, 11, 15, 9, 30).toISOString(), now)).toBe('Today');
    expect(getDateBucket(new Date(2026, 11, 14, 22, 0).toISOString(), now)).toBe('Yesterday');
    expect(getDateBucket(new Date(2026, 11, 10, 12, 0).toISOString(), now)).toBe('Previous 7 Days');
    expect(getDateBucket(new Date(2026, 11, 1, 12, 0).toISOString(), now)).toBe('Older');
    expect(getDateBucket(null, now)).toBe('Older');
  });

  it('groups and sorts sessions newest-first within buckets', () => {
    const sessions = [
      makeSession('old', new Date(2026, 10, 20, 10, 0).toISOString()),
      makeSession('today-early', new Date(2026, 11, 15, 8, 0).toISOString()),
      makeSession('today-late', new Date(2026, 11, 15, 13, 0).toISOString()),
      makeSession('yesterday', new Date(2026, 11, 14, 15, 0).toISOString()),
      makeSession('week', new Date(2026, 11, 11, 15, 0).toISOString()),
    ];

    const groups = groupSessionsByDate(sessions, now);

    expect(groups.map((g) => g.label)).toEqual([
      'Today',
      'Yesterday',
      'Previous 7 Days',
      'Older',
    ]);
    expect(groups[0].sessions.map((s) => s.sessionId)).toEqual([
      'today-late',
      'today-early',
    ]);
  });
});
