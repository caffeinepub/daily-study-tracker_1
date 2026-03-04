import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session, Subject } from "../backend.d";
import { useActor } from "./useActor";

// ── Query Keys ────────────────────────────────────────────
export const QUERY_KEYS = {
  subjects: ["subjects"] as const,
  sessions: ["sessions"] as const,
  sessionsBySubject: (id: bigint) =>
    ["sessions", "subject", id.toString()] as const,
};

// ── Subjects ─────────────────────────────────────────────
export function useSubjects() {
  const { actor, isFetching } = useActor();
  return useQuery<Subject[]>({
    queryKey: QUERY_KEYS.subjects,
    queryFn: async () => {
      if (!actor) return [];
      return actor.getSubjects();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddSubject() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.addSubject(name);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.subjects });
    },
  });
}

export function useDeleteSubject() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (subjectId: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteSubject(subjectId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.subjects });
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.sessions });
    },
  });
}

export function useRenameSubject() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      subjectId,
      newName,
    }: { subjectId: bigint; newName: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.renameSubject(subjectId, newName);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.subjects });
    },
  });
}

// ── Sessions ──────────────────────────────────────────────
export function useAllSessions() {
  const { actor, isFetching } = useActor();
  return useQuery<Session[]>({
    queryKey: QUERY_KEYS.sessions,
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllSessions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useStartSession() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (subjectId: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.startSession(subjectId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.sessions });
    },
  });
}

export function useEndSession() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.endSession(sessionId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.sessions });
    },
  });
}
