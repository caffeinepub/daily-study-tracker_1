import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ChevronDown,
  ChevronUp,
  Crown,
  Loader2,
  LogOut,
  Plus,
  Trash2,
  Users2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { Group } from "../backend.d";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import {
  useCreateGroup,
  useDeleteGroup,
  useGroupMemberStats,
  useGroups,
  useJoinGroup,
  useLeaveGroup,
  useMyGroups,
} from "../hooks/useQueries";
import { formatDuration } from "../utils/time";

// ── Helpers ───────────────────────────────────────────────
function abbreviatePrincipal(p: string): string {
  if (p.length <= 12) return p;
  return `${p.slice(0, 5)}…${p.slice(-4)}`;
}

// ── Group Member Stats Row ────────────────────────────────
function MemberStatsTable({
  groupId,
  callerPrincipal,
}: {
  groupId: bigint;
  callerPrincipal: string | null;
}) {
  const { data: stats = [], isLoading } = useGroupMemberStats(groupId);

  if (isLoading) {
    return (
      <div className="space-y-2 pt-2" data-ocid="groupstats.loading_state">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-8 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (stats.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-3 text-center">
        No study data yet for this group.
      </p>
    );
  }

  return (
    <div
      className="overflow-x-auto rounded-lg mt-3"
      style={{ border: "1px solid oklch(0.28 0.03 250)" }}
    >
      <Table>
        <TableHeader>
          <TableRow style={{ borderBottomColor: "oklch(0.28 0.03 250)" }}>
            <TableHead className="text-xs text-muted-foreground font-semibold uppercase tracking-wide py-2 px-3">
              Member
            </TableHead>
            <TableHead className="text-xs text-muted-foreground font-semibold uppercase tracking-wide py-2 px-3 text-right">
              Today
            </TableHead>
            <TableHead className="text-xs text-muted-foreground font-semibold uppercase tracking-wide py-2 px-3 text-right">
              All Time
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {stats.map((stat, idx) => {
            const memberStr = stat.memberId.toString();
            const isMe =
              callerPrincipal !== null && memberStr === callerPrincipal;
            return (
              <TableRow
                key={memberStr}
                data-ocid={`groupstats.row.${idx + 1}`}
                style={{
                  background: isMe
                    ? "oklch(0.78 0.155 65 / 0.07)"
                    : "transparent",
                  borderBottomColor: "oklch(0.24 0.025 250)",
                }}
              >
                <TableCell className="py-2 px-3">
                  <div className="flex items-center gap-2">
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[9px] font-bold"
                      style={{
                        background: isMe
                          ? "oklch(0.78 0.155 65 / 0.2)"
                          : "oklch(0.22 0.025 250)",
                        color: isMe
                          ? "oklch(0.82 0.14 65)"
                          : "oklch(0.6 0.04 250)",
                        border: isMe
                          ? "1px solid oklch(0.78 0.155 65 / 0.35)"
                          : "1px solid oklch(0.28 0.03 250)",
                      }}
                    >
                      {memberStr.slice(0, 2).toUpperCase()}
                    </div>
                    <span
                      className="font-mono text-xs"
                      style={{
                        color: isMe
                          ? "oklch(0.88 0.13 65)"
                          : "oklch(0.75 0.03 250)",
                      }}
                    >
                      {abbreviatePrincipal(memberStr)}
                      {isMe && (
                        <span
                          className="ml-1.5 text-[10px] font-sans font-medium"
                          style={{ color: "oklch(0.68 0.12 65)" }}
                        >
                          (you)
                        </span>
                      )}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="py-2 px-3 text-right">
                  <span
                    className="font-mono text-xs font-medium"
                    style={{ color: "oklch(0.75 0.03 250)" }}
                  >
                    {formatDuration(Number(stat.todaySeconds))}
                  </span>
                </TableCell>
                <TableCell className="py-2 px-3 text-right">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{
                      color: isMe
                        ? "oklch(0.82 0.14 65)"
                        : "oklch(0.82 0.03 250)",
                    }}
                  >
                    {formatDuration(Number(stat.totalSeconds))}
                  </span>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

// ── My Group Card ─────────────────────────────────────────
function MyGroupCard({
  group,
  callerPrincipal,
  index,
}: {
  group: Group;
  callerPrincipal: string | null;
  index: number;
}) {
  const [expanded, setExpanded] = useState(false);
  const leaveGroup = useLeaveGroup();
  const deleteGroup = useDeleteGroup();

  const isLeader =
    callerPrincipal !== null && group.leaderId.toString() === callerPrincipal;

  const handleLeave = async () => {
    try {
      await leaveGroup.mutateAsync(group.id);
      toast.success(`Left "${group.name}"`);
    } catch {
      toast.error("Failed to leave group");
    }
  };

  const handleDelete = async () => {
    try {
      await deleteGroup.mutateAsync(group.id);
      toast.success(`Group "${group.name}" deleted`);
    } catch {
      toast.error("Failed to delete group");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      data-ocid={`mygroups.item.${index + 1}`}
    >
      <div
        className="rounded-xl overflow-hidden"
        style={{
          background: "oklch(0.17 0.022 250)",
          border: "1px solid oklch(0.28 0.03 250)",
        }}
      >
        {/* Card header row */}
        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setExpanded((p) => !p)}
            className="flex items-center gap-3 flex-1 min-w-0 text-left group"
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{
                background: "oklch(0.78 0.155 65 / 0.12)",
                border: "1px solid oklch(0.78 0.155 65 / 0.25)",
              }}
            >
              <Users2 className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-sm text-foreground truncate">
                  {group.name}
                </span>
                {isLeader && (
                  <span
                    className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full flex-shrink-0"
                    style={{
                      background: "oklch(0.78 0.155 65 / 0.15)",
                      color: "oklch(0.82 0.14 65)",
                      border: "1px solid oklch(0.78 0.155 65 / 0.3)",
                    }}
                  >
                    <Crown className="w-2.5 h-2.5" />
                    Leader
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {group.memberIds.length} member
                {group.memberIds.length !== 1 ? "s" : ""}
              </p>
            </div>
            <div className="text-muted-foreground group-hover:text-foreground transition-colors">
              {expanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </div>
          </button>

          {/* Actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {isLeader ? (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    data-ocid={`mygroups.delete_button.${index + 1}`}
                    className="h-7 px-2 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
                    disabled={deleteGroup.isPending}
                  >
                    {deleteGroup.isPending ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Trash2 className="w-3 h-3" />
                    )}
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent
                  data-ocid="mygroups.delete.dialog"
                  style={{
                    background: "oklch(0.14 0.02 250)",
                    border: "1px solid oklch(0.28 0.03 250)",
                  }}
                >
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-foreground">
                      Delete "{group.name}"?
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      This will permanently delete the group and remove all
                      members. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel
                      data-ocid="mygroups.delete.cancel_button"
                      style={{
                        background: "oklch(0.2 0.024 250)",
                        border: "1px solid oklch(0.28 0.03 250)",
                        color: "oklch(0.85 0.02 250)",
                      }}
                    >
                      Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                      data-ocid="mygroups.delete.confirm_button"
                      onClick={handleDelete}
                      style={{
                        background: "oklch(0.55 0.22 25)",
                        color: "oklch(0.97 0.01 250)",
                      }}
                    >
                      Delete Group
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                data-ocid={`mygroups.leave_button.${index + 1}`}
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
                onClick={handleLeave}
                disabled={leaveGroup.isPending}
              >
                {leaveGroup.isPending ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <LogOut className="w-3 h-3" />
                )}
                Leave
              </Button>
            )}
          </div>
        </div>

        {/* Expanded stats */}
        <AnimatePresence>
          {expanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeInOut" }}
              className="overflow-hidden"
            >
              <div
                className="px-4 pb-4"
                style={{ borderTop: "1px solid oklch(0.24 0.025 250)" }}
              >
                <p
                  className="text-xs font-semibold uppercase tracking-wide mt-3 mb-1"
                  style={{ color: "oklch(0.55 0.04 250)" }}
                >
                  Member Study Stats
                </p>
                <MemberStatsTable
                  groupId={group.id}
                  callerPrincipal={callerPrincipal}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

// ── All Groups List Item ──────────────────────────────────
function AllGroupItem({
  group,
  callerPrincipal,
  index,
}: {
  group: Group;
  callerPrincipal: string | null;
  index: number;
}) {
  const joinGroup = useJoinGroup();

  const isMember =
    callerPrincipal !== null &&
    group.memberIds.some((m) => m.toString() === callerPrincipal);
  const isLeader =
    callerPrincipal !== null && group.leaderId.toString() === callerPrincipal;

  const handleJoin = async () => {
    try {
      await joinGroup.mutateAsync(group.id);
      toast.success(`Joined "${group.name}"!`);
    } catch {
      toast.error("Failed to join group");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay: index * 0.04 }}
      data-ocid={`groups.item.${index + 1}`}
      className="flex items-center gap-3 px-4 py-3 rounded-xl"
      style={{
        background: "oklch(0.17 0.022 250)",
        border: "1px solid oklch(0.28 0.03 250)",
      }}
    >
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{
          background: isMember
            ? "oklch(0.78 0.155 65 / 0.1)"
            : "oklch(0.2 0.022 250)",
          border: isMember
            ? "1px solid oklch(0.78 0.155 65 / 0.2)"
            : "1px solid oklch(0.28 0.03 250)",
        }}
      >
        <Users2
          className="w-4 h-4"
          style={{
            color: isMember ? "oklch(0.78 0.155 65)" : "oklch(0.5 0.03 250)",
          }}
        />
      </div>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-foreground truncate">
          {group.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {group.memberIds.length} member
          {group.memberIds.length !== 1 ? "s" : ""}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {isLeader && (
          <Badge
            data-ocid={`groups.leader_badge.${index + 1}`}
            variant="outline"
            className="text-[10px] h-5 px-1.5 flex items-center gap-1"
            style={{
              background: "oklch(0.78 0.155 65 / 0.12)",
              borderColor: "oklch(0.78 0.155 65 / 0.3)",
              color: "oklch(0.82 0.14 65)",
            }}
          >
            <Crown className="w-2.5 h-2.5" />
            Leader
          </Badge>
        )}
        {!isLeader && isMember && (
          <Badge
            variant="outline"
            className="text-[10px] h-5 px-1.5"
            style={{
              background: "oklch(0.65 0.18 145 / 0.1)",
              borderColor: "oklch(0.65 0.18 145 / 0.3)",
              color: "oklch(0.72 0.16 145)",
            }}
          >
            Member
          </Badge>
        )}
        {!isMember && (
          <Button
            size="sm"
            data-ocid={`groups.join_button.${index + 1}`}
            onClick={handleJoin}
            disabled={joinGroup.isPending}
            className="h-7 px-3 text-xs font-semibold gap-1"
            style={{
              background: "oklch(0.78 0.155 65)",
              color: "oklch(0.12 0.02 250)",
            }}
          >
            {joinGroup.isPending ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : (
              <Plus className="w-3 h-3" />
            )}
            Join
          </Button>
        )}
      </div>
    </motion.div>
  );
}

// ── Main Page ─────────────────────────────────────────────
export default function GroupsPage() {
  const [groupName, setGroupName] = useState("");
  const { identity } = useInternetIdentity();
  const callerPrincipal = identity?.getPrincipal().toString() ?? null;

  const { data: allGroups = [], isLoading: allGroupsLoading } = useGroups();
  const { data: myGroups = [], isLoading: myGroupsLoading } = useMyGroups();
  const createGroup = useCreateGroup();

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groupName.trim();
    if (!trimmed) {
      toast.error("Enter a group name");
      return;
    }
    try {
      await createGroup.mutateAsync(trimmed);
      setGroupName("");
      toast.success(`Group "${trimmed}" created!`);
    } catch {
      toast.error("Failed to create group");
    }
  };

  return (
    <div
      className="p-4 md:p-8 max-w-5xl mx-auto space-y-8"
      data-ocid="groups.page"
    >
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="flex items-center gap-3 mb-1">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center"
            style={{
              background: "oklch(0.78 0.155 65 / 0.12)",
              border: "1px solid oklch(0.78 0.155 65 / 0.25)",
            }}
          >
            <Users2 className="w-5 h-5 text-primary" />
          </div>
          <h1 className="font-display font-bold text-2xl md:text-3xl text-foreground tracking-tight">
            Study Groups
          </h1>
        </div>
        <p className="text-muted-foreground text-sm ml-12">
          Study together with friends and track each other's progress
        </p>
      </motion.div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Left Panel: All Groups ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          className="space-y-4"
        >
          <Card
            style={{
              background: "oklch(0.15 0.02 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                <Users2 className="w-4 h-4 text-primary" />
                All Groups
              </CardTitle>
              <p className="text-xs text-muted-foreground -mt-1">
                Browse groups or create your own
              </p>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              {/* Create Group Form */}
              <form onSubmit={handleCreateGroup} className="flex gap-2">
                <Input
                  data-ocid="groups.name_input"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="New group name…"
                  maxLength={60}
                  className="flex-1 h-9 text-sm"
                  style={{
                    background: "oklch(0.2 0.024 250)",
                    border: "1px solid oklch(0.28 0.03 250)",
                  }}
                />
                <Button
                  type="submit"
                  data-ocid="groups.create_button"
                  disabled={createGroup.isPending || !groupName.trim()}
                  size="sm"
                  className="h-9 px-3 text-xs font-semibold gap-1.5 flex-shrink-0"
                  style={{
                    background: groupName.trim()
                      ? "oklch(0.78 0.155 65)"
                      : undefined,
                    color: groupName.trim()
                      ? "oklch(0.12 0.02 250)"
                      : undefined,
                  }}
                >
                  {createGroup.isPending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Plus className="w-3.5 h-3.5" />
                  )}
                  Create
                </Button>
              </form>

              {/* Divider */}
              <div
                className="h-px"
                style={{ background: "oklch(0.24 0.025 250)" }}
              />

              {/* Group list */}
              <div data-ocid="groups.list" className="space-y-2">
                {allGroupsLoading ? (
                  <div data-ocid="groups.loading_state" className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-14 w-full rounded-xl" />
                    ))}
                  </div>
                ) : allGroups.length === 0 ? (
                  <div
                    data-ocid="groups.empty_state"
                    className="flex flex-col items-center justify-center py-10 text-center"
                  >
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                      style={{
                        background: "oklch(0.2 0.022 250)",
                        border: "1px dashed oklch(0.35 0.03 250)",
                      }}
                    >
                      <Users2 className="w-6 h-6 text-muted-foreground/40" />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground">
                      No groups yet
                    </p>
                    <p className="text-xs text-muted-foreground/60 mt-1">
                      Be the first to create a study group!
                    </p>
                  </div>
                ) : (
                  <AnimatePresence>
                    {allGroups.map((group, idx) => (
                      <AllGroupItem
                        key={group.id.toString()}
                        group={group}
                        callerPrincipal={callerPrincipal}
                        index={idx}
                      />
                    ))}
                  </AnimatePresence>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Right Panel: My Groups ── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18, duration: 0.4 }}
          className="space-y-4"
        >
          <Card
            style={{
              background: "oklch(0.15 0.02 250)",
              border: "1px solid oklch(0.28 0.03 250)",
            }}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Crown className="w-4 h-4 text-primary" />
                  My Groups
                </CardTitle>
                {myGroups.length > 0 && (
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full"
                    style={{
                      background: "oklch(0.78 0.155 65 / 0.12)",
                      color: "oklch(0.82 0.14 65)",
                      border: "1px solid oklch(0.78 0.155 65 / 0.25)",
                    }}
                  >
                    {myGroups.length}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground -mt-1">
                Groups you're a member of — click to see stats
              </p>
            </CardHeader>
            <CardContent className="pt-0">
              {myGroupsLoading ? (
                <div data-ocid="mygroups.loading_state" className="space-y-2">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-16 w-full rounded-xl" />
                  ))}
                </div>
              ) : myGroups.length === 0 ? (
                <div
                  data-ocid="mygroups.empty_state"
                  className="flex flex-col items-center justify-center py-10 text-center"
                >
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center mb-3"
                    style={{
                      background: "oklch(0.2 0.022 250)",
                      border: "1px dashed oklch(0.35 0.03 250)",
                    }}
                  >
                    <Users2 className="w-6 h-6 text-muted-foreground/40" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">
                    Not in any groups yet
                  </p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    Create a group or join one on the left
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {myGroups.map((group, idx) => (
                      <MyGroupCard
                        key={group.id.toString()}
                        group={group}
                        callerPrincipal={callerPrincipal}
                        index={idx}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
