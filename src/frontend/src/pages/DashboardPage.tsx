import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";
import {
  BookOpen,
  Clock,
  Flame,
  Loader2,
  Play,
  Plus,
  Square,
  TrendingUp,
  Trophy,
} from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import type { Session } from "../backend.d";
import ActivityCalendar from "../components/ActivityCalendar";
import {
  useAllSessions,
  useEndSession,
  useStartSession,
  useSubjects,
} from "../hooks/useQueries";
import {
  computeStreak,
  formatClock,
  formatDuration,
  isActiveSession,
  isToday,
  sessionDurationSeconds,
} from "../utils/time";

// Static keys for the 35-cell activity calendar loading skeleton
const CAL_SKELETON_KEYS = Array.from({ length: 35 }, (_, i) => `cal-skel-${i}`);

// Subject color palette (deterministic by index)
const SUBJECT_COLORS = [
  "oklch(0.78 0.155 65)", // amber
  "oklch(0.65 0.18 145)", // green
  "oklch(0.6 0.19 220)", // blue
  "oklch(0.72 0.17 300)", // purple
  "oklch(0.68 0.2 20)", // red-orange
  "oklch(0.7 0.16 180)", // teal
];

function getSubjectColor(idx: number): string {
  return SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
}

// ── Live Timer Hook ───────────────────────────────────────
function useLiveTimer(active: boolean, startTime?: bigint) {
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (active && startTime !== undefined) {
      const startMs = Number(startTime / 1_000_000n);
      setElapsed(Math.floor((Date.now() - startMs) / 1000));
      intervalRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startMs) / 1000));
      }, 1000);
    } else {
      setElapsed(0);
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [active, startTime]);

  return elapsed;
}

