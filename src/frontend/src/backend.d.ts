import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface MemberStudyStats {
    totalSeconds: bigint;
    memberId: Principal;
    todaySeconds: bigint;
}
export type GroupId = bigint;
export interface Session {
    id: SessionId;
    startTime: Time;
    duration?: bigint;
    endTime?: Time;
    subjectId: SubjectId;
}
export type Time = bigint;
export type SessionId = bigint;
export interface Group {
    id: GroupId;
    leaderId: Principal;
    name: string;
    createdAt: Time;
    memberIds: Array<Principal>;
}
export type SubjectId = bigint;
export interface UserProfile {
    name: string;
}
export interface Subject {
    id: SubjectId;
    name: string;
    createdAt: Time;
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addSubject(name: string): Promise<SubjectId>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createGroup(name: string): Promise<GroupId>;
    deleteGroup(groupId: GroupId): Promise<void>;
    deleteSubject(subjectId: SubjectId): Promise<void>;
    endSession(sessionId: SessionId): Promise<void>;
    getAllSessions(): Promise<Array<Session>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getGroupMemberStats(groupId: GroupId): Promise<Array<MemberStudyStats>>;
    getGroups(): Promise<Array<Group>>;
    getMyGroups(): Promise<Array<Group>>;
    getSessionsBySubject(subjectId: SubjectId): Promise<Array<Session>>;
    getSubjectById(subjectId: SubjectId): Promise<Subject>;
    getSubjects(): Promise<Array<Subject>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    joinGroup(groupId: GroupId): Promise<void>;
    leaveGroup(groupId: GroupId): Promise<void>;
    renameSubject(subjectId: SubjectId, newName: string): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    startSession(subjectId: SubjectId): Promise<SessionId>;
}
