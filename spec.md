# Daily Study Tracker

## Current State

The app has a working Motoko backend for subjects and sessions (start/end/list), with React frontend pages for Dashboard, Subjects, History, and Groups. The Groups page is fully built in the frontend and calls backend methods: `createGroup`, `getGroups`, `getMyGroups`, `joinGroup`, `leaveGroup`, `deleteGroup`, and `getGroupMemberStats`. However, the backend never had these group methods implemented -- they were lost in the previous failed build -- so creating a group fails at runtime.

The backend currently only has:
- Subject CRUD (addSubject, renameSubject, deleteSubject, getSubjects, getSubjectById)
- Session management (startSession, endSession, getAllSessions, getSessionsBySubject)
- Authorization mixin

## Requested Changes (Diff)

### Add
- Backend: Group data types (Group, GroupId, MemberStudyStats)
- Backend: `createGroup(name)` -- creates a group, caller becomes leader and first member
- Backend: `getGroups()` -- returns all groups (public query)
- Backend: `getMyGroups()` -- returns groups the caller is a member of
- Backend: `joinGroup(groupId)` -- caller joins a group
- Backend: `leaveGroup(groupId)` -- caller leaves a group (leader cannot leave, must delete)
- Backend: `deleteGroup(groupId)` -- only leader can delete
- Backend: `getGroupMemberStats(groupId)` -- returns per-member study stats (totalSeconds all-time, todaySeconds for today) derived from existing sessions data

### Modify
- Nothing in the frontend needs to change -- it already calls the correct methods

### Remove
- Nothing

## Implementation Plan

1. Regenerate Motoko backend to include all existing subject/session logic PLUS the new group data types and group CRUD functions
2. The `getGroupMemberStats` function must compute today's study time by checking session startTime against the current day (nanosecond timestamps), and all-time from all sessions
3. Keep authorization checks (caller must be a #user role) on all group mutating calls
4. Group members are stored as [Principal]
5. Leader is stored as Principal
6. Sessions data is keyed per-user already via caller -- use this to compute member stats