// ── Dashboard ─────────────────────────────────────────────
export default function DashboardPage() {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");

  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: sessions = [], isLoading: sessionsLoading } = useAllSessions();
  const startSession = useStartSession();
  const endSession = useEndSession();

  const isLoading = subjectsLoading || sessionsLoading;

  // Find active session
  const activeSession: Session | undefined = sessions.find(isActiveSession);
  const activeSubject = activeSession
    ? subjects.find((s) => s.id === activeSession.subjectId)
    : undefined;

  const liveElapsed = useLiveTimer(!!activeSession, activeSession?.startTime);

  // Today's sessions (completed)
  const todaySessions = sessions.filter(isToday);
  const completedTodaySessions = todaySessions.filter(
    (s) => !isActiveSession(s),
  );

  // Total seconds today (completed) + live elapsed
  const todayCompletedSeconds = completedTodaySessions.reduce(
    (acc, s) => acc + sessionDurationSeconds(s),
    0,
  );
  const totalTodaySeconds =
    todayCompletedSeconds + (activeSession ? liveElapsed : 0);

  // Per-subject today breakdown
  const subjectTodayMap = new Map<bigint, number>();
  for (const s of todaySessions) {
    const secs = isActiveSession(s) ? liveElapsed : sessionDurationSeconds(s);
    subjectTodayMap.set(
      s.subjectId,
      (subjectTodayMap.get(s.subjectId) ?? 0) + secs,
    );
  }

  const maxSubjectSecs = Math.max(0, ...subjectTodayMap.values());

  // Streak computation
  const streak = computeStreak(sessions);

  const handleStartStop = useCallback(async () => {
    if (activeSession) {
      try {
        await endSession.mutateAsync(activeSession.id);
        toast.success("Session ended!");
      } catch {
        toast.error("Failed to end session");
      }
    } else {
      if (!selectedSubjectId) {
        toast.error("Select a subject first");
        return;
      }
      try {
        await startSession.mutateAsync(BigInt(selectedSubjectId));
        toast.success("Session started!");
      } catch {
        toast.error("Failed to start session");
      }
    }
  }, [activeSession, selectedSubjectId, startSession, endSession]);

  const isMutating = startSession.isPending || endSession.isPending;

  return (
    <div
      className="p-4 md:p-8 max-w-4xl mx-auto space-y-8"
      data-ocid="dashboard.page"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground tracking-tight">
          Dashboard
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          {new Date().toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </p>
      </motion.div>

      {/* Onboarding */}
      {!isLoading && subjects.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-2xl p-8 text-center space-y-4"
          style={{
            background: "oklch(0.17 0.022 250)",
            border: "1px dashed oklch(0.78 0.155 65 / 0.4)",
          }}
        >
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
            style={{
              background: "oklch(0.78 0.155 65 / 0.1)",
              border: "1px solid oklch(0.78 0.155 65 / 0.2)",
            }}
          >
            <BookOpen className="w-7 h-7 text-primary" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-lg text-foreground">
              Welcome to StudyTrack!
            </h3>
            <p className="text-muted-foreground text-sm mt-1">
              Add your first subject to start tracking study sessions.
            </p>
          </div>
          <Link to="/subjects">
            <Button
              className="gap-2"
              style={{
                background: "oklch(0.78 0.155 65)",
                color: "oklch(0.12 0.02 250)",
              }}
            >
              <Plus className="w-4 h-4" />
              Add your first subject
            </Button>
          </Link>
        </motion.div>
      )}

      {/* Timer Card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        data-ocid="timer.card"
      >
        <Card
          className="relative overflow-hidden"
          style={{
            background: activeSession
              ? "oklch(0.17 0.03 145)"
              : "oklch(0.17 0.022 250)",
            border: activeSession
              ? "1px solid oklch(0.72 0.2 145 / 0.35)"
              : "1px solid oklch(0.28 0.03 250)",
            boxShadow: activeSession
              ? "0 0 40px oklch(0.72 0.2 145 / 0.12), inset 0 1px 0 oklch(1 0 0 / 0.04)"
              : "inset 0 1px 0 oklch(1 0 0 / 0.04)",
            transition: "all 0.4s ease",
          }}
        >
          {/* Ambient glow for active session */}
          {activeSession && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "radial-gradient(ellipse at 50% -20%, oklch(0.72 0.2 145 / 0.1), transparent 70%)",
              }}
            />
          )}

          <CardContent className="p-6 relative">
            {/* Timer display */}
            {activeSession && (
              <div className="text-center mb-6">
                <div className="text-xs font-medium uppercase tracking-widest text-session-green/80 mb-2">
                  {activeSubject?.name ?? "Session"} — In Progress
                </div>
                <motion.div
                  key={Math.floor(liveElapsed / 60)} // subtle scale each minute
                  initial={{ scale: 1 }}
                  animate={{ scale: [1, 1.015, 1] }}
                  transition={{ duration: 0.3 }}
                  className="font-mono font-bold text-5xl md:text-6xl text-foreground timer-glow"
                  style={{ fontFamily: "Geist Mono, monospace" }}
                >
                  {formatClock(liveElapsed)}
                </motion.div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {!activeSession && (
                <div className="flex-1">
                  {isLoading ? (
                    <Skeleton className="h-10 w-full" />
                  ) : (
                    <Select
                      value={selectedSubjectId}
                      onValueChange={setSelectedSubjectId}
                      disabled={subjects.length === 0}
                    >
                      <SelectTrigger
                        data-ocid="timer.select"
                        className="w-full"
                        style={{
                          background: "oklch(0.2 0.024 250)",
                          border: "1px solid oklch(0.28 0.03 250)",
                        }}
                      >
                        <SelectValue
                          placeholder={
                            subjects.length === 0
                              ? "No subjects yet"
                              : "Choose a subject…"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {subjects.map((s) => (
                          <SelectItem
                            key={s.id.toString()}
                            value={s.id.toString()}
                          >
                            {s.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              )}

              <Button
                data-ocid="timer.primary_button"
                onClick={handleStartStop}
                disabled={
                  isMutating || (!activeSession && subjects.length === 0)
                }
                className={`sm:w-auto w-full font-semibold gap-2 h-10 transition-all duration-300 ${
                  activeSession ? "text-foreground" : ""
                }`}
                style={
                  activeSession
                    ? {
                        background: "oklch(0.22 0.03 145)",
                        color: "oklch(0.72 0.2 145)",
                        border: "1px solid oklch(0.72 0.2 145 / 0.4)",
                      }
                    : {
                        background: selectedSubjectId
                          ? "oklch(0.78 0.155 65)"
                          : undefined,
                        color: selectedSubjectId
                          ? "oklch(0.12 0.02 250)"
                          : undefined,
                      }
                }
              >
                {isMutating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : activeSession ? (
                  <>
                    <Square className="w-4 h-4" />
                    Stop Session
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Start Session
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Today's Stats */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        data-ocid="today.section"
        className="space-y-4"
      >
        {/* Stats grid: Today / Sessions / Subjects / Streak */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Today
                </span>
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-24" />
              ) : (
                <div className="font-display font-bold text-2xl text-foreground">
                  {totalTodaySeconds < 60
                    ? "0m"
                    : formatDuration(totalTodaySeconds)}
                </div>
              )}
            </CardContent>
          </Card>

          <Card
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Sessions
                </span>
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="font-display font-bold text-2xl text-foreground">
                  {todaySessions.length}
                </div>
              )}
            </CardContent>
          </Card>

          <Card
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-primary" />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Subjects
                </span>
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="font-display font-bold text-2xl text-foreground">
                  {subjects.length}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Streak Card */}
          <Card
            data-ocid="streak.card"
            className="relative overflow-hidden"
            style={{
              background:
                streak.current > 0
                  ? "oklch(0.18 0.03 50)"
                  : "oklch(0.17 0.022 250)",
              border:
                streak.current > 0
                  ? "1px solid oklch(0.75 0.18 55 / 0.35)"
                  : "1px solid oklch(0.28 0.03 250)",
              boxShadow:
                streak.current > 0
                  ? "0 0 24px oklch(0.78 0.155 65 / 0.1)"
                  : "none",
              transition: "all 0.4s ease",
            }}
          >
            {streak.current > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    "radial-gradient(ellipse at 80% 20%, oklch(0.78 0.155 65 / 0.08), transparent 60%)",
                }}
              />
            )}
            <CardContent className="p-4 relative">
              <div className="flex items-center gap-2 mb-1">
                <Flame
                  className="w-3.5 h-3.5"
                  style={{
                    color:
                      streak.current > 0
                        ? "oklch(0.78 0.2 50)"
                        : "oklch(0.45 0.02 250)",
                  }}
                />
                <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                  Streak
                </span>
              </div>
              {isLoading ? (
                <Skeleton className="h-8 w-16" />
              ) : (
                <div className="space-y-0.5">
                  <div
                    className="font-display font-bold text-2xl"
                    style={{
                      color:
                        streak.current > 0
                          ? "oklch(0.88 0.15 65)"
                          : "oklch(0.93 0.015 80)",
                    }}
                  >
                    {streak.current}
                    <span className="text-sm font-normal text-muted-foreground ml-1">
                      {streak.current === 1 ? "day" : "days"}
                    </span>
                  </div>
                  {streak.best > 0 && (
                    <div className="flex items-center gap-1">
                      <Trophy
                        className="w-2.5 h-2.5"
                        style={{ color: "oklch(0.65 0.12 65)" }}
                      />
                      <span
                        className="text-[10px] font-medium"
                        style={{ color: "oklch(0.55 0.05 65)" }}
                      >
                        Best: {streak.best}d
                      </span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Subject breakdown */}
        {subjectTodayMap.size > 0 && (
          <Card
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold text-foreground/80">
                Today by subject
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              {Array.from(subjectTodayMap.entries())
                .sort((a, b) => b[1] - a[1])
                .map(([subjectId, secs], idx) => {
                  const subject = subjects.find((s) => s.id === subjectId);
                  const pct =
                    maxSubjectSecs > 0 ? (secs / maxSubjectSecs) * 100 : 0;
                  const color = getSubjectColor(
                    subjects.findIndex((s) => s.id === subjectId),
                  );
                  return (
                    <div key={subjectId.toString()} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{ background: color }}
                          />
                          <span className="font-medium text-foreground">
                            {subject?.name ?? "Unknown"}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDuration(secs)}
                        </span>
                      </div>
                      <div
                        className="h-1.5 rounded-full overflow-hidden"
                        style={{ background: "oklch(0.22 0.025 250)" }}
                      >
                        <motion.div
                          className="h-full rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{
                            duration: 0.7,
                            ease: "easeOut",
                            delay: idx * 0.05,
                          }}
                          style={{ background: color }}
                        />
                      </div>
                    </div>
                  );
                })}
            </CardContent>
          </Card>
        )}

        {/* Empty state for today */}
        {!isLoading && todaySessions.length === 0 && subjects.length > 0 && (
          <div
            className="rounded-xl p-6 text-center"
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <Clock className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">
              No sessions today yet. Start studying!
            </p>
          </div>
        )}
      </motion.div>

      {/* Activity Calendar Section */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35, duration: 0.45 }}
        data-ocid="activity.section"
        className="space-y-4"
      >
        <Card
          style={{
            background: "oklch(0.17 0.022 250)",
            border: "1px solid oklch(0.28 0.03 250)",
          }}
        >
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <Flame
                  className="w-4 h-4"
                  style={{ color: "oklch(0.78 0.2 50)" }}
                />
                Activity — Last 5 Weeks
              </CardTitle>
              {!isLoading && (
                <div className="flex items-center gap-3">
                  {streak.current > 0 && (
                    <span
                      className="text-xs font-medium px-2 py-0.5 rounded-full"
                      style={{
                        background: "oklch(0.78 0.155 65 / 0.12)",
                        color: "oklch(0.82 0.14 65)",
                        border: "1px solid oklch(0.78 0.155 65 / 0.25)",
                      }}
                    >
                      🔥 {streak.current}-day streak
                    </span>
                  )}
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Each square is one day — hover to see details
            </p>
          </CardHeader>
          <CardContent className="pt-2 pb-5">
            {isLoading ? (
              <div
                className="grid grid-cols-7 gap-1 mt-2"
                data-ocid="activity.loading_state"
              >
                {CAL_SKELETON_KEYS.map((k) => (
                  <Skeleton
                    key={k}
                    className="rounded-sm"
                    style={{ aspectRatio: "1", minWidth: "12px" }}
                  />
                ))}
              </div>
            ) : (
              <ActivityCalendar sessions={sessions} subjects={subjects} />
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
