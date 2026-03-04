import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BookMarked,
  Check,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  useAddSubject,
  useAllSessions,
  useDeleteSubject,
  useRenameSubject,
  useSubjects,
} from "../hooks/useQueries";
import { formatDuration, sessionDurationSeconds } from "../utils/time";

// Subject color palette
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

function SubjectRow({
  subject,
  index,
  totalSecs,
  onDelete,
}: {
  subject: { id: bigint; name: string };
  index: number;
  totalSecs: number;
  onDelete: (id: bigint, name: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(subject.name);
  const inputRef = useRef<HTMLInputElement>(null);
  const renameSubject = useRenameSubject();
  const color = getSubjectColor(index);

  const startEdit = () => {
    setEditName(subject.name);
    setEditing(true);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const cancelEdit = () => {
    setEditName(subject.name);
    setEditing(false);
  };

  const submitEdit = async () => {
    const trimmed = editName.trim();
    if (!trimmed || trimmed === subject.name) {
      cancelEdit();
      return;
    }
    try {
      await renameSubject.mutateAsync({
        subjectId: subject.id,
        newName: trimmed,
      });
      toast.success(`Renamed to "${trimmed}"`);
      setEditing(false);
    } catch {
      toast.error("Failed to rename subject");
    }
  };

  const ocidBase = `subjects.item.${index + 1}`;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12, height: 0 }}
      transition={{ duration: 0.25 }}
      data-ocid={ocidBase}
      className="group flex items-center gap-3 p-4 rounded-xl transition-colors"
      style={{
        background: "oklch(0.17 0.022 250)",
        border: "1px solid oklch(0.28 0.03 250)",
      }}
    >
      {/* Color dot */}
      <div
        className="w-3 h-3 rounded-full flex-shrink-0"
        style={{ background: color, boxShadow: `0 0 8px ${color}60` }}
      />

      {/* Name / edit input */}
      <div className="flex-1 min-w-0">
        {editing ? (
          <Input
            ref={inputRef}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") void submitEdit();
              if (e.key === "Escape") cancelEdit();
            }}
            className="h-8 text-sm"
            style={{
              background: "oklch(0.2 0.024 250)",
              border: "1px solid oklch(0.78 0.155 65 / 0.4)",
            }}
          />
        ) : (
          <span className="font-medium text-foreground text-sm">
            {subject.name}
          </span>
        )}
      </div>

      {/* Total time */}
      {!editing && (
        <span className="text-xs font-mono text-muted-foreground flex-shrink-0">
          {totalSecs < 60 ? "0m" : formatDuration(totalSecs)}
        </span>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {editing ? (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-session-green hover:text-session-green hover:bg-session-green/10"
              onClick={submitEdit}
              disabled={renameSubject.isPending}
            >
              {renameSubject.isPending ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Check className="w-3.5 h-3.5" />
              )}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-muted-foreground hover:text-foreground"
              onClick={cancelEdit}
            >
              <X className="w-3.5 h-3.5" />
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={startEdit}
              data-ocid={`subjects.edit_button.${index + 1}`}
            >
              <Pencil className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="w-7 h-7 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => onDelete(subject.id, subject.name)}
              data-ocid={`subjects.delete_button.${index + 1}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </>
        )}
      </div>
    </motion.div>
  );
}

export default function SubjectsPage() {
  const [newName, setNewName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{
    id: bigint;
    name: string;
  } | null>(null);

  const { data: subjects = [], isLoading: subjectsLoading } = useSubjects();
  const { data: sessions = [], isLoading: sessionsLoading } = useAllSessions();
  const addSubject = useAddSubject();
  const deleteSubject = useDeleteSubject();

  const isLoading = subjectsLoading || sessionsLoading;

  // Compute total seconds per subject
  const subjectSecsMap = new Map<string, number>();
  for (const s of sessions) {
    if (s.endTime !== undefined) {
      const key = s.subjectId.toString();
      subjectSecsMap.set(
        key,
        (subjectSecsMap.get(key) ?? 0) + sessionDurationSeconds(s),
      );
    }
  }

  const handleAdd = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    try {
      await addSubject.mutateAsync(trimmed);
      setNewName("");
      toast.success(`"${trimmed}" added!`);
    } catch {
      toast.error("Failed to add subject");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await deleteSubject.mutateAsync(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch {
      toast.error("Failed to delete subject");
      setDeleteTarget(null);
    }
  };

  return (
    <div
      className="p-4 md:p-8 max-w-2xl mx-auto space-y-6"
      data-ocid="subjects.page"
    >
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground tracking-tight">
          Subjects
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Manage your study subjects and track all-time progress.
        </p>
      </motion.div>

      {/* Add subject */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="flex gap-2"
      >
        <Input
          data-ocid="subjects.input"
          placeholder="New subject name…"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void handleAdd();
          }}
          className="flex-1"
          style={{
            background: "oklch(0.17 0.022 250)",
            border: "1px solid oklch(0.28 0.03 250)",
          }}
        />
        <Button
          data-ocid="subjects.add_button"
          onClick={handleAdd}
          disabled={!newName.trim() || addSubject.isPending}
          className="gap-1.5 flex-shrink-0"
          style={{
            background: newName.trim() ? "oklch(0.78 0.155 65)" : undefined,
            color: newName.trim() ? "oklch(0.12 0.02 250)" : undefined,
          }}
        >
          {addSubject.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          Add
        </Button>
      </motion.div>

      {/* Subjects list */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15, duration: 0.4 }}
        data-ocid="subjects.list"
        className="space-y-2"
      >
        {isLoading ? (
          ["sk-sub-1", "sk-sub-2", "sk-sub-3"].map((k) => (
            <Skeleton key={k} className="h-16 w-full rounded-xl" />
          ))
        ) : subjects.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            data-ocid="subjects.empty_state"
            className="rounded-2xl p-10 text-center space-y-3"
            style={{
              background: "oklch(0.17 0.022 250)",
              border: "1px dashed oklch(0.78 0.155 65 / 0.35)",
            }}
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto"
              style={{
                background: "oklch(0.78 0.155 65 / 0.1)",
                border: "1px solid oklch(0.78 0.155 65 / 0.2)",
              }}
            >
              <BookMarked className="w-7 h-7 text-primary" />
            </div>
            <div>
              <h3 className="font-display font-semibold text-base text-foreground">
                No subjects yet
              </h3>
              <p className="text-muted-foreground text-sm mt-1">
                Add your first subject above to start tracking sessions.
              </p>
            </div>
          </motion.div>
        ) : (
          <AnimatePresence mode="popLayout">
            {subjects.map((subject, idx) => (
              <SubjectRow
                key={subject.id.toString()}
                subject={subject}
                index={idx}
                totalSecs={subjectSecsMap.get(subject.id.toString()) ?? 0}
                onDelete={(id, name) => setDeleteTarget({ id, name })}
              />
            ))}
          </AnimatePresence>
        )}
      </motion.div>

      {/* Delete confirm dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
      >
        <AlertDialogContent
          style={{
            background: "oklch(0.17 0.022 250)",
            border: "1px solid oklch(0.28 0.03 250)",
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Delete subject?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete{" "}
              <strong>"{deleteTarget?.name}"</strong>? This will also remove all
              associated sessions. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-ocid="subjects.delete.cancel_button">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              data-ocid="subjects.delete.confirm_button"
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteSubject.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
