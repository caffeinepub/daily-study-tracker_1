import type { Session, Subject } from "../backend.d";

/** Convert nanosecond bigint timestamp to JS Date */
export function nsToDate(ns: bigint): Date {
  return new Date(Number(ns / 1_000_000n));
}

/** Get current time as nanosecond bigint */
export function nowNs(): bigint {
  return BigInt(Date.now()) * 1_000_000n;
}

/** Compute session duration in seconds */
export function sessionDurationSeconds(session: Session): number {
  if (session.endTime !== undefined) {
    return Number((session.endTime - session.startTime) / 1_000_000_000n);
  }
  if (session.duration !== undefined) {
    return Number(session.duration);
  }
  // Session is still active — compute elapsed from startTime
  const startMs = Number(session.startTime / 1_000_000n);
  return Math.floor((Date.now() - startMs) / 1000);
}

/** Check if session is from today */
export function isToday(session: Session): boolean {
  return (
    nsToDate(session.startTime).toDateString() === new Date().toDateString()
  );
}

/** Check if session is still active (no end time) */
export function isActiveSession(session: Session): boolean {
  return session.endTime === undefined;
}

/** Format seconds as human-readable duration */
export function formatDuration(totalSeconds: number): string {
  if (totalSeconds < 60) return "< 1m";
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

/** Format seconds as hh:mm:ss */
export function formatDurationLong(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}h ${m.toString().padStart(2, "0")}m ${s.toString().padStart(2, "0")}s`;
  }
  return `${m}m ${s.toString().padStart(2, "0")}s`;
}

/** Check if two Date objects refer to the same calendar day */
export function isSameDay(date1: Date, date2: Date): boolean {
  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

/** Normalize a date to midnight (start of day) */
function startOfDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** Format a Date as "YYYY-MM-DD" */
export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Returns a Set of "YYYY-MM-DD" strings for days that had at least one
 * completed (non-active) study session.
 */
export function getActiveDays(sessions: Session[]): Set<string> {
  const days = new Set<string>();
  for (const s of sessions) {
    if (s.endTime !== undefined) {
      days.add(toDateString(nsToDate(s.startTime)));
    }
  }
  return days;
}

/**
 * Compute current consecutive streak (ending today or yesterday) and
 * all-time best streak.
 */
export function computeStreak(sessions: Session[]): {
  current: number;
  best: number;
} {
  const activeDays = getActiveDays(sessions);
  if (activeDays.size === 0) return { current: 0, best: 0 };

  // Sort unique active day strings descending
  const sorted = Array.from(activeDays).sort((a, b) => (a > b ? -1 : 1));

  const today = startOfDay(new Date());
  const todayStr = toDateString(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = toDateString(yesterday);

  // Compute current streak: consecutive days ending today or yesterday
  let current = 0;
  const mostRecent = sorted[0];
  if (mostRecent !== todayStr && mostRecent !== yesterdayStr) {
    current = 0;
  } else {
    // Walk backwards from mostRecent
    let cursor = new Date(mostRecent);
    for (const day of sorted) {
      if (toDateString(cursor) === day) {
        current++;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
  }

  // Compute best streak (scan all sorted days)
  let best = 0;
  let streak = 0;
  let prevDate: Date | null = null;
  // sorted is descending; reverse to go ascending for easier streak counting
  const asc = [...sorted].reverse();
  for (const dayStr of asc) {
    const d = new Date(dayStr);
    if (prevDate === null) {
      streak = 1;
    } else {
      const diff = Math.round(
        (d.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      if (diff === 1) {
        streak++;
      } else {
        streak = 1;
      }
    }
    if (streak > best) best = streak;
    prevDate = d;
  }

  return { current, best };
}

export interface CalendarDay {
  date: Date;
  totalSeconds: number;
  subjectBreakdown: { name: string; seconds: number }[];
  isToday: boolean;
  isFuture: boolean;
}

/**
 * Returns data for the last 35 days (5 weeks) up to and including today,
 * with study totals and per-subject breakdowns.
 */
export function getCalendarData(
  sessions: Session[],
  subjects: Subject[],
): CalendarDay[] {
  const today = startOfDay(new Date());

  // Build map: dateStr -> subjectId -> seconds
  const daySubjectMap = new Map<string, Map<bigint, number>>();
  for (const s of sessions) {
    if (s.endTime === undefined) continue; // skip active sessions
    const dateStr = toDateString(nsToDate(s.startTime));
    if (!daySubjectMap.has(dateStr)) {
      daySubjectMap.set(dateStr, new Map());
    }
    const subMap = daySubjectMap.get(dateStr)!;
    const secs = sessionDurationSeconds(s);
    subMap.set(s.subjectId, (subMap.get(s.subjectId) ?? 0) + secs);
  }

  // Generate last 35 days
  const days: CalendarDay[] = [];
  for (let i = 34; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = toDateString(d);
    const subMap = daySubjectMap.get(dateStr);

    let totalSeconds = 0;
    const subjectBreakdown: { name: string; seconds: number }[] = [];

    if (subMap) {
      for (const [subjectId, secs] of subMap.entries()) {
        const subject = subjects.find((s) => s.id === subjectId);
        subjectBreakdown.push({
          name: subject?.name ?? "Unknown",
          seconds: secs,
        });
        totalSeconds += secs;
      }
      subjectBreakdown.sort((a, b) => b.seconds - a.seconds);
    }

    days.push({
      date: d,
      totalSeconds,
      subjectBreakdown,
      isToday: i === 0,
      isFuture: false,
    });
  }

  return days;
}

/** Format seconds as clock display MM:SS or HH:MM:SS */
export function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  }
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}
