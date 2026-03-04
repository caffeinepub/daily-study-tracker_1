# Daily Study Tracker

## Current State
New project. No existing code.

## Requested Changes (Diff)

### Add
- Dashboard showing today's total study time and a summary per subject
- Subject management: create, rename, and delete subjects (e.g., Math, Science, English)
- Study session tracking: start and stop a timer for a selected subject, recording the session duration
- Session history: list of all past sessions per subject (date, duration)
- Daily overview: view total time studied per day across all subjects
- Statistics: total time per subject (all-time and per day)

### Modify
- N/A (new project)

### Remove
- N/A (new project)

## Implementation Plan
1. Backend (Motoko):
   - Data types: Subject (id, name, createdAt), StudySession (id, subjectId, startTime, endTime, durationSeconds)
   - APIs: addSubject, deleteSubject, renameSubject, listSubjects
   - APIs: startSession, stopSession, listSessions, listSessionsBySubject
   - Computed: getTodaySummary (total time today, breakdown by subject), getAllTimeSummary

2. Frontend:
   - Layout with sidebar navigation: Dashboard, Subjects, History
   - Dashboard page: active timer card (subject selector + start/stop), today's stats, subject breakdown bars
   - Subjects page: list of subjects with all-time totals, add/delete/rename actions
   - History page: session log with date, subject, and duration; filterable by subject
