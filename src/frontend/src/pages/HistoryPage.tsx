import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Clock, Filter } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { useAllSessions, useSubjects } from "../hooks/useQueries";
import {
  formatDurationLong,
  isActiveSession,
  nsToDate,
  sessionDurationSeconds,
} from "../utils/time";

const SUBJECT_COLORS = [
  "oklch(0.78 0.155 65)",
  "oklch(0.65 0.18 145)",
  "oklch(0.6 0.19 220)",
  "oklch(0.72 0.17 300)",
  "oklch(0.68 0.2 20)",
  "oklch(0.7 0.16 180)",
];

function getSubjectColor(idx: number): string {
  return SUBJECT_COLORS[idx % SUBJECT_COLORS.length];
}

function formatDate(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== today.getFullYear() ? "numeric" : undefined,
  });
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function HistoryPage() {
  const [filterSubjectId, setFilterSubjectId] = useState<string>("all");

  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: sessions = [], isLoading: sessionsLoading } = useAllSessions();

  const isLoading = subjectsLoading || sessionsLoading;

  // Subject index map for colors
  const subjectIndexMap = new Map(subjects.map((s, i) => [s.id.toString(), i]));
  const subjectNameMap = new Map(
    subjects.map((s) => [s.id.toString(), s.name]),
  );

  // Filter + sort sessions (newest first, completed only)
  const filteredSessions = sessions
    .filter((s) => !isActiveSession(s))
    .filter(
      (s) =>
        filterSubjectId === "all" || s.subjectId.toString() === filterSubjectId,
    )
    .sort((a, b) => Number(b.startTime - a.startTime));

  return (
    <div
      className="p-4 md:p-8 max-w-4xl mx-auto space-y-6"
      data-ocid="history.page"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground tracking-tight">
            History
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {filteredSessions.length} completed session
            {filteredSessions.length !== 1 ? "s" : ""}
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
          <Select value={filterSubjectId} onValueChange={setFilterSubjectId}>
            <SelectTrigger
              data-ocid="history.select"
              className="w-48 h-9 text-sm"
              style={{
                background: "oklch(0.17 0.022 250)",
                border: "1px solid oklch(0.28 0.03 250)",
              }}
            >
              <SelectValue placeholder="All subjects" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subjects</SelectItem>
              {subjects.map((s) => (
                <SelectItem key={s.id.toString()} value={s.id.toString()}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </motion.div>

      {/* Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
      >
        {isLoading ? (
          <div className="space-y-2">
            {["sk-h-1", "sk-h-2", "sk-h-3", "sk-h-4", "sk-h-5"].map((k) => (
              <Skeleton key={k} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            data-ocid="history.empty_state"
            className="rounded-2xl p-12 text-center space-y-3"
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px dashed oklch(0.28 0.03 250 / 0.7)",
            }}
          >
            <Clock className="w-10 h-10 text-muted-foreground/30 mx-auto" />
            <div>
              <p className="font-medium text-foreground/60">
                {filterSubjectId === "all"
                  ? "No sessions recorded yet"
                  : "No sessions for this subject"}
              </p>
              <p className="text-muted-foreground text-sm mt-1">
                {filterSubjectId === "all"
                  ? "Start a study session to see it here."
                  : "Try selecting a different subject or clear the filter."}
              </p>
            </div>
          </motion.div>
        ) : (
          <div
            className="rounded-xl overflow-hidden"
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <Table data-ocid="history.table">
              <TableHeader>
                <TableRow
                  style={{ borderBottom: "1px solid oklch(0.28 0.03 250)" }}
                >
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground w-24 md:w-32">
                    Date
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground w-24">
                    Time
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Subject
                  </TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wide text-muted-foreground text-right">
                    Duration
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSessions.map((session, idx) => {
                  const startDate = nsToDate(session.startTime);
                  const durationSecs = sessionDurationSeconds(session);
                  const subjectName =
                    subjectNameMap.get(session.subjectId.toString()) ??
                    "Unknown";
                  const subjectIdx =
                    subjectIndexMap.get(session.subjectId.toString()) ?? 0;
                  const color = getSubjectColor(subjectIdx);

                  return (
                    <TableRow
                      key={session.id.toString()}
                      data-ocid={`history.row.${idx + 1}`}
                      className="transition-colors"
                      style={{
                        borderBottom: "1px solid oklch(0.22 0.025 250 / 0.6)",
                      }}
                    >
                      <TableCell className="text-sm text-foreground/80 py-3">
                        {formatDate(startDate)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground font-mono py-3 text-xs">
                        {formatTime(startDate)}
                      </TableCell>
                      <TableCell className="py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: color }}
                          />
                          <span className="text-sm font-medium text-foreground">
                            {subjectName}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right py-3">
                        <span className="font-mono text-xs text-muted-foreground">
                          {formatDurationLong(durationSecs)}
                        </span>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
