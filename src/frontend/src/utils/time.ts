import type { Session } from "../backend.d";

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
