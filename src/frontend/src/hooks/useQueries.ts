import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  Group,
  GroupId,
  MemberStudyStats,
  Session,
  Subject,
} from "../backend.d";
import { useActor } from "./useActor";

// ── Query Keys ────────────────────────────────────────────
export const QUERY_KEYS = {
  subjects: ["subjects"] as const,
  sessions: ["sessions"] as const,
  sessionsBySubject: (id: bigint) =>
    ["sessions", "subject", id.toString()] as const,
  groups: ["groups"] as const,
  myGroups: ["myGroups"] as const,
  groupMemberStats: (id: bigint) =>
    ["groupMemberStats", id.toString()] as const,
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

// ── Groups ────────────────────────────────────────────────
export function useGroups() {
  const { actor, isFetching } = useActor();
  return useQuery<Group[]>({
    queryKey: QUERY_KEYS.groups,
    queryFn: async () => {
      if (!actor) return [];
      return actor.getGroups();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useMyGroups() {
  const { actor, isFetching } = useActor();
  return useQuery<Group[]>({
    queryKey: QUERY_KEYS.myGroups,
    queryFn: async () => {
      if (!actor) return [];
      return actor.getMyGroups();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGroupMemberStats(groupId: bigint | undefined) {
  const { actor, isFetching } = useActor();
  return useQuery<MemberStudyStats[]>({
    queryKey: groupId
      ? QUERY_KEYS.groupMemberStats(groupId)
      : ["groupMemberStats", "none"],
    queryFn: async () => {
      if (!actor || groupId === undefined) return [];
      return actor.getGroupMemberStats(groupId);
    },
    enabled: !!actor && !isFetching && groupId !== undefined,
  });
}

export function useCreateGroup() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (name: string): Promise<GroupId> => {
      if (!actor) throw new Error("Not connected");
      return actor.createGroup(name);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.groups });
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.myGroups });
    },
  });
}

export function useJoinGroup() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: GroupId): Promise<void> => {
      if (!actor) throw new Error("Not connected");
      return actor.joinGroup(groupId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.groups });
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.myGroups });
    },
  });
}

export function useLeaveGroup() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: GroupId): Promise<void> => {
      if (!actor) throw new Error("Not connected");
      return actor.leaveGroup(groupId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.groups });
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.myGroups });
    },
  });
}

export function useDeleteGroup() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (groupId: GroupId): Promise<void> => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteGroup(groupId);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.groups });
      void qc.invalidateQueries({ queryKey: QUERY_KEYS.myGroups });
    },
  });
}
