import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { motion } from "motion/react";
import type { Session, Subject } from "../backend.d";
import { formatDuration, getCalendarData } from "../utils/time";

interface ActivityCalendarProps {
  sessions: Session[];
  subjects: Subject[];
}

/** Map minutes studied to a visual intensity level 0-3 */
function intensityLevel(totalSeconds: number): 0 | 1 | 2 | 3 {
  if (totalSeconds === 0) return 0;
  const mins = totalSeconds / 60;
  if (mins < 30) return 1;
  if (mins < 60) return 2;
  return 3;
}

function cellStyle(level: 0 | 1 | 2 | 3, isToday: boolean, isFuture: boolean) {
  if (isFuture) {
    return {
      background: "oklch(0.18 0.015 250 / 0.5)",
      border: "1px solid oklch(0.28 0.025 250 / 0.3)",
    };
  }
  if (isToday && level === 0) {
    return {
      background: "oklch(0.2 0.025 250)",
      border: "2px solid oklch(0.78 0.155 65 / 0.5)",
    };
  }
  const styles: Record<0 | 1 | 2 | 3, React.CSSProperties> = {
    0: {
      background: "oklch(0.18 0.018 250)",
      border: "1px solid oklch(0.28 0.025 250)",
    },
    1: {
      background: "oklch(0.42 0.12 65 / 0.4)",
      border: "1px solid oklch(0.6 0.14 65 / 0.3)",
    },
    2: {
      background: "oklch(0.58 0.16 65 / 0.6)",
      border: "1px solid oklch(0.7 0.155 65 / 0.4)",
    },
    3: {
      background: "oklch(0.78 0.155 65 / 0.85)",
      border: "1px solid oklch(0.85 0.15 65 / 0.5)",
      boxShadow: "0 0 8px oklch(0.78 0.155 65 / 0.3)",
    },
  };
  return styles[level];
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

// Stable date key: YYYY-MM-DD
function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function ActivityCalendar({
  sessions,
  subjects,
}: ActivityCalendarProps) {
  const days = getCalendarData(sessions, subjects);

  // Pad the beginning so the first day falls on the correct weekday column
  const firstDay = days[0];
  const startWeekday = firstDay.date.getDay(); // 0=Sun

  // Build a flat array of 7*N cells (null for padding, CalendarDay for actual days)
  type CellEntry =
    | { type: "pad"; key: string }
    | {
        type: "day";
        key: string;
        data: (typeof days)[number];
        cellIdx: number;
      };

  const cells: CellEntry[] = [];
  for (let p = 0; p < startWeekday; p++) {
    cells.push({ type: "pad", key: `pad-${p}` });
  }
  for (let d = 0; d < days.length; d++) {
    cells.push({
      type: "day",
      key: dateKey(days[d].date),
      data: days[d],
      cellIdx: startWeekday + d,
    });
  }

  // Build month labels: one string per column (0-6), null if no month starts there
  const topMonthLabels: (string | null)[] = [
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  ];
  let lastMonth = -1;
  for (const cell of cells) {
    if (cell.type !== "day") continue;
    const m = cell.data.date.getMonth();
    if (m !== lastMonth) {
      const col = cell.cellIdx % 7;
      topMonthLabels[col] = cell.data.date.toLocaleString("en-US", {
        month: "short",
      });
      lastMonth = m;
    }
  }

  return (
    <TooltipProvider delayDuration={100}>
      <div className="w-full overflow-x-auto">
        <div className="min-w-[280px]">
          {/* Month labels row — 7 static columns keyed by day name */}
          <div className="grid grid-cols-7 mb-1" style={{ gap: "3px" }}>
            <div
              key="month-sun"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[0]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[0] ?? "·"}
            </div>
            <div
              key="month-mon"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[1]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[1] ?? "·"}
            </div>
            <div
              key="month-tue"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[2]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[2] ?? "·"}
            </div>
            <div
              key="month-wed"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[3]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[3] ?? "·"}
            </div>
            <div
              key="month-thu"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[4]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[4] ?? "·"}
            </div>
            <div
              key="month-fri"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[5]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[5] ?? "·"}
            </div>
            <div
              key="month-sat"
              className="text-center text-[10px] font-medium tracking-wide"
              style={{
                color: topMonthLabels[6]
                  ? "oklch(0.65 0.06 65)"
                  : "transparent",
              }}
            >
              {topMonthLabels[6] ?? "·"}
            </div>
          </div>

          {/* Weekday header */}
          <div className="grid grid-cols-7 mb-1.5" style={{ gap: "3px" }}>
            <div
              key="wd-sun"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              S
            </div>
            <div
              key="wd-mon"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              M
            </div>
            <div
              key="wd-tue"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              T
            </div>
            <div
              key="wd-wed"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              W
            </div>
            <div
              key="wd-thu"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              T
            </div>
            <div
              key="wd-fri"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              F
            </div>
            <div
              key="wd-sat"
              className="text-center text-[10px] font-semibold uppercase tracking-widest"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              S
            </div>
          </div>

          {/* Calendar grid */}
          <div
            data-ocid="activity.calendar"
            className="grid grid-cols-7"
            style={{ gap: "3px" }}
          >
            {cells.map((cell) => {
              if (cell.type === "pad") {
                return <div key={cell.key} />;
              }

              const { data, cellIdx } = cell;
              const level = intensityLevel(data.totalSeconds);
              const style = cellStyle(level, data.isToday, data.isFuture);

              return (
                <Tooltip key={cell.key}>
                  <TooltipTrigger asChild>
                    <motion.div
                      className="rounded-sm cursor-default"
                      style={{
                        ...style,
                        aspectRatio: "1",
                        minWidth: "12px",
                        minHeight: "12px",
                      }}
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{
                        duration: 0.25,
                        delay: cellIdx * 0.008,
                        ease: "easeOut",
                      }}
                      whileHover={{ scale: 1.25, zIndex: 10 }}
                    />
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="max-w-[200px]"
                    style={{
                      background: "oklch(0.19 0.025 250)",
                      border: "1px solid oklch(0.3 0.03 250)",
                      color: "oklch(0.93 0.015 80)",
                    }}
                  >
                    <div className="space-y-1.5 py-0.5">
                      <div className="font-semibold text-xs">
                        {formatDate(data.date)}
                        {data.isToday && (
                          <span
                            className="ml-1.5 text-[10px] font-medium px-1 py-0.5 rounded"
                            style={{
                              background: "oklch(0.78 0.155 65 / 0.2)",
                              color: "oklch(0.85 0.14 65)",
                            }}
                          >
                            Today
                          </span>
                        )}
                      </div>
                      {data.totalSeconds > 0 ? (
                        <>
                          <div
                            className="text-[11px] font-medium"
                            style={{ color: "oklch(0.78 0.155 65)" }}
                          >
                            {formatDuration(data.totalSeconds)} studied
                          </div>
                          {data.subjectBreakdown.length > 0 && (
                            <div className="space-y-0.5 pt-0.5 border-t border-white/10">
                              {data.subjectBreakdown.map((sub) => (
                                <div
                                  key={`${cell.key}-${sub.name}`}
                                  className="flex items-center justify-between gap-3 text-[10px]"
                                >
                                  <span
                                    style={{ color: "oklch(0.7 0.02 250)" }}
                                  >
                                    {sub.name}
                                  </span>
                                  <span
                                    className="font-mono"
                                    style={{ color: "oklch(0.85 0.08 65)" }}
                                  >
                                    {formatDuration(sub.seconds)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <div
                          className="text-[11px]"
                          style={{ color: "oklch(0.45 0.02 250)" }}
                        >
                          No study sessions
                        </div>
                      )}
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-2 mt-3 justify-end">
            <span
              className="text-[10px]"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              Less
            </span>
            {([0, 1, 2, 3] as const).map((level) => (
              <div
                key={`legend-${level}`}
                className="rounded-sm"
                style={{
                  ...cellStyle(level, false, false),
                  width: "12px",
                  height: "12px",
                }}
              />
            ))}
            <span
              className="text-[10px]"
              style={{ color: "oklch(0.45 0.02 250)" }}
            >
              More
            </span>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
